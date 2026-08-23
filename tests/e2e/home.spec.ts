import { expect, test } from "@playwright/test";

test("home page links to booking and gallery", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "The Kitchen Player" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start a booking" })).toHaveAttribute("href", "/book");
  await expect(page.getByRole("link", { name: "View gallery" })).toHaveAttribute("href", "/gallery");
});

test("nav shows login when signed out", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("link", { name: "Login" })).toHaveAttribute("href", "/login");
  await expect(page.getByRole("link", { name: "Admin" })).toHaveCount(0);
});

// Supabase isn't configured in this test environment, so /book runs in its
// documented demo-mode fallback (form visible without login) instead of the
// login-gated production path. Exercising the gated path needs a configured
// Supabase test project.
test("booking form is reachable in demo mode", async ({ page }) => {
  await page.goto("/book");

  await expect(page.getByRole("heading", { name: "Plan your event." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Create booking request" })).toBeVisible();
});

test("login and register pages render their forms", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Login" })).toBeVisible();

  await page.goto("/register");
  await expect(page.getByRole("heading", { name: "Create profile" })).toBeVisible();
});
