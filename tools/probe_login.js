/**
 * Probe login server live DragonBall H5 (login.popoh5.com:610)
 * Replikasi perilaku klien asli (dari main.min):
 *  - loginClient: TSSocketClient("login-server", false) => TANPA handshake verify
 *  - alur akun lokal bawaan game: password & fromChannel = "game_origin"
 *  - RPC: emit("handler.process", {type, action, ...}, ackCallback)
 *  - respons: {ret, data(string JSON), compress(bool -> LZString.decompressFromUTF16)}
 * Hanya: 1x loginGame -> 1x GetServerList -> disconnect. Lalu dump JSON ke file.
 */
const io = require("socket.io-client");
const fs = require("fs");
const LZString = require("lz-string");

const URL = process.env.PROBE_URL || "https://login.popoh5.com:610";
const TEST_USER = process.env.PROBE_USER || "dbmod_probe_test01";
const OUT = process.env.PROBE_OUT || "/home/z/my-project/work/probe/probe_result.json";

function decodeResp(resp) {
  // bentuk umum respons handler.process
  const out = { ...resp };
  try {
    if (resp && typeof resp.data === "string") {
      if (resp.compress) {
        out.data_decompressed = LZString.decompressFromUTF16(resp.data);
      } else {
        out.data_decompressed = resp.data;
      }
      try { out.data_parsed = JSON.parse(out.data_decompressed); } catch (e) { /* bukan JSON */ }
    }
  } catch (e) { console.log("decode err", e.message); }
  return out;
}

const result = { url: URL, user: TEST_USER, ts: new Date().toISOString(), events: [] };

function log(ev, obj) {
  console.log("=== " + ev + " ===");
  console.log(JSON.stringify(obj, null, 1).slice(0, 4000));
  result.events.push({ ev, obj });
}

const socket = io.connect(URL, {
  reconnection: false,
  transports: ["websocket", "polling"],
});

let loginOk = false;
let userId = null, channelCode = null;

const t = setTimeout(() => {
  log("timeout", { note: "tidak ada respons dalam 30 detik" });
  fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
  process.exit(1);
}, 30000);

socket.on("connect", () => {
  log("connect", { id: socket.id, note: "login server hidup, tanpa verify" });

  const loginReq = {
    type: "User", action: "loginGame",
    userId: TEST_USER, password: "game_origin", fromChannel: "game_origin",
    channelName: "", headImageUrl: "", nickName: "",
    subChannel: "", version: "1.0",
  };
  socket.emit("handler.process", loginReq, (resp) => {
    const dec = decodeResp(resp);
    log("loginGame", dec);
    const info = dec.data_parsed || {};
    userId = info.userId; channelCode = info.channelCode;
    loginOk = (resp && resp.ret === 0);

    const listReq = {
      type: "User", action: "GetServerList",
      userId: userId || TEST_USER, subChannel: "", channel: channelCode || "game_origin",
    };
    socket.emit("handler.process", listReq, (resp2) => {
      const dec2 = decodeResp(resp2);
      log("GetServerList", dec2);
      // satu informasi publik tambahan yang juga diminta klien saat login: pengumuman
      socket.emit("handler.process", { type: "User", action: "LoginAnnounce", userId: userId || TEST_USER, subChannel: "", channel: channelCode || "game_origin" }, (resp3) => {
        log("LoginAnnounce", decodeResp(resp3));
        clearTimeout(t);
        fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
        console.log("\nHASIL TERSIMPAN ->", OUT);
        socket.disconnect();
        process.exit(0);
      });
    });
  });
});

socket.on("connect_error", (e) => { log("connect_error", { message: e.message }); });
socket.on("error", (e) => { log("error", { message: e && e.message } ); });
socket.on("disconnect", (r) => { log("disconnect", { reason: r }); });
socket.on("Notify", (n) => { log("Notify-push", decodeResp(n)); });
