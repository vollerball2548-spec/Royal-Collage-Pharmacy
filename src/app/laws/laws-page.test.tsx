import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { LAW_CATEGORIES } from "@/roles/shared/features/landing/papc/data/laws";
import { LawsPage } from "@/roles/shared/features/landing/papc/LawsPage";

afterEach(cleanup);

it("searches laws by keyword and clears the search when a category is picked", () => {
  render(<LawsPage />);
  const [first, second] = LAW_CATEGORIES;
  expect(screen.getAllByRole("link")).toHaveLength(first!.items.length);

  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "ไม่มีคำนี้" } });
  fireEvent.click(screen.getByRole("button", { name: "ค้นหา" }));
  expect(screen.getByText("ไม่พบกฎหมายที่ค้นหา")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: second!.name }));
  expect(screen.getAllByRole("link")).toHaveLength(second!.items.length);
  expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("");

  const year = String(second!.items[0]!.year);
  fireEvent.change(screen.getByRole("combobox", { name: "ปีที่ประกาศ" }), { target: { value: year } });
  fireEvent.click(screen.getByRole("button", { name: "ค้นหา" }));
  expect(screen.getAllByRole("link")).toHaveLength(second!.items.filter((item) => String(item.year) === year).length);
});
