# ShopDeshk — Complete Shop Management System

**Tagline:** *Manage Your Shop. Grow Your Business.*

ShopDeshk is a zero-cost, mobile-first, production-ready POS, Inventory, Digital Khata, Accounting, Staff Payroll, and Multi-Branch Business Management platform powered by **HTML5/CSS3/Vanilla JS**, **Google Apps Script**, **Google Sheets**, and **Google Drive**.

---

## Files Included

1. **`index.html`** — Complete standalone mobile-first Android-style web frontend (HTML + CSS + JS in a single file, compatible with Google Sites `<iframe>` embedding, GitHub Pages, or any static host).
2. **`Code.gs`** — Complete Google Apps Script REST API backend (`doGet` / `doPost`), database auto-initializer (`setupShopDeshk()`), SHA-256 salted password hashing, session validation, multi-tenant business isolation, role-based permissions, and Google Drive file storage.
3. **`README.md`** — Step-by-step deployment and security configuration guide.

---

## Step-by-Step Setup Instructions

1. **Create a Google Sheet**
   - Go to [Google Sheets](https://sheets.google.com) and create a new blank spreadsheet (e.g., `ShopDeshk_Database`).
2. **Open Apps Script**
   - In the top menu, click **Extensions → Apps Script**.
3. **Add `Code.gs`**
   - Delete any placeholder code in `Code.gs` and paste the entire contents of the provided `Code.gs` file. Click **Save** (`Ctrl+S`).
4. **Run `setupShopDeshk()`**
   - In the Apps Script toolbar, select `setupShopDeshk` from the function dropdown and click **Run**.
   - This automatically creates all 35 database sheets with styled header rows, seeds permissions and subscription plans, generates a server-side cryptographic pepper, and creates the `ShopDeshk_Storage` folder in Google Drive.
5. **Authorize Permissions**
   - When prompted by Google, click **Review Permissions → Choose Account → Advanced → Go to Project (unsafe) → Allow** so Apps Script can read/write your Sheets and Drive folder.
6. **Deploy as Web App**
   - Click **Deploy → New deployment**.
   - Select type: **Web app**.
   - Set **Execute as**: `Me` (your Google account).
   - Set **Who has access**: `Anyone` (required so your frontend can call the API; security is enforced by ShopDeshk's server-side session tokens).
   - Click **Deploy**.
7. **Copy Web App URL**
   - Copy the generated `https://script.google.com/macros/s/.../exec` URL.
8. **Add the URL to `index.html` Configuration**
   - Open `index.html`, locate `const DEFAULT_API_URL = 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL';` near the top of the `<script>` tag, and replace `'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL'` with your copied Web App URL.
   - *(Alternatively, open `index.html` in a browser and click **Set Web App URL** on the login screen to save it directly in browser storage).*
9. **Open the Application**
   - Host `index.html` on GitHub Pages, Netlify, your own web server, or embed it directly inside **Google Sites** via **Insert → Embed → Embed code**.
   - Click **Create Account** on the login screen to register your shop!

---

## Super Admin Access & Security Notes

- **Default Super Admin Login** (initialized in Apps Script `PropertiesService`):
  - **Email:** `superadmin@shopdeshk.local`
  - **Initial Password:** `Admin@ShopDeshk2026`
- **Changing Super Admin Credentials:**
  - Open Apps Script → **Project Settings → Script Properties**.
  - Update `SUPER_ADMIN_EMAIL` or generate a new SHA-256 hash (`SHA256(SUPER_ADMIN_SALT + ":" + newPassword + ":" + SERVER_PEPPER)`) and update `SUPER_ADMIN_PASS_HASH`.
- **Zero Secrets in Frontend:**
  - The Google Sheet ID, cryptographic pepper, password hashes, and Drive folder ID never leave `Code.gs`. Every API call validates the user's `SessionID`, `BusinessID`, `BranchID`, and module permissions on the server.

---

## Core Modules Included

- **POS & Billing:** Fast item search, barcode scan input, GST & discount calculation, Walk-in/Existing/Inline New Customer, Cash/UPI/Card/Credit/Partial payments, 10 selectable invoice templates, Print/PDF, and WhatsApp sharing.
- **Inventory & Stock:** Full product catalog, SKU/barcode tracking, low-stock alerts, stock adjustments, and immutable `StockTransactions` ledger.
- **Digital Khata Book:** Separate Customer & Supplier Khata ledgers (`Opening Balance + Udhaar - Payment = Current Due`), printable statements, and WhatsApp payment reminders.
- **Purchases & Returns:** Supplier bills, automatic stock increments, Sales Returns (stock restore), and Purchase Returns (stock deduction).
- **Expenses & Cash Book:** Categorized shop expenses with Google Drive receipt uploads, Money In/Out cash register, and daily cash closing.
- **Staff, Attendance & Salary:** Employee directory, daily attendance marking (`Present`, `Absent`, `Half Day`, `Leave`, `Late`), and automated net salary calculation (`Basic + Bonus + Commission + Overtime - Advance - Deduction`).
- **Multi-Branch, RBAC & Audit Logs:** Create multiple branches, switch active branch context, assign granular module permissions to staff logins, and inspect full audit trails.