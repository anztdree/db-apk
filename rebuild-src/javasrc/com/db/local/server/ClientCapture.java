package com.db.local.server;

/**
 * CAPTURE CLIENT (Bagian 72) — evolusi Bagian 74: capture v2 DARI SEGALA SISI.
 *
 * Arahan owner (kata-kata persis, 26 Nov 2026):
 *   "sudah di bilang di game itu sedang loading !! artinya ada log yg jelas
 *    gk tertangkap malah log anda itu isinya apa babi ."
 *   "Sudah di bilang log natural masih aja ngeyel !!! kalau loading ya dia
 *    itu loading apa ! lihat log eruda sebagai contoh goblok !!"
 * Arahan owner (27 Nov 2026): lanjutkan log debug port 4000 — JANGAN bikin
 * sistem baru (pola rebuild tetap: javac → D8 → patch marker → raw-copy).
 *
 * YANG BARU di capture v2 (prinsip eruda — tiru CARA KERJA, bukan menjiplak;
 * lebih jauh dari eruda karena hasilnya mengalir ke log global server):
 *  1. CONSOLE LENGKAP (eruda-level): log info warn error debug + DIR, TRACE
 *     (dengan stack), TABLE (JSON), CLEAR, COUNT (hitungan per label),
 *     TIME/TIMEEND (durasi per label), GROUP/GROUPEND (kedalaman).
 *  2. STACK PENUH utk window.onerror (ev.error.stack — dulu hanya message
 *     + filename) dan unhandledrejection (reason.stack).
 *  3. RESOURCE TIMING (perbedaan terbesar vs v72): file js/media yang
 *     dilayani shell EgretNative dari penyimpanan lokal TIDAK PERNAH lewat
 *     listener HTTP — tapi timeline performance WebView TETAP MERECAMNYA.
 *     Sweep performance.getEntriesByType('resource') mengirim SATU baris
 *     per file BARU (nama + initiatorType + durasi + ukuran) — bukti
 *     "loading apa" per file, yang dulu buta total.
 *  4. LONGTASK (PerformanceObserver, bila WebView mendukung): UI macet
 *     >50 ms tercatat sebagai peringatan berdurasi.
 *  5. NAVIGATION TIMING + LIFECYCLE: domInteractive/DCL/load dalam SATU
 *     baris fakta; DOMContentLoaded, visibilitychange tercatat.
 *  6. HEARTBEAT FPS tiap 5 dtk (hanya saat halaman terlihat — request-
 *     AnimationFrame berhenti di background): bukti halaman HIDUP atau
 *     MACET saat loading, tanpa karangan.
 *  7. XHR/FETCH + BODY: request body (string, ≤300 char) dan preview
 *     response (≤300 char) ikut terkirim — dulu hanya status + durasi.
 *  8. RESILIEN (dulu BERHENTI TOTAL setelah 8 POST gagal — log hilang
 *     senyap): JANGAN PERNAH berhenti; backoff 500ms→5 dtk, buffer
 *     PRIORITAS (yang dibuang duluan = DEBUG/INFO terlama; ERROR
 *     dipertahankan selagi mungkin), sendBeacon saat halaman ditutup,
 *     flush ulang saat kembali online/visible.
 *  9. SESI: sid per halaman (sessionStorage — reload sama device = sid
 *     sama), meta device (UA/layar/memori/koneksi/egret) dikirim SEKALI
 *     pada batch sukses pertama → server menulis SATU baris CLIENT meta.
 *  10. CAPTURE v6 — LUBANG DISPATCH ACK DITUTUP (Bagian 93). Fakta device
 *     v33..v37: ACK enterGame ret 0 (687 B) sampai ke game, lalu rantai
 *     client gugur SENYAP — 0 event, 0 penjelas. Akar lubangnya: dispatch
 *     ACK `43<id>` di socket.io-client 2.1.2 lewat Socket.onack — bila
 *     callback tidak terdaftar di socket.acks (id tidak cocok / socket
 *     ganti instans), socket.io DIAM TOTAL: tidak throw, tidak log, tidak
 *     ada satu baris pun. Dulu io trap hanya membungkus Manager.onpacket +
 *     Socket.onevent (exception saja) — lubang itu tidak tertutup. Kini 3
 *     trap baru (semua rethrow apa adanya — perilaku game tidak berubah):
 *     Socket.onack        → "← onack 43<id> — callback terdaftar · dijalankan"
 *                           / "— CALLBACK TIDAK TERDAFTAR (ids aktif: …)
 *                           — server jawab, callback client tidak pernah jalan"
 *     Socket.onconnect    → "← socket connect <uri> · transport <nama>"
 *     Socket.ondisconnect → "← socket disconnect <uri> — <reason>
 *                           (auto-reconnect ≤10 — kontrak connectWithSocket)"
 *     Rantai ACK kini TERLIHAT per mata rantai: server 42<id> → ACK 43<id>
 *     → onack 43<id> → callback TSSocketClient → 💥 bila throw.
 *
 * TETAP (semua arahan lama): ES5 murni, NOL console sendiri, NOL throw
 * keluar, semua hook try/catch + wrap lewatkan apa adanya; file bs/ di
 * APK/assets byte-identik (injeksi serve-time di memori saja); transport
 * POST /log/client origin sama; /socket.io/* tidak dicapture client
 * (sudah utuh di sisi server — jangan dobel); anti-loop EP.
 *
 * YANG BARU di capture v3 (Bagian 75 — AKAR DUMP DEVICE 27 Nov 2026):
 * dump device v26 membuktikan log MANDIK tepat saat game loading: 13 script
 * manifest tercatat, lalu HILANG — padahal clientversion.json (yang HANYA
 * dipanggil main.min.js 4,9 MB) sampai ke server 3 dtk kemudian. Artinya
 * main.min.js jalan, TAPI event capture (load default.thm/main.min, xhr
 * clientversion) TERJEBAK di buffer dan tak pernah terkirim — karena flush
 * memakai setTimeout di MAIN THREAD, dan main thread BEKU mengeksekusi
 * 4,9 MB JS di device lemah. Eruda juga beku persis sama — inilah celah
 * untuk lebih canggih:
 *  1. WEB WORKER WATCHDOG (thread terpisah — jalan SAAT main thread beku):
 *     buffer event + flush 500 ms pindah ke worker; main thread cuma
 *     postMessage (kirim tetap jalan sekalipun game macet sesudahnya).
 *     Beat 1 dtk dari main thread; kalau beat berhenti >4 dtk worker
 *     melapor sendiri tiap 5 dtk: "watchdog main thread tidak merespons
 *     ~Ns — kejadian terakhir: <type>" — KEKOSONGAN jadi TERLIHAT dan
 *     BERLABEL, bukan lagi "log ngeyel cuma itu doang". Pulih = baris
 *     "watchdog main thread pulih setelah beku ~Ns".
 *  2. SCRIPT-START (MutationObserver): pemuatan script/media dicatat saat
 *     ELEMEN DIBUAT+src — bukan hanya saat load/error. Loader asli
 *     (loadSingleScript) tidak punya onerror: kalau script gagal, loader
 *     HANG SENYAP — kini langkah loader berikutnya TETAP TERLIHAT
 *     ("script mulai: js/default.thm_….js" tanpa baris load = bukti hang).
 *  3. EXTERNALINTERFACE HOOK (egret.addCallback/call): saksi jembatan
 *     native — index-native.html memanggil ExternalInterface.call
 *     "startGame" SETELAH 15 script selesai, dan egret.runEgret HANYA
 *     jalan SETELAH native menjawab. Baris "ExternalInterface call
 *     startGame" tanpa kelanjutan = game menunggu jawaban native —
 *     titik tunggu yang dulu tidak ketahuan sama sekali.
 *  Worker mati/tak didukung = fallback PENUH ke jalur v2 (tick 500 ms) —
 *  TIDAK ADA yang hilang dari v26. Format batch tetap v2 — server nolubah.
 */
