import { expect, it, vi } from "vitest";

import StaffRequestsRoute from "@/app/staff/requests/page";
import MemberRequestsRoute from "./page";

const redirect = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ redirect }));

it.each([
  { role: "Student", route: MemberRequestsRoute, dashboard: "/member/dashboard" },
  { role: "Staff", route: StaffRequestsRoute, dashboard: "/staff/dashboard" },
])("redirects direct petition visits for $role to the corresponding dashboard", ({ route, dashboard }) => {
  redirect.mockClear();

  route();

  expect(redirect).toHaveBeenCalledExactlyOnceWith(dashboard);
});
