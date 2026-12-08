import { redirect } from "next/navigation";

// เจ้าหน้าที่วิทยาลัยรวมเข้า Institution Portal แล้ว — คงลิงก์เดิมไว้ให้ไปหน้าใหม่
export default function Page() {
  redirect("/institution/dashboard");
}
