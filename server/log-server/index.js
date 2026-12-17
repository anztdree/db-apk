module.exports = function (env) {

'use strict';
/* log-server :9005 — pengganti log.sjflaregame.com:10000.
   Terima POST laporan klien (ret 22 / 70001 → reportBattlleLog, dan /error/battle/client). */
var HTTP = require('http'), P = require('path'), FS = require('fs');
var CFGD = env.config;
var __LOGFILE = P.join(env.LOGDIR, 'log-server.log');
var __COMP__ = 'log-server';

/* LOG — tiap komponen menulis berkasnya sendiri di server/debug/log/<nama>.log
   + console.log (dipindah logcat oleh libmodserver). Panel :4000 membaca berkasnya. */
var __LOGFILE;
function LOG(line) {
  var ts = new Date().toISOString();
  var l = "[" + ts + "] " + line;
  console.log("[" + __COMP__ + "] " + line);
  try { require('fs').appendFileSync(__LOGFILE, l + "\n"); } catch (e) { }
}

var OUT = P.join(env.LOGDIR, 'client-report.log');
var hs = HTTP.createServer(function (req, res) {
  var chunks = [];
  req.on('data', function (b) { chunks.push(b); });
  req.on('end', function () {
    var body = Buffer.concat(chunks).toString('utf8');
    FS.appendFileSync(OUT, "[" + new Date().toISOString() + "] " + req.url + " " + body + "\n");
    LOG("laporan klien masuk (" + body.length + " B) " + req.url);
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
  });
});
hs.on('error', function (e) { LOG('log-server LISTEN GAGAL: ' + e.message); });
hs.listen(CFGD.port, CFGD.host || '127.0.0.1', function () {
  LOG("log-server SIAP :" + CFGD.port + " → debug/log/client-report.log");
});

};
