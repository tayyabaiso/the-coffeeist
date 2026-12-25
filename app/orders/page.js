"use client";
import { useEffect, useState } from "react";
import { Frame, useShop } from "../shop";
import { Order, Auth } from "../tracking";
export default function Orders() {
  const s = useShop(),
    [placed, set] = useState("");
  useEffect(() => set(new URLSearchParams(location.search).get("placed")), []);
  return (
    <Frame shop={s} title="My orders">
      {s.ready ? (
        <div className="columns">
          <div>
            {s.orders.some((o) => o.id === Number(placed)) && (
              <p className="announcement">
                Thanks! Order #{placed} is confirmed.
              </p>
            )}
            {s.orders.length ? (
              <>
                <div className="between mb-3">
                  <span>Updates every 4 seconds</span>
                  {s.unread && (
                    <button className="plain" onClick={s.mark}>
                      Mark updates read
                    </button>
                  )}
                </div>
                {s.orders.map((o) => (
                  <Order key={o.id} o={o} s={s} />
                ))}
              </>
            ) : (
              <section className="panel">
                <h2>No orders yet</h2>
                <a className="primary" href="/#menu">
                  Browse menu
                </a>
              </section>
            )}
          </div>
          <aside>
            {s.user?.email ? (
              <div className="panel">
                <h2>{s.user.name}</h2>
                <p>{s.user.email}</p>
                <button
                  className="secondary"
                  onClick={() => {
                    s.post("logout");
                    set("");
                  }}
                >
                  Sign out
                </button>
              </div>
            ) : (
              <Auth s={s} />
            )}
          </aside>
        </div>
      ) : (
        "Loading…"
      )}
    </Frame>
  );
}
