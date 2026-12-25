import { NextResponse } from "next/server";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { database } from "../../lib/db";
import { price, stages } from "../../lib/pricing";
import { products } from "../../lib/menu";
export const dynamic = "force-dynamic";
const hash = (value) => createHash("sha256").update(value).digest("hex");
const token = () => randomBytes(32).toString("hex");
const derive = promisify(scrypt);
const json = (data, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
class Invalid extends Error {}
function check(ok, msg = "Invalid input") {
  if (!ok) throw new Invalid(msg);
}
function field(v, max, min = 0) {
  check(typeof v === "string" && v.trim().length >= min && v.length <= max);
  return v.trim();
}
function context(req) {
  const db = database(),
    admin = req.nextUrl.searchParams.has("admin"),
    cookie = admin ? "staff" : "customer";
  const key = hash(req.cookies.get(cookie)?.value || "");
  const uid = db.one(
    "SELECT user FROM sessions WHERE hash=? AND expires>?",
    key,
    Date.now(),
  )?.user;
  const staff = admin && uid === 0;
  const user =
    !admin && uid
      ? db.one("SELECT id,name,email FROM users WHERE id=?", uid)
      : null;
  function session(id) {
    const value = token(),
      age = id === 0 ? 28800 : 2592000;
    db.run("DELETE FROM sessions WHERE hash=? OR expires<=?", key, Date.now());
    if (id !== null)
      db.run(
        "INSERT INTO sessions VALUES(?,?,?)",
        hash(value),
        id,
        Date.now() + age * 1000,
      );
    const res = json({ ok: true });
    res.cookies.set(cookie, value, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure:
        req.nextUrl.protocol === "https:" ||
        req.headers.get("x-forwarded-proto") === "https",
      maxAge: id === null ? 0 : age,
    });
    return res;
  }
  return { ...db, staff, admin, user, key, session };
}
export function GET(req) {
  const { all, one, staff, user, admin } = context(req);
  if (admin && !staff) return json({ staff: false });
  const rows = staff
    ? all("SELECT * FROM orders ORDER BY id DESC")
    : user
      ? all("SELECT * FROM orders WHERE owner=? ORDER BY id DESC", user.id)
      : [];
  const orders = rows.map(({ details, request, ...o }) => ({
    ...o,
    ...JSON.parse(details),
    events: all(
      "SELECT id,created,message FROM events WHERE oid=? ORDER BY id",
      o.id,
    ),
  }));
  return json({
    staff,
    user,
    orders,
    users: staff
      ? all(
          "SELECT id,name,email,created FROM users WHERE email IS NOT NULL OR id IN (SELECT owner FROM orders) ORDER BY id DESC",
        )
      : undefined,
    stock: all("SELECT * FROM stock"),
    ...one("SELECT paused,banner FROM settings"),
  });
}
export async function POST(req) {
  try {
    check(
      req.headers.get("content-type") === "application/json" &&
        req.headers.get("x-cafe") === "1" &&
        Number(req.headers.get("content-length")) <= 32768,
    );
    const b = await req.json();
    check(b && typeof b === "object");
    const { action, id } = b;
    const { staff, admin, user, key, session, run, all, one, transaction } =
      context(req);
    const now = Date.now();
    function limit(label, max) {
      run("DELETE FROM attempts WHERE until<?", now);
      const { n } = one(
        "INSERT INTO attempts VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET n=n+1 RETURNING n",
        label,
        now + 60000,
      );
      check(n <= max, "Too many attempts. Try again in a minute.");
    }
    if (action === "logout") return session(null);
    if (admin && action === "admin") {
      limit("staff", 12);
      check(
        process.env.ADMIN_PASSWORD &&
          typeof b.password === "string" &&
          timingSafeEqual(
            Buffer.from(hash(b.password)),
            Buffer.from(hash(process.env.ADMIN_PASSWORD)),
          ),
        "Incorrect staff password.",
      );
      return session(0);
    }
    if (admin && !staff) return json({ error: "Please sign in again." }, 403);
    if (!admin && action === "guest") {
      if (user) return json({ ok: true });
      limit("guest", 100);
      return session(
        run("INSERT INTO users(created) VALUES(?)", now).lastInsertRowid,
      );
    }
    if (!admin && ["register", "login", "auth"].includes(action)) {
      const email = field(b.email, 180, 5).toLowerCase();
      check(
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
        "Enter a valid email address.",
      );
      limit("auth" + email, 10);
      limit("auth", 80);
      check(
        typeof b.password === "string" &&
          b.password.length >= 8 &&
          b.password.length <= 128,
        "Use 8–128 characters for your password.",
      );
      const account = one("SELECT * FROM users WHERE email=?", email);
      const salt = account?.password.split(":")[0] || token();
      const digest = (await derive(b.password, salt, 64)).toString("hex");
      if (action === "login" || (action === "auth" && account)) {
        check(
          account &&
            timingSafeEqual(
              Buffer.from(account.password),
              Buffer.from(salt + ":" + digest),
            ),
          action === "auth"
            ? "Incorrect password for this account."
            : "Incorrect email or password.",
        );
        if (user && !user.email)
          run("UPDATE orders SET owner=? WHERE owner=?", account.id, user.id);
        return session(account.id);
      }
      const name = action === "auth" ? "" : field(b.name, 80, 2);
      check(
        !account,
        "This email already has an account.",
      );
      const password = salt + ":" + digest;
      if (user && !user.email) {
        check(
          run(
            "UPDATE users SET name=?,email=?,password=? WHERE id=? AND email IS NULL",
            name || user.name || "",
            email,
            password,
            user.id,
          ).changes,
        );
        return session(user.id);
      }
      return session(
        run(
          "INSERT INTO users VALUES(NULL,?,?,?,?)",
          name,
          email,
          password,
          now,
        ).lastInsertRowid,
      );
    }
    function event(oid, msg) {
      run("INSERT INTO events VALUES(NULL,?,?,?)", oid, now, msg);
    }
    if (action === "order") {
      check(user && user.email, "Sign in or create an account to place an order.");
      limit("order" + user.id, 10);
      return transaction(() => {
        const request = field(b.request, 80, 16);
        const prior = one(
          "SELECT id,owner FROM orders WHERE request=?",
          request,
        );
        if (prior) {
          check(prior.owner === user.id);
          return json({ id: prior.id });
        }
        check(
          !one("SELECT paused FROM settings").paused,
          "Ordering is paused.",
        );
        const mode = b.mode,
          name = field(b.name, 80, 2),
          phone = field(b.phone, 25, 7),
          street = mode === "Delivery" ? field(b.street, 120, 3) : "",
          apt = mode === "Delivery" ? field(b.apt ?? "", 60) : "",
          landmark = mode === "Delivery" ? field(b.landmark ?? "", 100) : "",
          city = mode === "Delivery" ? field(b.city, 80, 2) : "",
          address =
            mode === "Delivery"
              ? [street, apt, landmark, city].filter(Boolean).join(", ")
              : "",
          notes = field(b.notes ?? "", 300);
        check(
          /^[+()\d .-]+$/.test(phone) && phone.replace(/\D/g, "").length >= 7,
          "Enter a valid phone number.",
        );
        const bill = price(b.cart, mode, all("SELECT * FROM stock"));
        check(
          bill.items.length &&
            !bill.items.some((i) => i.sold) &&
            bill.total === b.total,
          "The menu changed. Review your cart.",
        );
        const details = JSON.stringify({
          ...bill,
          mode,
          name,
          email: user.email,
          phone,
          street,
          apt,
          landmark,
          city,
          address,
          notes,
        });
        const oid = run(
          "INSERT INTO orders VALUES(NULL,?,?,?,?,'Received','Unpaid')",
          user.id,
          request,
          now,
          details,
        ).lastInsertRowid;
        if (!user.name)
          run("UPDATE users SET name=? WHERE id=?", name, user.id);
        event(oid, "Received");
        return json({ id: oid });
      });
    }
    if (staff && action === "stock") {
      const p = products.find((x) => x.id === id);
      check(p && Number.isInteger(b.cents) && b.cents > 0 && b.cents <= 100000);
      run(
        "INSERT OR REPLACE INTO stock VALUES(?,?,?)",
        id,
        Number(!!b.sold),
        b.cents - Math.round(p.sizes[0].price * 100),
      );
      return json({ ok: true });
    }
    if (staff && action === "settings") {
      run(
        "UPDATE settings SET paused=?,banner=?",
        Number(!!b.paused),
        field(b.banner, 160),
      );
      return json({ ok: true });
    }
    return transaction(() => {
      check(Number.isSafeInteger(id));
      const o = one("SELECT * FROM orders WHERE id=?", id);
      check(o && (staff || o.owner === user?.id), "Order unavailable.");
      const steps = stages(JSON.parse(o.details).mode);
      if (action === "status") {
        const next = b.value;
        const cancel =
          next === "Cancelled" &&
          (staff
            ? ["Received", "Preparing"].includes(o.status)
            : o.status === "Received") &&
          o.payment !== "Paid";
        check(
          cancel ||
            (staff &&
              o.status !== "Cancelled" &&
              next &&
              steps[steps.indexOf(o.status) + 1] === next &&
              o.payment !== "Refunded"),
          "Status changed or cancellation unavailable.",
        );
        check(
          next !== "Completed" || o.payment === "Paid",
          "Record payment before completing.",
        );
        run("UPDATE orders SET status=? WHERE id=?", next, id);
        event(id, next);
      } else if (staff && action === "payment") {
        check(
          o.status !== "Cancelled" &&
            ((o.payment === "Unpaid" && b.value === "Paid") ||
              (o.payment === "Paid" && b.value === "Refunded")),
          "Payment already updated.",
        );
        run("UPDATE orders SET payment=? WHERE id=?", b.value, id);
        event(id, "Payment · " + b.value);
        if (b.value === "Refunded" && o.status !== "Completed") {
          run("UPDATE orders SET status='Cancelled' WHERE id=?", id);
          event(id, "Cancelled");
        }
      } else if (staff && action === "message")
        event(id, "Café · " + field(b.message, 240, 1));
      else throw new Invalid("Action unavailable.");
      return json({ ok: true });
    });
  } catch (e) {
    if (!(
      e instanceof Invalid ||
      e instanceof SyntaxError ||
      e instanceof TypeError ||
      e.message.startsWith("Invalid cart")
    ))
      console.error(e);
    return json(
      {
        error:
          e instanceof Invalid
            ? e.message
            : "Could not process request. Check your details and try again.",
      },
      400,
    );
  }
}
