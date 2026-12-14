/**
 * ============================================================================
 * ShopDeshk - Complete Production-Ready Backend (Code.gs)
 * Tagline: Manage Your Shop. Grow Your Business.
 * Architecture: Google Apps Script Web App API + Google Sheets DB + Google Drive Storage
 * ============================================================================
 */

const APP_NAME = 'ShopDeshk';
const APP_VERSION = '2.4.0';
const SESSION_TTL_HOURS = 72;

// Sheet Definitions & Fixed Headers
const SCHEMA = {
  Settings: ['SettingID', 'BusinessID', 'Key', 'Value', 'UpdatedAt', 'UpdatedBy'],
  Businesses: ['BusinessID', 'BusinessName', 'OwnerName', 'Mobile', 'Email', 'BusinessType', 'GSTIN', 'Address', 'City', 'State', 'PinCode', 'LogoURL', 'PlanID', 'Status', 'CreatedAt'],
  Branches: ['BranchID', 'BusinessID', 'BranchName', 'ManagerUserID', 'Mobile', 'Address', 'City', 'IsDefault', 'Status', 'CreatedAt'],
  Users: ['UserID', 'BusinessID', 'BranchID', 'Name', 'Mobile', 'Email', 'PasswordHash', 'Salt', 'RoleID', 'PermissionsJSON', 'Status', 'LastLogin', 'CreatedAt'],
  Roles: ['RoleID', 'BusinessID', 'RoleName', 'Description', 'DefaultPermissionsJSON', 'IsSystem'],
  Permissions: ['PermissionKey', 'Module', 'Action', 'Description'],
  Employees: ['EmployeeID', 'BusinessID', 'BranchID', 'Name', 'Mobile', 'Address', 'JoiningDate', 'Designation', 'BasicSalary', 'CommissionRate', 'Status', 'CreatedAt'],
  Attendance: ['AttendanceID', 'BusinessID', 'BranchID', 'EmployeeID', 'Date', 'Status', 'CheckIn', 'CheckOut', 'OvertimeHours', 'Note', 'RecordedBy'],
  Salaries: ['SalaryID', 'BusinessID', 'BranchID', 'EmployeeID', 'MonthYear', 'BasicSalary', 'Bonus', 'Commission', 'OvertimePay', 'AdvanceDeducted', 'OtherDeduction', 'NetSalary', 'PaymentMode', 'Status', 'PaidDate', 'CreatedAt'],
  Customers: ['CustomerID', 'BusinessID', 'BranchID', 'Name', 'Mobile', 'Email', 'GSTIN', 'Address', 'OpeningBalance', 'TotalPurchase', 'TotalPaid', 'CurrentDue', 'IsDemo', 'CreatedAt'],
  Suppliers: ['SupplierID', 'BusinessID', 'BranchID', 'Name', 'Company', 'Mobile', 'Email', 'GSTIN', 'Address', 'OpeningBalance', 'TotalPurchase', 'TotalPaid', 'CurrentDue', 'IsDemo', 'CreatedAt'],
  Products: ['ProductID', 'BusinessID', 'BranchID', 'Name', 'Category', 'Brand', 'SKU', 'Barcode', 'Unit', 'PurchasePrice', 'SellingPrice', 'MRP', 'OpeningStock', 'CurrentStock', 'MinStock', 'GSTRate', 'SupplierID', 'ImageURL', 'ImageFileID', 'IsDemo', 'CreatedAt'],
  Categories: ['CategoryID', 'BusinessID', 'Name', 'Description', 'CreatedAt'],
  Brands: ['BrandID', 'BusinessID', 'Name', 'Description', 'CreatedAt'],
  Inventory: ['InventoryID', 'BusinessID', 'BranchID', 'ProductID', 'StockQty', 'ReorderLevel', 'LastUpdated'],
  StockTransactions: ['StockTxID', 'BusinessID', 'BranchID', 'ProductID', 'ProductName', 'Type', 'QtyChange', 'BalanceAfter', 'ReferenceID', 'Note', 'CreatedBy', 'CreatedAt'],
  Sales: ['SaleID', 'BusinessID', 'BranchID', 'InvoiceNo', 'SaleDate', 'CustomerID', 'CustomerName', 'CustomerMobile', 'SubTotal', 'DiscountTotal', 'TaxTotal', 'GrandTotal', 'PaidAmount', 'DueAmount', 'PaymentMode', 'CouponCode', 'Status', 'Notes', 'CreatedBy', 'IsDemo', 'CreatedAt'],
  SaleItems: ['SaleItemID', 'SaleID', 'BusinessID', 'ProductID', 'ProductName', 'Qty', 'UnitPrice', 'Discount', 'GSTRate', 'TaxAmount', 'LineTotal'],
  Purchases: ['PurchaseID', 'BusinessID', 'BranchID', 'SupplierInvoiceNo', 'PurchaseDate', 'SupplierID', 'SupplierName', 'SubTotal', 'DiscountTotal', 'TaxTotal', 'GrandTotal', 'PaidAmount', 'DueAmount', 'PaymentMode', 'Status', 'Notes', 'CreatedBy', 'IsDemo', 'CreatedAt'],
  PurchaseItems: ['PurchaseItemID', 'PurchaseID', 'BusinessID', 'ProductID', 'ProductName', 'Qty', 'PurchasePrice', 'Discount', 'GSTRate', 'TaxAmount', 'LineTotal'],
  Payments: ['PaymentID', 'BusinessID', 'BranchID', 'PartyType', 'PartyID', 'PartyName', 'Direction', 'Amount', 'PaymentMode', 'ReferenceID', 'PaymentDate', 'Note', 'CreatedBy', 'CreatedAt'],
  CustomerKhata: ['KhataTxID', 'BusinessID', 'BranchID', 'CustomerID', 'CustomerName', 'TxType', 'Amount', 'BalanceAfter', 'ReferenceID', 'Note', 'TxDate', 'CreatedBy'],
  SupplierKhata: ['KhataTxID', 'BusinessID', 'BranchID', 'SupplierID', 'SupplierName', 'TxType', 'Amount', 'BalanceAfter', 'ReferenceID', 'Note', 'TxDate', 'CreatedBy'],
  Expenses: ['ExpenseID', 'BusinessID', 'BranchID', 'ExpenseDate', 'Category', 'Amount', 'PaymentMode', 'Description', 'AttachmentURL', 'AttachmentFileID', 'CreatedBy', 'IsDemo', 'CreatedAt'],
  CashTransactions: ['CashTxID', 'BusinessID', 'BranchID', 'TxDate', 'Direction', 'Category', 'Amount', 'PaymentMode', 'ReferenceID', 'Description', 'IsClosed', 'CreatedBy', 'CreatedAt'],
  Coupons: ['CouponID', 'BusinessID', 'Code', 'DiscountType', 'DiscountValue', 'MinPurchase', 'MaxDiscount', 'StartDate', 'ExpiryDate', 'UsageLimit', 'UsedCount', 'IsActive', 'CreatedAt'],
  SalesReturns: ['SaleReturnID', 'BusinessID', 'BranchID', 'SaleID', 'InvoiceNo', 'CustomerID', 'ProductID', 'ProductName', 'Qty', 'RefundAmount', 'RefundMode', 'Reason', 'ReturnDate', 'CreatedBy'],
  PurchaseReturns: ['PurchaseReturnID', 'BusinessID', 'BranchID', 'PurchaseID', 'SupplierID', 'ProductID', 'ProductName', 'Qty', 'RefundAmount', 'RefundMode', 'Reason', 'ReturnDate', 'CreatedBy'],
  Invoices: ['InvoiceID', 'BusinessID', 'BranchID', 'SaleID', 'InvoiceNo', 'TemplateID', 'CustomerName', 'GrandTotal', 'PaidAmount', 'DueAmount', 'GeneratedAt'],
  Notifications: ['NotificationID', 'BusinessID', 'BranchID', 'Type', 'Title', 'Message', 'IsRead', 'ReferenceID', 'CreatedAt'],
  AuditLogs: ['AuditID', 'BusinessID', 'BranchID', 'UserID', 'UserName', 'Action', 'Module', 'RecordID', 'Details', 'Timestamp'],
  Subscriptions: ['SubscriptionID', 'BusinessID', 'PlanID', 'PlanName', 'StartDate', 'EndDate', 'AmountPaid', 'Status', 'CreatedAt'],
  Plans: ['PlanID', 'PlanName', 'PriceMonthly', 'MaxBranches', 'MaxUsers', 'MaxProducts', 'FeaturesJSON', 'IsActive'],
  SupportTickets: ['TicketID', 'BusinessID', 'UserID', 'Subject', 'Message', 'Priority', 'Status', 'AdminReply', 'CreatedAt'],
  Sessions: ['SessionID', 'TokenHash', 'UserID', 'BusinessID', 'BranchID', 'Role', 'CreatedAt', 'ExpiresAt', 'IsActive']
};

const ALL_PERMISSION_MODULES = [
  'Sales', 'Purchase', 'Inventory', 'Customers', 'Suppliers',
  'Khata', 'Expenses', 'Cash', 'Staff', 'Salary', 'Reports', 'Settings'
];

// ============================================================================
// 1. INITIAL SETUP & DATABASE BOOTSTRAP
// ============================================================================

/**
 * Run this function manually once from the Apps Script Editor to initialize
 * all sheets, headers, default roles, permissions, plans, Drive folders,
 * and system security keys.
 */
function setupShopDeshk() {
  const ss = getSpreadsheet_();
  const sheetNames = Object.keys(SCHEMA);

  sheetNames.forEach(name => {
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    const headers = SCHEMA[name];
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight('bold')
        .setBackground('#0f172a')
        .setFontColor('#ffffff');
      sheet.setFrozenRows(1);
    }
  });

  // Remove default Sheet1 if empty
  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && defaultSheet.getLastRow() === 0 && ss.getSheets().length > 1) {
    ss.deleteSheet(defaultSheet);
  }

  // Initialize Script Properties (Secrets & Drive Folder)
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SERVER_PEPPER')) {
    props.setProperty('SERVER_PEPPER', Utilities.getUuid() + '-' + Utilities.getUuid());
  }
  if (!props.getProperty('SUPER_ADMIN_EMAIL')) {
    props.setProperty('SUPER_ADMIN_EMAIL', 'superadmin@shopdeshk.local');
  }
  if (!props.getProperty('SUPER_ADMIN_PASS_HASH')) {
    const adminSalt = Utilities.getUuid();
    // Default Super Admin credentials: superadmin@shopdeshk.local / Admin@ShopDeshk2026
    // Change via Script Properties SUPER_ADMIN_PASS_HASH & SUPER_ADMIN_SALT after setup
    const adminHash = hashPassword_('Admin@ShopDeshk2026', adminSalt, props.getProperty('SERVER_PEPPER'));
    props.setProperty('SUPER_ADMIN_SALT', adminSalt);
    props.setProperty('SUPER_ADMIN_PASS_HASH', adminHash);
  }

  // Create dedicated Google Drive folder for ShopDeshk uploads
  let folderId = props.getProperty('DRIVE_FOLDER_ID');
  if (!folderId) {
    const folder = DriveApp.createFolder('ShopDeshk_Storage');
    folderId = folder.getId();
    props.setProperty('DRIVE_FOLDER_ID', folderId);
  }

  // Seed Permissions if empty
  const permSheet = ss.getSheetByName('Permissions');
  if (permSheet.getLastRow() <= 1) {
    const permRows = [];
    ALL_PERMISSION_MODULES.forEach(mod => {
      ['view', 'create', 'edit', 'delete'].forEach(act => {
        permRows.push([`${mod.toLowerCase()}.${act}`, mod, act, `${act.toUpperCase()} access for ${mod}`]);
      });
    });
    permSheet.getRange(2, 1, permRows.length, 4).setValues(permRows);
  }

  // Seed Subscription Plans if empty
  const planSheet = ss.getSheetByName('Plans');
  if (planSheet.getLastRow() <= 1) {
    const plans = [
      ['PLN-000001', 'Starter Free', 0, 1, 2, 500, JSON.stringify({ multiBranch: false, reports: 'basic' }), true],
      ['PLN-000002', 'Vyapar Pro', 299, 3, 10, 10000, JSON.stringify({ multiBranch: true, reports: 'advanced' }), true],
      ['PLN-000003', 'Enterprise Unlimited', 799, 25, 100, 100000, JSON.stringify({ multiBranch: true, reports: 'all', prioritySupport: true }), true]
    ];
    planSheet.getRange(2, 1, plans.length, 8).setValues(plans);
  }

  Logger.log('ShopDeshk setup completed successfully. Spreadsheet ID: ' + ss.getId());
  return { success: true, message: 'ShopDeshk initialized successfully.', spreadsheetId: ss.getId() };
}

function getSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  let ssId = props.getProperty('SPREADSHEET_ID');
  let ss = null;
  if (ssId) {
    try {
      ss = SpreadsheetApp.openById(ssId);
    } catch (e) {
      ss = null;
    }
  }
  if (!ss) {
    try {
      ss = SpreadsheetApp.getActiveSpreadsheet();
    } catch (e) {
      ss = null;
    }
  }
  if (!ss) {
    ss = SpreadsheetApp.create('ShopDeshk_Database');
  }
  props.setProperty('SPREADSHEET_ID', ss.getId());
  return ss;
}

function ensureInitialized_() {
  const ss = getSpreadsheet_();
  if (!ss.getSheetByName('Users') || !ss.getSheetByName('Sessions')) {
    setupShopDeshk();
  }
}

// ============================================================================
// 2. HTTP ENTRYPOINTS & API ROUTER
// ============================================================================

function doGet(e) {
  return handleRequest_(e, 'GET');
}

function doPost(e) {
  return handleRequest_(e, 'POST');
}

