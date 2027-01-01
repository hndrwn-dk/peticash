# Security profile

- **Project type:** web-backend, web-frontend (Next.js 16 App Router)
- **Repo visibility:** public
- **One-line purpose:** Bookkeeping app for a small business: products, transactions, inventory, invoices and monthly reports.
- **Trust boundaries / attackers:**
  - Internet to the Next.js app (pages and `/api/*`). Everything needs a session except the login page and the login, logout and verify endpoints.
  - One shared operator account set through environment variables. There are no roles, tenants or per-user records.
  - App to the hosted PostgreSQL database.
- **Extra attack surfaces to prioritise:**
  - Session checks in `src/proxy.ts` and `requireAuth()` in every route handler
  - Login and password reset endpoints
  - CSV bulk import and the seed, debug and schema endpoints
  - GitHub Actions workflow that deletes preview databases when a pull request closes
- **Sensitive data handled:** customer names, sales and revenue records, password hash, JWT signing secret, database credentials, Neon API key (GitHub Actions secret)
- **Private dependencies not in this repo:** none
- **Exclude paths:** .next/, node_modules/
- **Test command:** `npm test` (builds and starts the app with a dummy database address)
- **Recent commits window:** 7 days
- **Timezone:** Asia/Singapore
