'use strict';
/* BütçePusulası – script.js
   Bölümler: 1) Sabitler  2) Veri (LocalStorage)  3) Hesaplamalar  4) Çizim  5) Grafikler  6) Formlar  7) Olaylar */

/* ---------- 1) SABİTLER ---------- */
const KEY = 'butcepusulasi.v1';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const MSG = [
  'Küçük tasarruflar, büyük hedeflere ulaşmanın ilk adımıdır.',
  'Bütçe, paranın nereye gideceğini sen söylediğinde çalışır.',
  'Bugün harcamadığın her lira, yarının özgürlüğüne yatırımdır.',
  'Önce kendine öde: maaş gelir gelmez birikimini ayır.',
  'Gelirini artırmak kadar giderini tanımak da güçlüdür.',
  'Düzenli yatırım, zamanla bileşik getirinin sessiz gücünü açığa çıkarır.',
  'Acil durum fonu, hayatın sürprizlerine karşı en iyi sigortandır.',
  'İhtiyaç ile istek arasındaki farkı bilmek finansal disiplinin temelidir.',
  'Harcamayı takip etmek, kontrolü geri almanın en kısa yoludur.',
  'Her ay biraz biriktirmek, bir yılda büyük bir fark yaratır.',
  'Borçsuz bir ay, huzurlu bir ayın başlangıcıdır.',
  'Hedefi olmayan para kolay harcanır; hedefine isim ver.',
  'Yatırıma başlamak için mükemmel zamanı beklemeyin; bilinçli ve düzenli olun.',
  'Fiyatı değil değeri düşün: ucuz olan her zaman kârlı değildir.',
  'Aboneliklerini gözden geçir; unuttuğun harcamalar sessizce büyür.',
  'Finansal özgürlük, tek bir büyük adımla değil küçük kararların toplamıyla gelir.'
];
const ICONS = Object.fromEntries('house:Ev,cart-shopping:Sepet,bolt:Elektrik,droplet:Su,fire-flame-curved:Alev,wifi:İnternet,mobile-screen:Telefon,building:Bina,gas-pump:Akaryakıt,bus:Otobüs,car:Araba,wrench:Tamir,taxi:Taksi,shirt:Giyim,spa:Bakım,scissors:Makas,kit-medical:Sağlık,book:Kitap,utensils:Yemek,mug-hot:Kahve,film:Sinema,plane:Uçak,tv:TV,couch:Mobilya,laptop:Bilgisayar,gift:Hediye,triangle-exclamation:Uyarı,piggy-bank:Kumbara,wallet:Cüzdan,money-bill-wave:Para,graduation-cap:Eğitim,briefcase:İş,chart-line:Grafik,house-user:Ev geliri,umbrella-beach:Tatil,shield-heart:Güvence,ellipsis:Diğer'.split(',').map(x => x.split(':')));
const Z = 'Zorunlu yaşam', U = 'Ulaşım', K = 'Kişisel', SO = 'Sosyal yaşam', D = 'Diğer';
const EXP = [ // [ad, ikon, renk, grup, aylık limit]
  ['Kira','house','#6366f1',Z,12000],['Market ve gıda alışverişi','cart-shopping','#10b981',Z,8000],['Elektrik faturası','bolt','#f59e0b',Z,900],['Su faturası','droplet','#0ea5e9',Z,250],['Doğalgaz faturası','fire-flame-curved','#f97316',Z,1100],['İnternet faturası','wifi','#8b5cf6',Z,450],['Telefon faturası','mobile-screen','#14b8a6',Z,400],['Apartman aidatı','building','#64748b',Z,700],
  ['Akaryakıt','gas-pump','#ef4444',U,2000],['Toplu taşıma','bus','#06b6d4',U,600],['Araç bakım ve onarım','wrench','#78716c',U,800],['Taksi','taxi','#eab308',U,400],
  ['Giyim ve ayakkabı','shirt','#ec4899',K,1000],['Kişisel bakım','spa','#d946ef',K,400],['Kuaför','scissors','#a855f7',K,400],['Sağlık ve eczane','kit-medical','#e11d48',K,500],['Eğitim ve kitap','book','#2563eb',K,500],
  ['Restoran ve yemek','utensils','#fb7185',SO,1000],['Kafe ve kahve','mug-hot','#a16207',SO,500],['Sinema ve eğlence','film','#7c3aed',SO,400],['Tatil ve seyahat','plane','#0284c7',SO,1000],['Abonelikler','tv','#db2777',SO,300],
  ['Ev eşyaları','couch','#84cc16',D,500],['Elektronik','laptop','#0891b2',D,700],['Hediye','gift','#f43f5e',D,300],['Beklenmeyen harcamalar','triangle-exclamation','#ea580c',D,500],['Diğer','ellipsis','#94a3b8',D,300]];
