import { describe, expect, it } from "vitest";

import { isValidEmail, normalizeEmail } from "@/lib/validation";

describe("email validation", () => {
  it("accepts non-Gmail academic addresses", () => {
    expect(isValidEmail("23z215@psgtech.ac.in")).toBe(true);
  });

  it("normalizes the address before sending it to the API", () => {
    expect(normalizeEmail(" 23Z215@PSGTECH.AC.IN ")).toBe("23z215@psgtech.ac.in");
  });

  it("rejects malformed addresses", () => {
    expect(isValidEmail("invalid-email")).toBe(false);
  });
});
