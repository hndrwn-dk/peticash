# Peticash

Bookkeeping for a small retail business that buys in Indonesian rupiah (IDR) and sells in Singapore dollars (SGD). Costs stay in IDR and sales stay in SGD. The app does not convert between them.

The interface is in Indonesian. Live app: <https://peticash.vercel.app> (login required).

## Features

- **Dashboard:** revenue, cost, payment methods, product categories and stock levels, for 1, 3 or 6 months.
- **Products (Produk):** add, edit, search and delete products, with category, barcode, default cost and default price.
- **Stock (Stock Opname):** stock counts per product and location.
- **Transactions (Transaksi):** record, edit and delete sales by month, with customer and payment method.
- **Reports (Laporan Keuangan):** total revenue and cost, and the cost of stock on hand.
- **Invoices (Invoice):** printable invoices per customer, and a financial report per month.
- **Single login:** one operator account, set through environment variables.

## Tech stack

- Next.js 16 (App Router), React 19 and TypeScript
- Tailwind CSS and Chart.js
- PostgreSQL through `@vercel/postgres` (Neon or Vercel Postgres)
- Hosted on Vercel

## Getting started

You need:

- Node.js 22.18 or later. The app itself runs on 20.9 or later, but the tests need 22.18.
- A Neon or Vercel Postgres database

1. Clone the repository and install the dependencies:

   ```bash
   git clone https://github.com/hndrwn-dk/peticash.git
   cd peticash
   npm ci
   ```

2. Create a password hash and a signing secret. The password needs at least 8 characters:

   ```bash
   node scripts/setup-auth.js "your-password"
   ```

3. Create `.env.local` with the values below. Git ignores this file.

   ```env
   POSTGRES_URL=postgresql://user:password@your-host-pooler.example.com/dbname?sslmode=require
   AUTH_USERNAME=admin
   AUTH_PASSWORD_HASH=\$2a\$12\$the-rest-of-your-hash
   JWT_SECRET=the-secret-from-step-2
   ```

   **Put a backslash before every `$` in the hash.** Next.js treats `$` in `.env` files as the start of a variable name, so an unescaped hash is read as empty and login fails.

4. Start the app and open <http://localhost:3000>:

   ```bash
   npm run dev
   ```

The app creates its tables on first use. If there are no products yet, it also adds five sample products.

> Use a separate database for development. Anything you change locally is written to the database in `POSTGRES_URL`.

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `POSTGRES_URL` | Yes | Pooled connection string. The host name must contain `-pooler.` |
| `AUTH_USERNAME` | Yes | Login name |
| `AUTH_PASSWORD_HASH` | Yes | bcrypt hash of the password |
| `JWT_SECRET` | Yes | Signs the login session. Use a long random value |

See [AUTH_SETUP.md](AUTH_SETUP.md) for more about login.

## Deploying to Vercel

1. Import the repository in Vercel. The build settings are detected automatically.
2. Connect a Postgres database, and check that `POSTGRES_URL` is set.
3. Add `AUTH_USERNAME`, `AUTH_PASSWORD_HASH` and `JWT_SECRET` under **Settings > Environment Variables**. Paste the hash as it is here, without backslashes.
4. Deploy. Changes to environment variables only take effect after a new deployment.

### Changing the password

**Pengaturan > Ubah Password** creates a hash for the new password. The password only changes once you set that hash as `AUTH_PASSWORD_HASH` and redeploy.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run all tests. This builds and starts the app with a dummy database address, so it does not touch real data |

## API

Every endpoint needs a valid session cookie, except login, logout and verify. Without one, the API answers `401`.

| Endpoint | Methods | Purpose |
|---|---|---|
| `/api/auth/login`, `/api/auth/logout` | POST | Start or end a session |
| `/api/auth/verify` | GET | Check the current session |
| `/api/auth/reset-password` | POST | Create the hash for a new password |
| `/api/products` | GET, POST | List or search (`q`, `barcode`), create or update |
| `/api/products/[sku]` | DELETE | Delete a product that has no transactions |
| `/api/products/bulk-import` | POST | Import products from CSV |
| `/api/categories` | GET | List product categories |
| `/api/inventory` | GET, POST | List stock (`location`), set a stock count |
| `/api/inventory/[id]` | DELETE | Delete a stock record |
| `/api/transactions` | GET, POST | List (`periode=YYYY-MM`, `limit`), create |
| `/api/transactions/[id]` | GET, PUT, DELETE | Read, update or delete a transaction |
| `/api/reports/[periode]` | GET | Monthly totals for `YYYY-MM` |
| `/api/invoice` | POST | Data for a customer invoice or monthly report |
| `/api/dashboard/stats` | GET | Chart data (`months`) |

There are also maintenance endpoints: `db-status`, `debug`, `test-schema`, `seed-data` and `quick-seed`. A `POST` to either seed endpoint adds sample records to the connected database, so do not use them on real data.

### CSV import

Import is available through the API only. Send JSON with the CSV in `csvText`:

```json
{ "csvText": "sku,nama,modal,harga,kategori,barcode\nKOPI-250G,Kopi 250g,45000,7.90,Minuman," }
```

`sku` and `nama` are required. `modal` is the cost in IDR and `harga` is the price in SGD. An existing SKU is overwritten. Values cannot contain commas, even inside quotes.

## Project structure

```
src/
├── app/            Pages, and API routes under api/
├── components/     Navigation, charts, modals and icons
├── lib/            Database access, session checks, invoice printing
├── types/          Shared TypeScript types
└── proxy.ts        Checks the session before pages and API routes
scripts/            Password hash generator
tests/              Automated tests
```

## License

MIT
