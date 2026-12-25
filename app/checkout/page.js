"use client";
import { useState, useRef } from "react";
import { Frame, Lines, useShop } from "../shop";
import { money, price } from "../../lib/pricing";
export default function Checkout() {
  const s = useShop(),
    [mode, setMode] = useState("Pickup"),
    pending = useRef(false);
  const bill = price(s.cart, mode, s.stock);
  const saved = s.orders.find((o) => o.street || o.city || o.address) || {};
  async function authenticate(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));
    await s.post("auth", values);
  }
  async function submit(e) {
    e.preventDefault();
    if (pending.current) return;
    pending.current = true;
    try {
      const values = Object.fromEntries(new FormData(e.target));
      const fingerprint = JSON.stringify({
        ...values,
        mode,
        cart: s.cart,
        total: bill.total,
      });
      let request = sessionStorage.getItem("request");
      if (!request || sessionStorage.getItem("checkout") !== fingerprint) {
        request = Array.from(crypto.getRandomValues(new Uint32Array(6))).join(
          "-",
        );
        sessionStorage.setItem("request", request);
        sessionStorage.setItem("checkout", fingerprint);
      }
      const result = await s.post("order", {
        ...values,
        mode,
        cart: s.cart,
        total: bill.total,
        request,
      });
      if (result) {
        sessionStorage.removeItem("checkout");
        sessionStorage.removeItem("request");
        s.save([]);
        location.assign("/orders?placed=" + result.id);
      }
    } finally {
      pending.current = false;
    }
  }
  return (
    <Frame title="Checkout" shop={s}>
      {!s.ready ? (
        "Loading…"
      ) : !s.count ? (
        <div className="panel">
          Your cart is empty. <a href="/#menu">Explore the menu</a>
        </div>
      ) : (
        <div className="columns">
          <section className="panel">
            <div className="between">
              <h2>Your order</h2>
              <a href="/#menu">Add items</a>
            </div>
            <Lines items={bill.items} shop={s} />
            <div className="summary">
              {[
                ["Subtotal", bill.subtotal],
                ["Tax (8%)", bill.tax],
                [mode, bill.fee],
                ["Total", bill.total],
              ].map(([k, v]) => (
                <div key={k} className="between">
                  <span>{k}</span>
                  <b>{money(v)}</b>
                </div>
              ))}
            </div>
          </section>
          {!s.user?.email ? (
            <form key="auth-form" className="panel" onSubmit={authenticate}>
              <h2>Sign in or create account</h2>
              <p>
                Enter your email and password to continue. Existing accounts
                sign in automatically; new emails create an account right away.
              </p>
              <label>
                Email
                <input
                  required
                  type="email"
                  name="email"
                  maxLength={180}
                  autoComplete="username"
                  placeholder="you@example.com"
                />
              </label>
              <label>
                Password
                <input
                  required
                  type="password"
                  name="password"
                  minLength={8}
                  maxLength={128}
                  autoComplete="current-password"
                  placeholder="Minimum 8 characters"
                />
              </label>
              <button disabled={s.busy} className="primary">
                {s.busy ? "Checking…" : "Continue to order details"}
              </button>
            </form>
          ) : (
            <form key="order-form" className="panel" onSubmit={submit}>
              <div className="between mb-2">
                <h2>Order details</h2>
                <button
                  type="button"
                  className="plain"
                  disabled={s.busy}
                  onClick={() => s.post("logout")}
                >
                  Switch account
                </button>
              </div>
              <div className="tabs">
                {["Pickup", "Delivery"].map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={m === mode}
                    onClick={() => setMode(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <p>
                {mode === "Pickup"
                  ? "127 Roast Avenue, Suite 4 · Portland"
                  : "City-to-city delivery · 30–45 min estimated"}
              </p>
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  value={s.user.email}
                  readOnly
                  aria-readonly="true"
                />
              </label>
              <label>
                Full name
                <input
                  required
                  name="name"
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  defaultValue={s.user?.name || ""}
                />
              </label>
              <label>
                Phone
                <input
                  required
                  type="tel"
                  name="phone"
                  defaultValue={s.orders[0]?.phone || ""}
                  autoComplete="tel"
                  minLength={7}
                  maxLength={25}
                />
              </label>
              {mode === "Delivery" && (
                <fieldset className="address-group">
                  <legend>Delivery address</legend>
                  <label>
                    Street address
                    <input
                      required
                      name="street"
                      minLength={3}
                      maxLength={120}
                      defaultValue={saved.street || saved.address || ""}
                      autoComplete="address-line1"
                      placeholder="127 Roast Avenue"
                    />
                  </label>
                  <div className="field-row">
                    <label>
                      Apt / suite (optional)
                      <input
                        name="apt"
                        maxLength={60}
                        defaultValue={saved.apt || ""}
                        autoComplete="address-line2"
                        placeholder="Apt 4B, Floor 2"
                      />
                    </label>
                    <label>
                      City
                      <input
                        required
                        name="city"
                        minLength={2}
                        maxLength={80}
                        defaultValue={saved.city || ""}
                        autoComplete="address-level2"
                        placeholder="Portland"
                      />
                    </label>
                  </div>
                  <label>
                    Neighborhood / landmark (optional)
                    <input
                      name="landmark"
                      maxLength={100}
                      defaultValue={saved.landmark || ""}
                      placeholder="Near Central Station, blue gate…"
                    />
                  </label>
                </fieldset>
              )}
              <label>
                Order notes (optional)
                <textarea
                  name="notes"
                  maxLength={300}
                  placeholder="Milk preference, gate code, drop-off instructions…"
                />
              </label>
              <p>
                <i className="fa-solid fa-money-bill-wave" /> Pay in cash at{" "}
                {mode.toLowerCase()}
              </p>
              {bill.items.some((i) => i.sold) ? (
                <p role="alert">Remove sold-out items to continue.</p>
              ) : (
                <button disabled={s.busy || !!s.paused} className="primary">
                  {s.busy ? "Submitting…" : "Place order · " + money(bill.total)}
                </button>
              )}
            </form>
          )}
        </div>
      )}
    </Frame>
  );
}
