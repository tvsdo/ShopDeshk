<div align="center">

# 🏪 ShopDeshk
### **Manage Your Shop. Grow Your Business.**

[![Version](https://img.shields.io/badge/Version-2.4.0%20FinFlow-4f46e5?style=for-the-badge)](https://github.com/tvsdo/ShopDeshk)
[![Architecture](https://img.shields.io/badge/Backend-Google%20Apps%20Script-059669?style=for-the-badge&logo=google)](https://script.google.com)
[![Database](https://img.shields.io/badge/Database-Google%20Sheets%20%2B%20Drive-10b981?style=for-the-badge&logo=googlesheets)](https://sheets.google.com)
[![UI](https://img.shields.io/badge/UI-FinFlow%20Mobile--First%20PWA-f59e0b?style=for-the-badge)](#)
[![License](https://img.shields.io/badge/Cost-100%25%20Free%20%26%20Serverless-0f172a?style=for-the-badge)](#)

**A complete, zero-cost, multi-tenant POS, Barcode Billing, Thermal Printing, Inventory, Digital Khata, Accounting, Staff Payroll & Multi-Branch ERP built specifically for modern retail shops.**

[Live Demo](https://tvsdo.github.io/ShopDeshk) • [Quick Setup](#-9-step-deployment-guide) • [Core Modules](#-complete-feature-matrix) • [Security Architecture](#-enterprise-security--data-isolation)

</div>

---

## 🌟 Why ShopDeshk?

Most retail management software is either too expensive, requires complex server maintenance, or is too complicated for everyday shopkeepers. **ShopDeshk** transforms **Google Sheets + Google Drive + Google Apps Script** into a blazing-fast, mobile-first Android-style business command center—with **zero monthly server fees** and **zero build tools required**.

---

## 🏗️ System Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    FRONTEND (Single-File index.html)                    │
│  • FinFlow Mobile-First UI  • HTML5 Camera Barcode Scanner              │
│  • 58mm/80mm Thermal Print  • Dynamic UPI QR Engine  • PWA Ready        │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ HTTPS JSON API (CORS-Safe POST/GET)
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│              BACKEND API ROUTER (Google Apps Script Code.gs)            │
│  • Session Token Validator  • Salted SHA-256 Auth  • RBAC Permissions   │
│  • BusinessID Tenant Guard  • Atomic Stock & Khata Ledger Engine        │
└──────────────────┬───────────────────────────────────┬──────────────────┘
                   │                                   │
                   ▼                                   ▼
┌──────────────────────────────────┐ ┌────────────────────────────────────┐
│     GOOGLE SHEETS DATABASE       │ │        GOOGLE DRIVE STORAGE        │
│  • 35 Auto-Initialized Tables    │ │  • Dedicated ShopDeshk_Storage     │
│  • Prefixed IDs (SALE-000001)    │ │  • Product Photos & Bill Receipts  │
│  • Immutable Audit & Stock Logs  │ │  • Controlled File ID & URL Links  │
└──────────────────────────────────┘ └────────────────────────────────────┘
```

---

## 🚀 Complete Feature Matrix

| Module | Key Capabilities |
| :--- | :--- |
| **⚡ Express POS & Camera Scanner** | • Live mobile rear-camera barcode scanning (`EAN-13`, `UPC`, `Code-128`, `QR`) with audio beep<br>• **Home Express Widget:** Scan items and generate bills directly from the Home screen<br>• Auto-detect unknown barcodes and add them to stock + bill in 1 tap<br>• Supports Walk-in, Existing, and inline New Customers |
| **🖨️ Thermal Print & 10 Invoice Designs** | • **Direct 58mm & 80mm Thermal Receipt Engine** for Bluetooth & USB thermal printers<br>• **10 Selectable Invoice Templates** (FinFlow Indigo, Thermal 80mm, Corporate Blue, Royal Emerald, etc.)<br>• 1-tap **WhatsApp Bill Sharing** & PDF export |
| **📲 Dynamic UPI Payment QR** | • Generates a live, exact-amount UPI QR code on every bill & thermal receipt<br>• Pre-configured default UPI (`mobileandmoreshop@ibl`) with instant customization in **Settings** |
| **📦 Smart Inventory & Stock** | • Real-time stock deduction on Sales and increment on Purchases & Returns<br>• Low-stock alert badges, manual stock adjustments, and immutable `StockTransactions` audit trail |
| **📒 Digital Khata Book** | • Separate **Customer Khata** & **Supplier Khata** (`Opening + Udhaar - Payment = Current Due`)<br>• Printable ledger statements and 1-click WhatsApp payment reminders |
| **💸 Cash Book & Expenses** | • Categorized shop expenses with **Google Drive receipt attachment uploads**<br>• Real-time Money In / Money Out register with daily cash closing lock |
| **🧑‍💼 Staff, Attendance & Payroll** | • Employee directory, 1-tap daily attendance (`Present`, `Half Day`, `Late`, `Absent`)<br>• Automated salary slip calculation (`Basic + Bonus + Commission + Overtime - Advance - Deduction`) |
| **🏪 Multi-Branch & RBAC** | • Create multiple store branches and switch active branch context seamlessly<br>• Assign granular module permissions (`Manager`, `Cashier`, `Staff`) + full Security Audit Logs |
| **🛡️ Platform Super Admin** | • Dedicated SaaS Super Admin Console to monitor total businesses, users, branches, and subscriptions |

---

## 🛠️ 9-Step Deployment Guide

### Step 1: Create the Database
1. Go to [Google Sheets](https://sheets.google.com) and create a new blank spreadsheet named **`ShopDeshk_Database`**.

### Step 2: Open Google Apps Script
1. Inside the spreadsheet, click **Extensions → Apps Script** from the top menu.

### Step 3: Install Backend (`Code.gs`)
1. Delete any existing code in `Code.gs`.
2. Copy and paste the entire contents of the provided **`Code.gs`** file and press **`Ctrl + S`** to save.

### Step 4: Run Auto-Initializer (`setupShopDeshk`)
1. In the Apps Script toolbar dropdown, select **`setupShopDeshk`** and click **Run**.
2. This automatically creates all **35 database tabs** with styled headers, seeds roles/permissions/plans, generates a cryptographic server pepper, and creates the **`ShopDeshk_Storage`** folder in Google Drive.

### Step 5: Authorize Google Permissions
1. When prompted, click **Review Permissions → Choose Google Account → Advanced → Go to Project (unsafe) → Allow**.

### Step 6: Deploy as Web App
1. Click **Deploy → New deployment** (or **Manage deployments → Edit → New version** when updating).
2. Select type: **Web app**.
3. Configure:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone` *(Required for frontend API access; all data is protected by ShopDeshk's server-side session tokens).*
4. Click **Deploy**.

### Step 7: Copy Your Web App URL
1. Copy the generated Web App URL (`https://script.google.com/macros/s/.../exec`).

### Step 8: Connect Frontend (`index.html`)
1. Open **`index.html`**, locate `const DEFAULT_API_URL = '...'` near the top of the `<script>` tag, and paste your Web App URL.
2. *(Optional)* You can also set or update the URL anytime directly from the login screen via **Configure Web App URL**.

### Step 9: Host & Launch
- **GitHub Pages:** Upload `index.html` and `manifest.json` to your GitHub repository and enable **Settings → Pages**.
- **Google Sites:** Open Google Sites → **Insert → Embed → Embed code** and paste the contents of `index.html`.
- Open your live URL, click **Create Account**, and launch your shop!

---

## 🔐 Enterprise Security & Data Isolation

- **Zero Secrets in Frontend:** The Google Spreadsheet ID, Drive Folder ID, cryptographic pepper, and password hashes never leave `Code.gs`.
- **Salted SHA-256 Password Hashing:** Plain-text passwords are never stored. Every user gets a unique UUID salt combined with a server-side pepper (`PropertiesService`).
- **Tokenized Sessions:** Logins generate a 72-hour hashed session token. Every protected API call validates `SessionID`, `UserID`, `BusinessID`, and module permissions on the server.
- **Strict Multi-Tenant Isolation:** Users from Business A can never query, modify, or view records belonging to Business B.
- **No Native Browser Popups:** Built with custom modals, confirmation dialogs, and toast notifications—100% compatible with mobile WebViews and Google Sites `<iframe>` embeds.

---

## 🔑 Super Admin Console Access

To manage all registered shops, users, and subscription plans across the platform:

1. On the Login screen, click **Platform Super Admin Console** at the bottom.
2. Sign in with the default credentials initialized by `setupShopDeshk()`:
   - **Email:** `superadmin@shopdeshk.local`
   - **Password:** `Admin@ShopDeshk2026`
3. **Changing Super Admin Credentials:** Open Apps Script → **Project Settings → Script Properties** and update `SUPER_ADMIN_EMAIL` or `SUPER_ADMIN_PASS_HASH`.

---

## ☕ Support the Project

ShopDeshk is built to empower local shopkeepers with enterprise-grade billing and accounting tools for free. If ShopDeshk helps your business grow, consider supporting development with a coffee via UPI: **`mobileandmoreshop@ibl`**.

---

<div align="center">
  <sub>Built with ❤️ for Local Businesses • Powered by Google Apps Script & FinFlow UI</sub>
</div>