const INC = [['Maaş','money-bill-wave','#059669'],['Burs','graduation-cap','#0d9488'],['Ek iş geliri','briefcase','#16a34a'],['Serbest çalışma geliri','laptop','#10b981'],['Yatırım getirisi','chart-line','#65a30d'],['Kira geliri','house-user','#14b8a6'],['Diğer gelirler','ellipsis','#4ade80']];

/* ---------- Yardımcılar ---------- */
const TL = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 2 });
// Adım 7: Gizlilik tercihi localStorage'dan okunur; tüm tutarlar tek fonksiyondan maskelenir
let GIZLI = false;
try { GIZLI = localStorage.getItem('bp.gizli') === '1'; } catch (e) { /* depolama kapalı */ }
const money = n => GIZLI ? '••••• ₺' : TL.format(n || 0);
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fdate = s => { const [y, m, d] = s.split('-'); return `${d}.${m}.${y}`; };   // GG.AA.YYYY
const NOW = new Date(), TODAY = iso(NOW), CUR = TODAY.slice(0, 7);
const addM = (ym, k) => { const [y, m] = ym.split('-').map(Number), d = new Date(y, m - 1 + k, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let seq = 0; const uid = () => Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 5);
const sum = a => a.reduce((s, t) => s + t.amount, 0);
const stCls = p => p > 100 ? 'over' : p >= 80 ? 'warn' : '';

/* ---------- 2) VERİ ---------- */
const defaultCats = () => [
  ...EXP.map((c, i) => ({ id: 'e' + i, type: 'gider', name: c[0], icon: c[1], color: c[2], group: c[3], limit: c[4] })),
  ...INC.map((c, i) => ({ id: 'g' + i, type: 'gelir', name: c[0], icon: c[1], color: c[2], group: 'Gelir', limit: 0 }))];

function demoTx(cats) {   // Son 6 aya yayılan örnek işlemler
  const id = n => (cats.find(c => c.name === n) || {}).id, out = [];
  const T = [['Kira',3,12000,0],['Market ve gıda alışverişi',5,2200,600],['Market ve gıda alışverişi',12,2000,700],['Market ve gıda alışverişi',20,2300,600],['Elektrik faturası',8,850,150],['Su faturası',9,230,40],['Doğalgaz faturası',10,950,300],['İnternet faturası',7,430,0],['Telefon faturası',7,390,0],['Apartman aidatı',4,700,0],['Akaryakıt',6,1500,400],['Toplu taşıma',2,520,100],['Taksi',15,300,150],['Giyim ve ayakkabı',14,900,600],['Restoran ve yemek',9,650,300],['Restoran ve yemek',21,700,300],['Kafe ve kahve',11,320,120],['Sinema ve eğlence',16,380,150],['Abonelikler',1,350,0],['Sağlık ve eczane',18,400,250],['Eğitim ve kitap',13,450,300],['Hediye',22,400,300]];
  for (let m = 5; m >= 0; m--) {
    const ym = addM(CUR, -m);
    const add = (type, name, day, amount, desc) => { const date = `${ym}-${pad(day)}`; if (date <= TODAY && id(name)) out.push({ id: uid(), type, cat: id(name), amount, date, desc }); };
    if (m === 5) add('gelir', 'Diğer gelirler', 1, 60000, 'Devreden bakiye');
    add('gelir', 'Maaş', 1, 42000, 'Aylık maaş');
    if (m % 2 === 0) add('gelir', 'Serbest çalışma geliri', 12, 3000 + m * 300, 'Web tasarım projesi');
    if (m === 1) add('gelir', 'Yatırım getirisi', 20, 1800, 'Temettü geliri');
    T.forEach((t, i) => { const v = ((m + 1) * 7 + t[1] * 3 + i * 5) % 11 / 10 - .5; add('gider', t[0], t[1], Math.round((t[2] + t[3] * v) / 10) * 10, t[0] + ' ödemesi'); });
  }
  return out;
}
const demoGoals = () => [
  { id: uid(), name: 'Yeni araba', icon: 'car', target: 450000, saved: 60000, created: addM(CUR, -4) + '-01' },
  { id: uid(), name: 'Yeni telefon', icon: 'mobile-screen', target: 60000, saved: 24000, created: addM(CUR, -3) + '-01' },
  { id: uid(), name: 'Yaz tatili', icon: 'umbrella-beach', target: 35000, saved: 12500, created: addM(CUR, -2) + '-01' },
  { id: uid(), name: 'Acil durum fonu', icon: 'shield-heart', target: 90000, saved: 30000, created: addM(CUR, -5) + '-01' }];

function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.cats) return s; } catch (e) { /* bozuk veri: sıfırdan başla */ }
  const cats = defaultCats();
  return { user: '', budget: 36000, cats, tx: demoTx(cats), goals: demoGoals(), msg: -1 };
}
const save = () => { try { localStorage.setItem(KEY + '.' + (window.BP_UID || 'misafir'), JSON.stringify(S)); } catch (e) { /* yerel önbellek */ } if (window.BP_onSave) window.BP_onSave(S); };   // sunucuya da gönderilir
let S = { user: '', budget: 36000, cats: defaultCats(), tx: [], goals: [], notes: [], msg: -1 }, view = 'dash';   // giriş sonrası BP.start() ile gerçek veri yüklenir

