import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import { configDefaults, defineConfig } from "vitest/config";

// Node 22.4+ มี Web Storage ของ Node เอง (Node 25+ เปิดเป็นค่าเริ่มต้น) ซึ่งทับ localStorage ของ jsdom
// จึงปิดใน worker ของเทสต์ — ตรวจก่อนว่า Node รุ่นนี้รู้จัก flag เพื่อไม่ให้รุ่นเก่าล้ม
const NO_NODE_WEBSTORAGE = "--no-experimental-webstorage";
const execArgv = process.allowedNodeEnvironmentFlags.has(NO_NODE_WEBSTORAGE) ? [NO_NODE_WEBSTORAGE] : [];

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "jsdom",
    execArgv,
    // .role-demo = สำเนา build ตัวอย่างหลายพอร์ต ไม่ใช่ source
    exclude: [...configDefaults.exclude, "**/.worktrees/**", "**/.role-demo/**"],
  },
});
