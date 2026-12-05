# MediGo Frontend

React frontend for **MediGo**, a medical shop ERP for purchases, billing, batch-level inventory, supplier ledgers, expiry records, credit notes, and business insights.

The interface is optimized for fast keyboard-driven data entry, local-first operation, and clear review of every value before it is saved.

- **Frontend repository:** https://github.com/Muntazir3i/MediGo-
- **Backend repository:** https://github.com/Muntazir3i/BackEnd-For-MediGo

## Highlights

- Dashboard with stock, expiry, and business summaries
- Sales billing with invoice search by invoice, customer or medicine, custom invoice dates, editing with stock reconciliation, PDF output, deletion, and voiding
- Partial sales returns with restock/damaged handling, refund methods, credit-note PDFs, and a searchable returns register
- Purchase entry with batch details, free quantity, salts, and bill image upload
- Inventory catalogue with batch-level editing, stock adjustment, and purchase history
- Supplier ledger with general ledger, payments, expiry ledger, and credit notes
- Supplier statement PDF generation
- Prescription compliance for Schedule H / H1 / X medicines with statutory registers
- Automated daily backups with download and restore
- Expiry register and expiry ledger
- Credit note creation and management
- Insights dashboard for purchase trends, top products, and outstanding payables
- Light and dark themes
- Command palette and keyboard shortcuts for fast workflows

## Tech stack

| Area | Technology |
| --- | --- |
| UI | React 19 |
| Build tool | Vite 6 |
| Styling | Tailwind CSS 4 |
| Components | Radix UI primitives and custom `shadcn/ui`-style components |
| Routing | React Router 7 |
| HTTP | Axios |
| Icons | Lucide React |
| PDF | jsPDF and jspdf-autotable |
| Command palette | cmdk |
| Linting | ESLint 9 |

## Routes

| Route | Screen |
| --- | --- |
| `/` | Dashboard |
| `/billing` | Sales billing |
| `/add` | Purchase entry, supplier, payment, expiry, and credit note tabs |
| `/inventory` | Medicine catalogue and purchase history |
| `/ledger` | General ledger, payments, expiry ledger, and credit notes |
| `/registers` | Schedule H, H1 and X prescription registers |
| `/insights` | Business insights |

## Project structure

```text
MediGo/
├── src/
│   ├── Components/
│   │   ├── Tabs/             # Add, inventory, ledger and credit-note tab content
│   │   ├── ui/               # Shared UI primitives
│   │   ├── Add.jsx
│   │   ├── BillImageUpload.jsx
│   │   ├── CommandPalette.jsx
│   │   ├── DashBoard.jsx
│   │   ├── EditPurchaseBillDialog.jsx
│   │   ├── Home.jsx
│   │   ├── Insights.jsx
│   │   ├── Inventory.jsx
│   │   ├── Ledger.jsx
│   │   ├── LedgerSupplierList.jsx
│   │   ├── SaltEditor.jsx
│   │   ├── Sidebar.jsx
│   │   └── TableData.jsx
│   ├── context/              # Theme context
│   ├── hooks/                # Supplier, payment, bill and search hooks
│   ├── services/             # API service layer
│   ├── utils/                # PDF, billing, expiry and formatting helpers
│   ├── Layout.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── vite.config.js
├── eslint.config.js
├── components.json
├── jsconfig.json
├── public/
└── package.json
```

## Getting started

### Prerequisites

- Node.js 20 or newer
- npm
- The MediGo backend running on `http://localhost:8008`

### Install

```bash
git clone https://github.com/Muntazir3i/MediGo-.git
cd MediGo-
npm install
```

### Start the frontend

```bash
npm run dev
```

Vite starts on:

```text
http://localhost:5173
```

The dev server proxies `/api` requests to:

```text
http://localhost:8008
```

This proxy is configured in `vite.config.js`.

## Backend connection

The current service layer uses `http://localhost:8008` directly in:

```text
src/services/medicineService.js
```

If you change the backend port, update both:

- `vite.config.js` — Vite proxy target
- `src/services/medicineService.js` — API base URLs

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run frontend unit tests with Vitest |
| `npm run test:e2e` | Build and run Playwright smoke tests against a disposable backend |

