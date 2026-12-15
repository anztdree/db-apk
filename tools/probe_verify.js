/**
 * Validasi handshake verify terhadap game server LIVE.
 * Reproduksi persis kelas TEA dari main.min (XXTEA gaya JS klasik):
 *   - strToLongs: little-endian dari charCodeAt (binary string)
 *   - key = Utf8.encode(key).slice(0,16); untuk "verification" (12 byte) -> r[3] undefined
 *     yang dalam operasi XOR JS berperilaku sebagai 0
 *   - MX = ((s>>>5^l<<2)+(l>>>3^s<<4)) ^ ((p^l)+(r[(3&d)^a]^s))
 *   - delta 2654435769, rounds = 6+floor(52/n), hasil di-Base64
 * Alur klien asli: server emit "verify"(challenge) -> klien emit("verify", TEA(challenge), ack)
 * Sukses (ack ret==0) = bukti implementasi kripto kita identik dengan server asli.
 */
const io = require("socket.io-client");
const fs = require("fs");

const URL = process.env.PROBE_URL || "https://s2115-bs.popoh5.com:8261";
const OUT = process.env.PROBE_OUT || "/home/z/my-project/work/probe/verify_result.json";

function strToLongs(s) {
  const t = new Array(Math.ceil(s.length / 4));
  for (let n = 0; n < t.length; n++) {
    t[n] = (s.charCodeAt(4 * n) & 0xff) +
      ((s.charCodeAt(4 * n + 1) & 0xff) << 8) +
      ((s.charCodeAt(4 * n + 2) & 0xff) << 16) +
      ((s.charCodeAt(4 * n + 3) & 0xff) << 24);
  }
  return t;
}
function longsToStr(e) {
  const t = [];
  for (let n = 0; n < e.length; n++) {
    t.push(String.fromCharCode(255 & e[n], (e[n] >>> 8) & 255, (e[n] >>> 16) & 255, (e[n] >>> 24) & 255));
  }
  return t.join("");
}
function teaEncrypt(plain, key) {
  if (plain.length === 0) return "";
  const n = strToLongs(plain);
  if (n.length <= 1) n[1] = 0;
  const r = strToLongs(key.slice(0, 16));
  const i = n.length;
  let s = n[i - 1], l = n[0], p = 0;
  const c = Math.floor(6 + 52 / i);
  for (let k = 0; k < c; k++) {
    p += 2654435769;
    const a = (p >>> 2) & 3;
    for (let d = 0; d < i; d++) {
      l = n[(d + 1) % i];
      const rk = (r[(3 & d) ^ a] === undefined) ? 0 : r[(3 & d) ^ a]; // undefined^x == 0^x di JS
      const o = (((s >>> 5 ^ l << 2) + (l >>> 3 ^ s << 4)) ^ ((p ^ l) + (rk ^ s)));
      s = (n[d] += o);
    }
  }
  return Buffer.from(longsToStr(n), "binary").toString("base64");
}

const result = { url: URL, ts: new Date().toISOString(), events: [] };
function log(ev, obj) {
  console.log("=== " + ev + " ===");
  console.log(JSON.stringify(obj, null, 1).slice(0, 2500));
  result.events.push({ ev, obj });
}

const socket = io.connect(URL, { reconnection: false, transports: ["websocket", "polling"] });
const t = setTimeout(() => {
  log("timeout", {});
  fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
  process.exit(1);
}, 25000);

socket.on("connect", () => log("connect", { id: socket.id }));
socket.on("verify", (challenge) => {
  log("verify-challenge-dari-server", { challenge: String(challenge), tipe: typeof challenge });
  const resp = teaEncrypt(String(challenge), "verification");
  log("verify-jawaban-kita", { encrypted: resp.slice(0, 80) + "...", panjang: resp.length });
  socket.emit("verify", resp, (ack) => {
    log("verify-ack", ack);
    clearTimeout(t);
    fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
    console.log("\nHASIL ->", OUT, "| VERIFIKASI KRIPTO:", ack && ack.ret === 0 ? "BERHASIL/IDENTIK" : "GAGAL");
    socket.disconnect();
    process.exit(ack && ack.ret === 0 ? 0 : 2);
  });
});
socket.on("error", (e) => log("error", { message: e && e.message }));
socket.on("disconnect", (r) => log("disconnect", { reason: r }));
