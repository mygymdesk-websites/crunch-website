import { describe, expect, it } from "vitest";

import { formatPhone } from "../format";

describe("formatPhone", () => {
  it("formats mobiles 5 + 5", () => {
    expect(formatPhone("+917582850085")).toBe("+91 75828 50085");
    expect(formatPhone("09811024680")).toBe("+91 98110 24680");
  });

  it("splits landlines at the STD code (client fix list)", () => {
    expect(formatPhone("+911244115298")).toBe("+91 124 411 5298");
    expect(formatPhone("+911141234567")).toBe("+91 11 4123 4567");
  });

  it("leaves unrecognisable input alone", () => {
    expect(formatPhone("1800-FIT")).toBe("1800-FIT");
    expect(formatPhone(null)).toBe("");
  });
});
