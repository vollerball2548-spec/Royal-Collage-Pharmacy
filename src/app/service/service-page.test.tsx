import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { ServicePage } from "@/roles/shared/features/landing/papc/ServicePage";

afterEach(cleanup);

it("opens public services directly and sends signed-out visitors to login for member services", () => {
  window.localStorage.clear();
  render(<ServicePage />);

  expect(screen.getByRole("link", { name: /กฎหมายที่เกี่ยวข้อง/ }).getAttribute("href")).toBe("/laws");
  expect(screen.getByRole("link", { name: /ลงทะเบียนเรียน/ }).getAttribute("href")).toBe("/login?next=%2Fmember%2Fregistration%2Fcourses");
});
