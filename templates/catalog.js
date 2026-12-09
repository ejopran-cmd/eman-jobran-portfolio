/* نسخة احتياطية لعرض القوالب قبل تفعيل المزامنة؛ المصدر الرئيسي بعد النشر هو Google Sheets */
window.EJ_TEMPLATES = [
  {
    "project": "governance",
    "id": "governance-01",
    "title_ar": "بوابة خدمات رقمية",
    "title_en": "Digital services landing",
    "description_ar": "صفحة رئيسية مؤسسية تعرض الخدمات والأخبار ومركز المساعدة بتجربة مريحة.",
    "description_en": "An institutional landing with services, updates and support.",
    "image": "../assets/governance-photo.webp",
    "preview": "../templates/governance-01.html",
    "status": "demo"
  },
  {
    "project": "analytics",
    "id": "analytics-01",
    "title_ar": "لوحة متابعة تنفيذية",
    "title_en": "Executive analytics overview",
    "description_ar": "واجهة مؤشرات تجمع التحليلات والرسوم والتقارير في تجربة واحدة.",
    "description_en": "Analytics overview with KPIs, interactive charts and reports.",
    "image": "../assets/analytics-photo.webp",
    "preview": "../templates/analytics-01.html",
    "status": "demo"
  },
  {
    "project": "product",
    "id": "product-01",
    "title_ar": "تطبيق حجز الخدمات",
    "title_en": "Service booking app",
    "description_ar": "تصميم واجهة لخدمات العملاء يتضمن اختيار الخدمة وبدء الطلب ومتابعته.",
    "description_en": "A customer-first experience to select, request and track services.",
    "image": "../assets/product-photo.webp",
    "preview": "../templates/product-01.html",
    "status": "demo"
  },
  {
    "project": "automation",
    "id": "automation-01",
    "title_ar": "بوابة سير العمل الذكي",
    "title_en": "Smart workflow portal",
    "description_ar": "واجهة لاختيار مسارات أتمتة الأعمال وتنظيم الطلبات ومراجعة النتائج.",
    "description_en": "A lightweight workflow and task automation concept.",
    "image": "../assets/automation-photo.webp",
    "preview": "../templates/automation-01.html",
    "status": "demo"
  },
  {
    "project": "governance",
    "id": "governance-02",
    "title_ar": "قالب خدمات الجامعة — تجريبي",
    "title_en": "University Services Concept",
    "description_ar": "واجهة تجريبية لعرض الخدمات والبحث والروابط السريعة.",
    "description_en": "Concept for service listings, search, and quick links.",
    "image": "../assets/governance-template-02.webp",
    "preview": "../templates/governance-01.html",
    "status": "demo"
  },
  {
    "project": "analytics",
    "id": "analytics-02",
    "title_ar": "قالب مؤشرات الإنجاز — تجريبي",
    "title_en": "Progress KPI Concept",
    "description_ar": "لوحة تجريبية لقياس نسب الإنجاز ومؤشرات الأداء.",
    "description_en": "Concept dashboard for progress monitoring and KPIs.",
    "image": "../assets/analytics-template-02.webp",
    "preview": "../templates/analytics-01.html",
    "status": "demo"
  },
  {
    "project": "product",
    "id": "product-02",
    "title_ar": "قالب طلب خدمة — تجريبي",
    "title_en": "Service Request Concept",
    "description_ar": "تجربة مبسطة لإرسال الطلبات من تطبيق الجوال.",
    "description_en": "Concept mobile service request journey.",
    "image": "../assets/product-template-02.webp",
    "preview": "../templates/product-01.html",
    "status": "demo"
  },
  {
    "project": "automation",
    "id": "automation-02",
    "title_ar": "قالب أتمتة المهام — تجريبي",
    "title_en": "Task Automation Concept",
    "description_ar": "واجهة لتتبع سير العمل والمهام والموافقات.",
    "description_en": "Concept workflow and approvals management.",
    "image": "../assets/automation-template-02.webp",
    "preview": "../templates/automation-01.html",
    "status": "demo"
  }
];


// Live public catalogue. The private customer requests sheet is never shared.
(function(){
  'use strict';
  var subscribers=[], loaded=false;
  var fallback=Array.isArray(window.EJ_TEMPLATES)?window.EJ_TEMPLATES:[];
  window.EJ_CATALOG_STATUS='loading';
  window.EJ_CATALOG_SUBSCRIBE=function(callback){
    if(typeof callback!=='function')return function(){};
    subscribers.push(callback);
    if(loaded)callback(window.EJ_TEMPLATES||fallback);
    return function(){subscribers=subscribers.filter(function(x){return x!==callback})};
  };
  function announce(value){
    window.EJ_CATALOG_STATUS=value;
    document.querySelectorAll('.catalog-connection').forEach(function(el){
      var en=document.documentElement.lang==='en';
      el.textContent=value==='live'?(en?'Templates updated from Google Sheets.':'تم تحميل القوالب مباشرةً من Google Sheets.'):
        value==='loading'?(en?'Loading templates from Google Sheets…':'جارٍ تحميل القوالب من Google Sheets…'):
        (en?'Showing saved examples: Google Sheets could not be reached.':'تُعرض القوالب المحفوظة مؤقتًا، وتعذّر الاتصال بجدول Google Sheets.');
    });
  }
  function emit(items){loaded=true; window.EJ_TEMPLATES=items;subscribers.slice().forEach(function(fn){try{fn(items)}catch(e){console.error(e)}})}
  function path(v){
    v=String(v||'').trim();
    if(/^https:\/\//i.test(v))return v;
    if(/^(assets|templates)\//.test(v))return '../'+v;
    if(/^\.\.\/(assets|templates)\//.test(v))return v;
    return '';
  }
  var endpoint=String(window.EJ_CATALOG_ENDPOINT||'').trim();
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[^\s]+\/exec(?:\?.*)?$/i.test(endpoint)){
    announce('fallback'); return;
  }
  var script=document.createElement('script'), finished=false;
  function fail(){if(finished)return;finished=true; announce('fallback'); script.remove();}
  var timer=setTimeout(fail,14000);
  window.EJ_CATALOG_CALLBACK=function(response){
    if(finished)return;
    finished=true;clearTimeout(timer);
    if(!response||response.ok!==true||!Array.isArray(response.templates)){announce('fallback');return;}
    var allowed=['governance','analytics','product','automation'];
    var items=response.templates.filter(function(t){return t&&allowed.includes(t.project)&&String(t.id||'').length<=100})
    .map(function(t){return {
      project:t.project,id:String(t.id),title_ar:String(t.title_ar||''),title_en:String(t.title_en||''),
      description_ar:String(t.description_ar||''),description_en:String(t.description_en||''),
      image:path(t.image),preview:path(t.preview),status:String(t.status||'تجريبي'),
      category:String(t.category||''),order:Number.isFinite(Number(t.order))?Number(t.order):999
    }}).filter(function(t){return t.title_ar&&t.image&&t.preview&&
      !['مخفي','غير منشور','hidden','draft','inactive'].includes(t.status.toLowerCase())});
    items.sort(function(a,b){return a.order-b.order});
    announce('live');emit(items);
  };
  script.onerror=fail;
  var url=new URL(endpoint);url.searchParams.set('action','catalog');url.searchParams.set('_',String(Date.now()));
  script.src=url.href;script.async=true;
  document.head.appendChild(script);
  announce('loading');
})();