function handleRequest_(e, method) {
  try {
    ensureInitialized_();
    let params = (e && e.parameter) ? Object.assign({}, e.parameter) : {};
    let body = {};

    if (e && e.postData && e.postData.contents) {
      try {
        body = JSON.parse(e.postData.contents);
      } catch (parseErr) {
        body = {};
      }
    }

    const payload = Object.assign({}, params, body);
    const action = (payload.action || '').trim();

    if (!action) {
      return jsonResponse_({
        success: true,
        message: 'ShopDeshk API Online',
        data: { app: APP_NAME, version: APP_VERSION, timestamp: new Date().toISOString() }
      });
    }

    // Public endpoints (no session required)
    const publicActions = {
      ping: () => ({ success: true, message: 'Pong', data: { version: APP_VERSION } }),
      register: () => actionRegister_(payload),
      login: () => actionLogin_(payload),
      forgotPassword: () => actionForgotPassword_(payload),
      superAdminLogin: () => actionSuperAdminLogin_(payload),
      lookupBarcodeGoogle: () => actionLookupBarcodeGoogle_(payload)
    };

    if (publicActions[action]) {
      return jsonResponse_(publicActions[action]());
    }

    // Validate Session for all protected routes
    const session = validateSession_(payload.token);
    if (!session) {
      return jsonResponse_({
        success: false,
        code: 'UNAUTHORIZED',
        message: 'Session expired or invalid. Please log in again.'
      });
    }

    // Super Admin routes
    if (session.role === 'SUPER_ADMIN') {
      return jsonResponse_(routeSuperAdmin_(action, payload, session));
    }

    // Business User routes
    return jsonResponse_(routeBusinessAction_(action, payload, session));

  } catch (err) {
    return jsonResponse_({
      success: false,
      message: err && err.message ? err.message : 'Unexpected server error occurred.'
    });
  }
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function routeBusinessAction_(action, payload, session) {
  const routes = {
    logout: () => actionLogout_(payload.token, session),
    getDashboard: () => actionGetDashboard_(payload, session),
    // Customers
    getCustomers: () => getBusinessRows_('Customers', session, payload),
    saveCustomer: () => actionSaveCustomer_(payload, session, false),
    updateCustomer: () => actionSaveCustomer_(payload, session, true),
    deleteCustomer: () => actionDeleteRecord_('Customers', 'CustomerID', payload.CustomerID, 'Customers', session),
    // Suppliers
    getSuppliers: () => getBusinessRows_('Suppliers', session, payload),
    saveSupplier: () => actionSaveSupplier_(payload, session),
    deleteSupplier: () => actionDeleteRecord_('Suppliers', 'SupplierID', payload.SupplierID, 'Suppliers', session),
    // Products & Inventory
    getProducts: () => getBusinessRows_('Products', session, payload),
    saveProduct: () => actionSaveProduct_(payload, session, false),
    updateProduct: () => actionSaveProduct_(payload, session, true),
    deleteProduct: () => actionDeleteRecord_('Products', 'ProductID', payload.ProductID, 'Inventory', session),
    getInventory: () => actionGetInventory_(payload, session),
    adjustStock: () => actionAdjustStock_(payload, session),
    getCategories: () => getBusinessRows_('Categories', session, payload),
    saveCategory: () => actionSaveSimpleMaster_('Categories', 'CategoryID', 'CAT', payload, session),
    getBrands: () => getBusinessRows_('Brands', session, payload),
    saveBrand: () => actionSaveSimpleMaster_('Brands', 'BrandID', 'BRD', payload, session),
    // Sales & POS
    createSale: () => actionCreateSale_(payload, session),
    getSales: () => getBusinessRows_('Sales', session, payload),
    getSale: () => actionGetSaleDetail_(payload, session),
    // Purchases
    createPurchase: () => actionCreatePurchase_(payload, session),
    getPurchases: () => getBusinessRows_('Purchases', session, payload),
    getPurchase: () => actionGetPurchaseDetail_(payload, session),
    // Payments
    createPayment: () => actionCreatePayment_(payload, session),
    getPayments: () => getBusinessRows_('Payments', session, payload),
    // Khata
    getKhata: () => actionGetKhata_(payload, session),
    addKhataTransaction: () => actionAddKhataTransaction_(payload, session),
    // Expenses & Cash Book
    getExpenses: () => getBusinessRows_('Expenses', session, payload),
    saveExpense: () => actionSaveExpense_(payload, session),
    getCashTransactions: () => actionGetCashBook_(payload, session),
    saveCashTransaction: () => actionSaveCashTransaction_(payload, session),
    closeDailyCash: () => actionCloseDailyCash_(payload, session),
    // Staff, Attendance, Salary
    getEmployees: () => getBusinessRows_('Employees', session, payload),
    saveEmployee: () => actionSaveEmployee_(payload, session),
    getAttendance: () => getBusinessRows_('Attendance', session, payload),
    saveAttendance: () => actionSaveAttendance_(payload, session),
    getSalaries: () => getBusinessRows_('Salaries', session, payload),
    saveSalary: () => actionSaveSalary_(payload, session),
    // Coupons & Returns
    getCoupons: () => getBusinessRows_('Coupons', session, payload),
    saveCoupon: () => actionSaveCoupon_(payload, session),
    getSalesReturns: () => getBusinessRows_('SalesReturns', session, payload),
    createSalesReturn: () => actionCreateSalesReturn_(payload, session),
    getPurchaseReturns: () => getBusinessRows_('PurchaseReturns', session, payload),
    createPurchaseReturn: () => actionCreatePurchaseReturn_(payload, session),
    // Reports, Notifications, Settings, Users, Branches, Logs, Backup, Demo, Upload
    getReports: () => actionGetReports_(payload, session),
    getNotifications: () => actionGetNotifications_(payload, session),
    markNotificationRead: () => actionMarkNotificationRead_(payload, session),
    getSettings: () => actionGetSettings_(session),
    saveSettings: () => actionSaveSettings_(payload, session),
    getUsers: () => actionGetUsers_(session),
    saveUser: () => actionSaveUser_(payload, session, false),
    updateUser: () => actionSaveUser_(payload, session, true),
    getBranches: () => getBusinessRows_('Branches', session, payload),
    saveBranch: () => actionSaveBranch_(payload, session),
    switchBranch: () => actionSwitchBranch_(payload, session),
    getAuditLogs: () => getBusinessRows_('AuditLogs', session, payload),
    backupData: () => actionBackupData_(session),
    uploadFile: () => actionUploadFile_(payload, session),
    seedDemoData: () => actionSeedDemoData_(session),
    clearDemoData: () => actionClearDemoData_(session)
  };

  if (!routes[action]) {
    return { success: false, message: 'Unknown API action: ' + action };
  }
  return routes[action]();
}

// ============================================================================
// 3. SECURITY, HASHING, SESSION & PERMISSION HELPERS
// ============================================================================

function hashPassword_(password, salt, pepper) {
  const raw = `${salt}:${password}:${pepper}`;
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8);
  return digest.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}

function hashToken_(token) {
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token, Utilities.Charset.UTF_8);
  return digest.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}

function generateUniqueId_(sheetName, prefix) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties();
    const counterKey = `SEQ_${sheetName}_${prefix}`;
    let seq = parseInt(props.getProperty(counterKey) || '0', 10);

    // Also scan existing sheet IDs to ensure monotonic uniqueness
    const rows = getAllRows_(sheetName);
    rows.forEach(r => {
      const firstVal = String(Object.values(r)[0] || '');
      if (firstVal.startsWith(prefix + '-')) {
        const num = parseInt(firstVal.split('-')[1], 10);
        if (!isNaN(num) && num > seq) seq = num;
      }
    });

    seq += 1;
    props.setProperty(counterKey, String(seq));
    return `${prefix}-${String(seq).padStart(6, '0')}`;
  } finally {
    lock.releaseLock();
  }
}

function createSession_(userId, businessId, branchId, role) {
  const rawToken = Utilities.getUuid() + '-' + Utilities.getUuid();
  const tokenHash = hashToken_(rawToken);
  const sessionId = generateUniqueId_('Sessions', 'SES');
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_HOURS * 3600 * 1000);

  appendRow_('Sessions', {
    SessionID: sessionId,
    TokenHash: tokenHash,
    UserID: userId,
    BusinessID: businessId,
    BranchID: branchId,
    Role: role,
    CreatedAt: now.toISOString(),
    ExpiresAt: expires.toISOString(),
    IsActive: true
  });

  return { token: rawToken, sessionId: sessionId, expiresAt: expires.toISOString() };
}

function validateSession_(rawToken) {
  if (!rawToken) return null;
  const tokenHash = hashToken_(String(rawToken).trim());
  const sessions = getAllRows_('Sessions');
  const now = new Date();

  for (let i = sessions.length - 1; i >= 0; i--) {
    const s = sessions[i];
    if (s.TokenHash === tokenHash && String(s.IsActive) === 'true') {
      if (new Date(s.ExpiresAt) > now) {
        return {
          sessionId: s.SessionID,
          userId: s.UserID,
          businessId: s.BusinessID,
          branchId: s.BranchID,
          role: s.Role
        };
      }
    }
  }
  return null;
}

function hasPermission_(session, moduleName, actionType) {
  if (session.role === 'OWNER' || session.role === 'SUPER_ADMIN') return true;
  const users = getAllRows_('Users');
  const user = users.find(u => u.UserID === session.userId && u.BusinessID === session.businessId);
  if (!user || String(user.Status) !== 'Active') return false;
  try {
    const perms = JSON.parse(user.PermissionsJSON || '{}');
    if (perms[moduleName] === true) return true;
    if (perms[moduleName] && perms[moduleName][actionType]) return true;
  } catch (e) {
    return false;
  }
  return false;
}

function assertPermission_(session, moduleName, actionType) {
  if (!hasPermission_(session, moduleName, actionType)) {
    throw new Error(`Access denied: You do not have permission for ${moduleName} (${actionType}).`);
  }
}

function writeAuditLog_(session, action, moduleName, recordId, details) {
  try {
    const auditId = generateUniqueId_('AuditLogs', 'AUD');
    appendRow_('AuditLogs', {
      AuditID: auditId,
      BusinessID: session.businessId || 'SYSTEM',
      BranchID: session.branchId || '',
      UserID: session.userId || 'SYSTEM',
      UserName: session.userName || session.role || 'User',
      Action: action,
      Module: moduleName,
      RecordID: recordId || '',
      Details: details || '',
      Timestamp: new Date().toISOString()
    });
  } catch (e) {
    // Non-blocking audit failure
  }
}

function createNotification_(businessId, branchId, type, title, message, refId) {
  const notifId = generateUniqueId_('Notifications', 'NTF');
  appendRow_('Notifications', {
    NotificationID: notifId,
    BusinessID: businessId,
    BranchID: branchId || '',
    Type: type,
    Title: title,
    Message: message,
    IsRead: false,
    ReferenceID: refId || '',
    CreatedAt: new Date().toISOString()
  });
}

// ============================================================================
// 4. GENERIC SHEET DATA ACCESS LAYER
// ============================================================================

function getAllRows_(sheetName) {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];

  const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const headers = values[0];
  const rows = [];

  for (let i = 1; i < values.length; i++) {
    const obj = { _rowIndex: i + 1 };
    for (let j = 0; j < headers.length; j++) {
      let val = values[i][j];
      if (val instanceof Date) {
        val = val.toISOString();
      }
      obj[headers[j]] = val;
    }
    rows.push(obj);
  }
  return rows;
}

function appendRow_(sheetName, dataObj) {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(sheetName);
  const headers = SCHEMA[sheetName];
  const row = headers.map(h => (dataObj[h] !== undefined && dataObj[h] !== null) ? dataObj[h] : '');
  sheet.appendRow(row);
}

function updateRowById_(sheetName, idColumn, idValue, updatesObj) {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(sheetName);
  const headers = SCHEMA[sheetName];
  const rows = getAllRows_(sheetName);
  const target = rows.find(r => String(r[idColumn]) === String(idValue));
  if (!target) return false;

  const updatedRow = headers.map(h => {
    if (updatesObj.hasOwnProperty(h)) return updatesObj[h];
    return target[h] !== undefined ? target[h] : '';
  });
  sheet.getRange(target._rowIndex, 1, 1, headers.length).setValues([updatedRow]);
  return true;
}

function deleteRowById_(sheetName, idColumn, idValue, businessId) {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(sheetName);
  const rows = getAllRows_(sheetName);
  const target = rows.find(r => String(r[idColumn]) === String(idValue) && (!businessId || r.BusinessID === businessId));
  if (!target) return false;
  sheet.deleteRow(target._rowIndex);
  return true;
}

function getBusinessRows_(sheetName, session, payload) {
  const rows = getAllRows_(sheetName).filter(r => r.BusinessID === session.businessId);
  const branchFilter = payload && payload.branchId ? payload.branchId : null;
  const filtered = (branchFilter && branchFilter !== 'ALL' && rows.length && rows[0].hasOwnProperty('BranchID'))
    ? rows.filter(r => !r.BranchID || r.BranchID === branchFilter)
    : rows;
  filtered.forEach(r => delete r._rowIndex);
  return { success: true, message: 'Fetched ' + sheetName, data: filtered.reverse() };
}

function actionDeleteRecord_(sheetName, idCol, idVal, moduleName, session) {
  assertPermission_(session, moduleName, 'delete');
  if (!idVal) return { success: false, message: 'Record ID is required.' };
  const ok = deleteRowById_(sheetName, idCol, idVal, session.businessId);
  if (!ok) return { success: false, message: 'Record not found.' };
  writeAuditLog_(session, 'DELETE', moduleName, idVal, `Deleted ${idVal} from ${sheetName}`);
  return { success: true, message: 'Record deleted successfully.' };
}

// ============================================================================
// 5. AUTHENTICATION & REGISTRATION
// ============================================================================

