'use strict';
/* /v1/user/autoLogin — {result:true, data:"<JSON string>"} — the data STRING contains:
   {"authToken":str(required),"tips":optional,"userData":{"username":str(required),
    "uid":str(required),"displayUid":str,"token":str(required),"isGuest":"1"(string),
    "openType":str,"isNewUser":int,"isTrash":int,"bindInfo":optional}}
   parser: psalmicvolleyball.cointhreat.cointhreat(String) + bean/QGUserData.generateFromJson.

   r89 (owner 29 Des: "udah pasang versi 1.1.7 masih aja login jadi guest · padahal udah
   registrasi by email · tiba tiba berubah") — AKAR SEBENARNYA (bukti dex, bukan tebakan):
   - classes.dex QuickGameSdkService.cointhreat + singersmooth dibedah 29 Des: body
     autoLogin klien = form sv=v2&data=<base64 JSON> yang berisi HANYA authToken +
     param perangkat (sdkVersion, gameVersion, deviceId, serialNum, devIDShort,
     platform, productCode, channelCode, clientLang, suggestCurrency, time).
     TIDAK PERNAH ada uid / username dari klien.
   - Fix r88 yang lama ("identitas klien menang: uid/username") karena itu TIDAK
     PERNAH terpicu — qUid/qName selalu kosong. Urutan boot nyata di HP: klien
     menyalakan sesi tamu dulu (registerVisitor menulis lastSession=tamu) lalu
     autoLogin{authToken} → server lama membaca lastSession → menjawab TAMU 1001
     padahal akun terdaftar utuh di store. Rasa "registrasi hilang" = ini.
   - FIX r89 — TOKEN KLIEN MENANG: authToken dari body dicocokkan ke registri akun
     (store.findAccountByToken — authToken ATAU token, eksak) SEBELUM apapun lain.
     Akun terdaftar kembali tanpa memandang lastSession/registerVisitor.
   - Urutan kini: 1) authToken klien · 2) uid/username klien (jaga-jaga, klien
     "mungkin" mengirim) · 3) sesi terakhir server · 4) akun terakhir · 5) tamu
     registri (ensureGuest). Tamu pun cocok by token (token tamu stabil). */
function parseReq(raw) {
  var o = {}, i, eq, kv;
  if (!raw || typeof raw !== 'string') return o;
  try {
    if (raw.charAt(0) === '{') { var j = JSON.parse(raw); for (var k in j) o[k] = j[k]; return o; }
    kv = raw.split('&');
    for (i = 0; i < kv.length; i++) { eq = kv[i].indexOf('='); if (eq > 0) o[kv[i].slice(0, eq)] = kv[i].slice(eq + 1); }
    if (o.data !== undefined) {
      var dj = Buffer.from(decodeURIComponent(o.data), 'base64').toString('utf8');
      try { return JSON.parse(dj); } catch (e) { return o; }
    }
  } catch (e) { }
  return o;
}
module.exports = function (ctx) {
  var store = require('../../data/store.js');
  var u = ((ctx.config && ctx.config.answer) || {}).user || store.guest();
  var q = parseReq(ctx.body);
  var acc = null, guest = null, via = '';

  /* r89 FIX — authToken KLIEN DICOCOKKAN KE REGISTRI (jalan nyata klien QuickGame):
     body hanya membawa authToken (dex singersmooth) — akun pemilik token itu yang
     dijawab, lastSession tidak dipeduli (registerVisitor boleh menulis tamu dulu). */
  var qTok = String(q.authToken || (q.userData && q.userData.authToken) || '').replace(/^\s+|\s+$/g, '');
  if (qTok) {
    acc = (store.findAccountByToken && store.findAccountByToken(qTok)) || null;
    if (acc && acc.isGuest) { guest = '1'; acc = null; via = 'client token (guest)'; }
    else if (acc) { guest = '0'; via = 'client token (uid:' + acc.uid + ')'; }
  }

  /* r88 jaga-jaga — bila suatu saat klien membawa uid/username, tetap dihormati */
  var qUid = String(q.uid || (q.userData && q.userData.uid) || '').replace(/^\s+|\s+$/g, '');
  var qName = String(q.username || (q.userData && q.userData.username) || '').replace(/^\s+|\s+$/g, '');
  if (!acc && guest !== '1' && qUid && qUid !== '0') {
    acc = (store.findAccountByUid && store.findAccountByUid(qUid)) || null;
    if (!acc && qName) acc = store.loadAccount(qName);
    if (acc && acc.isGuest) { guest = '1'; acc = null; via = 'client identity (guest)'; }
    else if (acc) { guest = '0'; via = 'client identity (uid:' + qUid + ')'; }
  } else if (!acc && guest !== '1' && qName) {
    acc = store.loadAccount(qName);
    if (acc && acc.isGuest) { guest = '1'; acc = null; via = 'client identity (guest)'; }
    else if (acc) { guest = '0'; via = 'client identity (name:' + qName + ')'; }
  }

  /* tanpa identitas klien → sesi terakhir yang sebenarnya (r58) */
  if (!acc && guest !== '1') {
    var ls = (store.getLastSession && store.getLastSession()) || null;
    if (ls && ls.isGuest) { guest = '1'; via = 'last session (guest)'; }
    else {
      acc = (ls ? (store.findAccountByUid && store.findAccountByUid(ls.uid)) : null) || (store.lastAccount && store.lastAccount()) || null;
      if (acc) { guest = '0'; via = 'last session (uid:' + acc.uid + ')'; }
    }
  }
  if (!acc && guest !== '1') guest = String(u.isGuest === undefined ? '1' : u.isGuest); /* fallback config */

  /* r88: tamu = identitas registri AWET (bukan config karangan) — panel menampakannya */
  var g = null;
  if (guest === '1') { try { g = store.ensureGuest(); } catch (e) { } }

  var uid = guest === '1' ? String((g && g.uid) || u.uid || '1001') : String((acc && acc.uid) || u.uid || '');
  var rec = null; try { rec = store.load(uid); } catch (e) { }
  var sdkAcc = (rec && rec.sdkAccount) || null;
  var name = guest === '1'
    ? String((g && g.username) || u.username || '')
    : String((sdkAcc && sdkAcc.username) || (acc && acc.username) || u.username || '');

  /* sesi global mengikuti jawaban ini — log jelas: owner tahu SIAPA yang dijawab */
  try {
    if (guest === '1') store.setLastSession(uid, true);
    else if (acc) store.setLastSession(String(acc.uid), false);
    ctx.LOG('user autoLogin SUCCESS!!! · via ' + via + ' · uid:' + uid +
      (guest === '1' ? ' · guest session' : ' · account session (registered account kept — bukan tamu)'));
  } catch (e) { }

  ctx.send(ctx.res, JSON.stringify({
    authToken: String((acc && acc.authToken) || (g && g.authToken) || u.authToken || ''),
    userData: {
      uid: uid,
      username: name,
      displayUid: uid,
      token: String((acc && acc.token) || (g && g.token) || u.token || ''),
      isGuest: guest,
      openType: String(u.openType || '1'),
      isNewUser: (u.isNewUser === undefined ? 0 : u.isNewUser),
      isTrash: (u.isTrash === undefined ? 0 : u.isTrash)
    }
  }));
};
