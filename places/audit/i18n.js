/* تبديل لغة الواجهة عربي / إنجليزي — الاختيار محفوظ على الجهاز */
(function (root) {
  'use strict';
  var KEY = 'aman-lang';

  /* قاموس للمصطلحات اللي بتيجي من التحليل (نتائج، مصادر، ملاحظات) */
  var D = {
    'تمام': 'On track',
    'مراجعة': 'Review',
    'بيانات ناقصة': 'Missing data',
    'مش متحقق': 'Unverified',
    'مفيش زيارات': 'No visits',
    'مطابق': 'Match',
    'مش مطابق': 'Mismatch',
    'خطة': 'Plan sheet',
    'ملف الجهات': 'Entity file',
    'النظام': 'System',
    'دليل الأماكن': 'Places directory',
    'أكثر من جهة قريبة من الاسم': 'Several places near this name',
    'الجهة مش في فهرس الأماكن': 'Place not in the directory',
    'الجهة مش محددة في ملف الجهات': 'Place not classified in the entity file',
    'غير محدد': 'Not set',
    'بدون محافظة': 'No governorate',
    'الكل': 'All',
    'كل المناطق': 'All regions',
    'كل الفترة': 'All dates'
  };


  /* ---- ترجمة قيم ثابتة جاية من الشيت (مفيش ترجمة للنصوص الحرة) ---- */
  var DATA = {
    /* المحافظات */
    'القاهرة': 'Cairo', 'الجيزة': 'Giza', 'الإسكندرية': 'Alexandria', 'الدقهلية': 'Dakahlia',
    'البحر الأحمر': 'Red Sea', 'البحيرة': 'Beheira', 'الفيوم': 'Fayoum', 'الغربية': 'Gharbia',
    'الإسماعيلية': 'Ismailia', 'المنوفية': 'Monufia', 'المنيا': 'Minya', 'القليوبية': 'Qalyubia',
    'الوادي الجديد': 'New Valley', 'السويس': 'Suez', 'أسوان': 'Aswan', 'أسيوط': 'Asyut',
    'بني سويف': 'Beni Suef', 'بورسعيد': 'Port Said', 'دمياط': 'Damietta', 'الشرقية': 'Sharqia',
    'جنوب سيناء': 'South Sinai', 'كفر الشيخ': 'Kafr El Sheikh', 'مطروح': 'Matrouh', 'الأقصر': 'Luxor',
    'قنا': 'Qena', 'شمال سيناء': 'North Sinai', 'سوهاج': 'Sohag',
    'بدون محافظة': 'No governorate',
    /* الالتزام */
    'في الموعد': 'On time', 'خارج الموعد': 'Late',
    /* حالة الزيارة */
    'مسودة': 'Draft', 'مكتملة': 'Completed', 'مكتمل': 'Completed', 'غير مكتملة': 'Incomplete',
    /* نوع الزيارة */
    'مؤسسات حكومية / مدارس / مستشفيات': 'Government entities / schools / hospitals',
    'فرع أمان': 'Aman branch',
    'تجار — Acceptance / تمويل': 'Merchants / Acceptance / financing',
    /* التصنيف */
    'مؤسسة حكومية': 'Government entity', 'مدرسة': 'School', 'مستشفى': 'Hospital',
    /* حالات تانية */
    'غير محدد': 'Not set', 'نعم': 'Yes', 'لا': 'No', 'تمت الزيارة': 'Visited',
    'داخل فترة التخطيط': 'Inside the planning window'
  };

  function normKey(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[ئؤ]/g, 'ء')
      .replace(/[\u2014\u2013]/g, '-')
      .replace(/\s+/g, ' ')
      .trim();
  }
  var DN = {};
  Object.keys(DATA).forEach(function (k) { DN[normKey(k)] = DATA[k]; });

  /* v: تترجم قيمة من الشيت لو معروفة، وإلا ترجّعها زي ما هي */
  function v(val) {
    if (lang === 'ar') return val;
    var raw = String(val == null ? '' : val).trim();
    if (!raw) return val;
    var hit = DN[normKey(raw)];
    return hit == null ? raw : hit;
  }

  function read() {
    try { return localStorage.getItem(KEY) === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; }
  }
  var lang = read();

  function t(ar, en) {
    if (lang === 'ar') return ar;
    return en != null ? en : (D[ar] != null ? D[ar] : ar);
  }

  function apply() {
    var html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    if (document.body) document.body.classList.toggle('en', lang === 'en');
    document.title = lang === 'en' ? 'Visits and attendance report' : 'تحليل الزيارات والحضور';

    var i, el, list = document.querySelectorAll('[data-en]');
    for (i = 0; i < list.length; i++) {
      el = list[i];
      if (el.dataset.ar == null) el.dataset.ar = el.textContent;
      el.textContent = lang === 'en' ? el.dataset.en : el.dataset.ar;
    }
    list = document.querySelectorAll('[data-en-aria]');
    for (i = 0; i < list.length; i++) {
      el = list[i];
      if (el.dataset.arAria == null) el.dataset.arAria = el.getAttribute('aria-label') || '';
      var v = lang === 'en' ? el.dataset.enAria : el.dataset.arAria;
      el.setAttribute('aria-label', v);
      if (el.hasAttribute('title')) el.setAttribute('title', v);
    }
    list = document.querySelectorAll('[data-en-ph]');
    for (i = 0; i < list.length; i++) {
      el = list[i];
      if (el.dataset.arPh == null) el.dataset.arPh = el.getAttribute('placeholder') || '';
      el.setAttribute('placeholder', lang === 'en' ? el.dataset.enPh : el.dataset.arPh);
    }
    var b = document.getElementById('langBtn');
    if (b) {
      b.textContent = lang === 'en' ? 'ع' : 'EN';
      var lab = lang === 'en' ? 'التبديل للعربية' : 'Switch to English';
      b.setAttribute('aria-label', lab);
      b.setAttribute('title', lab);
    }
  }

  function set(l) {
    lang = l === 'en' ? 'en' : 'ar';
    try { localStorage.setItem(KEY, lang); } catch (e) { }
    apply();
    try { document.dispatchEvent(new CustomEvent('aman-lang')); } catch (e) { }
  }

  root.I18N = {
    t: t,
    v: v,
    set: set,
    apply: apply,
    isRTL: function () { return lang === 'ar'; },
    get lang() { return lang; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
})(window);
