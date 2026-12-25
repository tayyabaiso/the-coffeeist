"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { products } from "../lib/menu";
import { price, money } from "../lib/pricing";
const cartKey = "theCoffeeistCart";
const read = (k, f) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? f;
  } catch {
    return f;
  }
};
export function useShop(admin = false) {
  const [data, setData] = useState({ orders: [], stock: [], users: [] }),
    [cart, update] = useState([]),
    [cartOpen, setCartOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(""),
    [offline, setOffline] = useState(false),
    [toast, notify] = useState(""),
    [seen, setSeen] = useState(0);
  const url = admin ? "/api?admin=1" : "/api",
    seenKey = admin ? "staffRead" : "orderRead",
    seq = useRef(0),
    locked = useRef(false),
    last = useRef();
  const refresh = useCallback(async () => {
    const n = ++seq.current;
    try {
      const res = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw Error();
      const d = await res.json();
      if (n !== seq.current) return;
      const latest = d.orders
        ?.flatMap((o) => o.events.map((e) => ({ ...e, oid: o.id })))
        .sort((a, b) => b.id - a.id)[0];
      if (latest && last.current !== undefined && latest.id > last.current)
        notify("Order #" + latest.oid + " · " + latest.message);
      last.current = latest?.id || 0;
      setData({ ...d, ready: true, latest });
      setOffline(false);
    } catch {
      if (n === seq.current) setOffline(true);
    }
  }, [url]);
  useEffect(() => {
    function sync() {
      const c = read(cartKey, []);
      try {
        price(c, "Pickup");
        update(c);
      } catch {
        update([]);
      }
      setSeen(read(seenKey, 0));
    }
    sync();
    refresh();
    const timer = setInterval(() => {
      if (!locked.current) refresh();
    }, 4000);
    addEventListener("storage", sync);
    addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      removeEventListener("storage", sync);
      removeEventListener("focus", refresh);
    };
  }, [refresh, seenKey]);
  useEffect(() => {
    const timer = setTimeout(() => notify(""), 4000);
    return () => clearTimeout(timer);
  }, [toast]);
  async function post(action, values = {}) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    fail("");
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Cafe": "1" },
        body: JSON.stringify({ ...values, action }),
        signal: AbortSignal.timeout(15000),
      });
      const out = await res.json();
      if (!res.ok) throw Error(out.error);
      await refresh();
      return out;
    } catch (e) {
      fail(e.message);
      refresh();
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  function save(items) {
    const c = items
      .filter((i) => i.qty > 0)
      .map(({ id, qty }) => ({ id, qty }));
    localStorage.setItem(cartKey, JSON.stringify(c));
    update(c);
  }
  function change(id, delta) {
    const existing = cart.find((i) => i.id === id);
    if ((existing?.qty || 0) + delta > 30) {
      notify("Limit of 30 per size");
      return;
    }
    save(
      existing
        ? cart.map((i) => (i.id === id ? { id, qty: i.qty + delta } : i))
        : [...cart, { id, qty: delta }],
    );
  }
  function mark() {
    const n = data.latest?.id || 0;
    setSeen(n);
    localStorage.setItem(seenKey, JSON.stringify(n));
  }
  return {
    ...data,
    cart,
    change,
    save,
    cartOpen,
    setCartOpen,
    count: cart.reduce((n, i) => n + i.qty, 0),
    post,
    busy,
    error,
    notify,
    mark,
    unread: data.latest?.id > seen,
    notice: (
      <>
        {offline && (
          <div role="alert" className="flash warn">
            Connection lost. Retrying…
          </div>
        )}
        {toast && (
          <div className="flash" role="status">
            {toast}
          </div>
        )}
        {error && (
          <button className="flash warn" role="alert" onClick={() => fail("")}>
            {error} ×
          </button>
        )}
      </>
    ),
  };
}
export function Account({ shop }) {
  return (
    <a
      className="cart-toggle me-2"
      aria-label="Orders and notifications"
      title="Orders and notifications"
      href="/orders"
    >
      <i className="fa-regular fa-bell" />
      {shop.unread && <b className="cart-badge">!</b>}
    </a>
  );
}
function BrandLogo({ className = "brand-logo" }) {
  return (
    <svg
      className={className}
      role="img"
      viewBox="0 0 135 40"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="The Coffeeist Logo"
    >
      <g
        fill="none"
        stroke="#C9A96E"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        <path d="M14 8 Q16 4 14 0" opacity="0.7">
          <animate
            attributeName="d"
            values="M14 8 Q16 4 14 0;M14 8 Q12 4 14 0;M14 8 Q16 4 14 0"
            dur="2s"
            repeatCount="indefinite"
          />
        </path>
        <path d="M20 6 Q22 2 20 -2" opacity="0.5">
          <animate
            attributeName="d"
            values="M20 6 Q22 2 20 -2;M20 6 Q18 2 20 -2;M20 6 Q22 2 20 -2"
            dur="2.5s"
            repeatCount="indefinite"
          />
        </path>
        <path d="M26 8 Q28 4 26 0" opacity="0.7">
          <animate
            attributeName="d"
            values="M26 8 Q28 4 26 0;M26 8 Q24 4 26 0;M26 8 Q28 4 26 0"
            dur="2.2s"
            repeatCount="indefinite"
          />
        </path>
        <path
          d="M6 12 L6 30 Q6 36 14 36 L26 36 Q34 36 34 30 L34 12 Z"
          fill="#C9A96E"
        />
        <path d="M34 16 Q42 16 42 24 Q42 32 34 32" />
        <ellipse
          cx="20"
          cy="38"
          rx="22"
          ry="3"
          fill="#C9A96E"
          opacity="0.4"
        />
      </g>
      <text
        x="52"
        y="20"
        fontFamily="'Playfair Display', serif"
        fontWeight="700"
        fontSize="15"
        fill="white"
      >
        The
      </text>
      <text
        x="52"
        y="35"
        fontFamily="'Playfair Display', serif"
        fontWeight="700"
        fontSize="15"
        fill="#C9A96E"
      >
        Coffeeist
      </text>
    </svg>
  );
}
export function SiteNav({ shop, home = false, down = true, admin = false }) {
  const [mobile, setMobile] = useState(false);
  const base = home ? "" : "/";
  const links = [
    ["#hero", "Home"],
    ["#about", "About"],
    ["#menu", "Menu"],
    ["#features", "Why Us"],
    ["#testimonials", "Reviews"],
    ["#contact", "Contact"],
  ];
  return (
    <>
      <nav
        id="mainNav"
        className={
          "navbar navbar-expand-lg fixed-top " +
          (home && !down ? "" : "scrolled")
        }
      >
        <div className="container">
          <a className="navbar-brand" href={base + "#hero"}>
            <BrandLogo className="brand-logo" />
          </a>

          <div className="d-flex align-items-center order-lg-3">
            {admin ? (
              shop.staff && (
                <button
                  className="btn btn-sm btn-outline-light rounded-pill px-3 me-2"
                  onClick={() => shop.post("logout")}
                >
                  Sign out
                </button>
              )
            ) : (
              <>
                <Account shop={shop} />
                <button
                  className="cart-toggle"
                  onClick={() => shop.setCartOpen(true)}
                  id="cartToggle"
                  aria-label="Open cart"
                >
                  <i className="fa-solid fa-bag-shopping"></i>
                  <span className="cart-badge" id="cartBadge">
                    {shop.count}
                  </span>
                </button>
              </>
            )}

            <button
              onClick={() => setMobile(!mobile)}
              className={"navbar-toggler ms-2 " + (mobile ? "active" : "")}
              aria-expanded={mobile}
              id="navToggler"
              type="button"
              aria-label="Toggle navigation"
            >
              <span className="toggler-bar"></span>
              <span className="toggler-bar"></span>
              <span className="toggler-bar"></span>
            </button>
          </div>

          <div className="collapse navbar-collapse order-lg-2" id="navContent">
            <ul className="navbar-nav ms-auto">
              {links.map(([hash, label]) => (
                <li className="nav-item" key={hash}>
                  <a className="nav-link" href={base + hash}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </nav>
      <div
        onClick={() => setMobile(false)}
        className={"mobile-nav-overlay " + (mobile ? "active" : "")}
        id="mobileNavOverlay"
      >
        <div className="mobile-nav-inner">
          <ul className="mobile-nav-links">
            {links.map(([hash, label]) => (
              <li key={hash}>
                <a href={base + hash}>{label}</a>
              </li>
            ))}
          </ul>
          <div className="mobile-nav-footer">
            <p>Mon - Fri: 6:00 AM - 9:00 PM</p>
            <p>Sat - Sun: 7:00 AM - 10:00 PM</p>
          </div>
        </div>
      </div>
    </>
  );
}
export function SiteFooter({ home = false }) {
  const base = home ? "" : "/";
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="footer-brand">
              <BrandLogo className="footer-logo" />
              <p>
                Handcrafted beverages, freshly baked pastries, and a warm
                atmosphere that feels like home. Serving Portland since 2018.
              </p>
            </div>
          </div>
          <div className="col-lg-2 col-md-4">
            <h4 className="footer-heading">Quick Links</h4>
            <ul className="footer-links">
              <li>
                <a href={base + "#hero"}>Home</a>
              </li>
              <li>
                <a href={base + "#about"}>About</a>
              </li>
              <li>
                <a href={base + "#menu"}>Menu</a>
              </li>
              <li>
                <a href={base + "#contact"}>Contact</a>
              </li>
            </ul>
          </div>
          <div className="col-lg-3 col-md-4">
            <h4 className="footer-heading">Hours</h4>
            <ul className="footer-links">
              <li>Mon - Fri: 6AM - 9PM</li>
              <li>Sat - Sun: 7AM - 10PM</li>
              <li>Holidays: 8AM - 6PM</li>
            </ul>
          </div>
          <div className="col-lg-3 col-md-4">
            <h4 className="footer-heading">Your coffee</h4>
            <a className="gold" href="/orders">
              Orders &amp; account
            </a>{" "}
          </div>
        </div>
        <hr className="footer-divider" />
        <div className="footer-bottom">
          <p>
            &copy; 2018 - 2026 The Coffeeist. All rights reserved. · Made by
            Tayyaba
          </p>
        </div>
      </div>
    </footer>
  );
}
export function Frame({ shop, title, children, admin = false }) {
  return (
    <div className="portal-shell">
      <SiteNav shop={shop} admin={admin} />
      <div className="portal">
        <main className="wrap">
          <div className="eyebrow">
            {admin ? "Staff workspace" : "The Coffeeist · Portland"}
          </div>
          <h1>{title}</h1>
          {!admin && <Banner shop={shop} />}
          {children}
        </main>
      </div>
      <SiteFooter />
      {admin ? shop.notice : <Cart shop={shop} />}
    </div>
  );
}
function Banner({ shop: s }) {
  return s.banner || s.paused === 1 ? (
    <p className="announcement">
      {s.paused === 1 && "Ordering is paused. "}
      {s.banner}
    </p>
  ) : null;
}
function Dialog({ close, children }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <button
          className="product-modal-close"
          aria-label="Close"
          onClick={close}
        >
          ×
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function Menu({ shop: s }) {
  const [filter, F] = useState("All"),
    [query, Q] = useState(""),
    [p, P] = useState(null),
    [idx, I] = useState(0),
    [likes, L] = useState([]);
  useEffect(() => L(read("favorites", [])), []);
  const list = products.filter(
    (x) =>
      (filter === "All" ||
        filter === x.category ||
        (filter === "Favorites" && likes.includes(x.id))) &&
      (x.name + " " + x.desc)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const stock = (x) => s.stock.find((i) => i.id === x.id) || {};
  const cost = (x, i = 0) =>
    money(Math.round(x.sizes[i].price * 100) + (stock(x).delta || 0));
  function add(x, i) {
    s.change(x.id + "-" + i, 1);
    P(null);
    s.setCartOpen(true);
  }
  return (
    <>
      <Banner shop={s} />
      <div className="menu-filters mb-4">
        {["All", ...new Set(products.map((x) => x.category)), "Favorites"].map(
          (f) => (
            <button
              className={"filter-btn " + (filter === f ? "active" : "")}
              onClick={() => F(f)}
              key={f}
            >
              {f}
            </button>
          ),
        )}
      </div>
      <input
        className="searchbox"
        type="search"
        aria-label="Search menu"
        placeholder="Search coffee, pastries and more…"
        value={query}
        onChange={(e) => Q(e.target.value)}
      />
      <div className="menu-grid">
        {list.map((x) => (
          <article className="menu-item" key={x.id}>
            <div className="menu-card hvr-float">
              <div className="menu-card-image">
                <button
                  className="photo"
                  aria-label={"View " + x.name}
                  onClick={() => {
                    P(x);
                    I(0);
                  }}
                >
                  <img src={x.img} alt={x.name} loading="lazy" />
                  {x.tag && <span className="menu-tag">{x.tag}</span>}
                  <span className="menu-card-hover-overlay">
                    <span>View details</span>
                  </span>
                </button>
                <button
                  className="love"
                  aria-label={"Favorite " + x.name}
                  aria-pressed={likes.includes(x.id)}
                  onClick={() => {
                    const next = likes.includes(x.id)
                      ? likes.filter((k) => k !== x.id)
                      : [...likes, x.id];
                    L(next);
                    localStorage.setItem("favorites", JSON.stringify(next));
                  }}
                >
                  <i
                    className={
                      (likes.includes(x.id) ? "fa-solid" : "fa-regular") +
                      " fa-heart"
                    }
                  />
                </button>
              </div>
              <div className="menu-card-body">
                <h3 className="menu-card-title">
                  <button
                    className="plain"
                    onClick={() => {
                      P(x);
                      I(0);
                    }}
                  >
                    {x.name}
                  </button>
                </h3>
                <p className="menu-card-desc">{x.desc.split(". ")[0]}.</p>
                <div className="menu-card-footer">
                  <span className="menu-price">{cost(x)}</span>
                  <button
                    className="btn-add-cart"
                    disabled={!!stock(x).sold}
                    onClick={() => add(x, 0)}
                  >
                    {stock(x).sold ? "Sold out" : "+ Add"}
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
      {!list.length && (
        <p className="text-center">
          {filter === "Favorites" && !likes.length
            ? "Tap the heart on a menu item to save it here."
            : "No menu items match your search."}
        </p>
      )}
      {p && (
        <Dialog close={() => P(null)}>
          <div className="product-modal-image">
            <img alt={p.name} src={p.img} />
          </div>
          <div className="product-modal-body">
            <div className="eyebrow">{p.category}</div>
            <h2>{p.name}</h2>
            <p>{p.desc}</p>
            <p>
              {p.calories} · {p.temp} · {p.prep}
            </p>
            <div className="product-modal-sizes">
              {p.sizes.map((z, i) => (
                <button
                  key={i}
                  className={"size-option " + (i === idx ? "active" : "")}
                  onClick={() => I(i)}
                >
                  {z.name} · {cost(p, i)}
                </button>
              ))}
            </div>
            <button
              className="primary"
              disabled={!!stock(p).sold}
              onClick={() => add(p, idx)}
            >
              {stock(p).sold ? "Sold out" : "Add to cart · " + cost(p, idx)}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
export function Lines({ items, shop }) {
  return items.map((i) => (
    <div key={i.id} className="line">
      <img alt="" src={i.img} />
      <div className="grow">
        <strong>
          {!shop && i.qty + " × "}
          {i.name}
        </strong>
        <small>
          {i.size}
          {shop && i.sold ? " · Sold out" : ""}
        </small>
        {shop && (
          <div className="quantity">
            <button
              aria-label="Decrease quantity"
              onClick={() => shop.change(i.id, -1)}
            >
              −
            </button>
            {i.qty}
            <button
              aria-label="Increase quantity"
              onClick={() => shop.change(i.id, 1)}
            >
              +
            </button>
            <button
              aria-label="Remove item"
              onClick={() => shop.change(i.id, -i.qty)}
            >
              <i className="fa-regular fa-trash-can" />
            </button>
          </div>
        )}
      </div>
      <b>{money(i.qty * i.cents)}</b>
    </div>
  ));
}
export function Cart({ shop: s }) {
  const bill = price(s.cart, "Pickup", s.stock);
  return (
    <>
      {s.notice}
      {s.cartOpen && (
        <Dialog close={() => s.setCartOpen(false)}>
          <div className="p-4">
            <h2>Your cart</h2>
            {s.count ? (
              <>
                <Lines items={bill.items} shop={s} />
                <div className="between py-3">
                  <b>Subtotal</b>
                  <b>{money(bill.subtotal)}</b>
                </div>
                <a className="primary" href="/checkout">
                  Checkout
                </a>
              </>
            ) : (
              <p>Your cart is empty.</p>
            )}
            <button className="plain ms-3" onClick={() => s.setCartOpen(false)}>
              Back to menu
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