function actionRegister_(payload) {
  const businessName = String(payload.businessName || '').trim();
  const ownerName = String(payload.ownerName || '').trim();
  const mobile = String(payload.mobile || '').trim();
  const email = String(payload.email || '').trim().toLowerCase();
  const password = String(payload.password || '');
  const businessType = String(payload.businessType || 'Retail Store').trim();
  const address = String(payload.address || '').trim();
  const city = String(payload.city || '').trim();
  const state = String(payload.state || '').trim();
  const pinCode = String(payload.pinCode || '').trim();

  if (!businessName || !ownerName || !mobile || !password) {
    return { success: false, message: 'Business Name, Owner Name, Mobile, and Password are required.' };
  }
  if (password.length < 6) {
    return { success: false, message: 'Password must be at least 6 characters.' };
  }

  const users = getAllRows_('Users');
  if (users.some(u => String(u.Mobile) === mobile || (email && String(u.Email).toLowerCase() === email))) {
    return { success: false, message: 'An account with this Mobile or Email already exists.' };
  }

  const now = new Date().toISOString();
  const businessId = generateUniqueId_('Businesses', 'BUS');
  const branchId = generateUniqueId_('Branches', 'BRN');
  const userId = generateUniqueId_('Users', 'USR');

  const props = PropertiesService.getScriptProperties();
  const pepper = props.getProperty('SERVER_PEPPER');
  const salt = Utilities.getUuid();
  const passHash = hashPassword_(password, salt, pepper);

  const fullPerms = {};
  ALL_PERMISSION_MODULES.forEach(m => {
    fullPerms[m] = { view: true, create: true, edit: true, delete: true };
  });

  // 1. Create Business
  appendRow_('Businesses', {
    BusinessID: businessId,
    BusinessName: businessName,
    OwnerName: ownerName,
    Mobile: mobile,
    Email: email,
    BusinessType: businessType,
    GSTIN: '',
    Address: address,
    City: city,
    State: state,
    PinCode: pinCode,
    LogoURL: '',
    PlanID: 'PLN-000001',
    Status: 'Active',
    CreatedAt: now
  });

  // 2. Create Default Main Branch
  appendRow_('Branches', {
    BranchID: branchId,
    BusinessID: businessId,
    BranchName: 'Main Branch',
    ManagerUserID: userId,
    Mobile: mobile,
    Address: address,
    City: city,
    IsDefault: true,
    Status: 'Active',
    CreatedAt: now
  });

  // 3. Create Owner Role & User
  const ownerRoleId = generateUniqueId_('Roles', 'ROL');
  appendRow_('Roles', {
    RoleID: ownerRoleId,
    BusinessID: businessId,
    RoleName: 'OWNER',
    Description: 'Full business owner privileges',
    DefaultPermissionsJSON: JSON.stringify(fullPerms),
    IsSystem: true
  });

  appendRow_('Users', {
    UserID: userId,
    BusinessID: businessId,
    BranchID: branchId,
    Name: ownerName,
    Mobile: mobile,
    Email: email,
    PasswordHash: passHash,
    Salt: salt,
    RoleID: 'OWNER',
    PermissionsJSON: JSON.stringify(fullPerms),
    Status: 'Active',
    LastLogin: now,
    CreatedAt: now
  });

  // 4. Default Business Settings
  const defaultSettings = [
    ['invoice_template', 'TPL-01'],
    ['currency_symbol', '₹'],
    ['tax_mode', 'GST'],
    ['invoice_terms', 'Goods once sold will not be taken back without original bill.'],
    ['whatsapp_footer', 'Thank you for shopping with ' + businessName + '!'],
    ['low_stock_alert', 'true']
  ];
  defaultSettings.forEach(([k, v]) => {
    appendRow_('Settings', {
      SettingID: generateUniqueId_('Settings', 'SET'),
      BusinessID: businessId,
      Key: k,
      Value: v,
      UpdatedAt: now,
      UpdatedBy: userId
    });
  });

  // 5. Create Initial Subscription
  const subEnd = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString();
  appendRow_('Subscriptions', {
    SubscriptionID: generateUniqueId_('Subscriptions', 'SUB'),
    BusinessID: businessId,
    PlanID: 'PLN-000001',
    PlanName: 'Starter Free',
    StartDate: now,
    EndDate: subEnd,
    AmountPaid: 0,
    Status: 'Active',
    CreatedAt: now
  });

  const session = createSession_(userId, businessId, branchId, 'OWNER');
  writeAuditLog_({ businessId, branchId, userId, userName: ownerName }, 'REGISTER', 'Auth', businessId, 'New business registered: ' + businessName);

  return {
    success: true,
    message: 'ShopDeshk account created successfully!',
    data: {
      token: session.token,
      expiresAt: session.expiresAt,
      user: {
        userId, businessId, branchId,
        name: ownerName, mobile, email,
        role: 'OWNER', permissions: fullPerms
      },
      business: {
        businessId, businessName, ownerName, mobile, email, businessType, address, city, state, pinCode
      },
      branch: { branchId, branchName: 'Main Branch' }
    }
  };
}

function actionLogin_(payload) {
  const identifier = String(payload.identifier || payload.mobile || payload.email || '').trim().toLowerCase();
  const password = String(payload.password || '');

  if (!identifier || !password) {
    return { success: false, message: 'Please enter Mobile/Email and Password.' };
  }

  const users = getAllRows_('Users');
  const user = users.find(u =>
    String(u.Mobile).trim().toLowerCase() === identifier ||
    String(u.Email).trim().toLowerCase() === identifier
  );

  if (!user) {
    return { success: false, message: 'Invalid credentials. Account not found.' };
  }
  if (String(user.Status) !== 'Active') {
    return { success: false, message: 'Your user account is inactive. Contact your shop owner.' };
  }

  const props = PropertiesService.getScriptProperties();
  const pepper = props.getProperty('SERVER_PEPPER');
  const computedHash = hashPassword_(password, user.Salt, pepper);

  if (computedHash !== user.PasswordHash) {
    return { success: false, message: 'Incorrect password. Please try again.' };
  }

  const businesses = getAllRows_('Businesses');
  const biz = businesses.find(b => b.BusinessID === user.BusinessID);
  if (!biz || String(biz.Status) !== 'Active') {
    return { success: false, message: 'This business account is suspended or inactive.' };
  }

  const branches = getAllRows_('Branches').filter(br => br.BusinessID === user.BusinessID && String(br.Status) === 'Active');
  const activeBranch = branches.find(br => br.BranchID === user.BranchID) || branches[0] || { BranchID: '', BranchName: 'Main Branch' };

  updateRowById_('Users', 'UserID', user.UserID, { LastLogin: new Date().toISOString() });

  const session = createSession_(user.UserID, user.BusinessID, activeBranch.BranchID, user.RoleID);
  writeAuditLog_({ businessId: user.BusinessID, branchId: activeBranch.BranchID, userId: user.UserID, userName: user.Name }, 'LOGIN', 'Auth', user.UserID, 'User logged in');

  let perms = {};
  try { perms = JSON.parse(user.PermissionsJSON || '{}'); } catch (e) {}

  return {
    success: true,
    message: 'Welcome back, ' + user.Name + '!',
    data: {
      token: session.token,
      expiresAt: session.expiresAt,
      user: {
        userId: user.UserID,
        businessId: user.BusinessID,
        branchId: activeBranch.BranchID,
        name: user.Name,
        mobile: user.Mobile,
        email: user.Email,
        role: user.RoleID,
        permissions: perms
      },
      business: biz,
      branch: activeBranch,
      branches: branches
    }
  };
}

function actionLogout_(rawToken, session) {
  if (rawToken) {
    const tokenHash = hashToken_(String(rawToken).trim());
    const sessions = getAllRows_('Sessions');
    const target = sessions.find(s => s.TokenHash === tokenHash);
    if (target) {
      updateRowById_('Sessions', 'SessionID', target.SessionID, { IsActive: false });
    }
  }
  writeAuditLog_(session, 'LOGOUT', 'Auth', session.userId, 'User logged out');
  return { success: true, message: 'Logged out safely.' };
}

function actionForgotPassword_(payload) {
  const identifier = String(payload.identifier || '').trim().toLowerCase();
  if (!identifier) return { success: false, message: 'Enter your registered mobile or email.' };
  const users = getAllRows_('Users');
  const user = users.find(u => String(u.Mobile).toLowerCase() === identifier || String(u.Email).toLowerCase() === identifier);
  if (!user) {
    return { success: false, message: 'No account matched that mobile or email.' };
  }
  // If email exists, send recovery notification safely without leaking password
  if (user.Email) {
    try {
      MailApp.sendEmail(
        user.Email,
        'ShopDeshk Password Reset Request',
        `Hello ${user.Name},\n\nA password reset was requested for your ShopDeshk account (${user.UserID}). Please contact your Shop Owner or Super Admin to issue a temporary reset.\n\n- Team ShopDeshk`
      );
    } catch (e) {}
  }
  return {
    success: true,
    message: 'Password recovery request logged. If an email is linked, instructions were sent.'
  };
}

// ============================================================================
// 6. DASHBOARD & ANALYTICS
// ============================================================================

function actionGetDashboard_(payload, session) {
  const bizId = session.businessId;
  const branchId = payload.branchId || session.branchId;
  const filterBranch = (row) => !branchId || branchId === 'ALL' || !row.BranchID || row.BranchID === branchId;

  const todayStr = new Date().toISOString().slice(0, 10);

  const sales = getAllRows_('Sales').filter(r => r.BusinessID === bizId && filterBranch(r));
  const saleItems = getAllRows_('SaleItems').filter(r => r.BusinessID === bizId);
  const purchases = getAllRows_('Purchases').filter(r => r.BusinessID === bizId && filterBranch(r));
  const expenses = getAllRows_('Expenses').filter(r => r.BusinessID === bizId && filterBranch(r));
  const customers = getAllRows_('Customers').filter(r => r.BusinessID === bizId && filterBranch(r));
  const suppliers = getAllRows_('Suppliers').filter(r => r.BusinessID === bizId && filterBranch(r));
  const products = getAllRows_('Products').filter(r => r.BusinessID === bizId && filterBranch(r));
  const cashTxs = getAllRows_('CashTransactions').filter(r => r.BusinessID === bizId && filterBranch(r));
  const notifications = getAllRows_('Notifications').filter(r => r.BusinessID === bizId && String(r.IsRead) !== 'true');

  // Product cost map for profit calculation
  const costMap = {};
  products.forEach(p => { costMap[p.ProductID] = Number(p.PurchasePrice) || 0; });

  const todaySalesList = sales.filter(s => String(s.SaleDate).slice(0, 10) === todayStr);
  const todaySalesTotal = todaySalesList.reduce((acc, s) => acc + (Number(s.GrandTotal) || 0), 0);

  const todaySaleIds = new Set(todaySalesList.map(s => s.SaleID));
  let todayCogs = 0;
  saleItems.forEach(it => {
    if (todaySaleIds.has(it.SaleID)) {
      todayCogs += (costMap[it.ProductID] || 0) * (Number(it.Qty) || 0);
    }
  });

  const todayPurchaseTotal = purchases
    .filter(p => String(p.PurchaseDate).slice(0, 10) === todayStr)
    .reduce((acc, p) => acc + (Number(p.GrandTotal) || 0), 0);

  const todayExpenseTotal = expenses
    .filter(e => String(e.ExpenseDate).slice(0, 10) === todayStr)
    .reduce((acc, e) => acc + (Number(e.Amount) || 0), 0);

  const todayProfit = todaySalesTotal - todayCogs - todayExpenseTotal;

  let cashInHand = 0;
  cashTxs.forEach(c => {
    const amt = Number(c.Amount) || 0;
    if (c.Direction === 'IN') cashInHand += amt;
    else cashInHand -= amt;
  });

  const customerDue = customers.reduce((acc, c) => acc + (Number(c.CurrentDue) || 0), 0);
  const supplierDue = suppliers.reduce((acc, s) => acc + (Number(s.CurrentDue) || 0), 0);
  const stockValue = products.reduce((acc, p) => acc + ((Number(p.CurrentStock) || 0) * (Number(p.PurchasePrice) || 0)), 0);

  // 7-day sales & expense chart series
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const dStr = d.toISOString().slice(0, 10);
    const daySales = sales.filter(s => String(s.SaleDate).slice(0, 10) === dStr)
      .reduce((a, b) => a + (Number(b.GrandTotal) || 0), 0);
    const dayExp = expenses.filter(e => String(e.ExpenseDate).slice(0, 10) === dStr)
      .reduce((a, b) => a + (Number(b.Amount) || 0), 0);
    last7Days.push({ date: dStr.slice(5), sales: daySales, expense: dayExp });
  }

  // Monthly sales & profit (last 6 months)
  const monthlySeries = [];
  for (let m = 5; m >= 0; m--) {
    const dt = new Date();
    dt.setMonth(dt.getMonth() - m);
    const ym = dt.toISOString().slice(0, 7);
    const mSales = sales.filter(s => String(s.SaleDate).slice(0, 7) === ym)
      .reduce((a, b) => a + (Number(b.GrandTotal) || 0), 0);
    const mExp = expenses.filter(e => String(e.ExpenseDate).slice(0, 7) === ym)
      .reduce((a, b) => a + (Number(b.Amount) || 0), 0);
    const mPur = purchases.filter(p => String(p.PurchaseDate).slice(0, 7) === ym)
      .reduce((a, b) => a + (Number(b.GrandTotal) || 0), 0);
    monthlySeries.push({ month: ym, sales: mSales, purchase: mPur, expense: mExp, profit: mSales - mPur - mExp });
  }

  const lowStockProducts = products.filter(p => (Number(p.CurrentStock) || 0) <= (Number(p.MinStock) || 0));

  return {
    success: true,
    message: 'Dashboard loaded',
    data: {
      metrics: {
        todaySales: todaySalesTotal,
        todayPurchase: todayPurchaseTotal,
        todayProfit: todayProfit,
        todayExpense: todayExpenseTotal,
        cashInHand: cashInHand,
        customerDue: customerDue,
        supplierDue: supplierDue,
        stockValue: stockValue
      },
      charts: {
        last7Days: last7Days,
        monthly: monthlySeries
      },
      lowStockCount: lowStockProducts.length,
      unreadNotifications: notifications.length,
      recentSales: sales.slice(-5).reverse()
    }
  };
}

// ============================================================================
// 7. CUSTOMERS, SUPPLIERS & KHATA BOOK
// ============================================================================

function actionSaveCustomer_(payload, session, isUpdate) {
  assertPermission_(session, 'Customers', isUpdate ? 'edit' : 'create');
  const name = String(payload.Name || '').trim();
  const mobile = String(payload.Mobile || '').trim();
  if (!name || !mobile) return { success: false, message: 'Customer Name and Mobile are required.' };

  const now = new Date().toISOString();
  if (isUpdate && payload.CustomerID) {
    const ok = updateRowById_('Customers', 'CustomerID', payload.CustomerID, {
      Name: name,
      Mobile: mobile,
      Email: payload.Email || '',
      GSTIN: payload.GSTIN || '',
      Address: payload.Address || ''
    });
    if (!ok) return { success: false, message: 'Customer not found.' };
    writeAuditLog_(session, 'UPDATE', 'Customers', payload.CustomerID, 'Updated customer ' + name);
    return { success: true, message: 'Customer updated successfully.' };
  }

  const customerId = generateUniqueId_('Customers', 'CUS');
  const openingBal = Number(payload.OpeningBalance) || 0;
  const custObj = {
    CustomerID: customerId,
    BusinessID: session.businessId,
    BranchID: session.branchId,
    Name: name,
    Mobile: mobile,
    Email: payload.Email || '',
    GSTIN: payload.GSTIN || '',
    Address: payload.Address || '',
    OpeningBalance: openingBal,
    TotalPurchase: 0,
    TotalPaid: 0,
    CurrentDue: openingBal,
    IsDemo: false,
    CreatedAt: now
  };
  appendRow_('Customers', custObj);

  if (openingBal > 0) {
    appendRow_('CustomerKhata', {
      KhataTxID: generateUniqueId_('CustomerKhata', 'CKH'),
      BusinessID: session.businessId,
      BranchID: session.branchId,
      CustomerID: customerId,
      CustomerName: name,
      TxType: 'Udhaar',
      Amount: openingBal,
      BalanceAfter: openingBal,
      ReferenceID: customerId,
      Note: 'Opening Balance',
      TxDate: now.slice(0, 10),
      CreatedBy: session.userId
    });
  }

  writeAuditLog_(session, 'CREATE', 'Customers', customerId, 'Added customer ' + name);
  return { success: true, message: 'Customer saved successfully.', data: custObj };
}

