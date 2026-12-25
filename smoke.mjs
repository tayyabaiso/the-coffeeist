import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const password = randomUUID(),
  baseURL = "http://127.0.0.1:3218";
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-p", "3218", "-H", "127.0.0.1"],
  {
    windowsHide: true,
    stdio: "inherit",
    env: {
      ...process.env,
      ADMIN_PASSWORD: password,
      CAFE_DATA: mkdtempSync(join(tmpdir(), "coffee-")),
    },
  },
);
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(baseURL)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  const errors = [];
  async function page(width) {
    const p = await browser.newPage({
      baseURL,
      viewport: { width, height: 850 },
    });
    p.setDefaultTimeout(9500);
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e);
    });
    p.on("dialog", (d) => d.accept());
    p.on("request", (r) => {
      if (r.url().startsWith("http") && !r.url().startsWith(baseURL))
        errors.push(r.url());
    });
    p.on("response", (r) => {
      if (r.status() >= 400) console.log(r.status(), r.url());
    });
    return p;
  }
  const p = await page(390),
    a = await page(1400);
  const click = (p, name) =>
    p.getByRole("button", { name, exact: true }).click();
  const fill = (p, n, v) => p.locator('[name="' + n + '"]').fill(v);
  const see = (p, t) => p.getByText(t, { exact: true }).first().waitFor();
  await p.goto("/");
  await p.waitForTimeout(750);
  await p.screenshot({ path: "test-results/home.png" });
  await click(p, "Favorite Classic Espresso");
  await click(p, "Favorites");
  assert.equal(await p.locator(".menu-card").count(), 1);
  await click(p, "View Classic Espresso");
  await p.getByText(/Double Shot/).click();
  await p.getByRole("button", { name: /Add to cart/ }).click();
  await p.getByText("Checkout", { exact: true }).click();
  await fill(p, "email", "test@example.org");
  await fill(p, "password", password);
  await click(p, "Continue to order details");
  await fill(p, "name", "Test Guest");
  await fill(p, "phone", "5035550162");
  await click(p, "Delivery");
  await fill(p, "street", "127 Sample Street");
  await fill(p, "apt", "Apt 4B");
  await fill(p, "city", "Portland");
  await fill(p, "landmark", "Near Central Park");
  await click(p, "Place order · $7.85");
  await see(p, "Thanks! Order #1 is confirmed.");
  console.log("Account checkout passed");
  assert.equal((await (await a.request.get("/api")).json()).orders.length, 0);
  assert.equal(
    (await (await a.request.get("/api?admin=1")).json()).staff,
    false,
  );
  const post = (page, data, admin = false) =>
    page.request.post(admin ? "/api?admin=1" : "/api", {
      headers: { "X-Cafe": "1", "Content-Type": "application/json" },
      data,
    });
  const command = { action: "status", id: 1, value: "Cancelled" };
  assert.equal((await post(a, command, true)).status(), 403);
  assert.equal((await post(a, command)).status(), 400);
  assert.equal(
    (await post(p, { action: "payment", id: 1, value: "Paid" })).status(),
    400,
  );
  assert.equal(
    (
      await post(p, {
        action: "order",
        mode: "Pickup",
        cart: [{ id: "1-0", qty: 1 }],
        total: 1,
        request: randomUUID(),
        name: "Test Guest",
        phone: "5035550162",
        notes: "",
      })
    ).status(),
    400,
  );
  console.log("Access and pricing checks passed");
  await a.goto("/dashboard");
  await fill(a, "password", password);
  await click(a, "Sign in");
  await click(a, "Preparing");
  await a.screenshot({ path: "test-results/admin.png" });
  await fill(a, "message", "Packed fresh");
  await click(a, "Send");
  await p
    .locator(".history")
    .getByText(/Packed fresh/)
    .waitFor();
  await p.screenshot({ path: "test-results/tracking.png" });
  await click(a, "Out for delivery");
  await click(a, "Record cash received");
  await click(a, "Complete order");
  await p.locator(".pill").getByText("Completed").waitFor();
  console.log("Live tracking passed");
  await click(p, "Sign out");
  await fill(p, "email", "test@example.org");
  await fill(p, "password", password);
  await click(p, "Sign in");
  await click(p, "Order again");
  await fill(p, "phone", "5035550162");
  await click(p, "Place order · $4.86");
  await click(p, "Cancel order");
  await p.locator(".pill").getByText("Cancelled").waitFor();
  await click(a, "Payments");
  await see(a, "Paid · View order");
  await click(a, "Users");
  await a.getByText(/test@example.org/).waitFor();
  console.log("Account, reorder, pickup, cancellation passed");
  await click(a, "Reports");
  await see(a, "Classic Espresso");
  const download = a.waitForEvent("download");
  await click(a, "Export orders CSV");
  assert.equal((await download).suggestedFilename(), "coffeeist-orders.csv");
  await click(a, "Settings");
  await fill(a, "banner", "Seasonal specials");
  await a.locator("[name=paused]").check();
  await click(a, "Save settings");
  await see(a, "Changes saved");
  await click(a, "Menu");
  await a.locator("[name=price]").first().fill("4.00");
  await a.locator("[name=sold]").first().check();
  await a.getByRole("button", { name: "Save", exact: true }).first().click();
  await a.waitForResponse(
    (r) => r.url().includes("/api?admin") && r.request().method() === "GET",
  );
  await a.goto("/");
  await see(a, "Sold out");
  await see(a, "Ordering is paused. Seasonal specials");
  console.log("Menu controls and announcements passed");
  await a.waitForTimeout(600);
  await a.screenshot({ path: "test-results/desktop.png" });
  assert.deepEqual(errors, []);
  console.log("No remote requests or page errors");
} finally {
  await browser?.close();
  server.kill();
}
