import { describe, expect, it } from "vitest";

import { cardErrors, DEMO_DECLINED_CARD, DEMO_TEST_CARD, demoQrCells, formatCardNumber, formatExpiry, isDeclinedTestCard, passesLuhn } from "./demo";

const now = new Date("2026-12-01T00:00:00.000Z");
const valid = { number: DEMO_TEST_CARD, name: "SOMCHAI JAIDEE", expiry: "12/28", cvv: "123" };

describe("demo payment helpers", () => {
  it("formats card number and expiry while typing", () => {
    expect(formatCardNumber("4242424242424242999")).toBe("4242 4242 4242 4242");
    expect(formatExpiry("1228")).toBe("12/28");
    expect(formatExpiry("1")).toBe("1");
  });

  it("validates cards with Luhn, expiry and CVV", () => {
    expect(passesLuhn(DEMO_TEST_CARD)).toBe(true);
    expect(passesLuhn("4242 4242 4242 4241")).toBe(false);
    expect(cardErrors(valid, now)).toEqual({});
    expect(cardErrors({ ...valid, number: "1234 5678 9012 3456" }, now).number).toBeDefined();
    expect(cardErrors({ ...valid, expiry: "11/26" }, now).expiry).toBe("บัตรหมดอายุแล้ว");
    expect(cardErrors({ ...valid, expiry: "12/26" }, now)).toEqual({});
    expect(cardErrors({ ...valid, expiry: "13/30" }, now).expiry).toBeDefined();
    expect(cardErrors({ ...valid, cvv: "12", name: " " }, now)).toMatchObject({ cvv: expect.any(String), name: expect.any(String) });
    expect(isDeclinedTestCard(DEMO_DECLINED_CARD)).toBe(true);
    expect(isDeclinedTestCard(DEMO_TEST_CARD)).toBe(false);
  });

  it("draws a stable 21×21 demo QR with three finder squares", () => {
    const cells = demoQrCells("APP-1-APPLICATION_FEE");
    expect(cells).toHaveLength(21);
    expect(cells.every((row) => row.length === 21)).toBe(true);
    expect(demoQrCells("APP-1-APPLICATION_FEE")).toEqual(cells);
    for (const [r, c] of [[0, 0], [0, 14], [14, 0]]) expect(cells[r][c] && cells[r + 3][c + 3] && !cells[r + 1][c + 1]).toBe(true);
  });
});
