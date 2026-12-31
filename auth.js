'use strict';
/* BütçePusulası – auth.js
   İki mod: (1) Supabase bağlıysa gerçek bulut hesapları, (2) bağlı değilse YEREL ÖNİZLEME (hesaplar yalnız bu tarayıcıda).
   Akış: Karşılama (ad sorusu) → Giriş / Hesap oluştur / Şifremi unuttum → Uygulama */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const LS = localStorage, cfg = window.BP_CONFIG || {}, recovering = /type=recovery/.test(location.hash);
  const LOCAL = !cfg.url || !cfg.anonKey || cfg.url.includes('PROJE-KIMLIGI') || typeof supabase === 'undefined';
  let sb, uid, timer, users = [];
  const remember = () => LS.getItem('bp.remember') !== '0';
  const msg = (t, bad) => { const m = $('#authMsg'); m.textContent = t || ''; m.className = 'amsg' + (bad ? ' bad' : ''); };
  const show = n => { ['Login', 'Reg', 'Reset', 'New'].forEach(k => { $('#f' + k).hidden = k !== n; }); msg(''); };
  const TR = { 'Invalid login credentials': 'E-posta veya şifre hatalı.', 'Email not confirmed': 'Önce e-postanı doğrulaman gerekiyor.', 'User already registered': 'Bu e-posta zaten kayıtlı.' };
  const err = e => TR[e.message] || e.message, fd = s => BP.fdate(s.slice(0, 10)), esc = s => BP.esc(s);
  const bad = m => ({ error: { message: m } });

  /* ================= YEREL ÖNİZLEME (Supabase yokken) ================= */
  const lu = () => JSON.parse(LS.getItem('bp.local.users') || '[]'), su = a => LS.setItem('bp.local.users', JSON.stringify(a));
  async function hp(pw, salt) {   // PBKDF2-SHA256 ile tuzlu özet (şifre düz saklanmaz)
    if (!(window.crypto && crypto.subtle)) return btoa(unescape(encodeURIComponent(salt + pw)));
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
    const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, k, 256);
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  const setSess = id => { (remember() ? LS : sessionStorage).setItem('bp.local.session', id); };
  const pub = u => { const { salt, hash, ...p } = u; return p; };
  const localB = {
    async signUp(name, email, pw) {
      const a = lu(); if (a.some(u => u.email === email.toLowerCase())) return bad('Bu e-posta zaten kayıtlı.');
      const salt = Math.random().toString(36).slice(2) + Date.now(), u = { id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), email: email.toLowerCase(), full_name: name, role: 'user', active: true, created_at: new Date().toISOString(), salt, hash: await hp(pw, salt) };
      a.push(u); su(a); setSess(u.id); return { user: pub(u), session: true };
    },
    async signIn(email, pw) {
      const u = lu().find(x => x.email === email.toLowerCase()); if (!u || u.hash !== await hp(pw, u.salt)) return bad('E-posta veya şifre hatalı.');
      setSess(u.id); return { user: pub(u) };
    },
    async reset(email, pw) {   // e-posta servisi olmadığı için yerel modda şifre doğrudan yenilenir
      const a = lu(), u = a.find(x => x.email === email.toLowerCase()); if (!u) return bad('Bu e-postayla kayıtlı hesap yok.');
      u.hash = await hp(pw, u.salt); su(a); return {};
    },
    async setPw(pw) { const a = lu(), u = a.find(x => x.id === uid); u.hash = await hp(pw, u.salt); su(a); return {}; },
    async out() { LS.removeItem('bp.local.session'); sessionStorage.removeItem('bp.local.session'); },
    async session() { const id = sessionStorage.getItem('bp.local.session') || LS.getItem('bp.local.session'), u = lu().find(x => x.id === id); return u ? pub(u) : null; },
    async profile(id) { const u = lu().find(x => x.id === id); return u ? pub(u) : null; },
    async saveName(id, name) { const a = lu(); a.find(x => x.id === id).full_name = name; su(a); return {}; },
    async load(id) { try { return { data: JSON.parse(LS.getItem('butcepusulasi.v1.' + id)) }; } catch (e) { return { data: null }; } },
    async push() { }   // script.js her değişiklikte yerel önbelleğe zaten yazıyor
  };

  /* ================= SUPABASE (bulut) ================= */
  function makeClient(rem) {   // "Beni hatırla": localStorage (kalıcı) / sessionStorage (sekme kapanınca biter)
    sb = supabase.createClient(cfg.url, cfg.anonKey, { auth: { storage: rem ? LS : sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') { document.body.classList.add('locked'); $('#auth').hidden = false; show('New'); } });
  }
  const cloudB = {
    async signUp(name, email, pw) { const { data, error } = await sb.auth.signUp({ email, password: pw, options: { data: { full_name: name } } }); return error ? { error } : { user: data.user, session: !!data.session }; },
    async signIn(email, pw) { const { data, error } = await sb.auth.signInWithPassword({ email, password: pw }); return error ? { error } : { user: data.user }; },
    async reset(email) { return sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); },
    async setPw(pw) { return sb.auth.updateUser({ password: pw }); },
    async out() { await sb.auth.signOut(); },
    async session() { const { data } = await sb.auth.getSession(); return data.session ? data.session.user : null; },
    async profile(id) { const { data } = await sb.from('profiles').select('*').eq('id', id).single(); return data; },
    async saveName(id, name) { return sb.from('profiles').update({ full_name: name }).eq('id', id); },
    async load(id) { const { data, error } = await sb.from('user_state').select('data').eq('user_id', id).maybeSingle(); return { data: data && data.data, error }; },
    async push(id, s) { const { error } = await sb.from('user_state').upsert({ user_id: id, data: s, updated_at: new Date().toISOString() }); if (error) BP.toast('Kaydedilemedi: ' + error.message); }
  };
  const B = LOCAL ? localB : cloudB;
  if (!LOCAL) makeClient(remember());

  /* ================= ORTAK AKIŞ ================= */
  const queue = s => { clearTimeout(timer); timer = setTimeout(() => B.push(uid, s), 700); };
  async function enter(user) {
    const p = await B.profile(user.id);
    if (!p) { await B.out(); return msg('Profil alınamadı.' + (LOCAL ? '' : ' schema.sql çalıştırıldı mı?'), true); }
    if (!p.active) { await B.out(); return msg('Hesabın pasif durumda. Yönetici ile iletişime geç.', true); }
    const { data, error } = await B.load(user.id); if (error) return msg('Veriler alınamadı: ' + error.message, true);
    uid = user.id; window.BP_UID = uid; window.BP_onSave = queue;
    const first = (p.full_name || sessionStorage.getItem('bp.name') || '').split(' ')[0];
    const st = data && data.cats ? data : BP.fresh(first); if (!st.user) st.user = first;
    BP.start(st);
    document.body.classList.remove('locked'); $('#auth').hidden = true;
    $$('.admin-only').forEach(x => { x.hidden = LOCAL || p.role !== 'admin'; });
    const f = $('#pForm').elements; f.full_name.value = p.full_name; f.email.value = p.email;
    if (!LOCAL) { sb.rpc('touch'); loadAnn(); }
  }
  $('#fLogin').onsubmit = async e => {
    e.preventDefault(); const f = e.target.elements, rem = f.rem.checked;
    if (rem !== remember()) { LS.setItem('bp.remember', rem ? '1' : '0'); if (!LOCAL) makeClient(rem); }
    msg('Giriş yapılıyor…'); const r = await B.signIn(f.email.value.trim(), f.password.value);
    if (r.error) return msg(err(r.error), true); f.password.value = ''; enter(r.user);
  };
  $('#fReg').onsubmit = async e => {
    e.preventDefault(); const f = e.target.elements;
    if (f.password.value.length < 8) return msg('Şifre en az 8 karakter olmalı.', true);
    if (f.password.value !== f.password2.value) return msg('Şifreler eşleşmiyor.', true);
    const r = await B.signUp(f.full_name.value.trim(), f.email.value.trim(), f.password.value); if (r.error) return msg(err(r.error), true);
    if (r.session) enter(r.user); else { show('Login'); msg('Kayıt alındı. E-postana gelen bağlantıyla hesabını doğrula, sonra giriş yap.'); }
  };
  $('#fReset').onsubmit = async e => {
    e.preventDefault(); const f = e.target.elements;
    if (LOCAL && f.newpw.value.length < 8) return msg('Yeni şifre en az 8 karakter olmalı.', true);
    const r = await B.reset(f.email.value.trim(), f.newpw.value);
    if (r.error) return msg(err(r.error), true);
    if (LOCAL) { show('Login'); msg('Şifren yenilendi. Yeni şifrenle giriş yapabilirsin.'); } else msg('Şifre sıfırlama bağlantısı e-postana gönderildi.');
  };
  $('#fNew').onsubmit = async e => {
    e.preventDefault(); const p = e.target.elements.password.value; if (p.length < 8) return msg('Şifre en az 8 karakter olmalı.', true);
    const r = await B.setPw(p); if (r.error) return msg(err(r.error), true);
    await B.out(); location.hash = ''; show('Login'); msg('Şifren güncellendi. Yeni şifrenle giriş yapabilirsin.');
  };
  $$('[data-go]').forEach(b => { b.onclick = () => show(b.dataset.go); });

  /* Profil ve şifre */
  $('#pForm').onsubmit = async e => {
    e.preventDefault(); const name = e.target.elements.full_name.value.trim(), r = await B.saveName(uid, name);
    if (r.error) return BP.toast(r.error.message); BP.state.user = name.split(' ')[0]; BP.commit('Profil güncellendi');
  };
  $('#pwForm').onsubmit = async e => {
    e.preventDefault(); const f = e.target.elements;
    if (f.password.value.length < 8) return BP.toast('Şifre en az 8 karakter olmalı');
    if (f.password.value !== f.password2.value) return BP.toast('Şifreler eşleşmiyor');
    const r = await B.setPw(f.password.value); BP.toast(r.error ? err(r.error) : 'Şifre değiştirildi'); if (!r.error) e.target.reset();
  };
  window.BP_logout = async () => { clearTimeout(timer); await B.push(uid, BP.state); await B.out(); sessionStorage.removeItem('bp.welcomed'); location.reload(); };

  /* Karşılama kapanınca giriş paneli açılır */
  $('#welcome').addEventListener('close', () => { if (!window.BP_UID && !recovering) { $('#fReg').elements.full_name.value = sessionStorage.getItem('bp.name') || ''; $('#auth').hidden = false; } });

  /* ================= ADMIN (yalnız Supabase modunda) ================= */
  async function loadAnn() {
    const { data } = await sb.from('announcements').select('*').eq('active', true).order('created_at', { ascending: false }).limit(3);
    $('#annBox').innerHTML = (data || []).map(a => `<div class="al warn"><i class="fa-solid fa-bullhorn"></i><div><b>${esc(a.title)}</b><br>${esc(a.body)}</div></div>`).join('');
  }
  if (!LOCAL) {
    const drawUsers = () => {
      const q = $('#adQ').value.trim().toLowerCase();
      $('#adBody').innerHTML = users.filter(u => (u.email + ' ' + u.full_name).toLowerCase().includes(q)).map(u => `<tr><td><b>${esc(u.full_name || '—')}</b><br><small class="mut">${esc(u.email)}</small></td><td><span class="badge ${u.role === 'admin' ? 'gelir' : 'gider'}">${u.role === 'admin' ? 'Yönetici' : 'Kullanıcı'}</span></td><td><span class="badge ${u.active ? 'gelir' : 'gider'}">${u.active ? 'Aktif' : 'Pasif'}</span></td><td>${fd(u.created_at)}</td><td>${u.last_seen ? fd(u.last_seen) : '—'}</td><td class="r">${u.tx_count} / ${u.goal_count}</td><td class="acts"><button class="btn ghost sm" data-ad="tog" data-id="${u.id}" ${u.id === uid ? 'disabled' : ''}>${u.active ? 'Pasifleştir' : 'Aktifleştir'}</button></td></tr>`).join('') || '<tr><td colspan="7" class="empty">Kullanıcı bulunamadı.</td></tr>';
    };
    window.BP_admin = async () => {
      const [st, us, an] = await Promise.all([sb.rpc('admin_stats'), sb.rpc('admin_list_users'), sb.from('announcements').select('*').order('created_at', { ascending: false })]);
      if (us.error || !st.data) return BP.toast('Bu alana erişim yetkin yok.');
      users = us.data || []; const s = st.data;
      $('#adStats').innerHTML = [['Toplam kullanıcı', s.total, 'users', 'navy'], ['Aktif hesap', s.active, 'user-check', 'inc'], ['Son 7 günde kayıt', s.new7, 'user-plus', 'gold'], ['Son 24 saatte giriş', s.online24, 'bolt', 'net'], ['Toplam işlem', users.reduce((a, u) => a + u.tx_count, 0), 'right-left', 'exp']].map(([l, v, i, c]) => `<article class="stat c-${c}"><i class="fa-solid fa-${i}"></i><div><span>${l}</span><b>${v}</b></div></article>`).join('');
      drawUsers();
      $('#annList').innerHTML = (an.data || []).map(a => `<li class="al ${a.active ? 'warn' : ''}"><div style="flex:1"><b>${esc(a.title)}</b><br>${esc(a.body)}</div><button class="btn ghost sm" data-ad="annTog" data-id="${a.id}" data-v="${a.active}">${a.active ? 'Gizle' : 'Yayınla'}</button><button class="btn ghost sm" data-ad="annDel" data-id="${a.id}">Sil</button></li>`).join('') || '<li class="mut">Duyuru yok.</li>';
    };
    $('#adQ').addEventListener('input', drawUsers);
    $('#annForm').onsubmit = async e => {
      e.preventDefault(); const f = e.target.elements, { error } = await sb.from('announcements').insert({ title: f.title.value.trim(), body: f.body.value.trim() });
      if (error) return BP.toast(error.message); e.target.reset(); window.BP_admin(); loadAnn();
    };
    $('#admin').addEventListener('click', async e => {
      const b = e.target.closest('[data-ad]'); if (!b) return; const id = b.dataset.id; let r;
      if (b.dataset.ad === 'tog') { const u = users.find(x => x.id === id); r = await sb.rpc('admin_set_active', { target: id, flag: !u.active }); }
      if (b.dataset.ad === 'annTog') r = await sb.from('announcements').update({ active: b.dataset.v !== 'true' }).eq('id', id);
      if (b.dataset.ad === 'annDel' && confirm('Duyuru silinsin mi?')) r = await sb.from('announcements').delete().eq('id', id);
      if (r && r.error) BP.toast(r.error.message); window.BP_admin(); loadAnn();
    });
  }

  /* ================= BAŞLANGIÇ ================= */
  const note = $('#authNote');
  if (LOCAL) { note.hidden = false; note.className = 'al ok'; note.textContent = 'Yerel önizleme modu: hesaplar yalnızca bu tarayıcıda saklanır. Gerçek çok kullanıcılı sistem için config.js dosyasına Supabase bilgilerini gir.'; $$('.local-only').forEach(x => { x.hidden = false; }); $('#fReset').elements.newpw.required = true; }
  show('Login'); $('#fLogin').elements.rem.checked = remember();
  (async () => {
    const u = recovering ? null : await B.session();
    if (u) return enter(u);   // açık oturum varsa doğrudan panele
    if (recovering) return;
    BP.welcomeMsg(); $('#wName').value = sessionStorage.getItem('bp.name') || ''; $('#welcome').showModal();   // önce karşılama + ad sorusu
  })();
})();