function actionSaveSupplier_(payload, session) {
  assertPermission_(session, 'Suppliers', payload.SupplierID ? 'edit' : 'create');
  const name = String(payload.Name || '').trim();
  const mobile = String(payload.Mobile || '').trim();
  if (!name || !mobile) return { success: false, message: 'Supplier Name and Mobile are required.' };

  const now = new Date().toISOString();
  if (payload.SupplierID) {
    const ok = updateRowById_('Suppliers', 'SupplierID', payload.SupplierID, {
      Name: name,
      Company: payload.Company || '',
      Mobile: mobile,
      Email: payload.Email || '',
      GSTIN: payload.GSTIN || '',
      Address: payload.Address || ''
    });
    if (!ok) return { success: false, message: 'Supplier not found.' };
    return { success: true, message: 'Supplier updated successfully.' };
  }

  const supplierId = generateUniqueId_('Suppliers', 'SUP');
  const openingBal = Number(payload.OpeningBalance) || 0;
  const supObj = {
    SupplierID: supplierId,
    BusinessID: session.businessId,
    BranchID: session.branchId,
    Name: name,
    Company: payload.Company || '',
    Mobile: mobile,
    Email: payload.Email || '',
    GSTIN: payload.GSTIN || '',
    Address: payload.Address || '',
    OpeningBalance: openingBal,
    TotalPurchase: 0,
    TotalPaid: 0,
    CurrentDue: openingBal,
    IsDemo: false,
    CreatedAt: now
  };
  appendRow_('Suppliers', supObj);
  writeAuditLog_(session, 'CREATE', 'Suppliers', supplierId, 'Added supplier ' + name);
  return { success: true, message: 'Supplier saved successfully.', data: supObj };
}

function actionGetKhata_(payload, session) {
  assertPermission_(session, 'Khata', 'view');
  const partyType = payload.partyType || 'CUSTOMER'; // CUSTOMER or SUPPLIER
  const partyId = payload.partyId || '';
  const sheetName = partyType === 'SUPPLIER' ? 'SupplierKhata' : 'CustomerKhata';
  const idCol = partyType === 'SUPPLIER' ? 'SupplierID' : 'CustomerID';

  let rows = getAllRows_(sheetName).filter(r => r.BusinessID === session.businessId);
  if (partyId) {
    rows = rows.filter(r => r[idCol] === partyId);
  }
  rows.forEach(r => delete r._rowIndex);
  return { success: true, message: 'Khata ledger loaded', data: rows.reverse() };
}

function actionAddKhataTransaction_(payload, session) {
  assertPermission_(session, 'Khata', 'create');
  const partyType = payload.partyType || 'CUSTOMER';
  const partyId = payload.partyId;
  const txType = payload.txType || 'Udhaar'; // Udhaar, Jama, Payment, Adjustment, Refund
  const amount = Number(payload.amount) || 0;
  const note = String(payload.note || '').trim();
  const txDate = payload.txDate || new Date().toISOString().slice(0, 10);
  const paymentMode = payload.paymentMode || 'Cash';

  if (!partyId || amount <= 0) {
    return { success: false, message: 'Valid Party and Amount > 0 are required.' };
  }

  const isDebit = (txType === 'Udhaar' || txType === 'Adjustment');
  if (partyType === 'CUSTOMER') {
    const customers = getAllRows_('Customers');
    const cust = customers.find(c => c.CustomerID === partyId && c.BusinessID === session.businessId);
    if (!cust) return { success: false, message: 'Customer not found.' };

    const prevDue = Number(cust.CurrentDue) || 0;
    const newDue = isDebit ? (prevDue + amount) : Math.max(0, prevDue - amount);
    const newPaid = isDebit ? (Number(cust.TotalPaid) || 0) : ((Number(cust.TotalPaid) || 0) + amount);

    updateRowById_('Customers', 'CustomerID', partyId, {
      CurrentDue: newDue,
      TotalPaid: newPaid
    });

    const khataId = generateUniqueId_('CustomerKhata', 'CKH');
    appendRow_('CustomerKhata', {
      KhataTxID: khataId,
      BusinessID: session.businessId,
      BranchID: session.branchId,
      CustomerID: partyId,
      CustomerName: cust.Name,
      TxType: txType,
      Amount: amount,
      BalanceAfter: newDue,
      ReferenceID: khataId,
      Note: note,
      TxDate: txDate,
      CreatedBy: session.userId
    });

    if (!isDebit && (txType === 'Payment' || txType === 'Jama')) {
      recordPaymentAndCash_(session, 'CUSTOMER', partyId, cust.Name, 'IN', amount, paymentMode, khataId, txDate, note || 'Khata Payment Received');
    }

    return { success: true, message: 'Customer Khata updated.', data: { khataId, newDue } };
  } else {
    const suppliers = getAllRows_('Suppliers');
    const sup = suppliers.find(s => s.SupplierID === partyId && s.BusinessID === session.businessId);
    if (!sup) return { success: false, message: 'Supplier not found.' };

    const prevDue = Number(sup.CurrentDue) || 0;
    const newDue = isDebit ? (prevDue + amount) : Math.max(0, prevDue - amount);
    const newPaid = isDebit ? (Number(sup.TotalPaid) || 0) : ((Number(sup.TotalPaid) || 0) + amount);

    updateRowById_('Suppliers', 'SupplierID', partyId, {
      CurrentDue: newDue,
      TotalPaid: newPaid
    });

    const khataId = generateUniqueId_('SupplierKhata', 'SKH');
    appendRow_('SupplierKhata', {
      KhataTxID: khataId,
      BusinessID: session.businessId,
      BranchID: session.branchId,
      SupplierID: partyId,
      SupplierName: sup.Name,
      TxType: txType,
      Amount: amount,
      BalanceAfter: newDue,
      ReferenceID: khataId,
      Note: note,
      TxDate: txDate,
      CreatedBy: session.userId
    });

    if (!isDebit && (txType === 'Payment' || txType === 'Jama')) {
      recordPaymentAndCash_(session, 'SUPPLIER', partyId, sup.Name, 'OUT', amount, paymentMode, khataId, txDate, note || 'Supplier Payment Made');
    }

    return { success: true, message: 'Supplier Khata updated.', data: { khataId, newDue } };
  }
}

// ============================================================================
// 8. PRODUCTS & INVENTORY MANAGEMENT
// ============================================================================

function actionSaveProduct_(payload, session, isUpdate) {
  assertPermission_(session, 'Inventory', isUpdate ? 'edit' : 'create');
  const name = String(payload.Name || '').trim();
  if (!name) return { success: false, message: 'Product Name is required.' };

  const now = new Date().toISOString();
  const purchasePrice = Number(payload.PurchasePrice) || 0;
  const sellingPrice = Number(payload.SellingPrice) || 0;
  const mrp = Number(payload.MRP) || sellingPrice;
  const minStock = Number(payload.MinStock) || 5;
  const gstRate = Number(payload.GSTRate) || 0;

  if (isUpdate && payload.ProductID) {
    const ok = updateRowById_('Products', 'ProductID', payload.ProductID, {
      Name: name,
      Category: payload.Category || 'General',
      Brand: payload.Brand || '',
      SKU: payload.SKU || '',
      Barcode: payload.Barcode || '',
      Unit: payload.Unit || 'PCS',
      PurchasePrice: purchasePrice,
      SellingPrice: sellingPrice,
      MRP: mrp,
      MinStock: minStock,
      GSTRate: gstRate,
      SupplierID: payload.SupplierID || '',
      ImageURL: payload.ImageURL || '',
      ImageFileID: payload.ImageFileID || ''
    });
    if (!ok) return { success: false, message: 'Product not found.' };
    writeAuditLog_(session, 'UPDATE', 'Inventory', payload.ProductID, 'Updated product ' + name);
    return { success: true, message: 'Product updated successfully.' };
  }

  const productId = generateUniqueId_('Products', 'PRD');
  const openingStock = Number(payload.OpeningStock) || 0;

  const prodObj = {
    ProductID: productId,
    BusinessID: session.businessId,
    BranchID: session.branchId,
    Name: name,
    Category: payload.Category || 'General',
    Brand: payload.Brand || '',
    SKU: payload.SKU || productId,
    Barcode: payload.Barcode || '',
    Unit: payload.Unit || 'PCS',
    PurchasePrice: purchasePrice,
    SellingPrice: sellingPrice,
    MRP: mrp,
    OpeningStock: openingStock,
    CurrentStock: openingStock,
    MinStock: minStock,
    GSTRate: gstRate,
    SupplierID: payload.SupplierID || '',
    ImageURL: payload.ImageURL || '',
    ImageFileID: payload.ImageFileID || '',
    IsDemo: false,
    CreatedAt: now
  };
  appendRow_('Products', prodObj);

  appendRow_('Inventory', {
    InventoryID: generateUniqueId_('Inventory', 'IVT'),
    BusinessID: session.businessId,
    BranchID: session.branchId,
    ProductID: productId,
    StockQty: openingStock,
    ReorderLevel: minStock,
    LastUpdated: now
  });

  if (openingStock > 0) {
    appendRow_('StockTransactions', {
      StockTxID: generateUniqueId_('StockTransactions', 'STK'),
      BusinessID: session.businessId,
      BranchID: session.branchId,
      ProductID: productId,
      ProductName: name,
      Type: 'OPENING',
      QtyChange: openingStock,
      BalanceAfter: openingStock,
      ReferenceID: productId,
      Note: 'Opening Stock',
      CreatedBy: session.userId,
      CreatedAt: now
    });
  }

  writeAuditLog_(session, 'CREATE', 'Inventory', productId, 'Created product ' + name);
  return { success: true, message: 'Product added successfully.', data: prodObj };
}

function actionGetInventory_(payload, session) {
  const products = getAllRows_('Products').filter(p => p.BusinessID === session.businessId);
  const txs = getAllRows_('StockTransactions').filter(t => t.BusinessID === session.businessId);
  products.forEach(p => delete p._rowIndex);
  txs.forEach(t => delete t._rowIndex);
  return {
    success: true,
    message: 'Inventory fetched',
    data: { products: products.reverse(), transactions: txs.slice(-100).reverse() }
  };
}

function actionAdjustStock_(payload, session) {
  assertPermission_(session, 'Inventory', 'edit');
  const productId = payload.ProductID;
  const qtyChange = Number(payload.qtyChange) || 0;
  const note = String(payload.note || 'Manual Stock Adjustment').trim();

  if (!productId || qtyChange === 0) {
    return { success: false, message: 'Product and non-zero quantity adjustment are required.' };
  }

  const products = getAllRows_('Products');
  const prod = products.find(p => p.ProductID === productId && p.BusinessID === session.businessId);
  if (!prod) return { success: false, message: 'Product not found.' };

  const newStock = Math.max(0, (Number(prod.CurrentStock) || 0) + qtyChange);
  const now = new Date().toISOString();

  updateRowById_('Products', 'ProductID', productId, { CurrentStock: newStock });
  updateRowById_('Inventory', 'ProductID', productId, { StockQty: newStock, LastUpdated: now });
  appendRow_('StockTransactions', {
    StockTxID: generateUniqueId_('StockTransactions', 'STK'),
    BusinessID: session.businessId,
    BranchID: session.branchId,
    ProductID: productId,
    ProductName: prod.Name,
    Type: 'ADJUSTMENT',
    QtyChange: qtyChange,
    BalanceAfter: newStock,
    ReferenceID: productId,
    Note: note,
    CreatedBy: session.userId,
    CreatedAt: now
  });

  if (newStock <= (Number(prod.MinStock) || 0)) {
    createNotification_(session.businessId, session.branchId, 'LOW_STOCK', 'Low Stock Alert', `${prod.Name} stock is low (${newStock} ${prod.Unit}).`, productId);
  }

  return { success: true, message: 'Stock adjusted successfully.', data: { productId, newStock } };
}

function actionSaveSimpleMaster_(sheetName, idCol, prefix, payload, session) {
  const name = String(payload.Name || '').trim();
  if (!name) return { success: false, message: 'Name is required.' };
  const id = generateUniqueId_(sheetName, prefix);
  appendRow_(sheetName, {
    [idCol]: id,
    BusinessID: session.businessId,
    Name: name,
    Description: payload.Description || '',
    CreatedAt: new Date().toISOString()
  });
  return { success: true, message: name + ' saved.', data: { [idCol]: id, Name: name } };
}

// ============================================================================
// 9. BILLING / POS, SALES & INVOICES
// ============================================================================