/* ---------- 3) HESAPLAMALAR ---------- */
const cat = id => S.cats.find(c => c.id === id) || { name: 'Silinmiş kategori', icon: 'circle-question', color: '#94a3b8', type: 'gider' };
const inM = (ym, type) => S.tx.filter(t => t.date.startsWith(ym) && (!type || t.type === type));
const spent = (id, ym) => sum(S.tx.filter(t => t.cat === id && t.type === 'gider' && t.date.startsWith(ym)));
const balance = (before) => S.tx.filter(t => !before || t.date < before).reduce((s, t) => s + (t.type === 'gelir' ? t.amount : -t.amount), 0);
function alerts() {
  const a = [], exp = sum(inM(CUR, 'gider')), p = S.budget ? exp / S.budget * 100 : 0;
  if (S.budget && p >= 80) a.push([p > 100 ? 'over' : 'warn', `Aylık bütçenin %${p.toFixed(0)}'i kullanıldı` + (p > 100 ? ` · ${money(exp - S.budget)} aşıldı` : '')]);
  S.cats.filter(c => c.type === 'gider' && c.limit).forEach(c => { const u = spent(c.id, CUR) / c.limit * 100; if (u >= 80) a.push([u > 100 ? 'over' : 'warn', `${c.name}: limitin %${u.toFixed(0)}'i kullanıldı`]); });
  return a.sort((x, y) => (y[0] === 'over') - (x[0] === 'over'));
}
function estimate(g) {
  const rem = g.target - g.saved; if (rem <= 0) return 'Hedef tamamlandı 🎉'; if (g.saved <= 0) return 'Katkı ekledikçe tahmin burada görünür';
  const mo = Math.max(1, (NOW - new Date(g.created + 'T00:00')) / 2629800000), n = Math.ceil(rem / (g.saved / mo));
  return `Bu hızla ~${n} ay · ${new Date(NOW.getFullYear(), NOW.getMonth() + n, 1).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}`;
}

/* ---------- 4) ARAYÜZ ÇİZİMİ ---------- */
const set = (id, v) => { $('#' + id).textContent = v; };
const dot = c => `<span class="dot" style="--c:${c.color}"><i class="fa-solid fa-${c.icon}"></i></span>`;
const TITLES = { dash: ['Finansal özet', 'Paranın nereye gittiğini tek bakışta gör'], tx: ['İşlem geçmişi', 'Tüm gelir ve giderlerin'], cats: ['Kategoriler ve bütçe', 'Limitlerini belirle, harcamalarını kontrol et'], goals: ['Birikim hedefleri', 'Hayallerine adım adım ulaş'], notes: ['Notlarım', 'Önemli notların tek yerde'], profile: ['Profil ve ayarlar', 'Hesap bilgilerini ve şifreni yönet'], admin: ['Admin paneli', 'Kullanıcılar, duyurular ve sistem istatistikleri'] };

