'use strict';
// Adım 8: Gizlilik durumunu butona ve sayfaya uygular (Nielsen #1: sistem durumu görünür)
function gizlilikUygula() {
  document.body.classList.toggle('gizli', GIZLI);
  const b = $('#gozBtn');
  b.setAttribute('aria-pressed', String(GIZLI));
  b.setAttribute('aria-label', GIZLI ? 'Tutarları göster' : 'Tutarları gizle');
  b.firstElementChild.className = 'fa-solid fa-eye' + (GIZLI ? '-slash' : '');
}
// Adım 9: Yeni tıklama işlemleri mevcut ACT nesnesine eklenir
Object.assign(ACT, {
  gizle() {
    GIZLI = !GIZLI;
    try { localStorage.setItem('bp.gizli', GIZLI ? '1' : '0'); } catch (e) { /* depolama kapalı */ }
    gizlilikUygula();
    renderAll(); // tutarlar ve grafikler yeniden çizilir
  },
  surum() { $('#surumDlg').showModal(); }, // ESC ile kapanma <dialog> özelliğidir
  menu() {
    const acik = $('.side').classList.toggle('acik');
    $('#moreBtn').setAttribute('aria-expanded', String(acik));
  }
});
// Adım 10: Pencerenin dışına (karartılan alana) tıklanınca kapat
$('#surumDlg').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
// Adım 11: Menüden bir sayfa seçilince mobil menüyü kapat
$('#nav').addEventListener('click', e => {
  if (e.target.closest('#moreBtn')) return;
  $('.side').classList.remove('acik');
  $('#moreBtn').setAttribute('aria-expanded', 'false');
});
gizlilikUygula();
// Adım 12: Service Worker yalnızca HTTPS üzerinde kaydedilir
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