function actionCreateSale_(payload, session) {
  assertPermission_(session, 'Sales', 'create');
  const items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0) return { success: false, message: 'Add at least one product to the bill.' };

  const now = new Date().toISOString();
  const saleDate = payload.saleDate || now.slice(0, 10);
  const saleId = generateUniqueId_('Sales', 'SALE');
  const invoiceId = generateUniqueId_('Invoices', 'INV');
  const invoiceNo = invoiceId;

  let customerId = payload.customerId || 'WALK-IN';
  let customerName = String(payload.customerName || 'Walk-in Customer').trim();
  let customerMobile = String(payload.customerMobile || '').trim();

  // Create new customer inline if requested
  if (payload.createNewCustomer && customerName && customerMobile) {
    const newCustRes = actionSaveCustomer_({ Name: customerName, Mobile: customerMobile }, session, false);
    if (newCustRes.success && newCustRes.data) {
      customerId = newCustRes.data.CustomerID;
    }
  }

  let subTotal = 0;
  let discountTotal = Number(payload.discountTotal) || 0;
  let taxTotal = 0;

  const products = getAllRows_('Products').filter(p => p.BusinessID === session.businessId);
  const prodMap = {};
  const prodByBarcode = {};
  const prodByName = {};
  products.forEach(p => {
    prodMap[String(p.ProductID).trim()] = p;
    if (p.Barcode) prodByBarcode[String(p.Barcode).trim().toLowerCase()] = p;
    if (p.SKU) prodByBarcode[String(p.SKU).trim().toLowerCase()] = p;
    if (p.Name) prodByName[String(p.Name).trim().toLowerCase()] = p;
  });

  const processedItems = items.map(it => {
    const qty = Number(it.qty) || 1;
    const price = Number(it.price) || 0;
    const itemDisc = Number(it.discount) || 0;
    const gstRate = Number(it.gstRate) || 0;
    const taxable = Math.max(0, (qty * price) - itemDisc);
    const taxAmt = +(taxable * (gstRate / 100)).toFixed(2);
    const lineTotal = +(taxable + taxAmt).toFixed(2);

    subTotal += qty * price;
    discountTotal += itemDisc;
    taxTotal += taxAmt;

    // Resolve actual ProductID even if frontend sent a temporary LOCAL-PRD-... ID
    let matchedProd = prodMap[String(it.productId || '').trim()]
      || prodByBarcode[String(it.barcode || it.sku || '').trim().toLowerCase()]
      || prodByName[String(it.name || '').trim().toLowerCase()];

    if (matchedProd) {
      const avail = Number(matchedProd.CurrentStock) || 0;
      if (qty > avail) {
        throw new Error(`Insufficient stock for "${matchedProd.Name}": only ${avail} ${matchedProd.Unit || 'pc'} available.`);
      }
    }

    return {
      ProductID: matchedProd ? matchedProd.ProductID : (it.productId || ''),
      ProductName: it.name || (matchedProd ? matchedProd.Name : 'Item'),
      Qty: qty,
      UnitPrice: price,
      Discount: itemDisc,
      GSTRate: gstRate,
      TaxAmount: taxAmt,
      LineTotal: lineTotal
    };
  });

  // Apply coupon if provided
  const couponCode = String(payload.couponCode || '').trim().toUpperCase();
  if (couponCode) {
    const coupons = getAllRows_('Coupons').filter(c => c.BusinessID === session.businessId && String(c.Code).toUpperCase() === couponCode && String(c.IsActive) === 'true');
    if (coupons.length > 0) {
      const cp = coupons[0];
      const used = Number(cp.UsedCount) || 0;
      updateRowById_('Coupons', 'CouponID', cp.CouponID, { UsedCount: used + 1 });
    }
  }

  const grandTotal = Math.max(0, +(subTotal - discountTotal + taxTotal).toFixed(2));
  const paymentMode = String(payload.paymentMode || 'Cash');
  let paidAmount = payload.paidAmount !== undefined ? Number(payload.paidAmount) : grandTotal;
  if (paymentMode === 'Credit') paidAmount = 0;
  if (paidAmount > grandTotal) paidAmount = grandTotal;
  const dueAmount = +(grandTotal - paidAmount).toFixed(2);

  // 1. Save Sale Header
  const saleObj = {
    SaleID: saleId,
    BusinessID: session.businessId,
    BranchID: session.branchId,
    InvoiceNo: invoiceNo,
    SaleDate: saleDate,
    CustomerID: customerId,
    CustomerName: customerName,
    CustomerMobile: customerMobile,
    SubTotal: +subTotal.toFixed(2),
    DiscountTotal: +discountTotal.toFixed(2),
    TaxTotal: +taxTotal.toFixed(2),
    GrandTotal: grandTotal,
    PaidAmount: paidAmount,
    DueAmount: dueAmount,
    PaymentMode: paymentMode,
    CouponCode: couponCode,
    Status: dueAmount > 0 ? (paidAmount > 0 ? 'Partial' : 'Credit') : 'Paid',
    Notes: payload.notes || '',
    CreatedBy: session.userId,
    IsDemo: false,
    CreatedAt: now
  };
  appendRow_('Sales', saleObj);

  // 2. Save SaleItems & Deduct Inventory
  processedItems.forEach(it => {
    appendRow_('SaleItems', {
      SaleItemID: generateUniqueId_('SaleItems', 'SIT'),
      SaleID: saleId,
      BusinessID: session.businessId,
      ProductID: it.ProductID,
      ProductName: it.ProductName,
      Qty: it.Qty,
      UnitPrice: it.UnitPrice,
      Discount: it.Discount,
      GSTRate: it.GSTRate,
      TaxAmount: it.TaxAmount,
      LineTotal: it.LineTotal
    });

    if (it.ProductID && prodMap[it.ProductID]) {
      const prod = prodMap[it.ProductID];
      const newStock = Math.max(0, (Number(prod.CurrentStock) || 0) - it.Qty);
      prod.CurrentStock = newStock; // Update in-memory map for multi-line items
      updateRowById_('Products', 'ProductID', it.ProductID, { CurrentStock: newStock });
      updateRowById_('Inventory', 'ProductID', it.ProductID, { StockQty: newStock, LastUpdated: now });

      appendRow_('StockTransactions', {
        StockTxID: generateUniqueId_('StockTransactions', 'STK'),
        BusinessID: session.businessId,
        BranchID: session.branchId,
        ProductID: it.ProductID,
        ProductName: it.ProductName,
        Type: 'SALE',
        QtyChange: -it.Qty,
        BalanceAfter: newStock,
        ReferenceID: saleId,
        Note: `Sale ${invoiceNo}`,
        CreatedBy: session.userId,
        CreatedAt: now
      });

      if (newStock <= (Number(prod.MinStock) || 0)) {
        createNotification_(session.businessId, session.branchId, 'LOW_STOCK', 'Low Stock Warning', `${prod.Name} reached ${newStock} ${prod.Unit}.`, it.ProductID);
      }
    }
  });

  // 3. Save Invoice Record
  const settingsRes = actionGetSettings_(session);
  const tplId = (settingsRes.data && settingsRes.data.invoice_template) || 'TPL-01';
  appendRow_('Invoices', {
    InvoiceID: invoiceId,
    BusinessID: session.businessId,
    BranchID: session.branchId,
    SaleID: saleId,
    InvoiceNo: invoiceNo,
    TemplateID: tplId,
    CustomerName: customerName,
    GrandTotal: grandTotal,
    PaidAmount: paidAmount,
    DueAmount: dueAmount,
    GeneratedAt: now
  });

  // 4. Record Payment & Cash Transaction if paidAmount > 0
  if (paidAmount > 0) {
    recordPaymentAndCash_(session, 'CUSTOMER', customerId, customerName, 'IN', paidAmount, paymentMode, saleId, saleDate, `Invoice ${invoiceNo}`);
  }

  // 5. Update Customer Totals & CustomerKhata if linked customer
  if (customerId && customerId !== 'WALK-IN') {
    const customers = getAllRows_('Customers');
    const cust = customers.find(c => c.CustomerID === customerId && c.BusinessID === session.businessId);
    if (cust) {
      const newTotalPur = (Number(cust.TotalPurchase) || 0) + grandTotal;
      const newTotalPaid = (Number(cust.TotalPaid) || 0) + paidAmount;
      const newDue = (Number(cust.CurrentDue) || 0) + dueAmount;

      updateRowById_('Customers', 'CustomerID', customerId, {
        TotalPurchase: newTotalPur,
        TotalPaid: newTotalPaid,
        CurrentDue: newDue
      });

      if (dueAmount > 0) {
        appendRow_('CustomerKhata', {
          KhataTxID: generateUniqueId_('CustomerKhata', 'CKH'),
          BusinessID: session.businessId,
          BranchID: session.branchId,
          CustomerID: customerId,
          CustomerName: cust.Name,
          TxType: 'Udhaar',
          Amount: dueAmount,
          BalanceAfter: newDue,
          ReferenceID: saleId,
          Note: `Credit on Invoice ${invoiceNo}`,
          TxDate: saleDate,
          CreatedBy: session.userId
        });
      }
    }
  }

  writeAuditLog_(session, 'CREATE', 'Sales', saleId, `Created sale ${invoiceNo} for ₹${grandTotal}`);
  return {
    success: true,
    message: 'Sale completed & invoice generated!',
    data: { sale: saleObj, items: processedItems, invoiceId, invoiceNo, templateId: tplId }
  };
}

function actionGetSaleDetail_(payload, session) {
  const saleId = payload.SaleID;
  const sales = getAllRows_('Sales').filter(s => s.BusinessID === session.businessId);
  const sale = sales.find(s => s.SaleID === saleId || s.InvoiceNo === saleId);
  if (!sale) return { success: false, message: 'Sale not found.' };
  const items = getAllRows_('SaleItems').filter(i => i.SaleID === sale.SaleID && i.BusinessID === session.businessId);
  delete sale._rowIndex;
  items.forEach(i => delete i._rowIndex);
  return { success: true, message: 'Sale loaded', data: { sale, items } };
}

// ============================================================================
// 10. PURCHASES
// ============================================================================

function actionCreatePurchase_(payload, session) {
  assertPermission_(session, 'Purchase', 'create');
  const items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0) return { success: false, message: 'Add at least one item to purchase.' };

  const now = new Date().toISOString();
  const purchaseDate = payload.purchaseDate || now.slice(0, 10);
  const purchaseId = generateUniqueId_('Purchases', 'PUR');
  const supplierId = payload.supplierId || 'DIRECT';
  const supplierName = String(payload.supplierName || 'Direct Supplier').trim();
  const supplierInvoiceNo = String(payload.supplierInvoiceNo || purchaseId).trim();

  let subTotal = 0;
  let discountTotal = Number(payload.discountTotal) || 0;
  let taxTotal = 0;

  const products = getAllRows_('Products').filter(p => p.BusinessID === session.businessId);
  const prodMap = {};
  products.forEach(p => { prodMap[p.ProductID] = p; });

  const processedItems = items.map(it => {
    const qty = Number(it.qty) || 1;
    const price = Number(it.purchasePrice) || 0;
    const disc = Number(it.discount) || 0;
    const gstRate = Number(it.gstRate) || 0;
    const taxable = Math.max(0, (qty * price) - disc);
    const taxAmt = +(taxable * (gstRate / 100)).toFixed(2);
    const lineTotal = +(taxable + taxAmt).toFixed(2);

    subTotal += qty * price;
    discountTotal += disc;
    taxTotal += taxAmt;

    return {
      ProductID: it.productId || '',
      ProductName: it.name || 'Item',
      Qty: qty,
      PurchasePrice: price,
      Discount: disc,
      GSTRate: gstRate,
      TaxAmount: taxAmt,
      LineTotal: lineTotal
    };
  });

  const grandTotal = Math.max(0, +(subTotal - discountTotal + taxTotal).toFixed(2));
  const paymentMode = String(payload.paymentMode || 'Cash');
  let paidAmount = payload.paidAmount !== undefined ? Number(payload.paidAmount) : grandTotal;
  if (paymentMode === 'Credit') paidAmount = 0;
  if (paidAmount > grandTotal) paidAmount = grandTotal;
  const dueAmount = +(grandTotal - paidAmount).toFixed(2);

  const purObj = {
    PurchaseID: purchaseId,
    BusinessID: session.businessId,
    BranchID: session.branchId,
    SupplierInvoiceNo: supplierInvoiceNo,
    PurchaseDate: purchaseDate,
    SupplierID: supplierId,
    SupplierName: supplierName,
    SubTotal: +subTotal.toFixed(2),
    DiscountTotal: +discountTotal.toFixed(2),
    TaxTotal: +taxTotal.toFixed(2),
    GrandTotal: grandTotal,
    PaidAmount: paidAmount,
    DueAmount: dueAmount,
    PaymentMode: paymentMode,
    Status: dueAmount > 0 ? (paidAmount > 0 ? 'Partial' : 'Credit') : 'Paid',
    Notes: payload.notes || '',
    CreatedBy: session.userId,
    IsDemo: false,
    CreatedAt: now
  };
  appendRow_('Purchases', purObj);

  processedItems.forEach(it => {
    appendRow_('PurchaseItems', {
      PurchaseItemID: generateUniqueId_('PurchaseItems', 'PIT'),
      PurchaseID: purchaseId,
      BusinessID: session.businessId,
      ProductID: it.ProductID,
      ProductName: it.ProductName,
      Qty: it.Qty,
      PurchasePrice: it.PurchasePrice,
      Discount: it.Discount,
      GSTRate: it.GSTRate,
      TaxAmount: it.TaxAmount,
      LineTotal: it.LineTotal
    });

    if (it.ProductID && prodMap[it.ProductID]) {
      const prod = prodMap[it.ProductID];
      const newStock = (Number(prod.CurrentStock) || 0) + it.Qty;
      updateRowById_('Products', 'ProductID', it.ProductID, {
        CurrentStock: newStock,
        PurchasePrice: it.PurchasePrice > 0 ? it.PurchasePrice : prod.PurchasePrice
      });

      appendRow_('StockTransactions', {
        StockTxID: generateUniqueId_('StockTransactions', 'STK'),
        BusinessID: session.businessId,
        BranchID: session.branchId,
        ProductID: it.ProductID,
        ProductName: it.ProductName,
        Type: 'PURCHASE',
        QtyChange: it.Qty,
        BalanceAfter: newStock,
        ReferenceID: purchaseId,
        Note: `Purchase ${supplierInvoiceNo}`,
        CreatedBy: session.userId,
        CreatedAt: now
      });
    }
  });

  if (paidAmount > 0) {
    recordPaymentAndCash_(session, 'SUPPLIER', supplierId, supplierName, 'OUT', paidAmount, paymentMode, purchaseId, purchaseDate, `Purchase ${supplierInvoiceNo}`);
  }

  if (supplierId && supplierId !== 'DIRECT') {
    const suppliers = getAllRows_('Suppliers');
    const sup = suppliers.find(s => s.SupplierID === supplierId && s.BusinessID === session.businessId);
    if (sup) {
      const newPur = (Number(sup.TotalPurchase) || 0) + grandTotal;
      const newPaid = (Number(sup.TotalPaid) || 0) + paidAmount;
      const newDue = (Number(sup.CurrentDue) || 0) + dueAmount;

      updateRowById_('Suppliers', 'SupplierID', supplierId, {
        TotalPurchase: newPur,
        TotalPaid: newPaid,
        CurrentDue: newDue
      });

      if (dueAmount > 0) {
        appendRow_('SupplierKhata', {
          KhataTxID: generateUniqueId_('SupplierKhata', 'SKH'),
          BusinessID: session.businessId,
          BranchID: session.branchId,
          SupplierID: supplierId,
          SupplierName: sup.Name,
          TxType: 'Udhaar',
          Amount: dueAmount,
          BalanceAfter: newDue,
          ReferenceID: purchaseId,
          Note: `Credit on Purchase ${supplierInvoiceNo}`,
          TxDate: purchaseDate,
          CreatedBy: session.userId
        });
      }
    }
  }

  writeAuditLog_(session, 'CREATE', 'Purchase', purchaseId, `Recorded purchase ${purchaseId} for ₹${grandTotal}`);
  return { success: true, message: 'Purchase saved & stock updated!', data: purObj };
}

