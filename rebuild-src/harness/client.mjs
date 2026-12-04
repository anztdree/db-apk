// v32 harness client — SEMANTIK PERSIS engine.io-client 3.2.1 + socket.io
// client 2.1.2 (sumber dibaca dari unpkg; alur probe/pause/'5'/parser-error
// diikuti baris per baris). Jalankan: bun client.mjs
import { writeFileSync, rmSync } from "fs";
const BASE = "http://127.0.0.1:5052";
const WS_BASE = "ws://127.0.0.1:5052";
const ROOT = process.argv[2] || "/tmp/v32/root";   // serverRoot HarnessMain (arg 1)
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(2)}s]`, ...a);

function tp() { return Math.random().toString(36).slice(2, 9); }

// ---------- parser payload polling (persis engine.io-parser 2.1) ----------
function decodePayload(data, onPacket) {
  // persis: data === '' → callback(err,0,1)  (parser error)
  if (data === "") { onPacket({ type: "error", data: "parser error" }); return; }
  let i = 0;
  while (i < data.length) {
    let len = "";
    while (i < data.length && data[i] !== ":") { len += data[i++]; }
    const n = Number(len);
    const msg = data.substr(i + 1, n);
    if (len === "" || len !== String(n) || msg.length !== n) {
      onPacket({ type: "error", data: "parser error" }); return;
    }
    i += 1 + n;
    if (msg.length) onPacket(decodePacket(msg));
  }
}
function decodePacket(p) {
  const t = p[0];
  if (t === "0") return { type: "open", data: p.slice(1) };
  if (t === "2") return { type: "ping", data: p.slice(1) };
  if (t === "3") return { type: "pong", data: p.slice(1) };
  if (t === "4") return { type: "message", data: p.slice(1) };
  if (t === "5") return { type: "upgrade", data: "" };
  if (t === "6") return { type: "noop", data: "" };
  if (t === "1") return { type: "close", data: "" };
  return { type: "error", data: "parser error" };
}
function encodePayload(packets) {
  return packets.map((p) => {
    const t = { open: "0", close: "1", ping: "2", pong: "3", message: "4", upgrade: "5", noop: "6" }[p.type];
    return "" + p.data.length + ":" + t + p.data;
  }).join("");
}

// ---------- XXTEA encrypt — port PERSIS tools/probe_live_game_verify.py ----------
// (diterima server asli 2 sesi — jadi jawaban kita = jawaban yang dianggap sah)
function strToLongs(b) {
  const pad = (4 - (b.length % 4)) % 4;
  const buf = Buffer.concat([b, Buffer.alloc(pad)]);
  const out = [];
  for (let i = 0; i < buf.length; i += 4) out.push(buf.readUInt32LE(i));
  return out;
}
function xxteaEncrypt(data, key) {
  const M = 0xffffffff, DELTA = 2654435769;
  const n = Math.max(1, Math.floor(data.length / 4));
  let v = strToLongs(data);
  if (v.length <= 1) { v = [v[0] || 0, 0]; }
  let k = strToLongs(key.slice(0, 16));
  while (k.length < 4) k.push(0);
  const rounds = 6 + Math.floor(52 / n);
  let s = 0, z = v[v.length - 1];
  for (let r = 0; r < rounds; r++) {
    s = (s + DELTA) & M;
    const e = (s >>> 2) & 3;
    for (let p = 0; p < v.length; p++) {
      const y = v[(p + 1) % v.length];
      const m = (((z >>> 5) ^ ((y << 2) & M)) + ((y >>> 3) ^ ((z << 4) & M))) ^ ((s ^ y) + (k[(p & 3) ^ e] ^ z));
      z = v[p] = (v[p] + m) & M;
    }
  }
  const buf = Buffer.alloc(v.length * 4);
  v.forEach((x, i) => buf.writeUInt32LE(x >>> 0, i * 4));
  return buf;
}

// ---------- client EIO=3 (polling + WS probe + pause-gating + '5') ----------
class Eio3 {
  constructor(label) {
    this.label = label;
    this.sid = null;
    this.ready = false;
    this.upgrading = false;
    this.upgraded = false;
    this.polling = false;
    this.writable = true;
    this.writeBuffer = [];       // antre socket.io message (sendPacket saat upgrading)
    this.pollCompleteCbs = [];
    this.drainCbs = [];
    this.onPacket = null;        // dipasang pemilik (socket.io layer)
    this.onWsPacket = null;
    this.probeFailed = false;
    this.closed = false;
  }
  async open() {
    await this.pollGet(true);
  }
  uri(sid) {
    let u = "/socket.io/?EIO=3&transport=polling&t=" + tp();
    if (sid) u += "&sid=" + sid;
    return u;
  }
  async pollGet(isOpen) {
    this.polling = true;
    const res = await fetch(BASE + this.uri(this.sid), { signal: AbortSignal.timeout(20000) });
    const data = await res.text();
    this.polling = false;
    // onData — persis Polling.prototype.onData
    decodePayload(data, (pkt) => {
      if (pkt.type === "close") { this.close(); return false; }
      this.handlePacket(pkt);
    });
    // emit('pollComplete') — listener pause jalan SINKRON di sini
    const cbs = this.pollCompleteCbs; this.pollCompleteCbs = [];
    cbs.forEach((cb) => cb());
    if (!this.upgraded && this.ready && !this.closed && !this.probeFailed) this.pollGet(false);
  }
  handlePacket(pkt) {
    if (pkt.type === "open") {
      const hs = JSON.parse(pkt.data);
      this.sid = hs.sid;
      this.ready = true;
      this.startProbe();           // onHandshake → probe('websocket')
      this.onOpen && this.onOpen(hs);
    } else if (pkt.type === "error") {
      // PERSIS client 3.2.1: parser error → onError → onClose('transport error')
      log(`${this.label} !! packet error → onError → onClose (socket MATI — inilah cacat v30 lama)`);
      this.ready = false;
    } else if (pkt.type === "message") {
      // pkt.data = payload socket.io TANPA prefix engine "4" — pasang kembali
      this.onPacket && this.onPacket("4" + pkt.data);
    }
  }
  startProbe() {
    const ws = new WebSocket(WS_BASE + "/socket.io/?EIO=3&transport=websocket&sid=" + this.sid);
    this.probeWs = ws;
    ws.addEventListener("open", () => { ws.send("2probe"); });   // probe ping
    ws.addEventListener("message", (ev) => {
      const d = String(ev.data);
      // frame WS = paket engine.io PENUH ("40"/"42[..]"/"43..") — terus mentah
      if (d === "3probe") { this.probePong(); }
      else if (d === "3") { /* pong heartbeat */ }
      else { this.onWsPacket && this.onWsPacket(d); }
    });
    ws.addEventListener("close", () => { this.probeFailed = true; });
    ws.addEventListener("error", () => { this.probeFailed = true; });
  }
  probePong() {
    // persis: upgrading=true → emit('upgrading') → transport.pause(cb)
    this.upgrading = true;
    const self = this;
    const pause = () => {
      if (self.probeFailed) { log(`${self.label} !! pause cb: failed → return (zombie)`); return; }
      if (self.closed) return;
      self.upgraded = true;
      self.probeWs.send("5");                    // transport.send([{type:'upgrade'}])
      self.upgrading = false;
      // flush writeBuffer ke WS — persis flush() setelah upgrade
      const buf = self.writeBuffer; self.writeBuffer = [];
      buf.forEach((m) => self.probeWs.send("4" + m.data));
      self.onUpgraded && self.onUpgraded();
    };
    if (this.polling) { this.pollCompleteCbs.push(pause); }
    else if (!this.writable) { this.drainCbs.push(pause); }
    else pause();
  }
  // socket.io sendPacket → flush() (blokir saat upgrading — PERSIS client)
  sendRaw(type, data) {
    if (this.upgrading) { this.writeBuffer.push({ type, data }); return; }
    if (this.upgraded) { this.probeWs.send("4" + data); return; }
    // polling POST (flush() → transport.send)
    const payload = encodePayload([{ type, data }]);
    this.writable = false;
    fetch(BASE + this.uri(this.sid), { method: "POST", body: payload })
      .then(() => {
        this.writable = true;
        const c = this.drainCbs; this.drainCbs = []; c.forEach((f) => f());
      });
  }
  close() { this.closed = true; try { this.probeWs && this.probeWs.close(); } catch {} }
}

// ---------- socket.io layer tipis (emit dgn ack + on) ----------
class Sio {
  constructor(eio, label) {
    this.eio = eio; this.label = label;
    this.ackId = 0; this.acks = {}; this.handlers = {};
    // pkt = paket socket.io PENUH ("40"/"42[..]"/"43<id>[..]") dari kedua jalur
    eio.onPacket = (pkt) => this.onEngineMessage(pkt);
    eio.onWsPacket = (raw) => this.onEngineMessage(raw);
    eio.onUpgraded = () => { this.upgradedCb && this.upgradedCb(); };
  }
  onEngineMessage(data) {
    if (data === "40") { this.connected = true; this.connectCb && this.connectCb(); return; }
    if (data.startsWith("43")) {   // ACK
      let i = 2; while (i < data.length && /\d/.test(data[i])) i++;
      const id = data.slice(2, i);
      const args = JSON.parse(data.slice(i));
      const cb = this.acks[id]; delete this.acks[id];
      cb && cb(args[0]);
      return;
    }
    if (data.startsWith("42")) {   // EVENT dari server
      let i = 2; while (i < data.length && /\d/.test(data[i])) i++;
      const arr = JSON.parse(data.slice(i));
      this.handlers[arr[0]] && this.handlers[arr[0]](arr[1]);
    }
  }
  connect(cb) { this.connectCb = cb; }
  on(ev, fn) { this.handlers[ev] = fn; }
  emit(ev, arg, ackCb) {
    const id = this.ackId++;
    if (ackCb) this.acks[id] = ackCb;
    // socket.io EVENT = "2" + <ackId> + JSON args
    const payload = "2" + (ackCb ? "" + id : "") + JSON.stringify([ev, arg]);
    this.eio.sendRaw("message", payload);
  }
}

// ---------- ALUR UJI — meniru device ----------
const results = [];
const check = (name, ok, detail = "") => {
  results.push([name, ok]);
  log(ok ? "PASS" : "FAIL", name, detail);
};

async function main() {
  // ===== SESI 1 — LOGIN (seperti device: emit GetServerList saat connect) =====
  const e1 = new Eio3("login1");
  const s1 = new Sio(e1, "login");
  let serverListAck = null, saveHistoryAck = null, upgrade1At = 0;
  s1.connect(() => {
    log("login1 socket.io connect (40 diterima) → emit GetServerList (jalur device: POST)");
    s1.emit("handler.process", { type: "User", action: "GetServerList", userId: "1796107722884", subChannel: "", channel: "quick" }, (a) => {
      serverListAck = a;
      log("login1 ACK GetServerList:", JSON.stringify(a).slice(0, 100));
      s1.emit("handler.process", { type: "User", action: "SaveHistory", accountToken: "1796107722884", channelCode: "quick", serverId: "1", securityCode: "556668b0545cb1d3e10ea475048011cb", subChannel: "", version: "1.0" }, (b) => {
        saveHistoryAck = b;
        log("login1 ACK SaveHistory:", JSON.stringify(b).slice(0, 100));
        s1.emit("handler.process", { type: "User", action: "LoginAnnounce" });  // no ack
      });
    });
  });
  e1.onUpgraded = () => { upgrade1At = Date.now(); log("login1 '5' terkirim — upgrade selesai"); };
  await e1.open();
  await new Promise((r) => setTimeout(r, 4000));

  check("login1: ACK GetServerList diterima", !!serverListAck && String(serverListAck.ret) === "0");
  check("login1: ACK SaveHistory diterima", !!saveHistoryAck && String(saveHistoryAck.ret) === "0");
  check("login1: upgrade '5' SELESAI (dulu macet/mati)", upgrade1At > 0,
    upgrade1At ? ("t+" + ((upgrade1At - t0) / 1000).toFixed(2) + " s") : "TIDAK PERNAH");

  // ===== SESI 2 — GAME (serverItem.url→5052): verify handshake XXTEA =====
  const e2 = new Eio3("game2");
  const s2 = new Sio(e2, "game");
  let challenge = null, verifyAck = null, upgrade2At = 0;
  let upgrade2Wait;
  const upgrade2Promise = new Promise((res) => { upgrade2Wait = res; });
  s2.upgradedCb = upgrade2Wait;
  e2.onUpgraded = () => { upgrade2At = Date.now(); log("game2 '5' terkirim — upgrade selesai"); upgrade2Wait(); };
  s2.on("verify", (uuid) => {
    challenge = uuid;
    log("game2 CHALLENGE verify diterima:", uuid);
    // jawab PERSIS client: TEA.encrypt(uuid,"verification") → base64
    const enc = xxteaEncrypt(Buffer.from(uuid, "utf8"), Buffer.from("verification", "utf8")).toString("base64");
    log("game2 kirim jawaban verify (b64 XXTEA):", enc.slice(0, 44) + "…");
    s2.emit("verify", enc, (r) => { verifyAck = r; log("game2 verify ACK:", JSON.stringify(r)); });
  });
  await e2.open();
  await new Promise((r) => setTimeout(r, 3000));

  check("game2: upgrade '5' SELESAI", upgrade2At > 0,
    upgrade2At ? ("t+" + ((upgrade2At - t0) / 1000).toFixed(2) + " s") : "TIDAK PERNAH");
  check("game2: challenge verify 42[\"verify\",<uuid>] DITERIMA", !!challenge && /\w{8}(-\w{4}){3}-\w{12}/.test(challenge));
  check("game2: ACK verify ret 0 (XXTEA JS diterima XXTEA Java)", !!verifyAck && String(verifyAck.ret) === "0",
    verifyAck ? JSON.stringify(verifyAck) : "tidak ada");

  // ===== SESI 2 — enterGame (envelope dataFile DI-RESOLVE — mesin file-ACK v32) =====
  let enterGameAck = null;
  s2.emit("handler.process", { type: "user", action: "enterGame", loginToken: "", userId: "1796107722884", serverId: 1, version: "1.0", language: "in", gameVersion: "202109150935" }, (r) => { enterGameAck = r; });
  await new Promise((r) => setTimeout(r, 1200));
  let enterData = null;
  try { enterData = JSON.parse(enterGameAck.data); } catch {}
  check("game2: enterGame ACK diterima (bukan DIAM lagi)", !!enterGameAck,
    enterGameAck ? JSON.stringify(enterGameAck).slice(0, 90) : "tidak ada");
  check("game2: envelope ret = number 0 PERSIS (0===e.ret)",
    !!enterGameAck && enterGameAck.ret === 0 && typeof enterGameAck.ret === "number",
    enterGameAck ? JSON.stringify({ ret: enterGameAck.ret, t: typeof enterGameAck.ret }) : "-");
  check("game2: data = stringi userState (9 kunci wajib ada)",
    !!enterData && enterData.user && enterData.hangup && enterData.summon
      && enterData.totalProps && typeof enterData.currency === "number"
      && Array.isArray(enterData.superSkill) && enterData.heros
      && enterData.scheduleInfo && enterData.curMainTask,
    enterData ? Object.keys(enterData).join(",") : "-");
  check("game2: serverTime segar number + server0Time 0 di ENVELOPE (fakta #3)",
    !!enterGameAck && typeof enterGameAck.serverTime === "number"
      && enterGameAck.serverTime > 1e12 && enterGameAck.server0Time === 0,
    enterGameAck ? ("serverTime=" + enterGameAck.serverTime) : "-");
  check("game2: dataFile TIDAK bocor ke client (sudah jadi data)",
    !!enterGameAck && !("dataFile" in enterGameAck), "");

  // ===== SESI 2 — registChat (wrap generik: isi file tanpa ret → ret 0) =====
  let registChatAck = null;
  s2.emit("handler.process", { type: "user", action: "registChat", userId: "1796107722884", version: "1.0" }, (r) => { registChatAck = r; });
  await new Promise((r) => setTimeout(r, 1200));
  // kamus §5 (Bagian 37): ACK _success:true → chaturl di-set → clearInterval
  // + clientStartChat — seed registChat.json kini _success:true + chaturl 5053
  check("game2: registChat ACK ret 0 + data {\"_success\":true,\"_chatServerUrl\":\"http://127.0.0.1:5053\"} (kamus §5 — pemicu clientStartChat)",
    !!registChatAck && registChatAck.ret === 0
      && registChatAck.data.indexOf('"_success":true') >= 0
      && registChatAck.data.indexOf('127.0.0.1:5053') >= 0,
    registChatAck ? JSON.stringify(registChatAck).slice(0, 90) : "tidak ada");

  // ===== SESI 2 — rute DUNGEON (type teamDungeonTeam → folder dungeon-server) =====
  const dungFile = ROOT + "/dungeon-server/teamDungeonTeam/queryUserTeam.json";
  writeFileSync(dungFile, '{"ok":1,"teamId":7}');
  let dungAck = null;
  s2.emit("handler.process", { type: "teamDungeonTeam", action: "queryUserTeam", userId: "1796107722884" }, (r) => { dungAck = r; });
  await new Promise((r) => setTimeout(r, 1200));
  check("game2: rute dungeon type=teamDungeonTeam → file dibaca ulang",
    !!dungAck && dungAck.ret === 0 && dungAck.data === '{"ok":1,"teamId":7}'
      && dungAck.serverTime > 1e12,
    dungAck ? JSON.stringify(dungAck).slice(0, 90) : "tidak ada");
  rmSync(dungFile);   // balik seed {} (DIAM) — boot berikutnya reseed

  // ===== SESI 2 — action di luar inventaris = NO ACK (fakta #5: toast id10, bukan crash) =====
  let unknownAck = null;
  s2.emit("handler.process", { type: "user", action: "contohTanpaFile", userId: "x" }, (r) => { unknownAck = r; });
  await new Promise((r) => setTimeout(r, 1200));
  check("game2: action tanpa file = NO ACK (client toast id10 setelah 10 dtk — TANPA crash)",
    unknownAck === null, unknownAck ? JSON.stringify(unknownAck).slice(0, 60) : "diam ✓");

  // ===== SESI 2 — chat type=rute chat-server (seed {} = DIAM) =====
  let chatAck = null;
  s2.emit("handler.process", { type: "chat", action: "login", userId: "1796107722884", serverId: 1, version: "1.0" }, (r) => { chatAck = r; });
  await new Promise((r) => setTimeout(r, 1200));
  check("game2: chat/login.json seed {} = DIAM (aturan file kosong)",
    chatAck === null, chatAck ? JSON.stringify(chatAck).slice(0, 60) : "diam ✓");

  // ===== POLL IDLE via jalur release — noop 6, BUKAN 0 B (parser error) =====
  // sesi terpisah: open manual + poll dgn sid + WS probe → release → noop cepat
  const rOpen = await fetch(BASE + "/socket.io/?EIO=3&transport=polling&t=" + tp());
  const openTxt = await rOpen.text();
  let sid3 = null;
  decodePayload(openTxt, (p) => { if (p.type === "open") sid3 = JSON.parse(p.data).sid; });
  const ws3 = new WebSocket(WS_BASE + "/socket.io/?EIO=3&transport=websocket&sid=" + sid3);
  await new Promise((res) => ws3.addEventListener("open", res));
  ws3.send("2probe");
  const tPoll0 = Date.now();
  const rPoll = await fetch(BASE + "/socket.io/?EIO=3&transport=polling&t=" + tp() + "&sid=" + sid3,
    { signal: AbortSignal.timeout(12000) });
  const pollTxt = await rPoll.text();
  const pollMs = Date.now() - tPoll0;
  log("idle3 poll (wsOpen+probe) balik:", JSON.stringify(pollTxt), pollMs + " ms");
  check("idle3 poll = noop 1:6 CEKAT (release jalur upgrade — bukan 0 B / tidak 10 dtk)",
    pollTxt === "1:6" && pollMs < 5000, pollTxt + " · " + pollMs + " ms");
  ws3.close();

  e1.close(); e2.close();
  const fails = results.filter((r) => !r[1]).length;
  log(`===== SELESAI: ${results.length - fails}/${results.length} PASS${fails ? " — " + fails + " FAIL" : ""} =====`);
  process.exit(fails ? 1 : 0);
}
main().catch((e) => { console.error("HARNESS ERROR", e); process.exit(2); });