Playwright tests need the `shopbackend` repository checked out next to this one and a Chromium browser:

```bash
npx playwright install chromium
```

## Key workflows

### Supplier bill image upload

On the **Add** page, the **Import a bill image** card accepts a JPG, PNG, or WebP image up to 8 MB.

- The image is sent to `POST /api/bills/extract`.
- The backend uses Google Gemini to extract the supplier bill.
- Returned invoice, date, supplier, and product fields prefill the purchase form.
- Every value must be reviewed before saving.
- The backend must have `GEMINI_API_KEY` configured and needs an internet connection.

The extracted product fields include:

```json
{
  "name": "",
  "batchNumber": "",
  "expiryDate": "",
  "stock": 0,
  "free": 0,
  "unitPrice": 0,
  "mrp": 0,
  "discount": 0,
  "gstPercentage": 0
}
```

### Purchase entry

- Add medicine lines with company, batch, expiry, quantity, free quantity, MRP, rate, discount, and GST.
- Company names are suggested from products already in the catalogue.
- Free quantity is optional and defaults to `0`; free units are added to stock but not charged.
- Salt composition can be attached to the medicine.
- Purchase bills can be edited later; stock changes are applied as audited deltas.
- Purchase bills can be voided only while all received units remain in stock.

### Billing

- Search by medicine, salt or batch number.
- Review the current cart, discounts and totals before checkout.
- Set a custom invoice date at billing time; it defaults to today.
- Change the date of an existing invoice from the sales dashboard.
- Create partial or full sales returns from the rotate icon on any invoice row.
- Choose per-line **Restock** or damaged handling, refund method, reason and return date.
- A return generates a credit-note PDF and appears in **Sales → Returns**.
- Void a return from the returns register to reverse its restocked quantity.
- Invoices with returns are locked against editing or deletion until the return is reversed.
- Generate an invoice PDF from the saved sale snapshot.

### Phone / LAN access

The laptop can act as the server for a phone or another computer on the same Wi-Fi.

1. Build the frontend:

```bash
cd MediGo
npm run build
```

2. Start the backend:

```bash
cd shopbackend
npm start
```

3. Find the laptop IP:

```bash
hostname -I
```

4. On the phone, open:

```text
http://<laptop-ip>:8008
```

The backend serves the built frontend and the API from the same port.

### Optional HTTPS access for phone

The HTTP address above is enough for normal phone use. If you want an encrypted connection, use the optional HTTPS listener.

1. Generate a local certificate for the laptop IP:

```bash
cd shopbackend
./scripts/create-local-cert.sh 192.168.0.104
```

2. Start the backend.
3. On the phone, open:

```text
https://<laptop-ip>:8443
```

4. Accept the self-signed certificate warning once.

For development, `npm run dev` binds to all interfaces, so `http://<laptop-ip>:5173` also works on the LAN.

> This app has no login screen. Only expose it on a trusted home/office Wi-Fi network. If you need access outside the shop, put it behind a VPN or an authenticated reverse proxy.

### Inventory

- Browse batch-level medicine stock.
- Search by medicine name, company, batch number or salt.
- Edit medicine and batch metadata, including company, supplier, bill number and drug schedule.
- See profit margin at MRP in the inventory table, with a live rate + GST breakdown in the edit dialog.
- Use **Adjust stock** for audited quantity changes.
- Review low-stock, out-of-stock, and expiring medicines.
- Open purchase history and edit or void purchase bills.
- Search purchase bills by supplier, invoice number, batch number or date.

### Profit margin

The Inventory table shows the margin at MRP, and the medicine edit dialog shows the full breakdown:

```text
Cost + GST = purchase rate × (1 + GST%)
Profit     = MRP - (cost + GST)
Margin %   = profit ÷ MRP × 100
Markup %   = profit ÷ (cost + GST) × 100
```

Purchase discount is not included in this calculation.

### Discount advisor (command palette only)

Open the command palette and choose **Discount advisor**. Search a medicine to see:

- Cost + GST versus MRP
- Profit and margin at full MRP
- Maximum discount before break-even
- Recommended discount for a target margin
- Profit and margin at a competitor’s discount

The page is intentionally hidden from the sidebar.

The top of the page also includes a **margin dashboard** for the whole inventory:

