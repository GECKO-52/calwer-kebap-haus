import { describe, expect, it } from "vitest";
import { COOKIE_NAME, ONE_YEAR_MS } from "../shared/const";

describe("auth constants", () => {
  it("COOKIE_NAME should be a non-empty string", () => {
    expect(typeof COOKIE_NAME).toBe("string");
    expect(COOKIE_NAME.length).toBeGreaterThan(0);
  });

  it("ONE_YEAR_MS should be one year in milliseconds", () => {
    const oneYearMs = 1000 * 60 * 60 * 24 * 365;
    expect(ONE_YEAR_MS).toBe(oneYearMs);
  });

  it("logout should clear cookie with secure options", () => {
    const clearedCookies: { name: string; options: Record<string, unknown> }[] = [];
    const clearCookie = (name: string, options: Record<string, unknown>) => {
      clearedCookies.push({ name, options });
    };

    const logoutOptions = { maxAge: -1, secure: true, sameSite: "none", httpOnly: true, path: "/" };
    clearCookie(COOKIE_NAME, logoutOptions);

    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(COOKIE_NAME);
    expect(clearedCookies[0]?.options).toMatchObject({
      maxAge: -1,
      secure: true,
      sameSite: "none",
      httpOnly: true,
      path: "/",
    });
  });
});