function renderHero() {
  const h = NOW.getHours(), g = h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar';
  $('#hello').textContent = S.user ? `${g}, ${S.user}!` : 'Hoş geldin!';
  $('#quote').textContent = MSG[S.msg];
}
function renderDash() {
  const inc = sum(inM(CUR, 'gelir')), exp = sum(inM(CUR, 'gider')), p = S.budget ? exp / S.budget * 100 : 0;
  set('sBal', money(balance())); set('sInc', money(inc)); set('sExp', money(exp)); set('sNet', money(inc - exp));
  set('sSav', money(S.goals.reduce((a, g) => a + g.saved, 0))); set('sPct', `%${p.toFixed(0)}`);
  const bar = $('#sBar'); bar.style.setProperty('--w', Math.min(p, 100) + '%'); bar.parentElement.className = 'bar ' + stCls(p);
  const day = NOW.getDate(), dim = new Date(NOW.getFullYear(), NOW.getMonth() + 1, 0).getDate();
  const today = sum(S.tx.filter(t => t.type === 'gider' && t.date === TODAY));
  $('#daily').innerHTML = `<dt>Bugün</dt><dd>${money(today)}</dd><dt>Günlük ortalama</dt><dd>${money(exp / day)}</dd><dt>Günlük harcanabilir</dt><dd>${money(Math.max(0, (S.budget - exp) / (dim - day + 1)))}</dd>`;
  const net = inc - exp, rate = inc ? net / inc * 100 : 0;
  $('#status').innerHTML = `<p class="tot" style="font-size:1.6rem;font-weight:800;color:${net >= 0 ? 'var(--em)' : 'var(--coral)'}">${net >= 0 ? '+' : '−'}${money(Math.abs(net))}</p>
   <p class="mut">${inc ? `Gelirinin %${Math.abs(rate).toFixed(0)}'${net >= 0 ? 'ini biriktirdin' : 'inden fazlasını harcadın'}.` : 'Bu ay henüz gelir kaydı yok.'}</p>
   <span class="badge ${net >= 0 ? 'gelir' : 'gider'}" style="margin-top:10px">${rate >= 20 ? 'Çok iyi' : net >= 0 ? 'Dengeli' : 'Dikkat'}</span>`;
  const a = alerts();
  $('#alerts').innerHTML = a.length ? a.slice(0, 5).map(([k, m]) => `<li class="al ${k}"><i class="fa-solid fa-${k === 'over' ? 'circle-exclamation' : 'triangle-exclamation'}"></i>${esc(m)}</li>`).join('') : '<li class="al ok"><i class="fa-solid fa-circle-check"></i>Her şey yolunda, limitlerin içindesin.</li>';
  const last = [...S.tx].sort((x, y) => y.date.localeCompare(x.date)).slice(0, 6);
  $('#recent').innerHTML = last.length ? last.map(t => { const c = cat(t.cat); return `<li>${dot(c)}<div class="grow"><b>${esc(c.name)}</b><small>${esc(t.desc || '—')} · ${fdate(t.date)}</small></div><span class="amt ${t.type}">${t.type === 'gelir' ? '+' : '−'}${money(t.amount)}</span></li>`; }).join('') : '<li class="empty">Henüz işlem yok. “Gelir ekle” ile başla ya da demo veriyi yükle.</li>';
}
function filtered() {
  const q = $('#fQ').value.trim().toLowerCase(), ty = $('#fType').value, c = $('#fCat').value, a = $('#fFrom').value, b = $('#fTo').value;
  const sorts = { 'date-desc': (x, y) => y.date.localeCompare(x.date), 'date-asc': (x, y) => x.date.localeCompare(y.date), 'amt-desc': (x, y) => y.amount - x.amount, 'amt-asc': (x, y) => x.amount - y.amount };
  return S.tx.filter(t => (!ty || t.type === ty) && (!c || t.cat === c) && (!a || t.date >= a) && (!b || t.date <= b) && (!q || (t.desc + ' ' + cat(t.cat).name).toLowerCase().includes(q))).sort(sorts[$('#fSort').value]);
}
function renderTx() {
  const sel = $('#fCat'), v = sel.value;
  sel.innerHTML = '<option value="">Tüm kategoriler</option>' + ['gider', 'gelir'].map(ty => `<optgroup label="${ty === 'gider' ? 'Gider' : 'Gelir'}">${S.cats.filter(c => c.type === ty).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</optgroup>`).join('');
  sel.value = v;
  const r = filtered(), net = r.reduce((s, t) => s + (t.type === 'gelir' ? t.amount : -t.amount), 0);
  $('#txCount').textContent = `${r.length} işlem · Net: ${money(net)}`;
  $('#txBody').innerHTML = r.length ? r.map(t => { const c = cat(t.cat); return `<tr><td>${fdate(t.date)}</td><td><span class="badge ${t.type}">${t.type === 'gelir' ? 'Gelir' : 'Gider'}</span></td><td>${dot(c)}${esc(c.name)}</td><td>${esc(t.desc || '—')}</td><td class="r amt ${t.type}">${t.type === 'gelir' ? '+' : '−'}${money(t.amount)}</td><td class="acts"><button data-act="editTx" data-id="${t.id}" aria-label="Düzenle"><i class="fa-solid fa-pen"></i></button><button class="del" data-act="delTx" data-id="${t.id}" aria-label="Sil"><i class="fa-solid fa-trash-can"></i></button></td></tr>`; }).join('') : '<tr><td colspan="6" class="empty">Kriterlere uyan işlem bulunamadı.</td></tr>';
}
function renderCats() {
  const exp = sum(inM(CUR, 'gider')), p = S.budget ? exp / S.budget * 100 : 0;
  $('#budInput').value = S.budget;
  $('#budTxt').innerHTML = `<b>${money(exp)}</b> / ${money(S.budget)} · %${p.toFixed(0)} kullanıldı · ${p > 100 ? `<b style="color:var(--coral)">${money(exp - S.budget)} aşıldı</b>` : `${money(S.budget - exp)} kalan`}`;
  const b = $('#budBar'); b.style.setProperty('--w', Math.min(p, 100) + '%'); b.parentElement.className = 'bar big ' + stCls(p);
  $('#catGrid').innerHTML = S.cats.filter(c => c.type === 'gider').map(c => {
    const s = spent(c.id, CUR), l = spent(c.id, addM(CUR, -1)), u = c.limit ? s / c.limit * 100 : 0, ch = l ? (s - l) / l * 100 : null;
    return `<article class="cc" style="--c:${c.color}"><div class="acts"><button data-act="editCat" data-id="${c.id}" aria-label="Düzenle"><i class="fa-solid fa-pen"></i></button><button class="del" data-act="delCat" data-id="${c.id}" aria-label="Sil"><i class="fa-solid fa-trash-can"></i></button></div>
     <header>${dot(c)}<div><b>${esc(c.name)}</b><small>${esc(c.group)}</small></div></header>
     <div class="tot">${money(s)}</div>
     <p>${ch === null ? 'Geçen ay veri yok' : `<span class="${ch > 0 ? 'up' : 'down'}">${ch > 0 ? '▲' : '▼'} %${Math.abs(ch).toFixed(0)}</span> geçen aya göre`}</p>
     ${c.limit ? `<div class="bar ${stCls(u)}"><i style="--w:${Math.min(u, 100)}%"></i></div><p>Limit ${money(c.limit)} · %${u.toFixed(0)} kullanıldı · ${u > 100 ? `<b class="up">${money(s - c.limit)} aşıldı</b>` : `${money(c.limit - s)} kalan`}</p>` : '<p>Limit belirlenmemiş</p>'}</article>`;
  }).join('');
  $('#incGrid').innerHTML = S.cats.filter(c => c.type === 'gelir').map(c => `<span class="chip">${dot(c)}${esc(c.name)}<button data-act="editCat" data-id="${c.id}" aria-label="Düzenle"><i class="fa-solid fa-pen"></i></button><button data-act="delCat" data-id="${c.id}" aria-label="Sil"><i class="fa-solid fa-xmark"></i></button></span>`).join('');
}
function renderGoals() {
  $('#goalGrid').innerHTML = S.goals.length ? S.goals.map(g => {
    const p = Math.min(100, g.saved / g.target * 100);
    return `<article class="gc"><header><span class="gi"><i class="fa-solid fa-${g.icon}"></i></span><h4>${esc(g.name)}</h4><span class="pc">%${p.toFixed(0)}</span></header>
     <div class="bar big gold"><i style="--w:${p}%"></i></div>
     <dl><dt>Hedef</dt><dd>${money(g.target)}</dd><dt>Biriken</dt><dd>${money(g.saved)}</dd><dt>Kalan</dt><dd>${money(Math.max(0, g.target - g.saved))}</dd>${g.due ? `<dt>Hedef tarihi</dt><dd>${fdate(g.due)}</dd>` : ''}</dl>
     <p class="est"><i class="fa-solid fa-hourglass-half"></i> ${estimate(g)}</p>
     <div class="row"><button class="btn gold" data-act="contrib" data-id="${g.id}"><i class="fa-solid fa-plus"></i> Para ekle</button><button class="btn glass" data-act="editGoal" data-id="${g.id}" aria-label="Düzenle"><i class="fa-solid fa-pen"></i></button><button class="btn glass" data-act="delGoal" data-id="${g.id}" aria-label="Sil"><i class="fa-solid fa-trash-can"></i></button></div></article>`;
  }).join('') : '<p class="card empty">Henüz hedef yok. “Yeni hedef” ile ilk birikim hedefini oluştur.</p>';
}
function renderAll() { renderHero(); renderDash(); renderTx(); renderCats(); renderGoals(); renderNotes(); if (view === 'dash') renderCharts(); }
function setView(v) {
  view = v; $$('.view').forEach(s => s.classList.toggle('on', s.id === v)); $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.id === v));
  $('#title').textContent = TITLES[v][0]; $('#sub').textContent = TITLES[v][1]; window.scrollTo(0, 0); if (v === 'dash') renderCharts(); if (v === 'admin' && window.BP_admin) window.BP_admin();
}

/* ---------- 5) GRAFİKLER (Chart.js) ---------- */
const CH = {};
const mk = (id, cfg) => { if (CH[id]) CH[id].destroy(); CH[id] = new Chart($('#' + id), cfg); };
const tip = { callbacks: { label: c => ` ${c.dataset.label || c.label}: ${money(c.parsed.y ?? c.parsed)}` } };
const axes = () => ({ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' }, tooltip: tip }, scales: { y: { ticks: { callback: v => GIZLI ? '•••' : v.toLocaleString('tr-TR') }, grid: { color: '#eef2f7' } }, x: { grid: { display: false } } } });
function renderCharts() {
  if (typeof Chart === 'undefined') return;   // CDN yüklenemediyse sayfa yine çalışır
  Chart.defaults.font.family = 'Manrope, sans-serif'; Chart.defaults.color = '#64748b';
  const ms = [5, 4, 3, 2, 1, 0].map(k => addM(CUR, -k)), lab = ms.map(m => new Date(m + '-01T00:00').toLocaleDateString('tr-TR', { month: 'short' }));
  const I = ms.map(m => sum(inM(m, 'gelir'))), E = ms.map(m => sum(inM(m, 'gider'))), N = I.map((v, i) => v - E[i]);
  mk('chIE', { type: 'bar', data: { labels: lab, datasets: [{ label: 'Gelir', data: I, backgroundColor: '#10b981', borderRadius: 8 }, { label: 'Gider', data: E, backgroundColor: '#f0605d', borderRadius: 8 }] }, options: axes() });
  const days = Array.from({ length: NOW.getDate() }, (_, i) => i + 1);
  mk('chDay', { type: 'line', data: { labels: days, datasets: [{ label: 'Harcama', data: days.map(d => sum(S.tx.filter(t => t.type === 'gider' && t.date === `${CUR}-${pad(d)}`))), borderColor: '#f0605d', backgroundColor: 'rgba(240,96,93,.15)', fill: true, tension: .35, pointRadius: 3 }] }, options: axes() });
  const cs = S.cats.filter(c => c.type === 'gider').map(c => [c, spent(c.id, CUR)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  mk('chCat', { type: 'doughnut', data: { labels: cs.map(x => x[0].name), datasets: [{ data: cs.map(x => x[1]), backgroundColor: cs.map(x => x[0].color), borderWidth: 2, borderColor: '#fff' }] }, options: { responsive: true, maintainAspectRatio: false, cutout: '58%', plugins: { legend: { position: 'right', labels: { boxWidth: 10, font: { size: 10 } } }, tooltip: tip } } });
  mk('chSav', { type: 'bar', data: { labels: lab, datasets: [{ label: 'Tasarruf', data: N, backgroundColor: N.map(v => v >= 0 ? '#f5b301' : '#f0605d'), borderRadius: 8 }] }, options: axes() });
  let run = balance(ms[0] + '-01');
  mk('chBal', { type: 'line', data: { labels: lab, datasets: [{ label: 'Bakiye', data: N.map(v => (run += v)), borderColor: '#0b1f3a', backgroundColor: 'rgba(110,231,183,.3)', fill: true, tension: .35, pointRadius: 4 }] }, options: axes() });
}

/* ---------- 6) FORMLAR VE İŞLEMLER ---------- */
function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.append(t); requestAnimationFrame(() => t.classList.add('show')); setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2200); }
function commit(m) { save(); renderAll(); if (m) toast(m); }
const fillIcons = () => $$('select[name=icon]').forEach(s => { s.innerHTML = Object.entries(ICONS).map(([k, v]) => `<option value="${k}">${v}</option>`).join(''); });
function newMsg() { let i; do { i = Math.floor(Math.random() * MSG.length); } while (i === S.msg && MSG.length > 1); S.msg = i; save(); renderHero(); $('#wMsg').textContent = MSG[i]; }

function fillTxCats(sel) { const f = $('#txForm').elements; f.cat.innerHTML = S.cats.filter(c => c.type === f.type.value).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join(''); if (sel) f.cat.value = sel; }
function openTx(type = 'gider', id) {
  const f = $('#txForm').elements, t = S.tx.find(x => x.id === id); $('#txForm').reset();
  f.tid.value = t ? t.id : ''; f.type.value = t ? t.type : type; fillTxCats(t && t.cat);
  f.amount.value = t ? t.amount : ''; f.date.value = t ? t.date : TODAY; f.desc.value = t ? t.desc : '';
  $('#txTitle').textContent = t ? 'İşlemi düzenle' : type === 'gelir' ? 'Gelir ekle' : 'Gider ekle'; $('#txDlg').showModal();
}
function openCat(type = 'gider', id) {
  const f = $('#catForm').elements, c = S.cats.find(x => x.id === id); $('#catForm').reset();
  f.cid.value = c ? c.id : ''; f.type.value = c ? c.type : type; f.type.disabled = !!c; f.cname.value = c ? c.name : ''; f.group.value = c ? c.group : 'Diğer';
  f.icon.value = c ? c.icon : 'ellipsis'; f.color.value = c ? c.color : '#3b82f6'; f.limit.value = c && c.limit ? c.limit : '';
  $('#catTitle').textContent = c ? 'Kategoriyi düzenle' : 'Yeni kategori'; $('#catDlg').showModal();
}
function openGoal(id) {
  const f = $('#goalForm').elements, g = S.goals.find(x => x.id === id); $('#goalForm').reset();
  f.gid.value = g ? g.id : ''; f.gname.value = g ? g.name : ''; f.icon.value = g ? g.icon : 'piggy-bank'; f.target.value = g ? g.target : ''; f.saved.value = g ? g.saved : 0; f.due.value = g && g.due ? g.due : '';
  $('#goalTitle').textContent = g ? 'Hedefi düzenle' : 'Yeni hedef'; $('#goalDlg').showModal();
}
function delCat(id) {
  const c = S.cats.find(x => x.id === id), n = S.tx.filter(t => t.cat === id).length, fb = S.cats.find(x => x.type === c.type && x.id !== id && x.name.startsWith('Diğer'));
  if (n && !fb) return toast('Bu kategoriyi silmek için önce bir “Diğer” kategorisi gerekli');
  if (!confirm(`“${c.name}” silinsin mi?` + (n ? ` ${n} işlem “${fb.name}” kategorisine taşınacak.` : ''))) return;
  S.tx.forEach(t => { if (t.cat === id) t.cat = fb.id; }); S.cats = S.cats.filter(x => x.id !== id); commit('Kategori silindi');
}

$('#txForm').onsubmit = e => {
  e.preventDefault(); const f = e.target.elements, d = { type: f.type.value, cat: f.cat.value, amount: +f.amount.value, date: f.date.value, desc: f.desc.value.trim() };
  if (!(d.amount > 0)) return toast('Tutar 0’dan büyük olmalı');
  if (f.tid.value) Object.assign(S.tx.find(t => t.id === f.tid.value), d); else S.tx.push({ id: uid(), ...d });
  $('#txDlg').close(); commit('İşlem kaydedildi');
};
$('#txForm').elements.type.onchange = () => fillTxCats();
$('#catForm').onsubmit = e => {
  e.preventDefault(); const f = e.target.elements, d = { type: f.type.value, name: f.cname.value.trim(), group: f.group.value.trim() || 'Diğer', icon: f.icon.value, color: f.color.value, limit: f.type.value === 'gider' ? +f.limit.value || 0 : 0 };
  if (!d.name) return;
  if (f.cid.value) Object.assign(S.cats.find(c => c.id === f.cid.value), d); else S.cats.push({ id: uid(), ...d });
  $('#catDlg').close(); commit('Kategori kaydedildi');
};
$('#goalForm').onsubmit = e => {
  e.preventDefault(); const f = e.target.elements, d = { name: f.gname.value.trim(), icon: f.icon.value, target: +f.target.value, saved: +f.saved.value || 0, due: f.due.value };
  if (f.gid.value) Object.assign(S.goals.find(g => g.id === f.gid.value), d); else S.goals.push({ id: uid(), created: TODAY, ...d });
  $('#goalDlg').close(); commit('Hedef kaydedildi');
};
$('#coForm').onsubmit = e => {
  e.preventDefault(); const f = e.target.elements, g = S.goals.find(x => x.id === f.gid.value); if (g) g.saved += +f.amount.value;
  $('#coDlg').close(); commit('Birikim eklendi');
};
$('#welcomeForm').onsubmit = e => {
  e.preventDefault(); const n = $('#wName').value.trim(); sessionStorage.setItem('bp.welcomed', '1'); sessionStorage.setItem('bp.name', n);
  if (window.BP_UID) { S.user = n; commit(); }   // giriş yapılmışsa adı kaydet; yapılmamışsa kapanınca giriş paneli açılır
  $('#welcome').close();
};

/* ---------- 7) OLAYLAR ---------- */
const ACT = {
  nav: id => setView(id), close: (id, b) => b.closest('dialog').close(), newMsg,
  addIncome: () => openTx('gelir'), addExpense: () => openTx('gider'),
  editTx: id => openTx('gider', id),
  delTx: id => { if (confirm('Bu işlem silinsin mi?')) { S.tx = S.tx.filter(t => t.id !== id); commit('İşlem silindi'); } },
  newCat: id => openCat(id), editCat: id => openCat('gider', id), delCat,
  newGoal: () => openGoal(), editGoal: id => openGoal(id),
  contrib: id => { const g = S.goals.find(x => x.id === id); $('#coForm').reset(); $('#coForm').elements.gid.value = id; $('#coTitle').textContent = `${g.name} için para ekle`; $('#coDlg').showModal(); },
  delGoal: id => { if (confirm('Bu hedef silinsin mi?')) { S.goals = S.goals.filter(g => g.id !== id); commit('Hedef silindi'); } },
  saveBud: () => { S.budget = Math.max(0, +$('#budInput').value || 0); commit('Bütçe güncellendi'); },
  resetF: () => { ['fQ', 'fType', 'fCat', 'fFrom', 'fTo'].forEach(i => { $('#' + i).value = ''; }); $('#fSort').value = 'date-desc'; renderTx(); },
  demoLoad: () => { if (S.tx.length && !confirm('Mevcut işlemler ve hedefler demo verisiyle değiştirilsin mi?')) return; S.tx = demoTx(S.cats); S.goals = demoGoals(); commit('Demo veri yüklendi'); },
  demoClear: () => { if (confirm('Tüm işlemler ve hedefler silinsin mi? (Kategoriler korunur)')) { S.tx = []; S.goals = []; commit('Veriler silindi'); } }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b.dataset.id, b); });
['fQ', 'fType', 'fCat', 'fFrom', 'fTo', 'fSort'].forEach(i => $('#' + i).addEventListener('input', renderTx));


/* ---------- NOTLARIM ---------- */
const NOTE_CATS = ['Genel', 'Finans', 'Alışveriş', 'Hatırlatma', 'Fikir'];
const stamp = s => new Date(s).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });
function fillNoteCats() {
  $('#nCat').innerHTML = '<option value="">Tüm kategoriler</option>' + NOTE_CATS.map(c => `<option>${c}</option>`).join('');
  $('#noteForm').elements.ncat.innerHTML = NOTE_CATS.map(c => `<option>${c}</option>`).join('');
}
function renderNotes() {
  const q = $('#nQ').value.trim().toLowerCase(), c = $('#nCat').value;
  const r = (S.notes || []).filter(n => (!c || n.cat === c) && (!q || (n.title + ' ' + n.body).toLowerCase().includes(q))).sort((a, b) => (b.pinned - a.pinned) || b.updated.localeCompare(a.updated));
  $('#noteGrid').innerHTML = r.length ? r.map(n => `<article class="note ${n.done ? 'done' : ''} ${n.pinned ? 'pin' : ''}"><header><span class="badge gelir">${esc(n.cat)}</span><div class="acts">
    <button data-act="pinNote" data-id="${n.id}" aria-label="Sabitle"><i class="fa-solid fa-thumbtack"></i></button><button data-act="doneNote" data-id="${n.id}" aria-label="Tamamlandı"><i class="fa-solid fa-check"></i></button><button data-act="editNote" data-id="${n.id}" aria-label="Düzenle"><i class="fa-solid fa-pen"></i></button><button class="del" data-act="delNote" data-id="${n.id}" aria-label="Sil"><i class="fa-solid fa-trash-can"></i></button></div></header>
    <h4>${esc(n.title)}</h4><p>${esc(n.body)}</p><small class="mut">${stamp(n.updated)}</small></article>`).join('') : '<p class="card empty">Not bulunamadı. “Yeni not” ile başla.</p>';
}
function openNote(id) {
  const f = $('#noteForm').elements, n = (S.notes || []).find(x => x.id === id); $('#noteForm').reset();
  f.nid.value = n ? n.id : ''; f.ntitle.value = n ? n.title : ''; f.nbody.value = n ? n.body : ''; f.ncat.value = n ? n.cat : 'Genel';
  $('#noteTitle').textContent = n ? 'Notu düzenle' : 'Yeni not'; $('#noteDlg').showModal();
}
$('#noteForm').onsubmit = e => {
  e.preventDefault(); const f = e.target.elements, now = new Date().toISOString(), d = { title: f.ntitle.value.trim(), body: f.nbody.value.trim(), cat: f.ncat.value };
  if (!d.title) return;
  if (f.nid.value) Object.assign(S.notes.find(n => n.id === f.nid.value), d, { updated: now }); else S.notes.push({ id: uid(), pinned: false, done: false, created: now, updated: now, ...d });
  $('#noteDlg').close(); commit('Not kaydedildi');
};
['nQ', 'nCat'].forEach(i => $('#' + i).addEventListener('input', renderNotes));
const noteOf = id => S.notes.find(n => n.id === id);
Object.assign(ACT, {
  newNote: () => openNote(), editNote: id => openNote(id),
  pinNote: id => { const n = noteOf(id); n.pinned = !n.pinned; commit(); },
  doneNote: id => { const n = noteOf(id); n.done = !n.done; commit(); },
  delNote: id => { if (confirm('Not silinsin mi?')) { S.notes = S.notes.filter(n => n.id !== id); commit('Not silindi'); } },
  logout: () => window.BP_logout && window.BP_logout()
});

/* ---------- AUTH KÖPRÜSÜ: auth.js bu nesne üzerinden uygulamayı başlatır ---------- */
window.BP = {
  esc, fdate, toast, commit,
  welcomeMsg() { $('#wMsg').textContent = MSG[Math.floor(Math.random() * MSG.length)]; },
  fresh: name => ({ user: name || '', budget: 36000, cats: defaultCats(), tx: [], goals: [], notes: [], msg: -1 }),
  get state() { return S; },
  start(state) {
    S = state; S.notes = S.notes || []; newMsg(); setView('dash'); renderAll();
    if (!sessionStorage.getItem('bp.welcomed')) { $('#wName').value = S.user; $('#wTitle').textContent = S.user ? `Tekrar hoş geldin, ${S.user}!` : 'Hoş geldin!'; $('#welcome').showModal(); }
  }
};
fillIcons(); fillNoteCats();