public final class ClientCapture {

    private ClientCapture() {}

    /** sisipkan capture script sebelum </head> pertama (case-insensitive).
     *  Kembalikan array ASLI bila anchor tidak ada — halaman disajikan
     *  tanpa injeksi (jujur), tanpa pernah melempar.
     *
     *  v4 — LOG_CLEAN OFF: index-native.html produksi menulis
     *  `window["Log_Clean"] = true` — flag itu MEMATIKAN logger game sendiri
     *  (Logger.showInfoLog / serverDebugLog di main.min_777039fc.js: begitu
     *  Log_Clean truthy, SEMUA panggilan dibiarkan kosong — "server
     *  disconnect reason", "socket error", "重连", "跳转" tidak pernah sampai
     *  console, itulah kenapa log hanya berisi frame wire). Flag ini
     *  dibalik SAAT PENYAJIAN (bukan mengubah file APK) — kata game apa
     *  adanya kini mengalir ke console → capture → timeline. Anchor tidak
     *  ada = biarkan apa adanya (jujur). */
    public static byte[] inject(byte[] html) {
        try {
            if (html == null || html.length == 0) return html;
            String s = new String(html, java.nio.charset.StandardCharsets.UTF_8);
            boolean logCleanOff = false;
            if (s.contains("Log_Clean\"] = true")) {
                s = s.replace("Log_Clean\"] = true", "Log_Clean\"] = false");
                logCleanOff = true;
            }
            int idx = s.toLowerCase().indexOf("</head>");
            if (idx < 0) return html;
            StringBuilder sb = new StringBuilder(s.length() + SCRIPT.length() + 64);
            sb.append(s, 0, idx);
            sb.append(SCRIPT);
            sb.append(s, idx, s.length());
            byte[] out = sb.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8);
            if (logCleanOff) {
                LoggerCore.Entry le = new LoggerCore.Entry();
                le.port = LoggerCore.PORT_CONFIG;   // v37: origin halaman = CONFIG-SERVER 5050
                le.kind = "HTML";
                le.method = "GET";
                le.path = "index-native.html";
                le.status = 200;
                le.bagian = LoggerCore.B_SISTEM;
                le.icon = "\uD83D\uDC1E";   // 🐞
                le.msg = "Log_Clean=false \u2014 logger game diaktifkan "
                        + "(Logger.showInfoLog/serverDebugLog \u2192 console \u2192 capture)";
                le.error = "Log_Clean\"] = false";
                LoggerCore.log(le);
            }
            return out;
        } catch (Throwable t) {
            // error YA ERROR — injeksi gagal TIDAK BOLEH senyap (halaman tetap
            // disajikan, tapi log harus bilang capture tidak pasang + kenapa)
            LoggerCore.internalError(
                    "ClientCapture.inject — halaman disajikan TANPA capture", t);
            return html;   // jangan pernah menggagalkan penyajian halaman
        }
    }

    /** Capture script v2 — ES5 murni (WebView device tua), NOL console
     *  sendiri, NOL throw keluar, tick tunggal 500 ms dgn backoff + sweep
     *  resource, POST /log/client (origin sama). Format batch v2:
     *  {v:2, sid, meta?, events:[{ts,type,level?,text,dur?,stack?,body?,resp?}]} */
    public static final String SCRIPT =
        "<script>(function(){\n" +
        "if(window.__dbClientCapture)return;window.__dbClientCapture=true;\n" +
        "var EP='/log/client';var buf=[];var fails=0;var inflight=false;var delay=500;\n" +
        "var MAXBUF=400;var MAXTEXT=1200;var sid;var metaSent=false;\n" +
        "try{sid=sessionStorage.getItem('__dbSid');\n" +
        " if(!sid){sid='s-'+(new Date).getTime().toString(36)+'-'+Math.random().toString(36).substring(2,8);\n" +
        "  sessionStorage.setItem('__dbSid',sid);}}catch(e){sid='s-anon-'+(new Date).getTime().toString(36)}\n" +
        "/* ---- v3 WORKER WATCHDOG: buffer+flush pindah ke thread terpisah.\n" +
        "   Main thread beku (eksekusi JS besar / sync panjang) TIDAK lagi\n" +
        "   menggagalkan pengiriman log; beat 1 dtk yang berhenti = sinyal\n" +
        "   beku, dilaporkan worker sendiri (thread worker tetap hidup). ---- */\n" +
        "var WORKER=null;var WORKER_READY=false;var WORKER_TAKEOVER=false;\n" +
        "var lastEvt=(new Date).getTime();var lastBeatMs=0;var waitN=0;\n" +
        "window.__dbWorkerReady=false;\n" +
        "function workerMain(){var sid='',ep='/log/client',meta=null,metaSent=false;\n" +
        " var buf=[],fails=0,delay=500,inflight=false,nextFlush=0;var MAXBUF=400;\n" +
        " var zero=0,takeover=false;\n" +
        " var lastBeat=0,beats=0,frozen=false,frozeAt=0,warnT0=0,lastType='',started=(new Date).getTime();\n" +
        " function now(){return (new Date).getTime()}\n" +
        " function drop(){if(buf.length>MAXBUF){var d=-1;\n" +
        "  for(var i=0;i<buf.length;i++){if(buf[i].level!=='ERROR'){d=i;break}}\n" +
        "  buf.splice(d>=0?d:0,1)}}\n" +
        " function push(type,level,text,dur){try{\n" +
        "  var e={ts:now(),type:type,text:String(text).substring(0,1200)};\n" +
        "  if(level)e.level=level;\n" +
        "  if(typeof dur==='number'&&isFinite(dur))e.dur=Math.round(dur);\n" +
        "  buf.push(e);drop();}catch(e2){}}\n" +
        " function flush(){\n" +
        "  if(inflight||!buf.length||takeover)return;\n" +
        "  var payload;var withMeta=(!metaSent&&meta)?true:false;\n" +
        "  try{payload={v:2,sid:sid,events:buf};\n" +
        "   if(withMeta)payload.meta=meta;\n" +
        "   payload=JSON.stringify(payload);}catch(e){return;}\n" +
        "  var sent=buf;buf=[];inflight=true;\n" +
        "  try{var x=new XMLHttpRequest();\n" +
        "   x.open('POST',ep,true);\n" +
        "   x.setRequestHeader('Content-Type','application/json');\n" +
        "   x.timeout=8000;\n" +
        "   x.onload=function(){inflight=false;\n" +
        "    if(x.status===0||x.status>=400){fails++;delay=Math.min(delay*2,5000);\n" +
        "     if(x.status===0){zero++;\n" +
        "      if(zero>=2&&!takeover){takeover=true;\n" +
        "       try{postMessage({r:'takeover',events:sent.concat(buf)});}catch(e6){}buf=[];}\n" +
        "      else{buf=sent.concat(buf);drop();}}\n" +
        "     else{buf=sent.concat(buf);drop();}}\n" +
        "    else{zero=0;fails=0;delay=500;if(withMeta)metaSent=true;}};\n" +
        "   x.onerror=function(){inflight=false;fails++;delay=Math.min(delay*2,5000);\n" +
        "    buf=sent.concat(buf);drop();};\n" +
        "   x.ontimeout=function(){inflight=false;fails++;delay=Math.min(delay*2,5000);\n" +
        "    buf=sent.concat(buf);drop();};\n" +
        "   x.onloadend=function(){if(!inflight)return;inflight=false;\n" +
        "    fails++;delay=Math.min(delay*2,5000);\n" +
        "    buf=sent.concat(buf);drop();};\n" +
        "   x.send(payload);}catch(e){inflight=false;fails++;delay=Math.min(delay*2,5000);\n" +
        "    buf=sent.concat(buf);drop();}}\n" +
        " self.onmessage=function(ev){var d=ev.data||{};\n" +
        "  try{\n" +
        "   if(d.m==='cfg'){sid=d.sid||'';ep=d.ep||ep;postMessage({r:'ready'});}\n" +
        "   else if(d.m==='meta'){meta=d.meta;}\n" +
        "   else if(d.m==='ev'){if(d.e){buf.push(d.e);lastType=String(d.e.type||'');drop();}}\n" +
        "   else if(d.m==='nometa'){metaSent=true;}\n" +
        "   else if(d.m==='beat'){beats++;var t=now();\n" +
        "    if(frozen){frozen=false;\n" +
        "     push('watchdog',null,'watchdog main thread pulih setelah beku ~'+Math.round((t-frozeAt)/1000)+' dtk');}\n" +
        "    lastBeat=t;}\n" +
        "   else if(d.m==='f'){flush();}\n" +
        "  }catch(e){}};\n" +
        " setInterval(function(){try{\n" +
        "  var t=now();\n" +
        "  var gap=(beats>0)?(t-lastBeat):(t-started);\n" +
        "  var over=(beats>0)?4000:10000;\n" +
        "  if(gap>over){\n" +
        "   if(!frozen){frozen=true;frozeAt=(beats>0)?lastBeat:started;warnT0=0;}\n" +
        "   if(t-warnT0>=5000){warnT0=t;\n" +
        "    push('watchdog','WARN',(beats>0?\n" +
        "     'watchdog main thread tidak merespons ~'+Math.round(gap/1000)+' dtk — beat 1 dtk berhenti — kejadian terakhir: ':\n" +
        "     'watchdog main thread belum pernah merespons ~'+Math.round(gap/1000)+' dtk sejak halaman mulai — kejadian terakhir: ')\n" +
        "     +(lastType||'(belum ada)'));}}\n" +
        "  if(t>=nextFlush){flush();nextFlush=t+delay;}\n" +
        " }catch(e){}},500);\n" +
        "}\n" +
        "function initWorker(){try{\n" +
        " if(typeof Worker==='undefined'||typeof URL==='undefined'||!URL.createObjectURL||typeof Blob==='undefined')return;\n" +
        " WORKER=new Worker(URL.createObjectURL(new Blob(['('+workerMain.toString()+')()'],{type:'application/javascript'})));\n" +
        " WORKER.onmessage=function(ev){try{\n" +
        "  if(ev.data&&ev.data.r==='ready'){WORKER_READY=true;window.__dbWorkerReady=true;\n" +
        "   try{WORKER.postMessage({m:'meta',meta:buildMeta()});}catch(e2){}}\n" +
        "  else if(ev.data&&ev.data.r==='takeover'){\n" +
        "   WORKER_TAKEOVER=true;window.__dbWorkerTakeover=true;\n" +
        "   try{if(ev.data.events&&ev.data.events.length){\n" +
        "    buf=buf.concat(ev.data.events);\n" +
        "    if(buf.length>MAXBUF)buf.splice(0,buf.length-MAXBUF);}}catch(e5){}\n" +
        "   flush();}}catch(e){}};\n" +
        " WORKER.onerror=function(){try{WORKER_READY=false;}catch(e){}};\n" +
        " try{WORKER.postMessage({m:'cfg',sid:sid,ep:location.origin+EP});}catch(e3){}\n" +
        " window.__dbWorker=true;\n" +
        "}catch(e){WORKER=null;}}\n" +
        "initWorker();\n" +
        "setInterval(function(){try{if(WORKER&&WORKER_READY)WORKER.postMessage({m:'beat',n:buf.length});}catch(e){}},1000);\n" +
        "/* ---- ANTI-SENYAP 3 LAPIS (kontrol owner: loading TIDAK BOLEH diam):\n" +
        "   lapis 1: 💤 denyut tiap 1 dtk; lapis 2: ⏳ naik 5 s lalu tiap 10 s;\n" +
        "   lapis 3: pipa mati = 🛑 dari server (ClientLogHandler N2). Teks =\n" +
        "   PERSIS Logger.showInfoLog di main.min_777039fc.js. ---- */\n" +
        "setInterval(function(){try{\n" +
        " var now=(new Date).getTime();var gap=now-lastEvt;\n" +
        " if(gap>=5000){\n" +
        "  if(gap>=10000){if(now-lastBeatMs>=10000){cap('wait','WARN','\u7f51\u7edc\u5df2\u8fde\u63a5\uff0c\u7b49\u5f85\u9a8c\u8bc1 · '+Math.round(gap/1000)+' s');lastBeatMs=now;}}\n" +
        "  else{if(waitN<5){cap('wait','WARN','\u7f51\u7edc\u5df2\u8fde\u63a5\uff0c\u7b49\u5f85\u9a8c\u8bc1 · 5 s');waitN=5;lastBeatMs=now;}}\n" +
        " }\n" +
        " else if(now-lastBeatMs>=1000){cap('beat',null,'\u7f51\u7edc\u5df2\u8fde\u63a5\uff0c\u7b49\u5f85\u9a8c\u8bc1');lastBeatMs=now;}\n" +
        "}catch(e){}},1000);\n" +
        "function cap(type,level,text,dur,stack,body,resp){try{\n" +
        " if(type!=='beat'&&type!=='wait'){lastEvt=(new Date).getTime();waitN=0;}\n" +
        " if(WORKER&&WORKER_READY&&!WORKER_TAKEOVER){var ev={ts:(new Date).getTime(),type:type,\n" +
        "  text:String(text).substring(0,MAXTEXT)};\n" +
        "  if(level)ev.level=level;\n" +
        "  if(typeof dur==='number'&&isFinite(dur))ev.dur=Math.round(dur);\n" +
        "  if(stack)ev.stack=String(stack).substring(0,1000);\n" +
        "  if(body)ev.body=String(body).substring(0,300);\n" +
        "  if(resp)ev.resp=String(resp).substring(0,300);\n" +
        "  WORKER.postMessage({m:'ev',e:ev});return;}\n" +
        " if(buf.length>=MAXBUF){var drop=-1;\n" +
        "  for(var i=0;i<buf.length;i++){var lv=buf[i].level;\n" +
        "   if(lv!=='ERROR'){drop=i;break;}}\n" +
        "  buf.splice(drop>=0?drop:0,1);}\n" +
        " var e={ts:(new Date).getTime(),type:type,\n" +
        "  text:String(text).substring(0,MAXTEXT)};\n" +
        " if(level)e.level=level;\n" +
        " if(typeof dur==='number'&&isFinite(dur))e.dur=Math.round(dur);\n" +
        " if(stack)e.stack=String(stack).substring(0,1000);\n" +
        " if(body)e.body=String(body).substring(0,300);\n" +
        " if(resp)e.resp=String(resp).substring(0,300);\n" +
        " buf.push(e);}catch(e2){}}\n" +
        "function txt(s){try{\n" +
        " if(s===null)return 'null';if(s===undefined)return 'undefined';\n" +
        " var t=typeof s;\n" +
        " if(t==='string')return s;\n" +
        " if(t==='number'||t==='boolean')return ''+s;\n" +
        " if(s instanceof Error){var st=String(s.stack||'');\n" +
        "  return (s.name||'Error')+': '+(s.message||'')+(st?' | '+st.split('\\n')[1]:'');}\n" +
        " if(t==='function')return '[fn '+(s.name||'anon')+']';\n" +
        " if(t==='object'){var j=JSON.stringify(s);\n" +
        "  return (j===undefined)?'[object]':j.substring(0,800);}\n" +
        " return String(s);}catch(e){return '[?]'}}\n" +
        "function stk(){try{var e=new Error();var l=String(e.stack||'').split('\\n');\n" +
        " return l.slice(2,6).join(' <- ');}catch(e){return ''}}\n" +
        "/* ---- console LENGKAP v5 (eruda-level, ANTI-SENYAP) — pelajaran device\n" +
        "   terdahulu: wrap lama menimpa console[m] dan BISA GAGAL SENYAP di shell\n" +
        "   EgretNative (console host terkunci) — hasil: nol baris console di log\n" +
        "   tanpa SATU baris penjelas. Sekarang: window.console DIGANTI objek\n" +
        "   baru (fungsi asli disimpan & dipanggil), kalau gagal menempel di\n" +
        "   objek lama; status per metode dilaporkan + self-test 1 dtk.\n" +
        "   GAGAL = terlihat di log, bukan senyap. ---- */\n" +
        "var CON=['log','info','warn','error','debug'];\n" +
        "var __dbConSelf=false;\n" +
        "function capCon(m,a){try{\n" +
        " var s=[];for(var i=0;i<a.length;i++)s.push(txt(a[i]));\n" +
        " var t=s.join(' ');\n" +
        " if(t.indexOf('self-test')>=0)__dbConSelf=true;\n" +
        " cap('console.'+m,m==='error'?'ERROR':(m==='warn'?'WARN':null),t);}catch(e){}}\n" +
        "function wrapM(orig,m){var w=function(){\n" +
        " try{capCon(m,arguments)}catch(e){}\n" +
        " try{if(orig)return orig.apply(this,arguments)}catch(e2){}};\n" +
        " try{w.__dbCap=true}catch(e){}return w;}\n" +
        "(function(){var oc=null;try{oc=window.console}catch(e){}\n" +
        " var nc={};var st=[];\n" +
        " for(var ci=0;ci<CON.length;ci++){var m=CON[ci];\n" +
        "  var om=null;try{om=oc&&oc[m]}catch(e){}\n" +
        "  nc[m]=wrapM(om,m);}\n" +
        " try{if(oc){for(var k in oc){try{if(!(k in nc))nc[k]=oc[k]}catch(e1){}}}}catch(e0){}\n" +
        " var okSet=false;\n" +
        " try{Object.defineProperty(window,'console',{value:nc,configurable:true,writable:true});okSet=(window.console===nc)}catch(e0b){}\n" +
        " if(!okSet){try{window.console=nc;okSet=(window.console===nc)}catch(e1){}}\n" +
        " for(var ci2=0;ci2<CON.length;ci2++){var m2=CON[ci2];\n" +
        "  var w2=null;try{w2=window.console&&window.console[m2]}catch(e2){}\n" +
        "  st.push(m2+((w2&&w2.__dbCap)?' ok':' ASLI'));}\n" +
        " cap('ei',null,'console wrap: '+st.join(' \\u00b7 ')\n" +
        "  +(okSet?' — window.console diganti objek baru (fungsi asli disimpan)':' — menempel di console lama'));\n" +
        " setTimeout(function(){try{\n" +
        "  window.console.log('[TEST] console capture self-test');\n" +
        "  setTimeout(function(){try{\n" +
        "   cap('ei',__dbConSelf?null:'ERROR',__dbConSelf?\n" +
        "    'console wrap lolos self-test — console.log game kini terbaca ([TEST]/[Logger]/[ERR] akan mengalir)':\n" +
        "    'console wrap GAGAL self-test — console.log TIDAK lewat pembungkus (console host terkunci — merujuk \\uD83D\\uDCA5 io trap / window.onerror)');\n" +
        "  }catch(e3){}},300);\n" +
        " }catch(e4){}}\n" +
        " ,700);\n" +
        "})();\n" +
        "function wrap1(name,fn){try{var o=console[name];\n" +
        " console[name]=function(){try{fn(arguments)}catch(e){}\n" +
        "  try{if(o)return o.apply(console,arguments)}catch(e2){}};}catch(e){}}\n" +
        "wrap1('dir',function(a){cap('console.dir',null,txt(a[0]))});\n" +
        "wrap1('table',function(a){cap('console.table',null,txt(a[0]))});\n" +
        "wrap1('clear',function(){cap('console.clear',null,'console.clear')});\n" +
        "wrap1('trace',function(a){var h=[];\n" +
        " for(var i=0;i<a.length;i++)h.push(txt(a[i]));\n" +
        " var s=stk();cap('console.trace',null,h.join(' ')+(s?' | '+s:''))});\n" +
        "var COUNTS={};\n" +
        "wrap1('count',function(a){var l=a.length?(''+a[0]):'default';\n" +
        " COUNTS[l]=(COUNTS[l]||0)+1;\n" +
        " cap('console.count',null,'console.count '+l+': '+COUNTS[l])});\n" +
        "var TIMES={};\n" +
        "wrap1('time',function(a){var l=a.length?(''+a[0]):'default';\n" +
        " TIMES[l]=(new Date).getTime()});\n" +
        "wrap1('timeEnd',function(a){var l=a.length?(''+a[0]):'default';\n" +
        " var t0=TIMES[l];if(t0){delete TIMES[l];\n" +
        "  cap('console.timeEnd',null,'console.timeEnd '+l+' — selesai '+((new Date).getTime()-t0)+' ms',(new Date).getTime()-t0)}});\n" +
        "var GROUP=0;\n" +
        "wrap1('group',function(a){GROUP++;\n" +
        " cap('console.group',null,'console.group '+txt(a[0])+' — kedalaman '+GROUP)});\n" +
        "wrap1('groupEnd',function(){GROUP=Math.max(0,GROUP-1);\n" +
        " cap('console.groupEnd',null,'console.groupEnd — kedalaman '+GROUP)});\n" +
        "/* ---- jserror: STACK PENUH (dulu message+filename saja) ---- */\n" +
        "window.addEventListener('error',function(ev){\n" +
        " try{var msg=(ev&&ev.message)?txt(ev.message):txt(ev);\n" +
        "  if(ev&&ev.filename)msg+=' @ '+ev.filename+':'+(ev.lineno||0);\n" +
        "  var st=(ev&&ev.error&&ev.error.stack)?String(ev.error.stack):'';\n" +
        "  cap('jserror','ERROR',msg,null,(st.length>0)?st:null);}catch(e){}},true);\n" +
        "window.addEventListener('unhandledrejection',function(ev){\n" +
        " try{var r=ev&&ev.reason?ev.reason:ev;\n" +
        "  cap('unhandledrejection','ERROR',txt(r),null,(r&&r.stack)?String(r.stack):null);}catch(e){}},true);\n" +
        "/* ---- script/media (createElement) — tetap v72 ---- */\n" +
        "var origCreate=document.createElement.bind(document);\n" +
        "document.createElement=function(tag){\n" +
        " var el=origCreate(tag);\n" +
        " try{var t=String(tag).toLowerCase();\n" +
        "  if(el&&(t==='script'||t==='img'||t==='audio'||t==='video')){\n" +
        "   var t0=(new Date).getTime();\n" +
        "   var kind=(t==='script')?'script':'media';\n" +
        "   var desc=function(){var s=(el.getAttribute&&el.getAttribute('src'))||el.src||'(no-src)';\n" +
        "    return t+' '+String(s).substring(0,300);};\n" +
        "   el.addEventListener('load',function(){\n" +
        "    cap(kind,null,kind+' load: '+desc()+' — selesai '+((new Date).getTime()-t0)+' ms',(new Date).getTime()-t0);});\n" +
        "   el.addEventListener('error',function(){\n" +
        "    cap(kind,'ERROR',kind+' load: '+desc()+' — GAGAL '+((new Date).getTime()-t0)+' ms',(new Date).getTime()-t0);});\n" +
        "  }}catch(e){}\n" +
        " return el;};\n" +
        "/* ---- XHR + BODY (dulu hanya status+durasi) ---- */\n" +
        "var origOpen=XMLHttpRequest.prototype.open;\n" +
        "var origSend=XMLHttpRequest.prototype.send;\n" +
        "XMLHttpRequest.prototype.open=function(method,url){\n" +
        " try{var u=String(url||'');\n" +
        "  if(u.indexOf(EP)<0){\n" +
        "   var self=this;var m=String(method||'GET');var t0=(new Date).getTime();\n" +
        "   var us=u.substring(0,300);\n" +
        "   this.addEventListener('loadend',function(){\n" +
        "    try{var st=self.status||0;var dur=(new Date).getTime()-t0;\n" +
        "     var rp=null;try{if(!self.responseType||self.responseType==='text')\n" +
        "      rp=String(self.responseText).substring(0,300);}catch(e3){}\n" +
        "     if(st===0)cap('xhr','ERROR','xhr '+m+' '+us+' — GAGAL (network error/timeout) '+dur+' ms',dur,null,self.__dbBody||null,rp);\n" +
        "     else if(st>=400)cap('xhr','ERROR','xhr '+m+' '+us+' → '+st+' ('+dur+' ms)',dur,null,self.__dbBody||null,rp);\n" +
        "     else cap('xhr',null,'xhr '+m+' '+us+' → '+st+' ('+dur+' ms)',dur,null,self.__dbBody||null,rp);\n" +
        "    }catch(e){}});\n" +
        "  }}catch(e){}\n" +
        " return origOpen.apply(this,arguments);};\n" +
        "XMLHttpRequest.prototype.send=function(b){\n" +
        " try{if(b!=null&&typeof b==='string')this.__dbBody=b.substring(0,300);}catch(e){}\n" +
        " return origSend.apply(this,arguments);};\n" +
        "if(window.fetch){var origFetch=window.fetch;\n" +
        " window.fetch=function(input,init){\n" +
        "  var u;var m;\n" +
        "  try{u=(input&&input.url)?String(input.url):String(input);\n" +
        "   m=(init&&init.method)?String(init.method):((input&&input.method)?String(input.method):'GET');\n" +
        "   if(u.indexOf(EP)>=0)return origFetch.apply(window,arguments);\n" +
        "  }catch(e){return origFetch.apply(window,arguments);}\n" +
        "  var t0=(new Date).getTime();var us=u.substring(0,300);\n" +
        "  try{return origFetch.apply(window,arguments).then(function(res){\n" +
        "   try{var done=function(rp){\n" +
        "    cap('fetch',(res&&res.ok)?null:'ERROR',\n" +
        "     'fetch '+m+' '+us+' → '+(res&&res.status)+' ('+((new Date).getTime()-t0)+' ms)',\n" +
        "     (new Date).getTime()-t0,null,null,rp);};\n" +
        "    if(res&&res.clone){try{res.clone().text().then(function(t){\n" +
        "     done(t?t.substring(0,300):null);},function(){done(null)});}catch(e4){done(null)}}\n" +
        "    else done(null);}catch(e){}\n" +
        "   return res;\n" +
        "  },function(err){\n" +
        "   try{cap('fetch','ERROR','fetch '+m+' '+us+' — GAGAL '+txt(err),(new Date).getTime()-t0);}catch(e){}\n" +
        "   throw err;});\n" +
        "  }catch(e){return origFetch.apply(window,arguments);}};\n" +
        "}\n" +
        "/* ---- v3 SCRIPT-START (MutationObserver): catat pemuatan saat ELEMEN\n" +
        "   dibuat+diberi src — bukan hanya saat load/error. Loader asli halaman\n" +
        "   tidak punya onerror: script gagal = loader HANG SENYAP; kini langkah\n" +
        "   loader berikutnya tetap terlihat (mulai tanpa selesai = bukti hang). ---- */\n" +
        "try{if(typeof MutationObserver!=='undefined'){\n" +
        " var mo=new MutationObserver(function(muts){try{\n" +
        "  for(var i=0;i<muts.length;i++){var ns=muts[i].addedNodes;\n" +
        "   for(var j=0;j<ns.length;j++){var el=ns[j];\n" +
        "    if(!el||el.nodeType!==1)continue;\n" +
        "    var t=el.tagName;\n" +
        "    if(t==='SCRIPT'||t==='IMG'||t==='AUDIO'||t==='VIDEO'){\n" +
        "     var s='';try{s=(el.getAttribute&&el.getAttribute('src'))||el.src||'';}catch(e5){}\n" +
        "     if(s)cap((t==='SCRIPT')?'script-start':'media-start',null,\n" +
        "      ((t==='SCRIPT')?'script mulai: ':'media mulai: ')+String(s).substring(0,300));}}}\n" +
        " }catch(e4){}});\n" +
        " mo.observe(document.documentElement||document,{childList:true,subtree:true});\n" +
        "}}catch(e){}\n" +
        "/* ---- v3 EXTERNALINTERFACE HOOK: saksi jembatan native. Halaman memanggil\n" +
        "   ExternalInterface.call('startGame') setelah SEMUA script manifest, dan\n" +
        "   egret.runEgret HANYA jalan setelah native menjawab callback startGame.\n" +
        "   'call startGame' tanpa kelanjutan = game menunggu jawaban native. ---- */\n" +
        "var eiHooked=false;\n" +
        "setInterval(function(){try{\n" +
        " if(eiHooked)return;\n" +
        " if(typeof egret==='undefined'||!egret||!egret.ExternalInterface)return;\n" +
        " eiHooked=true;\n" +
        " var EI=egret.ExternalInterface;\n" +
        " var oc=EI.call;\n" +
        " if(typeof oc==='function'){EI.call=function(cmd,msg){\n" +
        "  try{cap('ei',null,'ExternalInterface call '+String(cmd).substring(0,60)\n" +
        "   +' — '+String(msg).substring(0,200));}catch(e){}\n" +
        "  return oc.apply(this,arguments);};}\n" +
        " var oa=EI.addCallback;\n" +
        " if(typeof oa==='function'){EI.addCallback=function(name,fn){\n" +
        "  try{cap('ei',null,'ExternalInterface addCallback '+String(name).substring(0,60)\n" +
        "   +' terdaftar — menunggu jawaban native');}catch(e){}\n" +
        "  return oa.apply(this,arguments);};}\n" +
        " cap('ei',null,'ExternalInterface hook terpasang (egret ada)');\n" +
        "}catch(e){}},300);\n" +
        "/* ---- v6 IO TRAP — jaring pengaman DISPATCH + exception pada LEVEL\n" +
        "   socket.io. TIDAK tergantung global game (TSSocketClient dsb) dan\n" +
        "   TIDAK tergantung console: (a) exception di DALAM handler ACK/Notify\n" +
        "   (saveUserData → setArenaTeamInfo dsb) tertangkap di sini → 💥 teks\n" +
        "   + STACK PENUH (yang menamai properti yang gugur) → di-rethrow apa\n" +
        "   adanya (perilaku game TIDAK diubah — loop reconnect tetap alami);\n" +
        "   (b) DISPATCH ACK 43<id> kini TERLIHAT — Socket.onack dilaporkan\n" +
        "   SEBELUM dijalankan: callback terdaftar atau TIDAK (dulu: callback\n" +
        "   tidak terdaftar = DIAM TOTAL tanpa satu baris — akar '0 event');\n" +
        "   (c) siklus hidup socket (connect/disconnect) tercatat — reconnect\n" +
        "   loop tidak lagi tak terlihat. io didefinisikan socket.io.min\n" +
        "   belakangan → dipasang lewat defineProperty setter + re-wrap bila\n" +
        "   io ditimpa ulang. ---- */\n" +
        "var savedIo=null,ioTrapped=false,ioStatus=[];\n" +
        "function repErrIo(where,err){try{\n" +
        " var m=(err&&(err.message!==undefined))?String(err.message):String(err);\n" +
        " var st=(err&&err.stack)?String(err.stack):'';\n" +
        " cap('jserror','ERROR',where+' \\u2014 '+m,null,(st.length>0)?st:null);}catch(e){}}\n" +
        "function wrapIo(IO){try{\n" +
        " if(!IO)return 0;\n" +
        " var st=[];var n=0;\n" +
        " var M=IO.Manager&&IO.Manager.prototype;\n" +
        " if(M&&typeof M.onpacket==='function'&&!M.onpacket.__dbIo){\n" +
        "  var o1=M.onpacket;\n" +
        "  M.onpacket=function(){try{return o1.apply(this,arguments)}\n" +
        "   catch(err){repErrIo('socket.io Manager.onpacket',err);throw err}};\n" +
        "  try{M.onpacket.__dbIo=true}catch(e){}\n" +
        "  st.push('Manager.onpacket ok');n++;}\n" +
        " var S=IO.Socket&&IO.Socket.prototype;\n" +
        " if(S&&typeof S.onevent==='function'&&!S.onevent.__dbIo){\n" +
        "  var o2=S.onevent;\n" +
        "  S.onevent=function(){try{return o2.apply(this,arguments)}\n" +
        "   catch(err){repErrIo('socket.io Socket.onevent',err);throw err}};\n" +
        "  try{S.onevent.__dbIo=true}catch(e){}\n" +
        "  st.push('Socket.onevent ok');n++;}\n" +
        " if(S&&typeof S.onack==='function'&&!S.onack.__dbIo){\n" +
        "  var o3=S.onack;\n" +
        "  S.onack=function(pkt){try{\n" +
        "   var ada=false;var ids=[];\n" +
        "   if(pkt&&this.acks){ada=(typeof this.acks[pkt.id]==='function');\n" +
        "    for(var k in this.acks){if(typeof this.acks[k]==='function')ids.push(k)}}\n" +
        "   cap('trace',null,'\\u2190 onack 43'+((pkt&&pkt.id!==undefined)?pkt.id:'?')+(ada?\n" +
        "    ' — callback terdaftar · dijalankan':' — CALLBACK TIDAK TERDAFTAR (ids aktif: '+(ids.join(',')||'kosong')+') — server jawab, callback client tidak pernah jalan'));\n" +
        "  }catch(e0){}\n" +
        "   try{return o3.apply(this,arguments)}\n" +
        "   catch(err){repErrIo('socket.io Socket.onack',err);throw err}};\n" +
        "  try{S.onack.__dbIo=true}catch(e){}\n" +
        "  st.push('Socket.onack ok');n++;}\n" +
        " if(S&&typeof S.onconnect==='function'&&!S.onconnect.__dbIo){\n" +
        "  var o4=S.onconnect;\n" +
        "  S.onconnect=function(){try{\n" +
        "   var uri=(this.io&&this.io.uri)?String(this.io.uri).replace(/^https?:\\/\\//,''):'?';\n" +
        "   cap('trace',null,'\\u2190 socket connect '+uri+((this.io&&this.io.engine&&this.io.engine.transport)?' · transport '+this.io.engine.transport.name:''));\n" +
        "  }catch(e0){}return o4.apply(this,arguments)};\n" +
        "  try{S.onconnect.__dbIo=true}catch(e){}\n" +
        "  st.push('Socket.onconnect ok');n++;}\n" +
        " if(S&&typeof S.ondisconnect==='function'&&!S.ondisconnect.__dbIo){\n" +
        "  var o5=S.ondisconnect;\n" +
        "  S.ondisconnect=function(reason){try{\n" +
        "   var uri=(this.io&&this.io.uri)?String(this.io.uri).replace(/^https?:\\/\\//,''):'?';\n" +
        "   cap('trace','WARN','\\u2190 socket disconnect '+uri+' — '+(reason||'?')+' (auto-reconnect ≤10 — kontrak connectWithSocket)');\n" +
        "  }catch(e0){}return o5.apply(this,arguments)};\n" +
        "  try{S.ondisconnect.__dbIo=true}catch(e){}\n" +
        "  st.push('Socket.ondisconnect ok');n++;}\n" +
        " ioStatus=st;\n" +
        " return n;}catch(e){return 0}}\n" +
        "var ioTrapped=false,ioTryN=0;\n" +
        "function ioReport(st){try{\n" +
        " cap('ei',null,'io trap terpasang \\u2014 '+st.join(' \\u00b7 ')\n" +
        "  +' (exception handler ACK/Notify kini \\uD83D\\uDCA5 + stack · dispatch ACK 43<id> terlihat — callback terdaftar atau tidak)');}catch(e){}}\n" +
        "try{\n" +
        " var curIo=null;try{curIo=window.io}catch(e){}\n" +
        " var hook=function(v){savedIo=v;\n" +
        "  try{var n=wrapIo(v);if(n===5&&!ioTrapped){ioTrapped=true;\n" +
        "   ioReport(ioStatus);}}catch(e){}};\n" +
        " if(curIo){hook(curIo);\n" +
        "  try{Object.defineProperty(window,'io',{configurable:true,\n" +
        "   get:function(){return savedIo},set:hook})}catch(e2){}}\n" +
        " else{Object.defineProperty(window,'io',{configurable:true,\n" +
        "  get:function(){return savedIo},set:hook});}\n" +
        " setInterval(function(){try{\n" +
        "  ioTryN++;\n" +
        "  if(ioTrapped||!savedIo)return;\n" +
        "  var n=wrapIo(savedIo);\n" +
        "  if(n===5){ioTrapped=true;ioReport(ioStatus);}\n" +
        "  else if(ioTryN===40)cap('ei','WARN','io trap BELUM lengkap 10 dtk \\u2014 '+ioStatus.join(' \\u00b7 ')+' (dibiarkan mencoba — bukan senyap)');\n" +
        " }catch(e){}},250);\n" +
        "}catch(e){try{cap('ei','ERROR','io trap gagal dipasang \\u2014 '+txt(e))}catch(e2){}}\n" +
        "/* ---- v4 JEMBATAN GAME — dua luka ditutup di sini:\n" +
        "   1) runtime native TIDAK menembakkan window.onerror untuk exception\n" +
        "      di dalam callback socket.io — error ACK mati senyap, socket\n" +
        "      ditutup di bawahnya (loop reconnect tanpa jejak apapun);\n" +
        "   2) rantai enterGame loginSuccessCallBack → saveUserData →\n" +
        "      reportToLoginEnterInfo → chatJoinRecord → registChat tidak\n" +
        "      punya penanda — mati di tengah = tidak tahu titik mana.\n" +
        "   Jalan keluar (PERILAKU GAME TIDAK DIUBAH — error di-rethrow apa\n" +
        "   adanya): bungkus TSSocketClient.sendToServer/connectToServer/\n" +
        "   listenNotify, TSUIController.prototype, UserDataParser,\n" +
        "   SoundManager, OverScene — exception → 💥 stack penuh,\n" +
        "   langkah rantai → 🧠 trace. ---- */\n" +
        "function repErr(tag,err){try{\n" +
        " var m=(err&&(err.message!==undefined))?String(err.message):String(err);\n" +
        " var st=(err&&err.stack)?String(err.stack):'';\n" +
        " cap('jserror','ERROR',tag+' \\u2014 '+m,null,(st.length>0)?st:null);}catch(e){}}\n" +
        "function br(obj,name,pre,post){try{\n" +
        " if(!obj||typeof obj[name]!=='function'||obj[name].__dbBr)return;\n" +
        " var orig=obj[name];\n" +
        " var w=function(){var a=arguments;\n" +
        "  try{if(pre)cap('trace',null,(typeof pre==='function')?pre(a):pre);}catch(e0){}\n" +
        "  try{var r=orig.apply(this,a);\n" +
        "   try{if(post)cap('trace',null,(typeof post==='function')?post(a,r):post);}catch(e1){}\n" +
        "   return r;\n" +
        "  }catch(err){repErr(name,err);throw err;}};\n" +
        " w.__dbBr=true;try{w.prototype=orig.prototype;}catch(e2){}\n" +
        " obj[name]=w;}catch(e){}}\n" +
        "function wrapSend(){try{\n" +
        " var P=window.TSSocketClient&&window.TSSocketClient.prototype;\n" +
        " if(!P||!P.sendToServer||P.sendToServer.__dbBr)return false;\n" +
        " var orig=P.sendToServer;\n" +
        " P.sendToServer=function(req,cb){\n" +
        "  var typ=(req&&req.type)?String(req.type):'?';\n" +
        "  var act=(req&&req.action)?String(req.action):'?';\n" +
        "  var sz=0;try{sz=JSON.stringify(req).length;}catch(e0){}\n" +
        "  try{cap('trace',null,'\\u2192 '+typ+'/'+act+' \\u00b7 '+sz+' B');}catch(e0b){}\n" +
        "  var w=cb?function(){var a=arguments,ack=a[0];\n" +
        "   try{var dl=(ack&&typeof ack.data==='string')?(' \\u00b7 data '+ack.data.length+' char'):'';\n" +
        "    cap('trace',null,'\\u2190 ACK '+typ+'/'+act+' ret='+((ack&&ack.ret!==undefined)?ack.ret:'?')+dl);}catch(e0c){}\n" +
        "   try{return cb.apply(this,a);}catch(err){repErr('ACK callback '+typ+'/'+act,err);throw err;}}:cb;\n" +
        "  return orig.call(this,req,w);};\n" +
        " P.sendToServer.__dbBr=true;return true;}catch(e){return false}}\n" +
        "function wrapConnect(){try{\n" +
        " var P=window.TSSocketClient&&window.TSSocketClient.prototype;\n" +
        " if(!P||!P.connectToServer||P.connectToServer.__dbBr)return;\n" +
        " var orig=P.connectToServer;\n" +
        " P.connectToServer=function(url,ok,err){\n" +
        "  var sn=this.serverName;var self=this;\n" +
        "  try{cap('trace',null,'connectToServer '+String(url).substring(0,120)+' ('+sn+')');}catch(e0){}\n" +
        "  var wok=ok?function(){try{return ok.apply(self,arguments);}\n" +
        "   catch(e){repErr('onConnect '+sn,e);throw e;}}:ok;\n" +
        "  var werr=err?function(){try{return err.apply(self,arguments);}\n" +
        "   catch(e){repErr('onConnectError '+sn,e);throw e;}}:err;\n" +
        "  return orig.call(this,url,wok,werr);};\n" +
        " P.connectToServer.__dbBr=true;}catch(e){}}\n" +
        "function wrapNotify(){try{\n" +
        " var P=window.TSSocketClient&&window.TSSocketClient.prototype;\n" +
        " if(!P||!P.listenNotify||P.listenNotify.__dbBr)return;\n" +
        " var orig=P.listenNotify;\n" +
        " P.listenNotify=function(h){var self=this;\n" +
        "  var w=h?function(){var a=arguments;\n" +
        "   try{return h.apply(self,a);}catch(err){repErr('Notify handler',err);throw err;}}:h;\n" +
        "  return orig.call(this,w);};\n" +
        " P.listenNotify.__dbBr=true;}catch(e){}}\n" +
        "var bridgeDone=false,bridgeTry=0;\n" +
        "setInterval(function(){try{\n" +
        " if(bridgeDone)return;\n" +
        " bridgeTry++;\n" +
        " var TP=window.TSUIController&&window.TSUIController.prototype;\n" +
        " var UDP=window.UserDataParser;\n" +
        " var P=window.TSSocketClient&&window.TSSocketClient.prototype;\n" +
        " if(!P){\n" +
        "  if(bridgeTry===40)cap('ei','WARN','jembatan game BELUM terpasang 10 dtk — TSSocketClient='+(typeof window.TSSocketClient)+' TSUIController='+(typeof window.TSUIController)+' UserDataParser='+(typeof window.UserDataParser)+' — main.min belum jalan / konteks berbeda (lapisan lain tetap jalan)');\n" +
        "  return;}\n" +
        " var n=[];\n" +
        " if(wrapSend())n.push('TSSocketClient.sendToServer');\n" +
        " wrapConnect();wrapNotify();\n" +
        " if(TP){\n" +
        "  br(TP,'loginSuccessCallBack',null,'loginSuccessCallBack selesai \\u2014 menyusul SaveUserEnterInfo + chatJoinRecord + registChat');\n" +
        "  br(TP,'clientEnterGame','clientEnterGame \\u2014 kirim enterGame (loginToken,userId,serverId,gameVersion)',null);\n" +
        "  br(TP,'registChat','registChat tick (interval 3 s)',null);\n" +
        "  br(TP,'runScene',function(a){return 'runScene: '+a[0];},null);\n" +
        "  n.push('TSUIController');}\n" +
        " if(UDP){\n" +
        "  br(UDP,'saveUserData','saveUserData masuk (wajib: user,hangup,summon,totalProps,currency,superSkill,heros,scheduleInfo,curMainTask)','saveUserData selesai');\n" +
        "  n.push('UserDataParser');}\n" +
        " try{var SM=window.SoundManager&&window.SoundManager.getInstance&&window.SoundManager.getInstance();\n" +
        "  if(SM&&typeof SM.initSoundManager==='function')\n" +
        "   br(SM,'initSoundManager',null,'initSoundManager selesai');}catch(e3){}\n" +
        " var OV=window.OverScene&&window.OverScene.prototype;\n" +
        " if(OV){\n" +
        "  br(OV,'initAll','OverScene.initAll','OverScene.initAll selesai \\u2014 loadEffect async jalan');\n" +
        "  br(OV,'loadEffect','OverScene.loadEffect (dragonbones loading)',null);\n" +
        "  br(OV,'loadResource','OverScene.loadResource (runType dipilih)',null);\n" +
        "  br(OV,'goHome','OverScene.goHome \\u2014 RES.loadGroup firstEnter','OverScene.goHome \\u2014 grup firstEnter selesai');\n" +
        "  n.push('OverScene');}\n" +
        " var OVD=window.OverSceneViewData&&window.OverSceneViewData.prototype;\n" +
        " if(OVD&&typeof OVD.getLoadingImage==='function')\n" +
        "  br(OVD,'getLoadingImage',null,null);\n" +
        " bridgeDone=true;\n" +
        " cap('ei',null,'jembatan game terpasang \\u2014 '+n.join(' \\u00b7 ')\n" +
        "  +(n.length<2?' \\u2014 SEBAGIAN (target lain tidak global — lapisan \\uD83D\\uDCA5 io trap tetap hidup)':' (exception ACK/Notify kini terlihat)'));\n" +
        "}catch(e){}},250);\n" +
        "/* ---- RESOURCE TIMING SWEEP — file yang dilayani shell EgretNative\n" +
        "   dari lokal tidak pernah lewat server, tapi timeline performance\n" +
        "   WebView TETAP MENCATATNYA. Satu baris per file baru. ---- */\n" +
        "var seenRes={};var seenN=0;var tickN=0;var sweepStop=false;\n" +
        "function sweep(){\n" +
        " if(sweepStop)return;\n" +
        " try{var es=performance.getEntriesByType('resource');\n" +
        "  for(var i=0;i<es.length;i++){var e=es[i];var n=e.name||'';\n" +
        "   if(seenRes[n])continue;\n" +
        "   if(n.indexOf(EP)>=0||n.indexOf('/socket.io')>=0){seenRes[n]=1;continue;}\n" +
        "   if(seenN>=3000){sweepStop=true;\n" +
        "    cap('resource',null,'resource sweep dibatasi 3000 entri (arsip disk tetap jalan)');\n" +
        "    return;}\n" +
        "   seenRes[n]=1;seenN++;\n" +
        "   var sz=(e.transferSize!=null&&e.transferSize>0)?(' ('+e.transferSize+' B)'):\n" +
        "    (e.decodedBodySize>0?(' ('+Math.round(e.decodedBodySize/1024)+' KB)'):'');\n" +
        "   cap('resource',null,'resource '+(e.initiatorType||'?')+' '+n.substring(0,300)+\n" +
        "    ' — '+Math.round(e.duration)+' ms'+sz,e.duration);}\n" +
        " }catch(e){}}\n" +
        "/* ---- LONGTASK — UI macet di atas 50 ms (bila didukung) ---- */\n" +
        "try{if(window.PerformanceObserver){\n" +
        " var po=new PerformanceObserver(function(list){\n" +
        "  try{var es=list.getEntries();\n" +
        "   for(var i=0;i<es.length;i++)\n" +
        "    cap('longtask','WARN','longtask '+Math.round(es[i].duration)+' ms — UI macet (main thread terblokir)',es[i].duration);\n" +
        "  }catch(e){}});\n" +
        " po.observe({entryTypes:['longtask']});}}catch(e){}\n" +
        "/* ---- LIFECYCLE + NAVIGATION TIMING ---- */\n" +
        "document.addEventListener('DOMContentLoaded',function(){\n" +
        " cap('lifecycle',null,'lifecycle DOMContentLoaded');},false);\n" +
        "window.addEventListener('load',function(){\n" +
        " setTimeout(function(){\n" +
        "  try{var t=performance.timing;var n0=t.navigationStart;\n" +
        "   cap('lifecycle',null,'lifecycle load — total '+(t.loadEventEnd-n0)+' ms'+\n" +
        "    ' (responseEnd '+(t.responseEnd-n0)+', domInteractive '+(t.domInteractive-n0)+', DCL '+(t.domContentLoadedEventEnd-n0)+')');\n" +
        "  }catch(e){cap('lifecycle',null,'lifecycle load');}},0);},false);\n" +
        "document.addEventListener('visibilitychange',function(){\n" +
        " cap('lifecycle',null,'lifecycle visibility '+(document.hidden?'hidden':'visible'));},false);\n" +
        "/* ---- HEARTBEAT FPS — bukti halaman hidup/macet ---- */\n" +
        "var frames=0;var fpsT0=(new Date).getTime();\n" +
        "function raf(){frames++;try{requestAnimationFrame(raf)}catch(e){}}\n" +
        "try{requestAnimationFrame(raf)}catch(e){}\n" +
        "/* ---- META DEVICE — dikirim SEKALI pada batch sukses pertama ---- */\n" +
        "function buildMeta(){try{\n" +
        " var c=navigator.connection||navigator.webkitConnection;\n" +
        " return {ua:String(navigator.userAgent).substring(0,200),\n" +
        "  sw:screen.width,sh:screen.height,dpr:window.devicePixelRatio||1,\n" +
        "  mem:(performance&&performance.memory)?Math.round(performance.memory.usedJSHeapSize/1048576):-1,\n" +
        "  conn:(c&&c.effectiveType)||'',egret:(typeof egret!=='undefined'),\n" +
        "  lang:navigator.language||''};}catch(e){return {ua:'(meta gagal)'}}}\n" +
        "/* ---- flush: backoff, TIDAK PERNAH berhenti (dulu mati setelah 8 gagal) ---- */\n" +
        "function flush(){\n" +
        " if(inflight||!buf.length)return;\n" +
        " var payload;var withMeta=(!metaSent&&!WORKER_READY)?true:false;\n" +
        " try{payload={v:2,sid:sid,events:buf};\n" +
        "  if(withMeta)payload.meta=buildMeta();\n" +
        "  payload=JSON.stringify(payload);}catch(e){return;}\n" +
        " var sent=buf;buf=[];inflight=true;\n" +
        " try{var x=new XMLHttpRequest();\n" +
        "  x.open('POST',EP,true);\n" +
        "  x.setRequestHeader('Content-Type','application/json');\n" +
        "  x.addEventListener('loadend',function(){\n" +
        "   inflight=false;\n" +
        "   if(x.status===0||x.status>=400){fails++;delay=Math.min(delay*2,5000);\n" +
        "    buf=sent.concat(buf);if(buf.length>MAXBUF)buf.splice(0,buf.length-MAXBUF);}\n" +
        "   else{fails=0;delay=500;if(withMeta){metaSent=true;\n" +
        "    try{if(WORKER&&WORKER_READY)WORKER.postMessage({m:'nometa'});}catch(e9){}}}});\n" +
        "  x.send(payload);}catch(e){inflight=false;fails++;\n" +
        "  buf=sent.concat(buf);if(buf.length>MAXBUF)buf.splice(0,buf.length-MAXBUF);\n" +
        "  delay=Math.min(delay*2,5000);}}\n" +
        "var nextFlush=0;\n" +
        "function tick(){\n" +
        " var now=(new Date).getTime();\n" +
        " tickN++;\n" +
        " if(now>=nextFlush){flush();nextFlush=now+delay;}\n" +
        " if(tickN<30||tickN%20===0)sweep();\n" +
        " if(now-fpsT0>=5000){var fps=Math.round(frames*1000/(now-fpsT0));\n" +
        "  frames=0;fpsT0=now;\n" +
        "  if(fps>0)cap('perf',null,'fps '+fps+(fps<30?' — LAMBAT/macet':' — halaman hidup'));}\n" +
        " setTimeout(tick,500);}\n" +
        "setTimeout(tick,400);\n" +
        "window.addEventListener('pagehide',function(){\n" +
        " try{if(WORKER&&WORKER_READY)WORKER.postMessage({m:'f'});}catch(e0){}\n" +
        " try{if(buf.length&&navigator.sendBeacon){\n" +
        "  var b=JSON.stringify({v:2,sid:sid,events:buf.splice(0,buf.length)});\n" +
        "  navigator.sendBeacon(EP,new Blob([b],{type:'application/json'}));}\n" +
        "  else flush();}catch(e){}},false);\n" +
        "window.addEventListener('beforeunload',flush,false);\n" +
        "document.addEventListener('visibilitychange',function(){\n" +
        " if(!document.hidden){flush();}},false);\n" +
        "})();</script>\n";
}
