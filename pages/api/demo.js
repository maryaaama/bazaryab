// pages/api/demo.js
// GET → آیا سایت در حالت دمو است؟ (برای نمایش اطلاعات ورود دمو در صفحهٔ ورود)

import { DEMO_PASSWORD, DEMO_USERNAME, isDemo } from "@/lib/demo";

export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  const demo = isDemo();
  return res.status(200).json(
    demo ? { demo, username: DEMO_USERNAME, password: DEMO_PASSWORD } : { demo }
  );
}
