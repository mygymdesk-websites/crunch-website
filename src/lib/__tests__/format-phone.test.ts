import { describe, expect, it } from "vitest";

import { formatPhone } from "../format";

describe("formatPhone", () => {
  it("formats mobiles 5 + 5", () => {
    expect(formatPhone("+919876543210")).toBe("+91 98765 43210");
    expect(formatPhone("09123456780")).toBe("+91 91234 56780");
  });

  it("splits landlines at the STD code (client fix list)", () => {
    expect(formatPhone("+911725550123")).toBe("+91 172 555 0123");
    expect(formatPhone("+911141234567")).toBe("+91 11 4123 4567");
  });

  it("leaves unrecognisable input alone", () => {
    expect(formatPhone("1800-FIT")).toBe("1800-FIT");
    expect(formatPhone(null)).toBe("");
  });
});
