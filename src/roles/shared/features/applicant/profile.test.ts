import { describe, expect, it } from "vitest";

import { createDraftApplication } from "@/domain/applications/catalog";
import { programOfferings } from "@/roles/shared/features/admissions/program-offerings";

import { currentApplicantProfile, emptyAddress, parseThaiAddress } from "./profile";

describe("contact address from the profile", () => {
  it("splits a one-line Thai address into form fields", () => {
    expect(parseThaiAddress("123 ถ.สุขุมวิท แขวงคลองเตย เขตคลองเตย กรุงเทพมหานคร 10110")).toEqual({
      ...emptyAddress(), houseNo: "123", road: "สุขุมวิท", subdistrict: "คลองเตย", district: "คลองเตย", province: "กรุงเทพมหานคร", postalCode: "10110",
    });
    expect(parseThaiAddress("เลขที่ 88/19 หมู่ 4 ถนนติวานนท์ ตำบลตลาดขวัญ อำเภอเมือง จังหวัดนนทบุรี 11000")).toMatchObject({
      moo: "", road: "ติวานนท์", subdistrict: "ตลาดขวัญ", district: "เมือง", province: "นนทบุรี", postalCode: "11000",
    });
    expect(parseThaiAddress(undefined)).toEqual(emptyAddress());
  });

  it("pre-fills the approval-exam current address from the profile, still editable", () => {
    const profile = currentApplicantProfile();
    expect(profile.person.contactAddress).toMatchObject({ houseNo: "123", province: "กรุงเทพมหานคร", postalCode: "10110" });
    const offering = programOfferings.find((item) => item.id === "approval:วภท.")!;
    const actor = { userId: "u", userName: "u", role: "student" as const, organisationId: "o" };
    const draft = createDraftApplication({ id: "A", kind: "approval_exam", offering, profile, actor, at: "2026-12-01T00:00:00.000Z" });
    expect(draft.answers).toMatchObject({ workplaceSoi: "สุขุมวิท 1", workplaceFax: "02-123-4568", workplaceHouseNo: "123", workplaceSubdistrict: "คลองเตย", workplacePostalCode: "10110", contactHouseNo: "123", contactRoad: "สุขุมวิท", contactSubdistrict: "คลองเตย", contactDistrict: "คลองเตย", contactProvince: "กรุงเทพมหานคร", contactPostalCode: "10110" });
  });
});
