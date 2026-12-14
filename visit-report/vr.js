/* تقرير الزيارة الميدانية — صفحة مستقلة على نفس أصل التطبيق، تقرا بياناته من localStorage */
(function(){
'use strict';
var MONTH_WORK_DAYS = 22;
var KPI_DEFS = [
  {key:'revenue',   ar:'Revenue — الإيراد',                en:'Revenue',        re:/revenue/i},
  {key:'submission',ar:'New Submission — الطلبات الجديدة', en:'New Submission', re:/request|submission|submit/i},
  {key:'acceptance',ar:'Acceptance — قبول الماكينة',       en:'Acceptance',     re:/accept/i},
  {key:'leads',     ar:'Leads — الليدز',                   en:'Leads',          re:/lead/i}
];
var KPI_KEYS = ['revenue','submission','acceptance','leads'];
var COLS = ['ach','pct','proj'];

var T = {
  ar:{title:'تقرير الزيارة الميدانية', sub:'Daily Visit & Sales Report — Upper Egypt Outdoor',
    date:'التاريخ', name:'الاسم', region:'المنطقة / الأريا',
    s1:'بيانات الزيارة', s2:'الأداء اليومي — أرقام الأريا', s3:'ملخص النشاط اليومي', s4:'أهم الإنجازات',
    s5:'التحديات / المشاكل', s6:'خطة بكرة', exp:'تصدير التقرير', saved:'التقارير المحفوظة',
    where:'المنطقة / الموقع', client:'اسم العميل / التاجر', contact:'الشخص المسؤول', activity:'نشاط العمل',
    purpose:'هدف الزيارة', outcome:'نتيجة الزيارة', next:'الإجراء التالي / تاريخ المتابعة',
    ach:'المحقق', pct:'% من تارجت اليوم', proj:'proj', kpi:'المؤشر', refresh:'تحديث الأرقام', add:'إضافة بند جديد للتقرير',
    img:'صورة', save:'حفظ التقرير', cancel:'إلغاء', del:'حذف', open:'فتح',
    hint:'أرقام كل التيم من بيانات التطبيق · تارجت اليوم = الشهري ÷ 22 · والـproj على 22 يوم عمل',
    noData:'مفيش أرقام في التطبيق على الجهاز ده', savedOk:'التقرير اتحفظ', updated:'الأرقام اتحدثت',
    empty:'لا يوجد تقارير محفوظة بعد', needTitle:'اكتب عنوان البند', err:'حصل خطأ، جرب تاني', pdfMsg:'اطبع واحفظ PDF',
    newTitle:'بند جديد'},
  en:{title:'Daily Visit Report', sub:'Daily Visit & Sales Report — Upper Egypt Outdoor',
    date:'Date', name:'Name', region:'Region / Area',
    s1:'Field Visit Details', s2:'Daily Performance — Area numbers', s3:'Daily Activity Summary', s4:'Key Achievements',
    s5:'Challenges / Issues', s6:"Tomorrow's Plan", exp:'Export the report', saved:'Saved reports',
    where:'Visited Area / Location', client:'Client / Merchant Name', contact:'Contact Person', activity:'Business Activity',
    purpose:'Visit Purpose', outcome:'Visit Outcome', next:'Next Action / Follow-up Date',
    ach:'Achieved', pct:'% of daily target', proj:'proj', kpi:'KPI', refresh:'Refresh numbers', add:'Add a new item to the report',
    img:'Image', save:'Save report', cancel:'Cancel', del:'Delete', open:'Open',
    hint:'Whole-team numbers from the app · daily target = monthly ÷ 22 · proj on 22 working days',
    noData:'No app data on this device', savedOk:'Report saved', updated:'Numbers updated',
    empty:'No saved reports yet', needTitle:'Add a title for the item', err:'Something went wrong, try again', pdfMsg:'Print → Save as PDF',
    newTitle:'New item'}
};
var LANG = 'ar', DARK = false;
function $(id){ return document.getElementById(id); }
function tt(k){ return (T[LANG] && T[LANG][k]) || k; }
function fmt(n){ return (n===null||n===undefined||n==='') ? '' : Number(n).toLocaleString('en-US'); }
function num(v){ var x = parseFloat(String(v==null?'':v).replace(/[^0-9.\-]/g,'')); return isFinite(x) ? x : 0; }
function todayISO(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function readJSON(k,d){ try{ var v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(e){ return d; } }
function uid(p){ return (p||'x') + Date.now().toString(36) + Math.random().toString(36).slice(2,5); }

/* ---------- app data ---------- */
function areaNumbers(){
  var raw = readJSON('team.v2', null);
  if (!Array.isArray(raw) || !raw.length) raw = readJSON('emps.v2', []);
  var emps = (raw || []).filter(function(e){ return e && !e.tl && !e.ntl && !e.nl; });
  var kpis = readJSON('tk.v1', null);
  if (!Array.isArray(kpis) || !kpis.length) kpis = [{id:'k0',n:'Request'},{id:'k1',n:'Revenue'},{id:'k2',n:'POS Acceptance'},{id:'k3',n:'Leads'}];
  var rows = {};
  KPI_DEFS.forEach(function(def){
    var k = kpis.filter(function(x){ return def.re.test(x.n||''); })[0];
    var tg = 0, ac = 0;
    if (k) emps.forEach(function(e){
      var v = e.k && e.k[k.id];
      if (!v) return;
      tg += num(v[0]); ac += num(v[1]);
    });
    rows[def.key] = {tg:tg, ac:ac};
  });
  return {count:emps.length, rows:rows};
}
function workDaysElapsed(d){
  var c = 0;
  for (var i=1;i<=d.getDate();i++){
    var w = new Date(d.getFullYear(), d.getMonth(), i).getDay();
    if (w !== 5 && w !== 6) c++;
  }
  return Math.max(1, c);
}

/* ---------- state ---------- */
var FIELDS = ['date','name','region','f_where','f_client','f_contact','f_activity','f_purpose','f_outcome','f_next','s_summary','s_wins','s_issues','s_plan'];
var DRAFT_KEY='vr.draft.v1', LIST_KEY='vr.list.v1', CUR_KEY='vr.current.v1';
function blank(){
  var o = {id:uid('r'), custom:[]};
  FIELDS.forEach(function(f){ o[f]=''; });
  KPI_KEYS.forEach(function(k){ o['k_'+k] = {ach:'',pct:'',proj:''}; });
  o.date = todayISO();
  return o;
}
var draft = readJSON(DRAFT_KEY, null);
if (!draft || typeof draft !== 'object' || !draft.date) draft = blank();
if (!Array.isArray(draft.custom)) draft.custom = [];
if (!draft.id) draft.id = uid('r');

function loadIntoDOM(){
  FIELDS.forEach(function(f){ var el=$(f); if (el) el.value = draft[f] || ''; });
  if (!$('date').value) $('date').value = todayISO();
  KPI_KEYS.forEach(function(k){
    var row = draft['k_'+k] || {};
    COLS.forEach(function(c){ var el=document.getElementById('i_'+k+'_'+c); if (el) el.value = row[c]||''; });
  });
  renderCustom();
}
function readFromDOM(){
  FIELDS.forEach(function(f){ var el=$(f); if (el) draft[f] = el.value; });
  KPI_KEYS.forEach(function(k){
    var row = {};
    COLS.forEach(function(c){ var el=document.getElementById('i_'+k+'_'+c); row[c] = el ? el.value : ''; });
    draft['k_'+k] = row;
  });
  draft.custom = (draft.custom||[]).map(function(it){
    var t = document.getElementById('c_t_'+it.id), x = document.getElementById('c_x_'+it.id);
    return {id:it.id, title: t ? t.value : it.title, text: x ? x.value : it.text};
  });
  return draft;
}
var saveTimer=null;
function autosave(){
  clearTimeout(saveTimer);
  saveTimer = setTimeout(function(){
    try{ localStorage.setItem(DRAFT_KEY, JSON.stringify(readFromDOM())); }catch(e){}
  }, 300);
}

/* ---------- KPI cards ---------- */
function buildKpis(){
  var box = $('kbody'); box.innerHTML='';
  KPI_KEYS.forEach(function(k){
    var def = KPI_DEFS.filter(function(d){ return d.key===k; })[0];
    var card = document.createElement('div'); card.className='kpi';
    var top = document.createElement('div'); top.className='top';
    var kn = document.createElement('div'); kn.className='kn'; kn.textContent = def[LANG];
    var kv = document.createElement('div'); kv.className='kv';
    var ia = document.createElement('input'); ia.type='text'; ia.id='i_'+k+'_ach'; ia.inputMode='decimal'; ia.autocomplete='off';
    ia.addEventListener('input', autosave);
    kv.appendChild(ia);
    top.appendChild(kv); top.appendChild(kn);
    card.appendChild(top);
    var pills = document.createElement('div'); pills.className='pills';
    [['pct','ok'],['proj','nv']].forEach(function(pair){
      var p = document.createElement('span'); p.className='pill '+pair[1];
      p.id = 'p_'+k+'_'+pair[0];
      var lab = document.createElement('span'); lab.textContent = tt(pair[0]);
      var inp = document.createElement('input'); inp.type='text'; inp.id='i_'+k+'_'+pair[0]; inp.inputMode='decimal'; inp.autocomplete='off';
      inp.addEventListener('input', function(){ autosave(); if (pair[0]==='pct') colorPct(k, inp.value); });
      p.appendChild(lab); p.appendChild(inp);
      pills.appendChild(p);
    });
    card.appendChild(pills);
    box.appendChild(card);
  });
  loadIntoDOM();
}

/* ---------- colors: <75 red, 75-99 orange, >=100 green (نفس قاعدة التطبيق) ---------- */
function colorPct(k, val){
  var p = document.getElementById('p_'+k+'_pct');
  if (!p) return;
  p.className = 'pill ' + pctClass(val);
}
function pctClass(val){
  var v = parseFloat(String(val==null?'':val).replace(/[^0-9.\-]/g,''));
  if (!isFinite(v)) return 'nv';
  if (v >= 100) return 'ok';
  if (v >= 75) return 'mid';
  return 'bad';
}

/* ---------- numbers ---------- */
function refreshNumbers(){
  var data = areaNumbers();
  var dstr = $('date').value || todayISO();
  var d = new Date(dstr+'T12:00:00');
  if (isNaN(d.getTime())) d = new Date();
  var elapsed = workDaysElapsed(d), any=false;
  KPI_KEYS.forEach(function(k){
    var r = data.rows[k] || {tg:0,ac:0};
    var tg=r.tg, ac=r.ac;
    var pct = tg ? Math.round(ac/tg*100) : null;
    var proj = (tg && elapsed) ? Math.round((ac*MONTH_WORK_DAYS)/(elapsed*tg)*100) : null;
    var set = function(c,v){ var el=document.getElementById('i_'+k+'_'+c); if (el) el.value = (v==null?'':v); };
    set('ach', tg ? fmt(Math.round(ac)) : '');
    set('pct', pct==null ? '' : pct+'%');
    set('proj', proj==null ? '' : proj+'%');
    colorPct(k, pct==null ? '' : pct+'%');
    if (tg) any = true;
  });
  $('calcHint').textContent = any
    ? (data.count + ' ' + (LANG==='ar'?'موظف':'staff') + ' · ' + elapsed + '/' + MONTH_WORK_DAYS + ' · ' + tt('hint'))
    : tt('noData');
  autosave();
}

/* ---------- custom items ---------- */
function renderCustom(){
  var wrap = $('customWrap'); wrap.innerHTML='';
  (draft.custom||[]).forEach(function(it){
    var card = document.createElement('div'); card.className='card custom';
    var st = document.createElement('div'); st.className='st';
    var num = document.createElement('span'); num.className='n'; num.textContent = '＋';
    var t = document.createElement('input'); t.type='text'; t.id='c_t_'+it.id; t.value = it.title||'';
    t.placeholder = tt('newTitle'); t.style.flex='1'; t.style.font='inherit'; t.style.fontWeight='700';
    t.style.border='1px solid var(--line)'; t.style.borderRadius='10px'; t.style.padding='6px 10px';
    t.style.background='var(--card)'; t.style.color='var(--ink)'; t.style.minWidth='0';
    t.addEventListener('input', autosave);
    var del = document.createElement('button'); del.className='btn'; del.textContent='✕';
    del.style.minHeight='36px'; del.style.padding='0 10px';
    del.onclick = function(){ draft.custom = draft.custom.filter(function(x){ return x.id!==it.id; }); renderCustom(); autosave(); };
    st.appendChild(t); st.appendChild(del); st.appendChild(num);
    card.appendChild(st);
    var x = document.createElement('textarea'); x.id='c_x_'+it.id; x.rows=3; x.value = it.text||'';
    x.addEventListener('input', autosave);
    card.appendChild(x);
    wrap.appendChild(card);
  });
}

/* ---------- saved reports ---------- */
function listReports(){ var a = readJSON(LIST_KEY, []); return Array.isArray(a)?a:[]; }
function saveReport(){
  readFromDOM();
  var list = listReports();
  var rec = {id:draft.id, at:new Date().toISOString(), data:JSON.parse(JSON.stringify(draft))};
  var i = list.findIndex(function(x){ return x.id===rec.id; });
  if (i>=0) list[i]=rec; else list.unshift(rec);
  if (list.length>60) list=list.slice(0,60);
  try{ localStorage.setItem(LIST_KEY, JSON.stringify(list)); localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); }catch(e){}
  renderSaved(); toast(tt('savedOk'));
}
function renderSaved(){
  var box = $('savedList'); box.innerHTML='';
  var list = listReports();
  if (!list.length){ box.innerHTML = '<p class="small">'+tt('empty')+'</p>'; return; }
  list.slice(0,10).forEach(function(rec){
    var div=document.createElement('div'); div.className='saved';
    var left=document.createElement('div');
    var b=document.createElement('b'); b.textContent = rec.data.date||'';
    var sp=document.createElement('span'); sp.className='small'; sp.textContent = ' · ' + (rec.data.f_client||rec.data.region||'');
    left.appendChild(b); left.appendChild(sp);
    var right=document.createElement('div');
    var op=document.createElement('button'); op.className='btn'; op.textContent=tt('open'); op.style.minHeight='34px'; op.style.padding='0 10px';
    op.onclick=function(){ draft = JSON.parse(JSON.stringify(rec.data)); if(!Array.isArray(draft.custom)) draft.custom=[]; draft.id=rec.id; loadIntoDOM(); window.scrollTo(0,0); };
    var dl=document.createElement('button'); dl.className='btn'; dl.textContent=tt('del'); dl.style.minHeight='34px'; dl.style.padding='0 10px'; dl.style.marginInlineStart='6px';
    dl.onclick=function(){ var l=listReports().filter(function(x){ return x.id!==rec.id; }); localStorage.setItem(LIST_KEY, JSON.stringify(l)); renderSaved(); };
    right.appendChild(op); right.appendChild(dl);
    div.appendChild(left); div.appendChild(right);
    box.appendChild(div);
  });
}

/* ---------- toast ---------- */
var toastTimer=null;
function toast(msg){
  var el=$('toast'); el.textContent=msg; el.className='on';
  clearTimeout(toastTimer); toastTimer=setTimeout(function(){ el.className=''; },1800);
}

/* ---------- collect ---------- */
function collect(){
  readFromDOM();
  var d = draft;
  var rows = KPI_KEYS.map(function(k){
    var def = KPI_DEFS.filter(function(x){ return x.key===k; })[0];
    var r = d['k_'+k]||{};
    return {name:def[LANG], ach:r.ach||'', pct:r.pct||'', proj:r.proj||''};
  });
  var custom = (d.custom||[]).filter(function(it){ return (it.title||'').trim() || (it.text||'').trim(); })
    .map(function(it){ return {title:it.title||'', text:it.text||''}; });
  return {
    title:tt('title'), sub:'Daily Visit & Sales Report — Upper Egypt Outdoor',
    date:d.date||'', name:d.name||'', region:d.region||'',
    s1:{title:tt('s1'), rows:[
      [tt('where'), d.f_where||''], [tt('client'), d.f_client||''], [tt('contact'), d.f_contact||''],
      [tt('activity'), d.f_activity||''], [tt('purpose'), d.f_purpose||''], [tt('outcome'), d.f_outcome||''], [tt('next'), d.f_next||'']
    ]},
    s2:{title:tt('s2'), rows:rows, ach:tt('ach'), pct:tt('pct'), proj:tt('proj')},
    s3:{title:tt('s3'), text:d.s_summary||''},
    s4:{title:tt('s4'), text:d.s_wins||''},
    s5:{title:tt('s5'), text:d.s_issues||''},
    s6:{title:tt('s6'), text:d.s_plan||''},
    custom:custom
  };
}
function fileBase(){
  var bits=['تقرير-زيارة'];
  if (draft.date) bits.push(draft.date);
  var who=(draft.f_client||draft.region||'').trim();
  if (who) bits.push(who);
  return bits.join('-').replace(/[\\/:*?"<>|\n\r\t]+/g,'-').replace(/\s+/g,'-').slice(0,90);
}
function download(blob,name){
  var a=document.createElement('a'), url=URL.createObjectURL(blob);
  a.href=url; a.download=name; a.rel='noopener';
  document.body.appendChild(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(url); a.remove(); },5000);
}

/* ---------- PNG ---------- */
function drawPNG(){
  return document.fonts.ready.then(function(){
    var c = collect();
    var W=1080, pad=48;
    var cv=document.createElement('canvas'), ctx=cv.getContext('2d');
    var fam="'Readex Pro', Tahoma, Arial";
    var rtl = LANG !== 'en';
    function wrap(text,maxW,font){
      ctx.font=font;
      var words=String(text||'').split(/\s+/).filter(Boolean), lines=[], cur='';
      if(!words.length) return [''];
      words.forEach(function(w){
        var t=cur?cur+' '+w:w;
        if(ctx.measureText(t).width>maxW&&cur){ lines.push(cur); cur=w; } else cur=t;
      });
      if(cur) lines.push(cur);
      return lines;
    }
    var y=0;
    function layout(){
      y=0; ctx.textAlign = rtl?'right':'left'; ctx.direction = rtl?'rtl':'ltr';
      var x0 = rtl? W-pad : pad, maxW = W-pad*2;
      ctx.fillStyle='#0a3b33'; ctx.fillRect(0,0,W,170);
      ctx.fillStyle='#fff'; ctx.font='bold 46px '+fam; ctx.fillText(c.title, x0, 84);
      ctx.fillStyle='rgba(255,255,255,.85)'; ctx.font='24px '+fam; ctx.fillText(c.sub, x0, 126);
      y=170+44;
      ctx.fillStyle='#0b2545'; ctx.font='27px '+fam;
      [tt('date')+': '+(c.date||''), tt('name')+': '+(c.name||''), tt('region')+': '+(c.region||'')].forEach(function(l){ ctx.fillText(l,x0,y); y+=40; });
      y+=14;
      var idx=0;
      function head(title){ idx++; ctx.fillStyle='#e07b18'; ctx.fillRect(rtl?W-pad-6:pad-2, y-30, 6, 34); ctx.fillStyle='#0b2545'; ctx.font='bold 30px '+fam; ctx.fillText(idx+'. '+title, x0, y); y+=44; ctx.font='26px '+fam; }
      head(c.s1.title);
      c.s1.rows.forEach(function(p){ wrap(p[0]+': '+(p[1]||'—'), maxW, '26px '+fam).forEach(function(ln){ ctx.fillText(ln,x0,y); y+=36; }); });
      y+=14;
      head(c.s2.title);
      c.s2.rows.forEach(function(r){
        ctx.font='bold 28px '+fam; ctx.fillStyle='#0b2545';
        var nameW = ctx.measureText(r.name).width;
        ctx.textAlign = rtl?'right':'left'; ctx.fillText(r.name, x0, y);
        ctx.font='bold 34px '+fam; ctx.textAlign = rtl?'left':'right';
        ctx.fillText(r.ach||'—', rtl?pad:W-pad, y);
        ctx.textAlign = rtl?'right':'left';
        y+=38; ctx.font='24px '+fam; ctx.fillStyle='#1f7a4f';
        ctx.fillText(tt('pct')+' '+((r.pct)||'—'), x0, y);
        ctx.fillStyle='#16294a'; ctx.textAlign = rtl?'left':'right';
        ctx.fillText((r.proj||'—')+' '+tt('proj'), rtl?pad:W-pad, y);
        ctx.textAlign = rtl?'right':'left';
        y+=20; ctx.strokeStyle='#dfe8ea'; ctx.beginPath(); ctx.moveTo(pad,y); ctx.lineTo(W-pad,y); ctx.stroke(); y+=28;
      });
      y+=6;
      [c.s3,c.s4,c.s5,c.s6].forEach(function(sec){
        head(sec.title);
        wrap(sec.text||'—', maxW, '26px '+fam).forEach(function(ln){ ctx.fillText(ln,x0,y); y+=36; });
        y+=14;
      });
      (c.custom||[]).forEach(function(it){
        head(it.title||tt('newTitle'));
        wrap(it.text||'—', maxW, '26px '+fam).forEach(function(ln){ ctx.fillText(ln,x0,y); y+=36; });
        y+=14;
      });
      return y+40;
    }
    var H = layout();
    cv.width=W; cv.height=H; ctx=cv.getContext('2d');
    ctx.fillStyle='#fff'; ctx.fillRect(0,0,W,H);
    layout();
    return new Promise(function(res){ cv.toBlob(function(b){ res(b); },'image/png'); });
  });
}

/* ---------- DOCX ---------- */
var CRC=(function(){ var t=new Array(256); for(var n=0;n<256;n++){ var c=n; for(var k=0;k<8;k++) c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1); t[n]=c>>>0; } return t; })();
function crc32(b){ var c=0xFFFFFFFF; for(var i=0;i<b.length;i++) c=CRC[(c^b[i])&0xFF]^(c>>>8); return (c^0xFFFFFFFF)>>>0; }
function zipStore(files){
  var enc=new TextEncoder(), chunks=[], central=[], off=0;
  function u16(v){ return [v&255,(v>>8)&255]; }
  function u32(v){ return [v&255,(v>>8)&255,(v>>16)&255,(v>>>24)&255]; }
  files.forEach(function(f){
    var nb=enc.encode(f.name), crc=crc32(f.data);
    var local=[].concat([0x50,0x4b,0x03,0x04],u16(20),u16(0x0800),u16(0),u16(0),u16(0),u32(crc),u32(f.data.length),u32(f.data.length),u16(nb.length),u16(0));
    chunks.push(new Uint8Array(local),nb,f.data);
    central.push({name:nb,crc:crc,size:f.data.length,offset:off});
    off += local.length+nb.length+f.data.length;
  });
  var cdStart=off, cdSize=0;
  central.forEach(function(e){
    var h=[].concat([0x50,0x4b,0x01,0x02],u16(20),u16(20),u16(0x0800),u16(0),u16(0),u16(0),u32(e.crc),u32(e.size),u32(e.size),u16(e.name.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(e.offset));
    var rec=new Uint8Array(h.length+e.name.length); rec.set(h,0); rec.set(e.name,h.length);
    chunks.push(rec); cdSize+=rec.length;
  });
  var end=[].concat([0x50,0x4b,0x05,0x06],u16(0),u16(0),u16(central.length),u16(central.length),u32(cdSize),u32(cdStart),u16(0));
  chunks.push(new Uint8Array(end));
  var total=chunks.reduce(function(a,c){return a+c.length;},0), out=new Uint8Array(total), p=0;
  chunks.forEach(function(c){ out.set(c,p); p+=c.length; });
  return out;
}
function xe(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,''); }
function para(text, style, bold){
  var pPr='<w:pPr>'+(style?'<w:pStyle w:val="'+style+'"/>':'')+'<w:bidi/><w:jc w:val="right"/>'+(bold?'<w:rPr><w:b/><w:rtl/></w:rPr>':'')+'</w:pPr>';
  return '<w:p>'+pPr+'<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:rtl/>'+(bold?'<w:b/>':'')+'</w:rPr><w:t xml:space="preserve">'+xe(text)+'</w:t></w:r></w:p>';
}
function buildDocx(){
  var c=collect(), body='';
  body += para(c.title,'Title',true);
  body += para(c.sub);
  body += para(tt('date')+': '+(c.date||'')+'   ·   '+tt('name')+': '+(c.name||'')+'   ·   '+tt('region')+': '+(c.region||''));
  body += para('1. '+c.s1.title,'Heading1',true);
  c.s1.rows.forEach(function(p){ body += para(p[0]+': '+(p[1]||'')); });
  body += para('2. '+c.s2.title,'Heading1',true);
  function cell(t,bold){ return '<w:tc><w:tcPr><w:tcW w:w="2200" w:type="dxa"/></w:tcPr>'+para(t,null,!!bold)+'</w:tc>'; }
  var tbl='<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:bidiVisual/><w:tblBorders>'+
    ['top','left','bottom','right','insideH','insideV'].map(function(s){ return '<w:'+s+' w:val="single" w:sz="6" w:space="0" w:color="B7D3D8"/>'; }).join('')+
    '</w:tblBorders></w:tblPr><w:tblGrid>'+[2400,2400,2400,2400].map(function(w){ return '<w:gridCol w:w="'+w+'"/>'; }).join('')+'</w:tblGrid>';
  tbl += '<w:tr>'+cell(tt('kpi'),true)+[tt('ach'),tt('pct'),tt('proj')].map(function(h){ return cell(h,true); }).join('')+'</w:tr>';
  c.s2.rows.forEach(function(r){
    tbl += '<w:tr>'+cell(r.name,false)+[r.ach,r.pct,r.proj].map(function(v){ return cell(v,false); }).join('')+'</w:tr>';
  });
  tbl += '</w:tbl>';
  body += tbl + para('');
  [['3. ',c.s3],['4. ',c.s4],['5. ',c.s5],['6. ',c.s6]].forEach(function(p){
    body += para(p[0]+p[1].title,'Heading1',true);
    String(p[1].text||'').split(/\n+/).forEach(function(l){ body += para(l); });
  });
  (c.custom||[]).forEach(function(it,i){
    body += para((7+i)+'. '+(it.title||tt('newTitle')),'Heading1',true);
    String(it.text||'').split(/\n+/).forEach(function(l){ body += para(l); });
  });
  var doc='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>';
  var styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'+
    '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults>'+
    '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:pPr><w:bidi/><w:jc w:val="right"/></w:pPr><w:rPr><w:b/><w:sz w:val="40"/><w:rtl/></w:rPr></w:style>'+
    '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:pPr><w:bidi/><w:jc w:val="right"/><w:spacing w:before="240" w:after="80"/></w:pPr><w:rPr><w:b/><w:sz w:val="30"/><w:color w:val="0E6B7A"/><w:rtl/></w:rPr></w:style></w:styles>';
  var ct='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'+
    '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>';
  var rels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
  var docRels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
  var enc=new TextEncoder();
  return zipStore([
    {name:'[Content_Types].xml', data:enc.encode(ct)},
    {name:'_rels/.rels', data:enc.encode(rels)},
    {name:'word/document.xml', data:enc.encode(doc)},
    {name:'word/_rels/document.xml.rels', data:enc.encode(docRels)},
    {name:'word/styles.xml', data:enc.encode(styles)}
  ]);
}

/* ---------- lang / theme ---------- */
function applyLang(){
  document.documentElement.lang = LANG;
  document.documentElement.dir = LANG==='ar'?'rtl':'ltr';
  $('hTitle').textContent = tt('title');
  $('hSub').textContent = tt('sub');
  $('langBtn').textContent = LANG==='ar'?'EN':'ع';
  var map={lDate:'date',lName:'name',lRegion:'region',s1:'s1',s2:'s2',s3:'s3',s4:'s4',s5:'s5',s6:'s6',s_exp:'exp',s_saved:'saved',
    l_f_where:'where',l_f_client:'client',l_f_contact:'contact',l_f_activity:'activity',l_f_purpose:'purpose',l_f_outcome:'outcome',l_f_next:'next'};
  Object.keys(map).forEach(function(id){ var el=$(id); if (el) el.textContent = tt(map[id]); });
  $('refreshLbl').textContent = tt('refresh');
  $('addLbl').textContent = tt('add');
  $('lblImg').textContent = tt('img');
  $('saveBtn').textContent = tt('save');
  $('newBtn').textContent = tt('cancel');
  readFromDOM(); buildKpis(); renderCustom(); renderSaved();
  $('calcHint').textContent = tt('hint');
  try{ localStorage.setItem('vr.lang.v1', LANG); }catch(e){}
}
function applyDark(){
  document.documentElement.classList.toggle('dark', DARK);
  $('darkBtn').textContent = DARK?'☀':'☾';
  var m=document.querySelector('meta[name=theme-color]');
  if (m) m.setAttribute('content', DARK?'#06231f':'#0a3b33');
  try{ localStorage.setItem('vr.dark.v1', DARK?'1':'0'); }catch(e){}
}

/* ---------- boot ---------- */
function boot(){
  LANG = localStorage.getItem('vr.lang.v1') || 'ar';
  DARK = localStorage.getItem('vr.dark.v1')==='1';
  applyDark();
  buildKpis();
  applyLang();
  loadIntoDOM();
  refreshNumbers();
  renderSaved();
  FIELDS.forEach(function(f){ var el=$(f); if (el) el.addEventListener('input', autosave); });
  $('langBtn').onclick=function(){ LANG = LANG==='ar'?'en':'ar'; applyLang(); refreshNumbers(); };
  $('darkBtn').onclick=function(){ DARK=!DARK; applyDark(); };
  $('refreshBtn').onclick=function(){ refreshNumbers(); toast(tt('updated')); };
  $('addBtn').onclick=function(){ draft.custom.push({id:uid('c'), title:'', text:''}); renderCustom(); autosave(); };
  $('saveBtn').onclick=function(){ saveReport(); };
  $('newBtn').onclick=function(){
    draft = blank(); loadIntoDOM(); refreshNumbers(); autosave();
    window.scrollTo(0,0); toast(LANG==='ar'?'تقرير جديد':'New report');
  };
  $('pngBtn').onclick=function(){
    toast('…');
    drawPNG().then(function(b){ if(!b){ toast(tt('err')); return; } download(b, fileBase()+'.png'); toast(tt('savedOk')); })
      .catch(function(){ toast(tt('err')); });
  };
  $('pdfBtn').onclick=function(){ toast(tt('pdfMsg')); setTimeout(function(){ window.print(); },250); };
  $('docxBtn').onclick=function(){
    try{ var bytes=buildDocx();
      download(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}), fileBase()+'.docx');
      toast(tt('savedOk'));
    }catch(e){ toast(tt('err')); }
  };
  window.__vr = {collect:collect, refreshNumbers:refreshNumbers, drawPNG:drawPNG, buildDocx:buildDocx, fileBase:fileBase, draft:function(){ return readFromDOM(); }, list:listReports};
}
if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
