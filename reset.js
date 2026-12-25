(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var oob = Q.get('oobCode');
  var key = Q.get('apiKey');
  var API = 'https://identitytoolkit.googleapis.com/v1/accounts:resetPassword?key=';
  var MIN = 8;
  var $ = function (id) { return document.getElementById(id); };

  function show(id) {
    ['state-loading', 'state-form', 'state-done', 'state-error'].forEach(function (s) {
      $(s).hidden = s !== id;
    });
  }
  function fail(title, text) {
    $('errtitle').textContent = title;
    $('errtext').textContent = text;
    $('sub').textContent = 'Bitte neuen Link anfordern.';
    show('state-error');
  }
  function call(body) {
    return fetch(API + encodeURIComponent(key), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok, data: j }; });
    });
  }
  function code(res) {
    var m = res && res.data && res.data.error && res.data.error.message;
    return String(m || '').split(' ')[0];
  }

  if (!oob || !key) {
    fail('Link unvollständig', 'Dieser Link ist nicht vollständig. Bitte öffne ihn direkt aus der E-Mail.');
    return;
  }

  call({ oobCode: oob }).then(function (res) {
    if (!res.ok) {
      var c = code(res);
      if (c === 'EXPIRED_OOB_CODE') fail('Link abgelaufen', 'Der Link ist nicht mehr gültig.');
      else if (c === 'INVALID_OOB_CODE') fail('Link ungültig', 'Der Link wurde schon benutzt oder ist fehlerhaft.');
      else fail('Link ungültig', 'Der Link konnte nicht geprüft werden.');
      return;
    }
    $('acc').textContent = res.data.email || '';
    $('sub').textContent = 'Wähle ein neues Passwort für dein Konto.';
    show('state-form');
    $('p1').focus();
  }).catch(function () {
    fail('Keine Verbindung', 'Bitte prüfe deine Internetverbindung und lade die Seite neu.');
  });

  // Gleiche Bewertung wie in der App (4 Stufen)
  function score(p) {
    if (!p) return 0;
    var s = 0;
    if (p.length >= MIN) s++;
    if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^a-zA-Z0-9]/.test(p)) s++;
    if (p.length < MIN && s > 1) s = 1;
    return s;
  }
  var LABELS = ['Mindestens 8 Zeichen', 'Schwach (mind. 8 Zeichen)', 'Mittel', 'Gut', 'Sehr sicher'];

  function update() {
    var p = $('p1').value, p2 = $('p2').value;
    var s = score(p);
    document.querySelector('.meter').setAttribute('data-s', String(s));
    $('strength').textContent = LABELS[s];
    $('go').disabled = !(p.length >= MIN && p === p2);
    $('err').hidden = true;
  }
  $('p1').addEventListener('input', update);
  $('p2').addEventListener('input', update);
  $('eye').addEventListener('click', function () {
    var t = $('p1').type === 'password' ? 'text' : 'password';
    $('p1').type = t; $('p2').type = t;
    $('eye').textContent = t === 'text' ? 'Verbergen' : 'Anzeigen';
  });

  $('f').addEventListener('submit', function (e) {
    e.preventDefault();
    var p = $('p1').value;
    if (p.length < MIN) { $('err').textContent = 'Das Passwort braucht mindestens 8 Zeichen.'; $('err').hidden = false; return; }
    if (p !== $('p2').value) { $('err').textContent = 'Die Passwörter stimmen nicht überein.'; $('err').hidden = false; return; }
    $('go').disabled = true;
    $('go').textContent = 'Speichere …';
    call({ oobCode: oob, newPassword: p }).then(function (res) {
      if (res.ok) { $('sub').textContent = 'Alles erledigt.'; show('state-done'); return; }
      var c = code(res);
      $('go').textContent = 'Passwort speichern';
      if (c === 'EXPIRED_OOB_CODE' || c === 'INVALID_OOB_CODE') {
        fail('Link abgelaufen', 'Der Link ist nicht mehr gültig oder wurde schon benutzt.');
        return;
      }
      $('err').textContent = c === 'WEAK_PASSWORD' ? 'Dieses Passwort ist zu schwach. Wähle ein längeres.' : 'Speichern fehlgeschlagen. Bitte versuche es erneut.';
      $('err').hidden = false;
      update();
    }).catch(function () {
      $('go').textContent = 'Passwort speichern';
      $('err').textContent = 'Keine Verbindung. Bitte versuche es erneut.';
      $('err').hidden = false;
      update();
    });
  });
})();