function actionGetPurchaseDetail_(payload, session) {
  const purchaseId = payload.PurchaseID;
  const purchases = getAllRows_('Purchases').filter(p => p.BusinessID === session.businessId);
  const purchase = purchases.find(p => p.PurchaseID === purchaseId);
  if (!purchase) return { success: false, message: 'Purchase not found.' };
  const items = getAllRows_('PurchaseItems').filter(i => i.PurchaseID === purchase.PurchaseID && i.BusinessID === session.businessId);
  delete purchase._rowIndex;
  items.forEach(i => delete i._rowIndex);
  return { success: true, message: 'Purchase loaded', data: { purchase, items } };
}

// ============================================================================
// 11. PAYMENTS, EXPENSES & CASH BOOK
// ============================================================================

function recordPaymentAndCash_(session, partyType, partyId, partyName, direction, amount, paymentMode, refId, txDate, note) {
  const now = new Date().toISOString();
  const paymentId = generateUniqueId_('Payments', 'PAY');
  appendRow_('Payments', {
    PaymentID: paymentId,
    BusinessID: session.businessId,
    BranchID: session.branchId,
    PartyType: partyType,
    PartyID: partyId,
    PartyName: partyName,
    Direction: direction,
    Amount: amount,
    PaymentMode: paymentMode,
    ReferenceID: refId || paymentId,
    PaymentDate: txDate,
    Note: note || '',
    CreatedBy: session.userId,
    CreatedAt: now
  });

  appendRow_('CashTransactions', {
    CashTxID: generateUniqueId_('CashTransactions', 'CSH'),
    BusinessID: session.businessId,
    BranchID: session.branchId,
    TxDate: txDate,
    Direction: direction,
    Category: partyType === 'CUSTOMER' ? 'Customer Payment' : (partyType === 'SUPPLIER' ? 'Supplier Payment' : 'General'),
    Amount: amount,
    PaymentMode: paymentMode,
    ReferenceID: paymentId,
    Description: note || `${partyName} (${paymentMode})`,
    IsClosed: false,
    CreatedBy: session.userId,
    CreatedAt: now
  });

  return paymentId;
}

function actionCreatePayment_(payload, session) {
  const partyType = payload.partyType || 'CUSTOMER';
  const partyId = payload.partyId;
  const amount = Number(payload.amount) || 0;
  const paymentMode = payload.paymentMode || 'Cash';
  const txDate = payload.paymentDate || new Date().toISOString().slice(0, 10);
  const note = String(payload.note || '').trim();

  if (!partyId || amount <= 0) return { success: false, message: 'Select party and valid amount.' };

  return actionAddKhataTransaction_({
    partyType,
    partyId,
    txType: 'Payment',
    amount,
    paymentMode,
    txDate,
    note: note || 'Payment settled'
  }, session);
}

function actionSaveExpense_(payload, session) {
  assertPermission_(session, 'Expenses', 'create');
  const category = String(payload.Category || 'Miscellaneous').trim();
  const amount = Number(payload.Amount) || 0;
  const paymentMode = String(payload.PaymentMode || 'Cash').trim();
  const expenseDate = payload.ExpenseDate || new Date().toISOString().slice(0, 10);
  const description = String(payload.Description || '').trim();

  if (amount <= 0) return { success: false, message: 'Expense amount must be greater than zero.' };

  const now = new Date().toISOString();
  const expenseId = generateUniqueId_('Expenses', 'EXP');

  const expObj = {
    ExpenseID: expenseId,
    BusinessID: session.businessId,
    BranchID: session.branchId,
    ExpenseDate: expenseDate,
    Category: category,
    Amount: amount,
    PaymentMode: paymentMode,
    Description: description,
    AttachmentURL: payload.AttachmentURL || '',
    AttachmentFileID: payload.AttachmentFileID || '',
    CreatedBy: session.userId,
    IsDemo: false,
    CreatedAt: now
  };
  appendRow_('Expenses', expObj);

  appendRow_('CashTransactions', {
    CashTxID: generateUniqueId_('CashTransactions', 'CSH'),
    BusinessID: session.businessId,
    BranchID: session.branchId,
    TxDate: expenseDate,
    Direction: 'OUT',
    Category: 'Expense: ' + category,
    Amount: amount,
    PaymentMode: paymentMode,
    ReferenceID: expenseId,
    Description: description || category,
    IsClosed: false,
    CreatedBy: session.userId,
    CreatedAt: now
  });

  writeAuditLog_(session, 'CREATE', 'Expenses', expenseId, `Added expense ${category} ₹${amount}`);
  return { success: true, message: 'Expense saved successfully.', data: expObj };
}

function actionGetCashBook_(payload, session) {
  assertPermission_(session, 'Cash', 'view');
  const txs = getAllRows_('CashTransactions').filter(c => c.BusinessID === session.businessId);
  let totalIn = 0;
  let totalOut = 0;
  txs.forEach(t => {
    const amt = Number(t.Amount) || 0;
    if (t.Direction === 'IN') totalIn += amt;
    else totalOut += amt;
    delete t._rowIndex;
  });

  return {
    success: true,
    message: 'Cash book loaded',
    data: {
      openingBalance: 0,
      moneyIn: totalIn,
      moneyOut: totalOut,
      closingBalance: totalIn - totalOut,
      transactions: txs.reverse()
    }
  };
}

function actionSaveCashTransaction_(payload, session) {
  assertPermission_(session, 'Cash', 'create');
  const direction = payload.Direction === 'OUT' ? 'OUT' : 'IN';
  const amount = Number(payload.Amount) || 0;
  if (amount <= 0) return { success: false, message: 'Amount must be greater than zero.' };

  const now = new Date().toISOString();
  const cashTxId = generateUniqueId_('CashTransactions', 'CSH');
  appendRow_('CashTransactions', {
    CashTxID: cashTxId,
    BusinessID: session.businessId,
    BranchID: session.branchId,
    TxDate: payload.TxDate || now.slice(0, 10),
    Direction: direction,
    Category: payload.Category || (direction === 'IN' ? 'Other Income' : 'Other Payment'),
    Amount: amount,
    PaymentMode: payload.PaymentMode || 'Cash',
    ReferenceID: cashTxId,
    Description: payload.Description || '',
    IsClosed: false,
    CreatedBy: session.userId,
    CreatedAt: now
  });
  return { success: true, message: 'Cash entry recorded.' };
}

function actionCloseDailyCash_(payload, session) {
  assertPermission_(session, 'Cash', 'edit');
  const dateStr = payload.date || new Date().toISOString().slice(0, 10);
  const txs = getAllRows_('CashTransactions').filter(c => c.BusinessID === session.businessId && String(c.TxDate).slice(0, 10) === dateStr);
  txs.forEach(t => {
    updateRowById_('CashTransactions', 'CashTxID', t.CashTxID, { IsClosed: true });
  });
  writeAuditLog_(session, 'CLOSE_CASH', 'Cash', dateStr, `Daily cash closed for ${dateStr}`);
  return { success: true, message: `Daily cash register closed for ${dateStr}.` };
}

// ============================================================================
// 12. STAFF, ATTENDANCE & SALARY
// ============================================================================

function actionSaveEmployee_(payload, session) {
  assertPermission_(session, 'Staff', payload.EmployeeID ? 'edit' : 'create');
  const name = String(payload.Name || '').trim();
  const mobile = String(payload.Mobile || '').trim();
  if (!name || !mobile) return { success: false, message: 'Employee Name and Mobile are required.' };

  if (payload.EmployeeID) {
    updateRowById_('Employees', 'EmployeeID', payload.EmployeeID, {
      Name: name,
      Mobile: mobile,
      Address: payload.Address || '',
      JoiningDate: payload.JoiningDate || '',
      Designation: payload.Designation || 'Staff',
      BasicSalary: Number(payload.BasicSalary) || 0,
      CommissionRate: Number(payload.CommissionRate) || 0,
      Status: payload.Status || 'Active'
    });
    return { success: true, message: 'Employee updated.' };
  }

  const empId = generateUniqueId_('Employees', 'EMP');
  appendRow_('Employees', {
    EmployeeID: empId,
    BusinessID: session.businessId,
    BranchID: session.branchId,
    Name: name,
    Mobile: mobile,
    Address: payload.Address || '',
    JoiningDate: payload.JoiningDate || new Date().toISOString().slice(0, 10),
    Designation: payload.Designation || 'Sales Executive',
    BasicSalary: Number(payload.BasicSalary) || 0,
    CommissionRate: Number(payload.CommissionRate) || 0,
    Status: 'Active',
    CreatedAt: new Date().toISOString()
  });
  return { success: true, message: 'Employee added successfully.', data: { EmployeeID: empId } };
}

function actionSaveAttendance_(payload, session) {
  assertPermission_(session, 'Staff', 'create');
  const employeeId = payload.EmployeeID;
  const dateStr = payload.Date || new Date().toISOString().slice(0, 10);
  const status = payload.Status || 'Present'; // Present, Absent, Half Day, Leave, Late
  if (!employeeId) return { success: false, message: 'Select an employee.' };

  const existing = getAllRows_('Attendance').find(a =>
    a.BusinessID === session.businessId && a.EmployeeID === employeeId && String(a.Date).slice(0, 10) === dateStr
  );

  if (existing) {
    updateRowById_('Attendance', 'AttendanceID', existing.AttendanceID, {
      Status: status,
      CheckIn: payload.CheckIn || existing.CheckIn,
      CheckOut: payload.CheckOut || existing.CheckOut,
      OvertimeHours: Number(payload.OvertimeHours) || 0,
      Note: payload.Note || ''
    });
    return { success: true, message: 'Attendance updated.' };
  }

  appendRow_('Attendance', {
    AttendanceID: generateUniqueId_('Attendance', 'ATT'),
    BusinessID: session.businessId,
    BranchID: session.branchId,
    EmployeeID: employeeId,
    Date: dateStr,
    Status: status,
    CheckIn: payload.CheckIn || '10:00',
    CheckOut: payload.CheckOut || '20:00',
    OvertimeHours: Number(payload.OvertimeHours) || 0,
    Note: payload.Note || '',
    RecordedBy: session.userId
  });
  return { success: true, message: 'Attendance marked.' };
}

function actionSaveSalary_(payload, session) {
  assertPermission_(session, 'Salary', 'create');
  const employeeId = payload.EmployeeID;
  if (!employeeId) return { success: false, message: 'Select an employee.' };

  const basic = Number(payload.BasicSalary) || 0;
  const bonus = Number(payload.Bonus) || 0;
  const commission = Number(payload.Commission) || 0;
  const overtime = Number(payload.OvertimePay) || 0;
  const advance = Number(payload.AdvanceDeducted) || 0;
  const deduction = Number(payload.OtherDeduction) || 0;
  const netSalary = +(basic + bonus + commission + overtime - advance - deduction).toFixed(2);
  const paymentMode = payload.PaymentMode || 'Cash';
  const paidDate = payload.PaidDate || new Date().toISOString().slice(0, 10);
  const now = new Date().toISOString();

  const salaryId = generateUniqueId_('Salaries', 'SAL');
  appendRow_('Salaries', {
    SalaryID: salaryId,
    BusinessID: session.businessId,
    BranchID: session.branchId,
    EmployeeID: employeeId,
    MonthYear: payload.MonthYear || now.slice(0, 7),
    BasicSalary: basic,
    Bonus: bonus,
    Commission: commission,
    OvertimePay: overtime,
    AdvanceDeducted: advance,
    OtherDeduction: deduction,
    NetSalary: netSalary,
    PaymentMode: paymentMode,
    Status: 'Paid',
    PaidDate: paidDate,
    CreatedAt: now
  });

  const emps = getAllRows_('Employees');
  const emp = emps.find(e => e.EmployeeID === employeeId);
  const empName = emp ? emp.Name : employeeId;

  if (netSalary > 0) {
    recordPaymentAndCash_(session, 'EMPLOYEE', employeeId, empName, 'OUT', netSalary, paymentMode, salaryId, paidDate, `Salary Paid (${payload.MonthYear || now.slice(0, 7)})`);
  }

  writeAuditLog_(session, 'CREATE', 'Salary', salaryId, `Paid salary ₹${netSalary} to ${empName}`);
  return { success: true, message: 'Salary slip generated & payment recorded.', data: { salaryId, netSalary } };
}

// ============================================================================
// 13. COUPONS & RETURNS
// ============================================================================

function actionSaveCoupon_(payload, session) {
  const code = String(payload.Code || '').trim().toUpperCase();
  if (!code) return { success: false, message: 'Coupon code is required.' };
  const couponId = generateUniqueId_('Coupons', 'CPN');
  appendRow_('Coupons', {
    CouponID: couponId,
    BusinessID: session.businessId,
    Code: code,
    DiscountType: payload.DiscountType || 'PERCENT',
    DiscountValue: Number(payload.DiscountValue) || 0,
    MinPurchase: Number(payload.MinPurchase) || 0,
    MaxDiscount: Number(payload.MaxDiscount) || 0,
    StartDate: payload.StartDate || new Date().toISOString().slice(0, 10),
    ExpiryDate: payload.ExpiryDate || '2030-12-31',
    UsageLimit: Number(payload.UsageLimit) || 100,
    UsedCount: 0,
    IsActive: true,
    CreatedAt: new Date().toISOString()
  });
  return { success: true, message: 'Coupon created successfully.' };
}

