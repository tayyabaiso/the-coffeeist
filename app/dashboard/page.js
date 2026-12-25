"use client";
import Reports from "./reports";
import { useState } from "react";
import { Frame, useShop } from "../shop";
import { Order, Auth, when } from "../tracking";
import { products } from "../../lib/menu";
import { money } from "../../lib/pricing";
const sum = (orders) => money(orders.reduce((n, o) => n + o.total, 0));
export default function Dashboard() {
  const s = useShop(true);
  return (
    <Frame shop={s} admin title="Dashboard">
      {!s.ready ? (
        "Loading…"
      ) : s.staff ? (
        <Workspace s={s} />
      ) : (
        <Auth admin s={s} />
      )}
    </Frame>
  );
}
function Workspace({ s }) {
  const [tab, T] = useState("Orders"),
    [q, Q] = useState(""),
    [filter, F] = useState("All");
  const active = (o) => !["Completed", "Cancelled"].includes(o.status);
  const matches = (x) =>
    String(x).toLowerCase().includes(q.trimStart().toLowerCase());
  const orders = s.orders.filter(
    (o) =>
      matches(
        [
          o.name,
          o.email,
          o.phone,
          o.address,
          "#" + o.id,
          "User #" + o.owner,
          o.items.map((i) => i.name),
        ].join(" "),
      ) &&
      (filter === "All" ||
        (filter === "Active" && active(o)) ||
        [o.status, o.payment].includes(filter)),
  );
  const paid = s.orders.filter((o) => o.payment === "Paid");
  function open(t) {
    T(t);
    Q("");
    F("All");
  }
  async function save(a, b) {
    if (await s.post(a, b)) s.notify("Changes saved");
  }
  return (
    <>
      <div className="metrics">
        {[
          ["Active orders", s.orders.filter(active).length],
          ["Cash collected", sum(paid)],
          [
            "Awaiting payment",
            sum(s.orders.filter((o) => active(o) && o.payment === "Unpaid")),
          ],
          ["Customers", s.users.length],
        ].map(([name, value]) => (
          <div key={name}>
            <small>{name}</small>
            <h2>{value}</h2>
          </div>
        ))}
      </div>
      <div className="tabs">
        {["Orders", "Users", "Payments", "Menu", "Reports", "Settings"].map(
          (t) => (
            <button key={t} aria-pressed={t === tab} onClick={() => open(t)}>
              {t}
            </button>
          ),
        )}
      </div>
      {tab === "Reports" && <Reports orders={s.orders} />}
      {!["Reports", "Settings"].includes(tab) && (
        <div className="message mb-4">
          <input
            type="search"
            aria-label="Search"
            placeholder={"Search " + tab.toLowerCase() + "…"}
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          {["Orders", "Payments"].includes(tab) && (
            <select
              aria-label="Filter"
              value={filter}
              onChange={(e) => F(e.target.value)}
            >
              {(tab === "Orders"
                ? [
                    "All",
                    "Active",
                    "Received",
                    "Preparing",
                    "Ready for pickup",
                    "Out for delivery",
                    "Completed",
                    "Cancelled",
                  ]
                : ["All", "Unpaid", "Paid", "Refunded"]
              ).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          )}
        </div>
      )}
      {tab === "Orders" && (
        <>
          <div className="between mb-3">
            <span>{orders.length} orders · Refreshes every 4 seconds</span>
            {s.unread && (
              <button className="plain" onClick={s.mark}>
                Mark updates read
              </button>
            )}
          </div>
          {!orders.length && (
            <div className="panel">
              <h2>
                {s.orders.length ? "No matching orders" : "Ready for orders"}
              </h2>
              {s.orders.length
                ? "Try another search or filter."
                : "New orders will appear here automatically."}
            </div>
          )}
          <div className="cards">
            {orders.map((o) => (
              <Order o={o} key={o.id} s={s} />
            ))}
          </div>
        </>
      )}
      {tab === "Users" && (
        <div className="panel">
          {s.users
            .filter((u) => matches([u.name, u.email, "#" + u.id].join(" ")))
            .map((u) => {
              const list = s.orders.filter((o) => o.owner === u.id);
              return (
                <div className="between record" key={u.id}>
                  <div>
                    <b>
                      #{u.id} · {u.name}
                    </b>
                    <small>
                      {u.email || "Guest"} · {when(u.created)}
                    </small>
                  </div>
                  <button
                    className="secondary"
                    onClick={() => {
                      open("Orders");
                      Q("User #" + u.id + " ");
                    }}
                  >
                    {list.length} orders ·{" "}
                    {sum(list.filter((o) => o.payment === "Paid"))}
                  </button>
                </div>
              );
            })}
          {!s.users.length && "No customers yet."}
        </div>
      )}
      {tab === "Payments" && (
        <section className="panel">
          <h2>Cash ledger</h2>
          <p>
            Record cash after collection. Refunds must be handed back in person.
          </p>
          {orders.map((o) => (
            <div className="between record" key={o.id}>
              <div>
                <b>
                  #{o.id} · {o.name} · {money(o.total)}
                </b>
                <small>
                  {o.status} ·{" "}
                  {when(
                    o.events.findLast((e) => e.message.startsWith("Payment ·"))
                      ?.created || o.created,
                  )}
                </small>
              </div>
              <button
                className="secondary"
                onClick={() => {
                  open("Orders");
                  Q("#" + o.id + " User");
                }}
              >
                {o.payment} · View order
              </button>
            </div>
          ))}
          {!orders.length && "No matching payments."}
        </section>
      )}
      {tab === "Menu" && (
        <section className="panel">
          <p>Changing a base price shifts all sizes by the same amount.</p>
          {products
            .filter((x) => matches(x.name))
            .map((x) => {
              const st = s.stock.find((v) => v.id === x.id);
              return (
                <form
                  className="line stock"
                  key={x.id + JSON.stringify(st)}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = e.target.elements;
                    save("stock", {
                      id: x.id,
                      cents: Math.round(f.price.value * 100),
                      sold: f.sold.checked,
                    });
                  }}
                >
                  <img alt="" src={x.img} />
                  <b className="grow">{x.name}</b>
                  <label>
                    Base price ($)
                    <input
                      type="number"
                      name="price"
                      min=".01"
                      max="1000"
                      step=".01"
                      required
                      defaultValue={(
                        x.sizes[0].price +
                        (st?.delta || 0) / 100
                      ).toFixed(2)}
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      name="sold"
                      defaultChecked={!!st?.sold}
                    />{" "}
                    Sold out
                  </label>
                  <button className="secondary" disabled={s.busy}>
                    Save
                  </button>
                </form>
              );
            })}
        </section>
      )}
      {tab === "Settings" && (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            const f = e.target.elements;
            save("settings", {
              paused: f.paused.checked,
              banner: f.banner.value,
            });
          }}
        >
          <h2>Store settings</h2>
          <label>
            Announcement on menu and checkout
            <input name="banner" maxLength={160} defaultValue={s.banner} />
          </label>
          <label>
            <input type="checkbox" name="paused" defaultChecked={!!s.paused} />{" "}
            Pause new orders
          </label>
          <button disabled={s.busy} className="primary">
            Save settings
          </button>
        </form>
      )}
    </>
  );
}
