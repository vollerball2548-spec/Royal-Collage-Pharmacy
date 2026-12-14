import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { defaultMemberNotifications, useMemberNotifications } from "./member-notifications";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

it("hides saved petition notifications and preserves other saved notifications", () => {
  const payment = { ...defaultMemberNotifications[0], isRead: true };
  window.localStorage.setItem("member_notifications_v1", JSON.stringify([
    payment,
    { ...payment, id: "legacy-petition", destination: "/member/requests" },
    { ...payment, id: "legacy-petition-detail", destination: "/member/requests/REQ-001" },
  ]));

  const { result } = renderHook(useMemberNotifications);

  expect(result.current.notifications).toEqual([payment]);
});
