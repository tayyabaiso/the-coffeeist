"use client";
import { useState } from "react";
import { Lines } from "./shop";
import { money, stages } from "../lib/pricing";
export const when = (t) =>
  new Date(t).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export function Auth({ s, admin = false }) {
  const [create, set] = useState(false);
  return (
    <form
      className="panel narrow"
      onSubmit={(e) => {
        e.preventDefault();
        s.post(
          admin ? "admin" : create ? "register" : "login",
          Object.fromEntries(new FormData(e.target)),
        );
      }}
    >
      <h2>{admin ? "Staff sign in" : create ? "Create account" : "Sign in"}</h2>
      {!admin && (
        <>
          <p>
            Guest tracking stays in this browser for 30 days. Sign in or
            register to link these orders to your account.
          </p>
          {create && (
            <label>
              Name
              <input name="name" required minLength={2} maxLength={80} />
            </label>
          )}
          <label>
            Email
            <input type="email" required name="email" autoComplete="username" />
          </label>
        </>
      )}
      <label>
        Password
        <input
          type="password"
          required
          minLength={admin ? 1 : 8}
          maxLength={128}
          name="password"
          autoComplete={create ? "new-password" : "current-password"}
        />
      </label>
      <div className="tools">
        <button disabled={s.busy} className="primary">
          {create ? "Register" : "Sign in"}
        </button>
        {!admin && (
          <button type="button" className="plain" onClick={() => set(!create)}>
            {create ? "Sign in instead" : "Create account"}
          </button>
        )}
      </div>
    </form>
  );
}
export function Order({ o, s }) {
  const { id, status, payment, mode } = o,
    steps = stages(mode),
    index = steps.indexOf(status),
    next = index >= 0 && steps[index + 1],
    active = index >= 0 && !!next;
  function action(type, value, label, ask = false) {
    return (
      <button
        className={
          type === "status" && value !== "Cancelled" ? "primary" : "secondary"
        }
        disabled={s.busy}
        onClick={() => {
          if (!ask || confirm(label + " for order #" + id + "?"))
            s.post(type, { id, value });
        }}
      >
        {label}
      </button>
    );
  }
  return (
    <article className="panel order">
      <h2 className="print-only">The Coffeeist</h2>
      <div className="between">
        <h2>
          #{id} · {mode}
        </h2>
        <span className="pill">{status}</span>
      </div>
      <div className="between">
        <small>{when(o.created)}</small>
        <button
          className="plain"
          onClick={(e) => {
            const ticket = e.currentTarget.closest("article");
            ticket.classList.add("printing");
            window.print();
            ticket.classList.remove("printing");
          }}
        >
          <i className="fa-solid fa-print" />{" "}
          {s.staff ? "Print ticket" : "Print order"}
        </button>
      </div>
      {index >= 0 && (
        <div className="timeline">
          {steps.map((step, i) => (
            <div key={step} className={index >= i ? "done" : ""}>
              {step}
            </div>
          ))}
        </div>
      )}
      {s.staff && (
        <>
          <b>
            {o.name} · <a href={"tel:" + o.phone}>{o.phone}</a>
          </b>{" "}
          · User #{o.owner}
          {o.email && <small>{o.email}</small>}
        </>
      )}
      {o.address && <p>{o.address}</p>}
      {o.notes && <p>Notes · {o.notes}</p>}
      <Lines items={o.items} />
      <div className="between py-2">
        <strong>{money(o.total)} · Cash</strong>
        <b>{payment}</b>
      </div>
      <small>
        Includes {money(o.tax)} tax and {money(o.fee)} fee
      </small>
      <div className="history">
        {o.events
          .slice()
          .reverse()
          .map((e) => (
            <div key={e.id}>
              <small>{when(e.created)}</small> {e.message}
            </div>
          ))}
      </div>
      <div className="tools">
        {s.staff ? (
          <>
            {active &&
              (next !== "Completed" || payment === "Paid") &&
              action(
                "status",
                next,
                next === "Completed" ? "Complete order" : next,
              )}
            {index >= 0 &&
              payment === "Unpaid" &&
              action("payment", "Paid", "Record cash received", true)}
            {payment === "Paid" &&
              action(
                "payment",
                "Refunded",
                active ? "Record cash refund and cancel" : "Record cash refund",
                true,
              )}
          </>
        ) : (
          <button
            className="secondary"
            onClick={() => {
              if (
                !s.count ||
                confirm("Replace your current cart with these items?")
              ) {
                s.save(o.items);
                location.assign("/checkout");
              }
            }}
          >
            Order again
          </button>
        )}
        {active &&
          payment === "Unpaid" &&
          (index === 0 || (s.staff && index === 1)) &&
          action("status", "Cancelled", "Cancel order", true)}
      </div>
      {s.staff && active && (
        <form
          className="message"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = e.target;
            if (await s.post("message", { id, message: f.message.value }))
              f.reset();
          }}
        >
          <input
            name="message"
            aria-label="Customer update"
            required
            maxLength={240}
            placeholder="Send an order update…"
          />
          <button disabled={s.busy} className="secondary">
            Send
          </button>
        </form>
      )}
    </article>
  );
}