- Stock-weighted average margin and simple average margin
- Potential profit on current stock
- Stock value at MRP and cost value
- Products below the 10% margin target
- Loss-making products
- Margin distribution by band
- Highest and lowest margin medicines
- Top categories by retail stock value

### Ledger

- General ledger with supplier search and transaction history.
- Date-filtered payments.
- Expiry ledger by supplier.
- Credit notes by supplier.
- Supplier statement PDF generation.

### Insights

- Purchase trends and monthly summaries.
- Medicine order lookup with order count, total quantity, average rate and total purchase value.
- Medicine price history with a searchable chart of GST-inclusive unit price versus MRP over time.
- Top products and supplier activity.
- Outstanding payables and business metrics.

### Prescription compliance

- Set **Drug schedule** to H, H1 or X from **Inventory → Edit medicine**.
- Scheduled medicines require a prescriber name and prescription verification at billing.
- Schedule H1 and X also require a prescription reference or attached prescription.
- View and export the statutory registers from **Compliance → Registers**.

### Backups

- **Settings → Backup & restore** can create, download and restore database backups.
- Automatic backups run daily after 21:00 and keep the latest 30 copies.
- A restore is prepared immediately and applied when the backend is restarted.
- A safety backup of the current database is created before every restore.

### Health check

The backend exposes a lightweight diagnostics endpoint:

```text
GET /api/health
```

It reports database connectivity and query latency, WAL/database sizes, backup status, pending restore, uptime and memory usage. Requests are written as structured JSON logs, and requests or SQL queries above the configured thresholds are logged as warnings.

### Automated tests

```bash
# Backend unit/integration tests
cd shopbackend
npm test

# Frontend unit tests
cd MediGo
npm test

# Frontend browser smoke tests
cd MediGo
npm run test:e2e
```

The Playwright suite starts its own disposable backend on port `8108`, so it never touches the real shop database.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl/Cmd + K` | Open the command palette |
| `Alt + ↑ / ↓` | Move between product rows |
| `Alt + ← / →` | Move between product fields |
| `Ctrl/Cmd + Enter` | Add a product line |
| `Ctrl/Cmd + Shift + A` | Add a product line |
| `Ctrl/Cmd + Shift + Backspace` | Delete the focused product line |
| `Ctrl/Cmd + Shift + S` | Save the purchase bill |

### Command palette shortcuts

Open the palette with `Ctrl/Cmd + K`, then type:

| Type | Opens |
| --- | --- |
| `ai` or `(AI)` | Add Item / purchase invoice |
| `ae` or `(AE)` | Add Expiry |
| `ap` or `(AP)` | Add Payment |
| `ac` or `(AC)` | Add Credit Note |
| `as` or `(AS)` | Add Supplier |
| `allp` | All Payments |

The shortcut opens the section immediately — no Enter needed.

## Theming

The app supports light and dark themes through a theme context and a toggle in the sidebar/header. Dark-mode compatibility styles are defined in `src/index.css`.

## Build and deployment

Create a production build:

```bash
npm run build
```

The output is written to `dist/`.

To deploy:

1. Serve `dist/` from a static web server.
2. Configure SPA fallback to `index.html`.
3. Ensure the backend is reachable at the expected URL, or update the API base URLs and proxy configuration for your environment.

## Troubleshooting

**The frontend loads but API calls fail**

- Confirm the backend is running on port `8008`.
- Check the Vite proxy target in `vite.config.js`.
- Check the API base URLs in `src/services/medicineService.js`.

**Bill image extraction fails**

- Confirm `GEMINI_API_KEY` is set in the backend `.env`.
- Confirm the backend has internet access.
- Use a JPG, PNG, or WebP image under 8 MB.

**Dark-mode text is hard to read**

- Verify the root `.dark` class is present.
- Keep using semantic colors or the existing dark-mode compatibility classes in `src/index.css`.

## Contributing

1. Create a feature branch from `main`.
2. Keep components consistent with the existing structure and styling.
3. Run `npm run lint` and `npm run build` before opening a pull request.
4. Describe the user-facing change and any backend requirements.

## License

MIT

## Author

**Mohammad Muntazir** — MDOT / algoNdev (AND Academy)
