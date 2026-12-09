/** لوحة إدارة البيانات | Eman Jobran — Google Apps Script */
const CONFIG = Object.freeze({
  SPREADSHEET_ID: '11UnpxMYt3ZkYneeF8xI8hiU8WmMXep_4cOc1XheeWIA',
  SHEETS: ['طلبات العملاء', 'كتالوج القوالب', 'الخدمات'],
  MAX_IMPORT: 300,
  MAX_ROWS: 3000,
  // Optional: add permitted Google email addresses, e.g. ['you@gmail.com'].
  // Leave empty to use access controls configured in the web-app deployment.
  ALLOWED_EMAILS: ['ejobran@psu.edu.sa'],
  LOGIN_SALT: '7dda935cc812239f08cb1435132c9212',
  LOGIN_HASH: '40261bf1df5af011b12a8aa6b690135f8ea96642b839aedc3196222b6a52df56'
});

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('لوحة إدارة الأعمال | Eman Jobran')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function secureHash_(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8)
    .map(b => ('0' + (b < 0 ? b + 256 : b).toString(16)).slice(-2)).join('');
}

function login(email, password) {
  email = String(email || '').trim().toLowerCase();
  password = String(password || '');
  const cache = CacheService.getScriptCache();
  const attemptsKey = 'login_attempts_' + secureHash_(email);
  const count = Number(cache.get(attemptsKey) || 0);
  if (count >= 7) throw new Error('تم إيقاف المحاولات مؤقتًا. حاول بعد 15 دقيقة.');
  if (!CONFIG.ALLOWED_EMAILS.includes(email) || secureHash_(CONFIG.LOGIN_SALT + password) !== CONFIG.LOGIN_HASH) {
    cache.put(attemptsKey, String(count + 1), 900);
    throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
  }
  cache.remove(attemptsKey);
  const token = Utilities.getUuid() + Utilities.getUuid();
  cache.put('session_' + secureHash_(token), email, 21600);
  return { token: token, email: email };
}

function checkAccess_(token) {
  const email = CacheService.getScriptCache().get('session_' + secureHash_(String(token || '')));
  if (!email || !CONFIG.ALLOWED_EMAILS.includes(email)) throw new Error('انتهت جلسة الدخول. سجّل الدخول مجددًا.');
}

function logout(token) {
  CacheService.getScriptCache().remove('session_' + secureHash_(String(token || '')));
  return true;
}

function sheet_(name) {
  if (!CONFIG.SHEETS.includes(name)) throw new Error('اسم الورقة غير مسموح.');
  const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(name);
  if (!sheet) throw new Error('الورقة غير موجودة: ' + name);
  return sheet;
}

function headers_(sheet) {
  const lastColumn = sheet.getLastColumn();
  if (!lastColumn) throw new Error('لا توجد أعمدة في الورقة.');
  const headers = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0];
  if (headers.some(x => !x)) throw new Error('توجد عناوين أعمدة فارغة. يرجى إصلاح الصف الأول.');
  return headers;
}

function getDashboardData(token) {
  checkAccess_(token);
  const output = {};
  CONFIG.SHEETS.forEach(name => {
    const sheet = sheet_(name);
    const headers = headers_(sheet);
    const lastRow = Math.min(sheet.getLastRow(), CONFIG.MAX_ROWS + 1);
    const values = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, headers.length).getDisplayValues() : [];
    const rows = values.map((cells, index) => ({ rowNumber: index + 2, cells }))
      .filter(row => row.cells.some(x => String(x).trim() !== ''));
    output[name] = { headers, rows };
  });
  return { tabs: CONFIG.SHEETS, sheets: output, updatedAt: new Date().toISOString(), sheetUrl: 'https://docs.google.com/spreadsheets/d/' + CONFIG.SPREADSHEET_ID + '/edit' };
}

function cleanCells_(values, expected) {
  if (!Array.isArray(values) || values.length !== expected) throw new Error('عدد الحقول لا يطابق أعمدة الورقة.');
  return values.map(value => {
    const str = String(value == null ? '' : value).trim();
    if (str.length > 10000) throw new Error('قيمة الحقل طويلة جدًا.');
    // Prevent user-provided CSV/text from becoming a spreadsheet formula.
    return /^[=+\-@]/.test(str) ? "'" + str : str;
  });
}

function saveRecord(token, name, rowNumber, values) {
  checkAccess_(token);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = sheet_(name);
    const cleaned = cleanCells_(values, headers_(sheet).length);
    if (rowNumber !== null && rowNumber !== undefined) {
      rowNumber = Number(rowNumber);
      if (!Number.isInteger(rowNumber) || rowNumber < 2 || rowNumber > sheet.getLastRow()) throw new Error('رقم الصف غير صالح، حدّث البيانات وأعد المحاولة.');
      sheet.getRange(rowNumber, 1, 1, cleaned.length).setValues([cleaned]);
    } else {
      sheet.appendRow(cleaned);
    }
    return { ok: true, message: 'تم حفظ البيانات في Google Sheets.' };
  } finally { lock.releaseLock(); }
}

function importRows(token, name, rows) {
  checkAccess_(token);
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > CONFIG.MAX_IMPORT) throw new Error('استيراد من 1 إلى ' + CONFIG.MAX_IMPORT + ' سجل في كل دفعة.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = sheet_(name);
    const width = headers_(sheet).length;
    const cleaned = rows.map(row => cleanCells_(row, width));
    const first = sheet.getLastRow() + 1;
    if (first + cleaned.length - 1 > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), first + cleaned.length - 1 - sheet.getMaxRows());
    sheet.getRange(first, 1, cleaned.length, width).setValues(cleaned);
    return { ok: true, count: cleaned.length };
  } finally { lock.releaseLock(); }
}

function deleteRecord(token, name, rowNumber) {
  checkAccess_(token);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = sheet_(name);
    rowNumber = Number(rowNumber);
    if (!Number.isInteger(rowNumber) || rowNumber < 2 || rowNumber > sheet.getLastRow()) throw new Error('رقم صف غير صالح.');
    sheet.deleteRow(rowNumber);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
