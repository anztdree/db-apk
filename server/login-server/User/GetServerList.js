'use strict';
/* User.GetServerList — FASE 2 #14. Entri 1:1 probe live 16 Des (2115 server asli;
   mod = 1 server). urlInner = pola asli port+10. */
module.exports = function (msg, ctx) {
  var items = require('../serverItem.js').list();
  return W.ok({ errorCode: 0, serverList: items });
};
