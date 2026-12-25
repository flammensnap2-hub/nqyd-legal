(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var oob = Q.get('oobCode');
  var key = Q.get('apiKey');
  var mode = Q.get('mode') === 'verifyAndChangeEmail' ? 'change' : 'verify';
  var API = 'https://identitytoolkit.googleapis.com/v1/accounts:update?key=';
  var $ = function (id) { return document.getElementById(id); };

  function show(id) {
    ['state-loading', 'state-done', 'state-error'].forEach(function (s) { $(s).hidden = s !== id; });
  }
  function fail(title, text) {
    $('errtitle').textContent = title;
    $('errtext').textContent = text;
    $('errhelp').textContent = mode === 'change'
      ? 'Fordere die Änderung in der App unter den Konto-Einstellungen erneut an.'
      : 'Wenn du dich in der App anmeldest, kannst du dort einen neuen Bestätigungslink anfordern. Falls deine Adresse schon bestätigt ist, kannst du direkt die App öffnen.';
    $('sub').textContent = 'Bitte neuen Link anfordern.';
    show('state-error');
  }

  if (mode === 'change') $('h').textContent = 'E-Mail-Adresse ändern';

  if (!oob || !key) {
    fail('Link unvollständig', 'Dieser Link ist nicht vollständig. Bitte öffne ihn direkt aus der E-Mail.');
    return;
  }

  fetch(API + encodeURIComponent(key), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ oobCode: oob })
  }).then(function (r) {
    return r.json().then(function (j) { return { ok: r.ok, data: j }; });
  }).then(function (res) {
    if (!res.ok) {
      var m = String((res.data && res.data.error && res.data.error.message) || '').split(' ')[0];
      if (m === 'EXPIRED_OOB_CODE') fail('Link abgelaufen', 'Der Link ist nicht mehr gültig.');
      else if (m === 'INVALID_OOB_CODE') fail('Link ungültig', 'Der Link wurde schon benutzt oder ist fehlerhaft.');
      else fail('Link ungültig', 'Der Link konnte nicht verarbeitet werden.');
      return;
    }
    var mail = (res.data && res.data.email) || '';
    if (mode === 'change') {
      $('donetitle').textContent = 'Deine E-Mail-Adresse wurde geändert.';
      $('donetext').textContent = (mail ? 'Neue Adresse: ' + mail + '. ' : '') + 'Melde dich in der NQYD-App mit der neuen Adresse neu an.';
      $('sub').textContent = 'Alles erledigt.';
    } else {
      $('donetext').textContent = (mail ? mail + ' ist jetzt bestätigt. ' : '') + 'Du kannst zurück in die NQYD-App wechseln.';
      $('sub').textContent = 'Alles erledigt.';
    }
    show('state-done');
  }).catch(function () {
    fail('Keine Verbindung', 'Bitte prüfe deine Internetverbindung und lade die Seite neu.');
  });
})();
