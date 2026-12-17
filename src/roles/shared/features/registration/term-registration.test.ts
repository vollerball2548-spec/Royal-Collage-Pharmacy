import { describe, expect, it } from "vitest";
import type { Application } from "@/domain/applications/model";
import { termRegistrationProgram } from "./term-registration";

const app = (patch: Partial<Application>) => ({ id: "A", applicantId: "u1", kind: "entrance_exam", offeringId: "board:วภท.", status: "enrolled", ...patch }) as Application;

describe("termRegistrationProgram", () => {
  it("allows only the applicant's enrolled 1-year/4-year program", () => {
    expect(termRegistrationProgram([app({})], "u1")?.id).toBe("A");
    expect(termRegistrationProgram([app({ offeringId: "advanced:วภท." })], "u1")).toBeDefined();
    expect(termRegistrationProgram([app({})], "u2")).toBeUndefined();
    expect(termRegistrationProgram([app({ status: "passed" })], "u1")).toBeUndefined();
    expect(termRegistrationProgram([app({ kind: "study", offeringId: "study:x" })], "u1")).toBeUndefined();
  });
});
