import { describe, expect, it } from "vitest";
import { resolveRoleForEmail } from "@/lib/auth";

describe("resolveRoleForEmail", () => {
  it("grants admin to an allow-listed email", () => {
    expect(resolveRoleForEmail("owner@kitchenplayer.co.za", "owner@kitchenplayer.co.za")).toBe("admin");
  });

  it("matches case-insensitively and trims whitespace", () => {
    expect(resolveRoleForEmail("Owner@KitchenPlayer.co.za", " owner@kitchenplayer.co.za , staff@kitchenplayer.co.za")).toBe(
      "admin"
    );
  });

  it("defaults everyone else to client", () => {
    expect(resolveRoleForEmail("guest@example.com", "owner@kitchenplayer.co.za")).toBe("client");
  });

  it("defaults to client when no allowlist is configured", () => {
    expect(resolveRoleForEmail("guest@example.com", undefined)).toBe("client");
  });
});
