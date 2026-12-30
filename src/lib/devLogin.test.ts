import { describe, expect, it } from "vitest";
import { devLoginAllowed, isLocalUrl, testStudent } from "./devLogin";

describe("the test sign-in", () => {
  it("is there in development against a Supabase on this computer", () => {
    expect(devLoginAllowed({ nodeEnv: "development", supabaseUrl: "http://127.0.0.1:54321" })).toBe(true);
    expect(devLoginAllowed({ nodeEnv: "development", supabaseUrl: "http://localhost:54321" })).toBe(true);
    expect(devLoginAllowed({ nodeEnv: "development", supabaseUrl: "http://[::1]:54321" })).toBe(true);
  });

  it("is not there in a production build, even against a local Supabase", () => {
    expect(devLoginAllowed({ nodeEnv: "production", supabaseUrl: "http://127.0.0.1:54321" })).toBe(false);
    expect(devLoginAllowed({ nodeEnv: "test", supabaseUrl: "http://127.0.0.1:54321" })).toBe(false);
    expect(devLoginAllowed({ nodeEnv: undefined, supabaseUrl: "http://127.0.0.1:54321" })).toBe(false);
  });

  it("is not there against the live Supabase, or one only named like a local one", () => {
    expect(devLoginAllowed({ nodeEnv: "development", supabaseUrl: "https://abcd.supabase.co" })).toBe(false);
    expect(devLoginAllowed({ nodeEnv: "development", supabaseUrl: "http://localhost.example.com" })).toBe(false);
    expect(devLoginAllowed({ nodeEnv: "development", supabaseUrl: "http://127.0.0.1.example.com" })).toBe(false);
    expect(devLoginAllowed({ nodeEnv: "development", supabaseUrl: "http://example.com/?127.0.0.1" })).toBe(false);
    expect(devLoginAllowed({ nodeEnv: "development", supabaseUrl: undefined })).toBe(false);
    expect(devLoginAllowed({ nodeEnv: "development", supabaseUrl: "not a url" })).toBe(false);
  });

  it("knows only the made-up Students", () => {
    expect(testStudent("ana")).toBe("ana");
    expect(testStudent("admin")).toBeNull();
    expect(testStudent("toString")).toBeNull();
    expect(testStudent(null)).toBeNull();
    expect(isLocalUrl("postgresql://postgres:postgres@127.0.0.1:54322/postgres")).toBe(true);
  });
});
