
'use strict';
/* sdk-server — pintu SDK (stub). Port asli belum ada bukti — jangan mengarang (R7).
   Dinyalakan otomatis begitu port diketahui: isi config.json → restart. */
var __COMP__ = 'sdk-server';
function LOG(line) { console.log("[" + __COMP__ + "] " + line); }
module.exports = function (env) {
  LOG("SDK stub aktif — port: " + JSON.stringify(env.config.port) + " (menunggu bukti port asli)");
};