function actionCreateSalesReturn_(payload, session) {
  assertPermission_(session, 'Sales', 'create');
  const saleId = payload.SaleID;
  const productId = payload.ProductID;
  const qty = Number(payload.Qty) || 0;
  const refundAmount = Number(payload.RefundAmount) || 0;
  if (!saleId || !productId || qty <= 0) return { success: false, message: 'Sale, Product and Return Qty are required.' };

  const now = new Date().toISOString();
  const returnId = generateUniqueId_('SalesReturns', 'SRT');

  const products = getAllRows_('Products');
  const prod = products.find(p => p.ProductID === productId && p.BusinessID === session.businessId);
  const prodName = prod ? prod.Name : productId;

  appendRow_('SalesReturns', {
    SaleReturnID: returnId,
    BusinessID: session.businessId,
    BranchID: session.branchId,
    SaleID: saleId,
    InvoiceNo: payload.InvoiceNo || saleId,
    CustomerID: payload.CustomerID || 'WALK-IN',
    ProductID: productId,
    ProductName: prodName,
    Qty: qty,
    RefundAmount: refundAmount,
    RefundMode: payload.RefundMode || 'Cash',
    Reason: payload.Reason || 'Customer Return',
    ReturnDate: now.slice(0, 10),
    CreatedBy: session.userId
  });

  if (prod) {
    const newStock = (Number(prod.CurrentStock) || 0) + qty;
    updateRowById_('Products', 'ProductID', productId, { CurrentStock: newStock });
  updateRowById_('Inventory', 'ProductID', productId, { StockQty: newStock, LastUpdated: now });
    appendRow_('StockTransactions', {
      StockTxID: generateUniqueId_('StockTransactions', 'STK'),
      BusinessID: session.businessId,
      BranchID: session.branchId,
      ProductID: productId,
      ProductName: prodName,
      Type: 'SALE_RETURN',
      QtyChange: qty,
      BalanceAfter: newStock,
      ReferenceID: returnId,
      Note: `Sales Return (${saleId})`,
      CreatedBy: session.userId,
      CreatedAt: now
    });
  }

  if (refundAmount > 0) {
    recordPaymentAndCash_(session, 'CUSTOMER', payload.CustomerID || 'WALK-IN', 'Customer Refund', 'OUT', refundAmount, payload.RefundMode || 'Cash', returnId, now.slice(0, 10), `Sales Return Refund ${returnId}`);
  }

  return { success: true, message: 'Sales return recorded & stock restored.' };
}

function actionCreatePurchaseReturn_(payload, session) {
  assertPermission_(session, 'Purchase', 'create');
  const purchaseId = payload.PurchaseID;
  const productId = payload.ProductID;
  const qty = Number(payload.Qty) || 0;
  const refundAmount = Number(payload.RefundAmount) || 0;
  if (!purchaseId || !productId || qty <= 0) return { success: false, message: 'Purchase, Product and Return Qty are required.' };

  const now = new Date().toISOString();
  const returnId = generateUniqueId_('PurchaseReturns', 'PRT');

  const products = getAllRows_('Products');
  const prod = products.find(p => p.ProductID === productId && p.BusinessID === session.businessId);
  const prodName = prod ? prod.Name : productId;

  appendRow_('PurchaseReturns', {
    PurchaseReturnID: returnId,
    BusinessID: session.businessId,
    BranchID: session.branchId,
    PurchaseID: purchaseId,
    SupplierID: payload.SupplierID || '',
    ProductID: productId,
    ProductName: prodName,
    Qty: qty,
    RefundAmount: refundAmount,
    RefundMode: payload.RefundMode || 'Cash',
    Reason: payload.Reason || 'Damaged / Return to Supplier',
    ReturnDate: now.slice(0, 10),
    CreatedBy: session.userId
  });

  if (prod) {
    const newStock = Math.max(0, (Number(prod.CurrentStock) || 0) - qty);
    updateRowById_('Products', 'ProductID', productId, { CurrentStock: newStock });
  updateRowById_('Inventory', 'ProductID', productId, { StockQty: newStock, LastUpdated: now });
    appendRow_('StockTransactions', {
      StockTxID: generateUniqueId_('StockTransactions', 'STK'),
      BusinessID: session.businessId,
      BranchID: session.branchId,
      ProductID: productId,
      ProductName: prodName,
      Type: 'PURCHASE_RETURN',
      QtyChange: -qty,
      BalanceAfter: newStock,
      ReferenceID: returnId,
      Note: `Purchase Return (${purchaseId})`,
      CreatedBy: session.userId,
      CreatedAt: now
    });
  }

  if (refundAmount > 0) {
    recordPaymentAndCash_(session, 'SUPPLIER', payload.SupplierID || 'SUPPLIER', 'Supplier Refund', 'IN', refundAmount, payload.RefundMode || 'Cash', returnId, now.slice(0, 10), `Purchase Return Refund ${returnId}`);
  }

  return { success: true, message: 'Purchase return recorded & stock deducted.' };
}

// ============================================================================
// 14. REPORTS, SETTINGS, USERS, BRANCHES, DRIVE & DEMO DATA
// ============================================================================

function actionGetReports_(payload, session) {
  assertPermission_(session, 'Reports', 'view');
  const bizId = session.businessId;
  const fromDate = payload.fromDate || '2000-01-01';
  const toDate = payload.toDate || '2099-12-31';
  const branchId = payload.branchId || 'ALL';

  const inRange = (d) => {
    const s = String(d || '').slice(0, 10);
    return s >= fromDate && s <= toDate;
  };
  const inBranch = (r) => branchId === 'ALL' || !r.BranchID || r.BranchID === branchId;

  const sales = getAllRows_('Sales').filter(r => r.BusinessID === bizId && inRange(r.SaleDate) && inBranch(r));
  const purchases = getAllRows_('Purchases').filter(r => r.BusinessID === bizId && inRange(r.PurchaseDate) && inBranch(r));
  const expenses = getAllRows_('Expenses').filter(r => r.BusinessID === bizId && inRange(r.ExpenseDate) && inBranch(r));
  const salaries = getAllRows_('Salaries').filter(r => r.BusinessID === bizId && inRange(r.PaidDate) && inBranch(r));
  const customers = getAllRows_('Customers').filter(r => r.BusinessID === bizId);
  const suppliers = getAllRows_('Suppliers').filter(r => r.BusinessID === bizId);
  const products = getAllRows_('Products').filter(r => r.BusinessID === bizId);
  const saleItems = getAllRows_('SaleItems').filter(r => r.BusinessID === bizId);

  const saleIds = new Set(sales.map(s => s.SaleID));
  const productSalesAgg = {};
  saleItems.forEach(it => {
    if (saleIds.has(it.SaleID)) {
      if (!productSalesAgg[it.ProductName]) productSalesAgg[it.ProductName] = { Product: it.ProductName, QtySold: 0, Revenue: 0 };
      productSalesAgg[it.ProductName].QtySold += Number(it.Qty) || 0;
      productSalesAgg[it.ProductName].Revenue += Number(it.LineTotal) || 0;
    }
  });

  const clean = (arr) => arr.map(r => { const c = Object.assign({}, r); delete c._rowIndex; return c; });

  return {
    success: true,
    message: 'Reports generated',
    data: {
      sales: clean(sales),
      purchases: clean(purchases),
      expenses: clean(expenses),
      salaries: clean(salaries),
      customerDues: clean(customers.filter(c => (Number(c.CurrentDue) || 0) > 0)),
      supplierDues: clean(suppliers.filter(s => (Number(s.CurrentDue) || 0) > 0)),
      stockSummary: clean(products),
      productSales: Object.values(productSalesAgg)
    }
  };
}

function actionGetNotifications_(payload, session) {
  const rows = getAllRows_('Notifications').filter(n => n.BusinessID === session.businessId);
  rows.forEach(r => delete r._rowIndex);
  return { success: true, message: 'Notifications loaded', data: rows.reverse() };
}

function actionMarkNotificationRead_(payload, session) {
  if (payload.NotificationID) {
    updateRowById_('Notifications', 'NotificationID', payload.NotificationID, { IsRead: true });
  } else {
    const rows = getAllRows_('Notifications').filter(n => n.BusinessID === session.businessId && String(n.IsRead) !== 'true');
    rows.forEach(r => updateRowById_('Notifications', 'NotificationID', r.NotificationID, { IsRead: true }));
  }
  return { success: true, message: 'Notifications updated.' };
}

function actionGetSettings_(session) {
  const rows = getAllRows_('Settings').filter(s => s.BusinessID === session.businessId);
  const map = {};
  rows.forEach(r => { map[r.Key] = r.Value; });
  const biz = getAllRows_('Businesses').find(b => b.BusinessID === session.businessId) || {};
  delete biz._rowIndex;
  return { success: true, message: 'Settings loaded', data: Object.assign({}, map, { business: biz }) };
}

function actionSaveSettings_(payload, session) {
  assertPermission_(session, 'Settings', 'edit');
  const now = new Date().toISOString();

  if (payload.business) {
    const b = payload.business;
    updateRowById_('Businesses', 'BusinessID', session.businessId, {
      BusinessName: b.BusinessName,
      OwnerName: b.OwnerName,
      Mobile: b.Mobile,
      Email: b.Email,
      GSTIN: b.GSTIN || '',
      Address: b.Address || '',
      City: b.City || '',
      State: b.State || '',
      PinCode: b.PinCode || '',
      LogoURL: b.LogoURL || ''
    });
  }

  const settingsObj = payload.settings || {};
  const existing = getAllRows_('Settings').filter(s => s.BusinessID === session.businessId);
  Object.keys(settingsObj).forEach(k => {
    const found = existing.find(e => e.Key === k);
    if (found) {
      updateRowById_('Settings', 'SettingID', found.SettingID, {
        Value: String(settingsObj[k]),
        UpdatedAt: now,
        UpdatedBy: session.userId
      });
    } else {
      appendRow_('Settings', {
        SettingID: generateUniqueId_('Settings', 'SET'),
        BusinessID: session.businessId,
        Key: k,
        Value: String(settingsObj[k]),
        UpdatedAt: now,
        UpdatedBy: session.userId
      });
    }
  });

  writeAuditLog_(session, 'UPDATE', 'Settings', session.businessId, 'Updated business & invoice settings');
  return { success: true, message: 'Settings saved successfully.' };
}

function actionGetUsers_(session) {
  const users = getAllRows_('Users').filter(u => u.BusinessID === session.businessId);
  const safeUsers = users.map(u => ({
    UserID: u.UserID,
    BusinessID: u.BusinessID,
    BranchID: u.BranchID,
    Name: u.Name,
    Mobile: u.Mobile,
    Email: u.Email,
    RoleID: u.RoleID,
    PermissionsJSON: u.PermissionsJSON,
    Status: u.Status,
    LastLogin: u.LastLogin
  }));
  return { success: true, message: 'Users loaded', data: safeUsers };
}

function actionSaveUser_(payload, session, isUpdate) {
  assertPermission_(session, 'Settings', isUpdate ? 'edit' : 'create');
  const name = String(payload.Name || '').trim();
  const mobile = String(payload.Mobile || '').trim();
  const email = String(payload.Email || '').trim().toLowerCase();
  const roleId = payload.RoleID || 'STAFF';
  const permsJson = typeof payload.PermissionsJSON === 'string'
    ? payload.PermissionsJSON
    : JSON.stringify(payload.permissions || {});

  if (!name || !mobile) return { success: false, message: 'Name and Mobile are required.' };

  if (isUpdate && payload.UserID) {
    const updates = {
      Name: name,
      Mobile: mobile,
      Email: email,
      BranchID: payload.BranchID || session.branchId,
      RoleID: roleId,
      PermissionsJSON: permsJson,
      Status: payload.Status || 'Active'
    };
    if (payload.Password && String(payload.Password).length >= 6) {
      const pepper = PropertiesService.getScriptProperties().getProperty('SERVER_PEPPER');
      const salt = Utilities.getUuid();
      updates.Salt = salt;
      updates.PasswordHash = hashPassword_(String(payload.Password), salt, pepper);
    }
    updateRowById_('Users', 'UserID', payload.UserID, updates);
    writeAuditLog_(session, 'UPDATE', 'Users', payload.UserID, 'Updated staff user ' + name);
    return { success: true, message: 'User updated successfully.' };
  }

  const password = String(payload.Password || '');
  if (password.length < 6) return { success: false, message: 'Password (min 6 chars) is required.' };

  const pepper = PropertiesService.getScriptProperties().getProperty('SERVER_PEPPER');
  const salt = Utilities.getUuid();
  const passHash = hashPassword_(password, salt, pepper);
  const userId = generateUniqueId_('Users', 'USR');

  appendRow_('Users', {
    UserID: userId,
    BusinessID: session.businessId,
    BranchID: payload.BranchID || session.branchId,
    Name: name,
    Mobile: mobile,
    Email: email,
    PasswordHash: passHash,
    Salt: salt,
    RoleID: roleId,
    PermissionsJSON: permsJson,
    Status: 'Active',
    LastLogin: '',
    CreatedAt: new Date().toISOString()
  });

  writeAuditLog_(session, 'CREATE', 'Users', userId, 'Created user ' + name);
  return { success: true, message: 'User created successfully.' };
}

function actionSaveBranch_(payload, session) {
  assertPermission_(session, 'Settings', 'create');
  const branchName = String(payload.BranchName || '').trim();
  if (!branchName) return { success: false, message: 'Branch name is required.' };
  const branchId = generateUniqueId_('Branches', 'BRN');
  appendRow_('Branches', {
    BranchID: branchId,
    BusinessID: session.businessId,
    BranchName: branchName,
    ManagerUserID: payload.ManagerUserID || session.userId,
    Mobile: payload.Mobile || '',
    Address: payload.Address || '',
    City: payload.City || '',
    IsDefault: false,
    Status: 'Active',
    CreatedAt: new Date().toISOString()
  });
  return { success: true, message: 'Branch created successfully.', data: { BranchID: branchId, BranchName: branchName } };
}

function actionSwitchBranch_(payload, session) {
  const branchId = payload.branchId;
  if (!branchId) return { success: false, message: 'Branch ID is required.' };
  updateRowById_('Sessions', 'SessionID', session.sessionId, { BranchID: branchId });
  return { success: true, message: 'Switched active branch.', data: { branchId } };
}

function actionBackupData_(session) {
  assertPermission_(session, 'Settings', 'view');
  const backup = {};
  Object.keys(SCHEMA).forEach(sheetName => {
    if (sheetName === 'Sessions') return;
    const rows = getAllRows_(sheetName).filter(r => r.BusinessID === session.businessId);
    rows.forEach(r => { delete r._rowIndex; delete r.PasswordHash; delete r.Salt; });
    backup[sheetName] = rows;
  });
  return {
    success: true,
    message: 'Backup snapshot generated',
    data: { exportedAt: new Date().toISOString(), businessId: session.businessId, tables: backup }
  };
}

function actionUploadFile_(payload, session) {
  const base64 = payload.base64;
  const fileName = payload.fileName || ('upload_' + Date.now());
  const mimeType = payload.mimeType || 'image/png';
  if (!base64) return { success: false, message: 'No file data received.' };

  const props = PropertiesService.getScriptProperties();
  let folderId = props.getProperty('DRIVE_FOLDER_ID');
  let folder = folderId ? DriveApp.getFolderById(folderId) : DriveApp.getRootFolder();

  const decoded = Utilities.base64Decode(base64.replace(/^data:[^;]+;base64,/, ''));
  const blob = Utilities.newBlob(decoded, mimeType, `${session.businessId}_${fileName}`);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  const fileId = file.getId();
  const url = `https://drive.google.com/uc?export=view&id=${fileId}`;

  return {
    success: true,
    message: 'File uploaded to Google Drive.',
    data: { fileId: fileId, url: url, name: file.getName() }
  };
}

