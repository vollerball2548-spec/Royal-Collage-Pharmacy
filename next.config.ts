import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // output: "export", // Commented out for standard Vercel deployment
  allowedDevOrigins: ["wheat-concert-litmus.ngrok-free.dev", "127.0.0.1"],
  devIndicators: false,
  images: { qualities: [75, 90] }, // 90 ใช้กับแบนเนอร์ที่มีตัวหนังสือในภาพ
};

export default nextConfig;
