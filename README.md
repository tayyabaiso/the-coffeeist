# The Coffeeist

A Next.js App Router café storefront for Tayyaba. Runs on Node.js 24 with the built-in SQLite driver. The menu, fonts, icons and photographs are served locally.

## Start locally

This workspace already has a generated staff password in `.env.local`. For a fresh clone, install Node.js 24 and run the following once in the repository root. The password command refuses to overwrite an existing file.

```sh
npm ci
node -e "require('fs').writeFileSync('.env.local','ADMIN_PASSWORD='+require('crypto').randomBytes(24).toString('hex')+'\n',{flag:'wx'})"
npm run build
npm start -- -H 127.0.0.1
```

Open [the store](http://localhost:3000), [customer orders](http://localhost:3000/orders) or [the dashboard](http://localhost:3000/dashboard). Staff sign in with the value after `ADMIN_PASSWORD=`. Keep the file private. Restart after changing environment variables. Staff sessions last eight hours. To revoke all staff sessions immediately, stop the server and run `DELETE FROM sessions WHERE user=0` in the café database.

Use `npm run dev` for development. Run `npm run build` then `npm test` with Chrome installed for the end-to-end tests. Tests use port 3218 and a temporary database.

## Operating the café

- **Customers** can check out as guests or create an account from the bell. Guest access depends on the original browser cookie for up to 30 days. Signing in or registering attaches that browser's guest orders to the account. Favorites and carts stay in local browser storage.
- **Orders** refresh every four seconds. Move received orders to preparation, then ready for pickup or out for delivery. Record cash before completing an order. Customers can cancel while the order is received and unpaid. Staff can send updates on open orders. Messages and status history appear in the website. There is no GPS, email, or background push service.
- **Payments** record cash only. Collect or return the cash in person before recording payment or refund. Refunding an active order cancels it. The ledger preserves previous events.
- **Menu** changes the base price and all size prices by the same amount. Sold-out items cannot be ordered. **Settings** controls the announcement and manual pause. **Reports** groups by Portland order date and exports order totals without customer details.
- **Pricing** uses USD cents. The original 8% tax and $2.99 delivery fee are in `lib/pricing.js`. Pickup has no fee. Verify tax, fulfillment area, prices, address, phone, hours and testimonials before accepting public orders. Delivery addresses are entered manually and staff must confirm serviceability. Store hours are informational.

## Hosting and data

Run one Node server with a persistent writable disk behind HTTPS. Static-only hosting and ephemeral filesystems will not preserve orders. Set a unique private `ADMIN_PASSWORD` on the host. The database is `data/cafe.sqlite` unless `CAFE_DATA` specifies another directory. Keep that directory outside `public`. Restrict access to customer information. Back up with SQLite's online backup feature or stop the app and copy the entire data directory including WAL files. The schema is initialized automatically by `lib/db.js`.

The original menu photos are under `public/images`. The two original Unsplash photo references are stored as [beans.jpg](https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=1920&q=80) and [brew.jpg](https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1920&q=80). Directions open Google Maps on request.
