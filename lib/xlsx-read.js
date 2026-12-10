// lib/xlsx-read.js
// خوانندهٔ مینیمال xlsx بدون هیچ وابستگی بیرونی.
// xlsx یک فایل zip است: central directory را می‌خوانیم، sheet1 و sharedStrings را
// با zlib باز می‌کنیم و سلول‌ها را به شیء تبدیل می‌کنیم.

import zlib from "node:zlib";

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

function findEndOfCentralDirectory(buf) {
  const min = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= min; i--) {
    if (buf.readUInt32LE(i) === EOCD_SIGNATURE) return i;
  }
  return -1;
}

function readCentralDirectory(buf) {
  const eocd = findEndOfCentralDirectory(buf);
  if (eocd < 0) throw new Error("فایل معتبر xlsx/zip نیست (EOCD پیدا نشد).");

  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const entries = new Map();

  for (let i = 0; i < count; i++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== CENTRAL_SIGNATURE) break;

    const method = buf.readUInt16LE(p + 10);
    const compSize = buf.readUInt32LE(p + 20);
    const uncompSize = buf.readUInt32LE(p + 24);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOffset = buf.readUInt32LE(p + 42);

    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    entries.set(name, { method, compSize, uncompSize, localOffset });

    p += 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}

function extractEntry(buf, entry) {
  const p = entry.localOffset;
  if (buf.readUInt32LE(p) !== LOCAL_SIGNATURE) {
    throw new Error("هدر محلی zip نامعتبر است.");
  }

  const nameLen = buf.readUInt16LE(p + 26);
  const extraLen = buf.readUInt16LE(p + 28);
  const start = p + 30 + nameLen + extraLen;
  const data = buf.subarray(start, start + entry.compSize);

  if (entry.method === 0) return data.toString("utf8");
  if (entry.method === 8) return zlib.inflateRawSync(data).toString("utf8");

  throw new Error("روش فشرده‌سازی پشتیبانی نمی‌شود: " + entry.method);
}

function decodeXmlEntities(text) {
  return String(text)
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, "&");
}

function columnIndex(ref) {
  const letters = String(ref || "").replace(/[^A-Z]/gi, "").toUpperCase();
  let index = 0;
  for (let i = 0; i < letters.length; i++) {
    index = index * 26 + (letters.charCodeAt(i) - 64);
  }
  return index - 1;
}

function parseSharedStrings(xml) {
  if (!xml) return [];
  const out = [];
  const itemRe = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let m;
  while ((m = itemRe.exec(xml)) !== null) {
    const parts = [];
    const textRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let t;
    while ((t = textRe.exec(m[1])) !== null) parts.push(t[1]);
    out.push(decodeXmlEntities(parts.join("")));
  }
  return out;
}

function cellValue(attrs, inner, shared) {
  const type = /\bt="([^"]+)"/.exec(attrs);
  const kind = type ? type[1] : "n";

  if (kind === "inlineStr") {
    const parts = [];
    const textRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let t;
    while ((t = textRe.exec(inner)) !== null) parts.push(t[1]);
    return decodeXmlEntities(parts.join(""));
  }

  const v = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(inner);
  const raw = v ? decodeXmlEntities(v[1]) : "";

  if (kind === "s") {
    const idx = parseInt(raw, 10);
    return Number.isFinite(idx) ? shared[idx] ?? "" : "";
  }
  if (kind === "str" || kind === "e") return raw;
  if (kind === "b") return raw === "1";

  if (raw === "") return "";
  const num = Number(raw);
  return Number.isFinite(num) ? num : raw;
}

function parseSheet(xml, shared) {
  const grid = [];

  const rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let rowMatch;

  while ((rowMatch = rowRe.exec(xml)) !== null) {
    const rowInner = rowMatch[1];
    const cells = [];

    const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cellMatch;
    let nextIndex = 0;

    while ((cellMatch = cellRe.exec(rowInner)) !== null) {
      const attrs = cellMatch[1] || "";
      const inner = cellMatch[2] || "";
      const refMatch = /\br="([A-Z]+\d+)"/.exec(attrs);
      const index = refMatch ? columnIndex(refMatch[1]) : nextIndex;

      cells[index] = cellValue(attrs, inner, shared);
      nextIndex = index + 1;
    }

    // ردیف‌های کاملاً خالی را رد کن
    const hasValue = cells.some(
      (v) => v !== undefined && v !== null && String(v).trim() !== ""
    );
    if (hasValue) grid.push(cells);
  }

  return grid;
}

/**
 * @param {Buffer} buffer محتوای فایل xlsx
 * @returns {{ headers: string[], rows: object[] }}
 */
export function readXlsx(buffer) {
  const entries = readCentralDirectory(buffer);

  const sharedEntry = entries.get("xl/sharedStrings.xml");
  const shared = parseSharedStrings(sharedEntry ? extractEntry(buffer, sharedEntry) : "");

  let sheetNames = [...entries.keys()].filter((n) =>
    /^xl\/worksheets\/sheet\d+\.xml$/.test(n)
  );
  if (sheetNames.length === 0) throw new Error("برگه‌ای در فایل اکسل پیدا نشد.");
  sheetNames = sheetNames.sort(
    (a, b) =>
      parseInt(a.replace(/\D/g, ""), 10) - parseInt(b.replace(/\D/g, ""), 10)
  );

  const sheetXml = extractEntry(buffer, entries.get(sheetNames[0]));
  const grid = parseSheet(sheetXml, shared);

  if (grid.length === 0) return { headers: [], rows: [] };

  const headers = (grid[0] || []).map((h) => String(h ?? "").trim());
  const rows = [];

  for (let i = 1; i < grid.length; i++) {
    const line = grid[i];
    const obj = {};
    let filled = false;

    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (!key) continue;
      const value = line[c];
      obj[key] = value === undefined ? "" : value;
      if (value !== undefined && String(value).trim() !== "") filled = true;
    }

    if (filled) rows.push(obj);
  }

  return { headers, rows };
}

export default readXlsx;
