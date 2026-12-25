import { useState } from "react";
import { money } from "../../lib/pricing";

// Use Portland calendar days even when the dashboard is opened elsewhere.
const day = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
function exportSales(orders) {
  const rows = [
    [
      "Order",
      "Ordered UTC",
      "Fulfillment",
      "Status",
      "Payment",
      "Subtotal USD",
      "Tax USD",
      "Fee USD",
      "Total USD",
    ],
    ...orders.map((o) => [
      o.id,
      new Date(o.created).toISOString(),
      o.mode,
      o.status,
      o.payment,
      ...[o.subtotal, o.tax, o.fee, o.total].map((c) => (c / 100).toFixed(2)),
    ]),
  ];
  const file = new Blob([rows.map((r) => r.join(",")).join("\r\n")], {
    type: "text/csv",
  });
  const link = document.createElement("a");
  link.download = "coffeeist-orders.csv";
  link.href = URL.createObjectURL(file);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
export default function Reports({ orders }) {
  const [date, setDate] = useState("");
  const list = orders.filter((o) => !date || day.format(o.created) === date);
  const sales = list.filter((o) => o.payment === "Paid");
  const total = sales.reduce((n, o) => n + o.total, 0);
  const items = new Map();
  for (const o of sales)
    for (const i of o.items)
      items.set(i.name, (items.get(i.name) || 0) + i.qty);
  const ranked = [...items].sort((a, b) => b[1] - a[1]);
  return (
    <section className="panel">
      <div className="between">
        <h2>Sales by order date</h2>
        <button
          className="secondary"
          disabled={!list.length}
          onClick={() => exportSales(list)}
        >
          Export orders CSV
        </button>
      </div>
      <div className="tools">
        <label>
          Portland date
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <button className="plain" onClick={() => setDate("")}>
          All dates
        </button>
      </div>
      <p>
        {list.length} orders · {sales.length} paid · {money(total)} collected ·{" "}
        {money(sales.length ? Math.round(total / sales.length) : 0)} average
        paid order
      </p>
      <h2>Best sellers</h2>
      {!ranked.length && <p>Paid items will appear here.</p>}
      {ranked.map(([name, count]) => (
        <div className="ranking" key={name}>
          <strong>{name}</strong>
          <div>
            <div style={{ width: (count / ranked[0][1]) * 100 + "%" }} />
          </div>
          <b>{count}</b>
        </div>
      ))}
    </section>
  );
}
