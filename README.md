# Peticash

**Buy in rupiah. Sell in Singapore dollars. Keep both straight.**

If you bring goods from Indonesia and sell them in Singapore, your costs are in one currency and your sales are in another. Peticash is a small web app that keeps both in one place: record a sale, count your stock, and print an invoice or a monthly report.

![Peticash dashboard with product, sales, revenue and cost totals, a revenue chart and a stock chart](docs/screenshots/dashboard.png)

[Live app](https://peticash.tursinalabs.com) (login required) · [Take the tour](#take-the-tour) · [Run your own](#run-your-own)

## Why Peticash

- **Two currencies, no guesswork.** Costs stay in IDR and sales stay in SGD. The app never converts between them.
- **Quick to record a sale.** Pick a product and the price fills in for you.
- **Stock by location.** See how much you have, where it is, and what it cost.
- **Ready to print.** Make a customer invoice or a monthly report, then print it or save it as a PDF.
- **Yours to run.** One private login, on your own database.
- **English or Indonesian.** Switch the language on the login page or in the menu. The app remembers your choice.

## Take the tour

The screenshots use made-up products, customers and sales. Most show the Indonesian version; this is the dashboard in English:

![Peticash dashboard in English](docs/screenshots/dashboard-en.png)

### Record sales

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/transaction-new.png" alt="New sale form"><br><b>New sale</b><br>Choose a product, set the quantity, and the total is worked out for you.</td>
    <td width="50%" valign="top"><img src="docs/screenshots/transactions.png" alt="List of sales for one month"><br><b>Sales by month</b><br>Every sale with its customer and payment method.</td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/transaction-edit.png" alt="Form for editing a sale"><br><b>Fix a mistake</b><br>Edit or delete any sale.</td>
    <td width="50%" valign="top"><img src="docs/screenshots/reports.png" alt="Business report with revenue, sales and cost totals"><br><b>Business report</b><br>Total revenue in SGD, total cost in IDR, and the stock you still hold.</td>
  </tr>
</table>

### Manage products and stock

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/products.png" alt="Product list with costs and prices"><br><b>Products</b><br>Search by name, SKU or category.</td>
    <td width="50%" valign="top"><img src="docs/screenshots/product-edit.png" alt="Form for editing a product"><br><b>Product details</b><br>Set the usual cost in IDR and price in SGD.</td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/stock.png" alt="Stock counts by location"><br><b>Stock count</b><br>What you have at each location, and its value.</td>
    <td width="50%" valign="top"><img src="docs/screenshots/login.png" alt="Login page with the language switch and a sample view of the app"><br><b>Private login</b><br>Your records stay hidden until you sign in.</td>
  </tr>
</table>

### Print invoices and reports

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/invoice.png" alt="Customer invoice preview"><br><b>Customer invoice</b><br>Pick a customer to list everything they bought.</td>
    <td width="50%" valign="top"><img src="docs/screenshots/invoice-print.png" alt="Printed customer invoice"><br><b>Printed invoice</b><br>Ready to send or file.</td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/monthly-report.png" alt="Monthly report preview"><br><b>Monthly report</b><br>Choose a month to see its sales and totals.</td>
    <td width="50%" valign="top"><img src="docs/screenshots/monthly-report-print.png" alt="Printed monthly report"><br><b>Printed report</b><br>The whole month on paper or PDF.</td>
  </tr>
</table>

### On your phone

<p>
  <img src="docs/screenshots/phone-dashboard.png" width="240" alt="Dashboard on a phone">
  <img src="docs/screenshots/phone-transactions.png" width="240" alt="Sales list on a phone">
</p>

## Run your own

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

## Put it online with Vercel

1. Import the repository in Vercel. The build settings are detected automatically.
2. Connect a Postgres database, and check that `POSTGRES_URL` is set.
3. Add `AUTH_USERNAME`, `AUTH_PASSWORD_HASH` and `JWT_SECRET` under **Settings > Environment Variables**. Paste the hash as it is here, without backslashes.
4. Deploy. Changes to environment variables only take effect after a new deployment.

### Changing the password

**Pengaturan > Ubah Password** creates a hash for the new password. The password only changes once you set that hash as `AUTH_PASSWORD_HASH` and redeploy.

<img src="docs/screenshots/settings.png" width="560" alt="Change password form">

## Reference

<details>
<summary><b>Environment variables</b></summary>

| Variable | Required | Purpose |
|---|---|---|
| `POSTGRES_URL` | Yes | Pooled connection string. The host name must contain `-pooler.` |
| `AUTH_USERNAME` | Yes | Login name |
| `AUTH_PASSWORD_HASH` | Yes | bcrypt hash of the password |
| `JWT_SECRET` | Yes | Signs the login session. Use a random value of at least 32 characters; login is refused with a shorter one |

See [AUTH_SETUP.md](AUTH_SETUP.md) for more about login.

</details>

<details>
<summary><b>Commands</b></summary>

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run all tests. This builds and starts the app with a dummy database address, so it does not touch real data |

</details>

<details>
<summary><b>API</b></summary>

Every endpoint needs a valid session cookie, except login, logout and verify. Without one, the API answers `401`.

| Endpoint | Methods | Purpose |
|---|---|---|
| `/api/auth/login`, `/api/auth/logout` | POST | Start or end a session |
| `/api/auth/verify` | GET | Check the current session |
| `/api/auth/reset-password` | POST | Create the hash for a new password |
| `/api/products` | GET, POST | List or search (`q`, `barcode`), create |
| `/api/products/[sku]` | PUT, DELETE | Update a product, or delete one that has no transactions |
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

</details>

<details>
<summary><b>CSV import</b></summary>

Import is available through the API only. Send JSON with the CSV in `csvText`:

```json
{ "csvText": "sku,nama,modal,harga,kategori,barcode\nKOPI-250G,Kopi 250g,45000,7.90,Minuman," }
```

`sku` and `nama` are required. `modal` is the cost in IDR and `harga` is the price in SGD. An existing SKU is overwritten. Values cannot contain commas, even inside quotes.

</details>

<details>
<summary><b>Project structure</b></summary>

```
src/
├── app/            Pages, and API routes under api/
├── components/     Navigation, charts, dialogs and icons
├── lib/            Database access, session checks, invoice printing, English and Indonesian texts
├── types/          Shared TypeScript types
└── proxy.ts        Checks the session before pages and API routes
scripts/            Password hash generator
tests/              Automated tests
```

</details>

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS and PostgreSQL (Neon or Vercel Postgres), hosted on Vercel.

## License

MIT
