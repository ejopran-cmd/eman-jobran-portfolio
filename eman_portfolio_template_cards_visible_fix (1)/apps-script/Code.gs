/** الطلبات الخاصة ببورتفوليو إيمان جبران - Google Apps Script
 * الصقي الكود في Apps Script مرتبط بجدول بيانات الطلبات، وانشريه Web App.
 * لا تضعي كلمات مرور أو رموز سرية داخل ملفات GitHub.
 */
const SHEET_ID = '11UnpxMYt3ZkYneeF8xI8hiU8WmMXep_4cOc1XheeWIA';
const NOTIFY_EMAIL = 'ejopran@gmail.com';
const MAX_LENGTH = 3000;
function escapeHtml(value) { return String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
// قراءة عامة وآمنة للكتالوج فقط. لا تُرسل بيانات ورقة "طلبات العملاء" إلى الزائر.
function doGet(e) {
  const q = (e && e.parameter) || {};
  if (q.action !== 'catalog') {
    return HtmlService.createHtmlOutput('<html dir="rtl"><meta charset="utf-8"><p>بوابة استقبال الطلبات جاهزة.</p></html>');
  }
  try {
    const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName('كتالوج القوالب');
    if (!sh) throw new Error('Catalogue sheet not found');
    const values = sh.getDataRange().getDisplayValues();
    const allowed = {
      'المواقع والخدمات المؤسسية': 'governance',
      'لوحات المؤشرات والتحليلات': 'analytics',
      'تطبيقات الجوال والخدمات': 'product',
      'الأتمتة والذكاء الاصطناعي': 'automation'
    };
    const byProject = {'وصلة':'governance','مقياس':'analytics','نواة':'product','نسق':'automation'};
    const entries = values.slice(1).filter(r => String(r[1]||'').trim()).map(r => {
      const category = String(r[9]||'').trim();
      const byCategory = allowed[category] || '';
      const byName = byProject[String(r[0]||'').trim()] || '';
      const serviceCode = String(r[10]||'').trim();
      // رمز الخدمة في العمود K هو مفتاح الربط الأساسي، وتصنيف الخدمة بديل إن كان الرمز فارغاً.
      // إذا تعارض الرمز والتصنيف، تُقدَّم قيمة التصنيف ولا تُعرض القوالب في خدمة خاطئة.
      const known = ['governance','analytics','product','automation'];
      const project = byCategory || (known.includes(serviceCode) ? serviceCode : byName);
      const status = String(r[8]||'').trim();
      const image = String(r[6]||'').trim();
      const preview = String(r[7]||'').trim();
      const cleanUrl = u => /^(https:\/\/|assets\/|templates\/|\.\.\/assets\/|\.\.\/templates\/)/i.test(u)?u:'';
      const order = Number(r[11]);
      return {project, id:String(r[1]).trim().slice(0,80),
        title_ar:String(r[2]||'').slice(0,180),title_en:String(r[3]||'').slice(0,180),
        description_ar:String(r[4]||'').slice(0,700),description_en:String(r[5]||'').slice(0,700),
        image:cleanUrl(image),preview:cleanUrl(preview),status,
        category,order:Number.isFinite(order)?order:999};
    }).filter(t => t.project && t.id && t.title_ar && t.image && t.preview && !['مخفي','غير منشور','hidden','draft','inactive'].includes(t.status.toLowerCase()))
      .sort((a,b)=>a.order-b.order);
    // A fixed callback name prevents callback-name injection; only public catalog fields are exposed.
    const payload = JSON.stringify({ok:true,templates:entries,updated:new Date().toISOString()})
      .replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
    return ContentService.createTextOutput('window.EJ_CATALOG_CALLBACK('+payload+');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  } catch(err) {
    console.error('Catalogue read failed: '+err);
    return ContentService.createTextOutput('window.EJ_CATALOG_CALLBACK({ok:false,templates:[]});')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
}
function doPost(e) {
  const p = (e && e.parameter) || {};
  // Treat all customer-provided values as plain text; prevent spreadsheet formula injection.
  const plain = (value, limit) => { const v = String(value || '').trim().slice(0, limit); return /^[=+@-]/.test(v) ? '\'' + v : v; };
  const name = plain(p.name,120);
  const email = String(p.email||'').trim().slice(0,180);
  const description = plain(p.description,MAX_LENGTH);
  const source = plain(p.source||'portfolio',80);
  const project = plain(p.project,80);
  const template = plain(p.template,120);
  const service = plain(p.service,120);
  const phone = plain(p.phone,40);
  const page = plain(p.page,500);
  // The hidden website field helps reduce automated spam.
  if (p.website || !name || !email || !service || !description || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return HtmlService.createHtmlOutput('<meta charset="utf-8"><p>تعذر إرسال الطلب. تحقق من البيانات.</p>');
  }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  let id;
  try {
    id = 'EJ-' + Utilities.getUuid().slice(0,8).toUpperCase();
    const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName('طلبات العملاء');
    sh.appendRow([new Date(), id, source, project, template, name, email, phone, service, description, page, 'جديد', '']);
  } finally { lock.releaseLock(); }
  try {
    const subject = 'طلب جديد من البورتفوليو: ' + id + ' - ' + service;
    const rows = [['رقم الطلب',id],['الاسم',name],['البريد',email],['الجوال',phone],['الخدمة',service],['المشروع',project],['القالب',template],['المصدر',source],['الوصف',description],['الصفحة',page]];
    MailApp.sendEmail({to: NOTIFY_EMAIL, subject, htmlBody:'<div dir="rtl" style="font-family:Arial"><h2>طلب عميل جديد</h2>'+rows.map(([k,v])=>'<p><b>'+escapeHtml(k)+':</b> '+escapeHtml(v)+'</p>').join('')+'</div>',body:rows.map(([k,v])=>k+': '+v).join('\n'),replyTo:email});
  } catch(err) { console.error('Notification failed for request '+id+': '+err); }
  return HtmlService.createHtmlOutput('<html lang="ar" dir="rtl"><meta charset="utf-8"><style>body{font:18px Arial;padding:45px;text-align:center;color:#18354d}</style><h1>تم استلام طلبك بنجاح</h1><p>رقم الطلب: '+escapeHtml(id)+'</p><p>شكرًا لتواصلك معنا.</p></html>');
}
