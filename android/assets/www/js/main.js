/* Запуск приложения */
(function () {
  'use strict';
  const { $ } = F;
  F.initEx();
  F.syncProgs();
  if (F.S.profile && !PROGRAMS.some((x) => x.id === F.S.profile.program)) { F.S.profile.program = F.pickProgram(F.S.profile); F.save(true); }
  $('#nav').innerHTML = F.navHtml();
  $('#nav').onclick = (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; F.vibrate(6); if (b.dataset.tab === 'food') F.setFoodDay(F.dk()); F.go(b.dataset.tab, {}, { root: true }); };
  $('#sheet .bd').onclick = F.closeSheet;
  document.addEventListener('click', (e) => { if (e.target.closest('[data-back]')) F.back(); });
  $('#rest').onclick = (e) => { const b = e.target.closest('[data-ra]'); if (!b) return; const a = b.dataset.ra; if (a === 'skip') F.restStop(); else F.restAdd(+a); };

  if (!F.S.profile) F.go('onboard', { reset: 1 }, { root: true });
  else if (F.S.active) { F.go('today', {}, { root: true }); F.go('workout'); F.keepOn(true); }
  else F.go('today', {}, { root: true });
  if (F.S.profile) F.checkAch();
  if (F.remindSync) F.remindSync();
  if (window.splashHide) window.splashHide();

  /* на устройстве без Android-моста кнопка «назад» браузера */
  if (!F.native) { history.pushState(null, ''); window.addEventListener('popstate', () => { F.back(); history.pushState(null, ''); }); }
})();