// ============================================================================
// 15. DEMO DATA SEEDING & CLEANUP
// ============================================================================

function actionSeedDemoData_(session) {
  const bizId = session.businessId;
  const brnId = session.branchId;
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  // Demo Customers
  const c1 = generateUniqueId_('Customers', 'CUS');
  const c2 = generateUniqueId_('Customers', 'CUS');
  appendRow_('Customers', { CustomerID: c1, BusinessID: bizId, BranchID: brnId, Name: '[DEMO] Rahul Sharma', Mobile: '9800112233', Email: '', GSTIN: '', Address: 'Station Road', OpeningBalance: 0, TotalPurchase: 4500, TotalPaid: 3000, CurrentDue: 1500, IsDemo: true, CreatedAt: now });
  appendRow_('Customers', { CustomerID: c2, BusinessID: bizId, BranchID: brnId, Name: '[DEMO] Priya Mondal', Mobile: '9800445566', Email: '', GSTIN: '', Address: 'Market Para', OpeningBalance: 0, TotalPurchase: 2200, TotalPaid: 2200, CurrentDue: 0, IsDemo: true, CreatedAt: now });

  // Demo Suppliers
  const s1 = generateUniqueId_('Suppliers', 'SUP');
  appendRow_('Suppliers', { SupplierID: s1, BusinessID: bizId, BranchID: brnId, Name: '[DEMO] Metro Distributors', Company: 'Metro Wholesale Pvt Ltd', Mobile: '9900110022', Email: '', GSTIN: '19AABCM1234F1Z5', Address: 'Kolkata', OpeningBalance: 0, TotalPurchase: 25000, TotalPaid: 20000, CurrentDue: 5000, IsDemo: true, CreatedAt: now });

  // Demo Products
  const p1 = generateUniqueId_('Products', 'PRD');
  const p2 = generateUniqueId_('Products', 'PRD');
  const p3 = generateUniqueId_('Products', 'PRD');
  appendRow_('Products', { ProductID: p1, BusinessID: bizId, BranchID: brnId, Name: '[DEMO] Wireless Earbuds Pro', Category: 'Electronics', Brand: 'SoundMax', SKU: 'SKU-101', Barcode: '890123456001', Unit: 'PCS', PurchasePrice: 650, SellingPrice: 999, MRP: 1299, OpeningStock: 30, CurrentStock: 28, MinStock: 5, GSTRate: 18, SupplierID: s1, ImageURL: '', ImageFileID: '', IsDemo: true, CreatedAt: now });
  appendRow_('Products', { ProductID: p2, BusinessID: bizId, BranchID: brnId, Name: '[DEMO] Fast Charger 33W', Category: 'Accessories', Brand: 'VoltX', SKU: 'SKU-102', Barcode: '890123456002', Unit: 'PCS', PurchasePrice: 280, SellingPrice: 499, MRP: 699, OpeningStock: 50, CurrentStock: 45, MinStock: 10, GSTRate: 18, SupplierID: s1, ImageURL: '', ImageFileID: '', IsDemo: true, CreatedAt: now });
  appendRow_('Products', { ProductID: p3, BusinessID: bizId, BranchID: brnId, Name: '[DEMO] Tempered Glass HD', Category: 'Accessories', Brand: 'Shield', SKU: 'SKU-103', Barcode: '890123456003', Unit: 'PCS', PurchasePrice: 25, SellingPrice: 99, MRP: 199, OpeningStock: 100, CurrentStock: 4, MinStock: 15, GSTRate: 12, SupplierID: s1, ImageURL: '', ImageFileID: '', IsDemo: true, CreatedAt: now });

  // Demo Expense
  const e1 = generateUniqueId_('Expenses', 'EXP');
  appendRow_('Expenses', { ExpenseID: e1, BusinessID: bizId, BranchID: brnId, ExpenseDate: today, Category: 'Electricity', Amount: 450, PaymentMode: 'Cash', Description: '[DEMO] Monthly shop meter bill', AttachmentURL: '', AttachmentFileID: '', CreatedBy: session.userId, IsDemo: true, CreatedAt: now });

  // Demo Employee
  const emp1 = generateUniqueId_('Employees', 'EMP');
  appendRow_('Employees', { EmployeeID: emp1, BusinessID: bizId, BranchID: brnId, Name: '[DEMO] Amit Das', Mobile: '9700112233', Address: 'Local Town', JoiningDate: today, Designation: 'Counter Staff', BasicSalary: 12000, CommissionRate: 2, Status: 'Active', CreatedAt: now });

  return { success: true, message: 'Sample demo data loaded! Look for [DEMO] tags.' };
}

function actionClearDemoData_(session) {
  const ss = getSpreadsheet_();
  const sheetsWithDemo = ['Customers', 'Suppliers', 'Products', 'Sales', 'Purchases', 'Expenses'];
  sheetsWithDemo.forEach(sName => {
    const sheet = ss.getSheetByName(sName);
    if (!sheet) return;
    const rows = getAllRows_(sName);
    for (let i = rows.length - 1; i >= 0; i--) {
      const r = rows[i];
      if (r.BusinessID === session.businessId && (String(r.IsDemo) === 'true' || String(r.Name || '').indexOf('[DEMO]') === 0)) {
        sheet.deleteRow(r._rowIndex);
      }
    }
  });
  return { success: true, message: 'All demo data removed cleanly.' };
}

// ============================================================================
// 16. SUPER ADMIN AUTHENTICATION & CONSOLE API
// ============================================================================

function actionSuperAdminLogin_(payload) {
  const email = String(payload.email || '').trim().toLowerCase();
  const password = String(payload.password || '');

  const props = PropertiesService.getScriptProperties();
  const adminEmail = String(props.getProperty('SUPER_ADMIN_EMAIL') || '').toLowerCase();
  const adminSalt = props.getProperty('SUPER_ADMIN_SALT') || '';
  const adminHash = props.getProperty('SUPER_ADMIN_PASS_HASH') || '';
  const pepper = props.getProperty('SERVER_PEPPER') || '';

  if (!email || !password || email !== adminEmail) {
    return { success: false, message: 'Invalid Super Admin credentials.' };
  }

  const checkHash = hashPassword_(password, adminSalt, pepper);
  if (checkHash !== adminHash) {
    return { success: false, message: 'Invalid Super Admin password.' };
  }

  const session = createSession_('SUPER-ADMIN', 'PLATFORM', 'ALL', 'SUPER_ADMIN');
  return {
    success: true,
    message: 'Super Admin authenticated.',
    data: { token: session.token, expiresAt: session.expiresAt, role: 'SUPER_ADMIN', email: adminEmail }
  };
}

function routeSuperAdmin_(action, payload, session) {
  const clean = (arr) => arr.map(r => {
    const c = Object.assign({}, r);
    delete c._rowIndex;
    delete c.PasswordHash;
    delete c.Salt;
    return c;
  });

  if (action === 'logout') return actionLogout_(payload.token, session);

  if (action === 'getSuperAdminDashboard') {
    const businesses = clean(getAllRows_('Businesses'));
    const users = clean(getAllRows_('Users'));
    const branches = clean(getAllRows_('Branches'));
    const subscriptions = clean(getAllRows_('Subscriptions'));
    const plans = clean(getAllRows_('Plans'));
    const tickets = clean(getAllRows_('SupportTickets'));
    const logs = clean(getAllRows_('AuditLogs')).slice(-50).reverse();

    return {
      success: true,
      message: 'Super Admin dashboard loaded',
      data: {
        stats: {
          totalBusinesses: businesses.length,
          activeBusinesses: businesses.filter(b => b.Status === 'Active').length,
          totalUsers: users.length,
          totalBranches: branches.length,
          activeSubscriptions: subscriptions.filter(s => s.Status === 'Active').length,
          expiredSubscriptions: subscriptions.filter(s => s.Status !== 'Active').length
        },
        businesses,
        users,
        branches,
        plans,
        subscriptions,
        tickets,
        logs
      }
    };
  }

  if (action === 'toggleBusinessStatus') {
    const bizId = payload.BusinessID;
    const status = payload.Status || 'Active';
    updateRowById_('Businesses', 'BusinessID', bizId, { Status: status });
    return { success: true, message: `Business ${bizId} marked as ${status}.` };
  }

  if (action === 'savePlan') {
    const planId = payload.PlanID || generateUniqueId_('Plans', 'PLN');
    if (payload.PlanID) {
      updateRowById_('Plans', 'PlanID', planId, {
        PlanName: payload.PlanName,
        PriceMonthly: Number(payload.PriceMonthly) || 0,
        MaxBranches: Number(payload.MaxBranches) || 1,
        MaxUsers: Number(payload.MaxUsers) || 2,
        MaxProducts: Number(payload.MaxProducts) || 500,
        IsActive: true
      });
    } else {
      appendRow_('Plans', {
        PlanID: planId,
        PlanName: payload.PlanName,
        PriceMonthly: Number(payload.PriceMonthly) || 0,
        MaxBranches: Number(payload.MaxBranches) || 1,
        MaxUsers: Number(payload.MaxUsers) || 2,
        MaxProducts: Number(payload.MaxProducts) || 500,
        FeaturesJSON: '{}',
        IsActive: true
      });
    }
    return { success: true, message: 'Subscription plan saved.' };
  }

  return { success: false, message: 'Unknown Super Admin action: ' + action };
}

// ============================================================================
// 17. ENHANCED MULTI-SOURCE & AUTO PRODUCT PHOTO LOOKUP ENGINE (BARCODE + NAME)
// ============================================================================
function actionLookupBarcodeGoogle_(payload) {
  const barcode = String(payload.barcode || '').trim();
  const queryName = String(payload.name || '').trim();
  if (!barcode && !queryName) return { success: false, message: 'Barcode or Name required' };

  // 1. OpenFoodFacts Exact Barcode API (Fastest & includes official front product photo)
  if (barcode) {
    try {
      const offResp = UrlFetchApp.fetch(
        'https://world.openfoodfacts.org/api/v2/product/' + encodeURIComponent(barcode) + '.json',
        { muteHttpExceptions: true }
      );
      if (offResp.getResponseCode() === 200) {
        const offJson = JSON.parse(offResp.getContentText());
        if (offJson && offJson.status === 1 && offJson.product) {
          const p = offJson.product;
          const name = [p.brands, p.product_name || p.product_name_en, p.quantity]
            .filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
          const img = p.image_front_small_url || p.image_front_url || p.image_url || '';
          if (name || img) {
            return {
              success: true,
              message: 'OpenFoodFacts',
              data: { name: name || queryName, brand: (p.brands || '').split(',')[0].trim(), category: 'Grocery', mrp: 0, image: img }
            };
          }
        }
      }
    } catch (e) {}

    // 2. UPCitemdb Public Lookup (Includes product images + MRP)
    try {
      const upcResp = UrlFetchApp.fetch(
        'https://api.upcitemdb.com/prod/trial/lookup?upc=' + encodeURIComponent(barcode),
        { muteHttpExceptions: true }
      );
      if (upcResp.getResponseCode() === 200) {
        const upcJson = JSON.parse(upcResp.getContentText());
        if (upcJson && upcJson.items && upcJson.items.length > 0) {
          const item = upcJson.items[0];
          const img = (item.images && item.images[0]) || '';
          if (item.title || img) {
            return {
              success: true,
              message: 'UPC Directory',
              data: {
                name: item.title || queryName,
                brand: item.brand || '',
                category: (item.category || 'Grocery').split('>').pop().trim(),
                mrp: Number(item.lowest_recorded_price) || 0,
                image: img
              }
            };
          }
        }
      }
    } catch (e) {}
  }

  // 3. OpenFoodFacts Search by Product Name (Great for Indian brands like Anmol, Bisk Farm, Sunrise, Fortune!)
  const searchTerm = queryName || barcode;
  try {
    const searchUrl = 'https://world.openfoodfacts.org/cgi/search.pl?search_terms=' +
      encodeURIComponent(searchTerm) + '&search_simple=1&action=process&json=1&page_size=5';
    const sResp = UrlFetchApp.fetch(searchUrl, { muteHttpExceptions: true });
    if (sResp.getResponseCode() === 200) {
      const sJson = JSON.parse(sResp.getContentText());
      if (sJson && Array.isArray(sJson.products) && sJson.products.length > 0) {
        const withImg = sJson.products.find(x => x.image_front_small_url || x.image_url) || sJson.products[0];
        const pName = [withImg.brands, withImg.product_name || withImg.product_name_en, withImg.quantity]
          .filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
        const pImg = withImg.image_front_small_url || withImg.image_front_url || withImg.image_url || '';
        if (pImg || pName) {
          return {
            success: true,
            message: 'Product Photo Matched',
            data: { name: queryName || pName, brand: '', category: 'Grocery', mrp: 0, image: pImg }
          };
        }
      }
    }
  } catch (e) {}

  // 4. Web Search Fallback (DuckDuckGo HTML + Image URL extraction)
  try {
    const ddgUrl = 'https://html.duckduckgo.com/html/?q=' + encodeURIComponent(searchTerm);
    const ddgResp = UrlFetchApp.fetch(ddgUrl, {
      muteHttpExceptions: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36'
      }
    });
    const html = ddgResp.getContentText();
    const titleMatch = html.match(/<a[^>]*class="result__a"[^>]*>(.*?)<\/a>/i);
    let cleanTitle = '';
    if (titleMatch && titleMatch[1]) {
      cleanTitle = titleMatch[1]
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s*[-|–]\s*(Amazon\.in|Flipkart|BigBasket|JioMart|Blinkit|Zepto|IndiaMART|Price|Buy Online).*$/i, '')
        .trim();
    }

    let mrp = 0;
    const snippetMatch = html.match(/(?:₹|Rs\.?)\s*([0-9]{1,5}(?:\.[0-9]{1,2})?)/i);
    if (snippetMatch && snippetMatch[1]) {
      mrp = parseFloat(snippetMatch[1]) || 0;
    }

    if (cleanTitle && cleanTitle.length > 2) {
      return {
        success: true,
        message: 'Web Auto-Detect',
        data: { name: queryName || cleanTitle, brand: '', category: 'Grocery', mrp: mrp, image: '' }
      };
    }
  } catch (e) {}

  return { success: false, message: 'No image found online' };
}
