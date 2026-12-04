/* MONITOR — dashboard 4000 instrumen RE (nuansa natural, tanpa label versi)
 * STREAM = kontrak owner utuh: HH:MM [ BAGIAN ] icon pesan · verbatim NDJSON ·
 * tanpa klik-detail · tanpa ×N · salin = persis render · font kecil + garis batas.
 * PANEL berjalan SEPENUHNYA di browser dari data /logs + /wire + /crash —
 * KAWAT (rantai port live), KAMUS (main.min.js),
 * ACTION (peta handler.process ↔ ACK), DUNIA (kontrak saveUserData dari ACK
 * enterGame), SEHAT (pipa capture + 404), ARSIP (semua baris sesi). */
var S={since:0,q:'',auto:true,err:false};
var ENT={},MAXC=6000,pollN=0,LASTSUM='',CRASHLATEST='',lastDrop=-1;
var SEEN={},COPYL={};
function $(id){return document.getElementById(id)}
function esc(x){return (x==null?'':''+x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function svg(p){return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>'}
var IC={};
IC.flame=svg("<path d='M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z'/>");
IC.octagon=svg("<polygon points='7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2'/><line x1='12' y1='8' x2='12' y2='12'/><line x1='12' y1='16' x2='12.01' y2='16'/>");
IC.search=svg("<circle cx='11' cy='11' r='8'/><line x1='21' y1='21' x2='16.65' y2='16.65'/>");
IC.pause=svg("<rect x='6' y='4' width='4' height='16' rx='1'/><rect x='14' y='4' width='4' height='16' rx='1'/>");
IC.play=svg("<polygon points='5 3 19 12 5 21 5 3'/>");
IC.copy=svg("<rect x='9' y='9' width='13' height='13' rx='2' ry='2'/><path d='M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'/>");
function ic(n){return IC[n]||IC.octagon}
function paintIcons(){var all=document.querySelectorAll('[data-ic]');
 for(var i=0;i<all.length;i++)all[i].innerHTML=ic(all[i].getAttribute('data-ic'));
 $('pause').innerHTML=ic(S.auto?'pause':'play');
 $('errf').innerHTML=ic('octagon');
 $('copy').innerHTML=ic('copy')}
var BG={'SISTEM':'#8fa3b8','SDK-SERVER':'#e0b34d','LOGIN-SERVER':'#59d98c','MAIN-SERVER':'#4fc3dd','CHAT-SERVER':'#c792ea','DUNGEON-SERVER':'#f2994a','CONFIG-BIN':'#e0c98a','CONFIG-SERVER':'#d9c26b','LOGGER':'#3ddc84'};
function bagOf(e){
 if(e.bagian)return e.bagian;
 return bagianOf(e)}
function bagianOf(e){
 if(e.port==9527)return 'CONFIG-BIN';
 if(e.port==9530)return 'SDK-SERVER';
 if(e.port==5051)return 'LOGIN-SERVER';
 if(e.port==5052)return 'MAIN-SERVER';
 if(e.port==5053)return 'CHAT-SERVER';
 if(e.port==5054)return 'DUNGEON-SERVER';
 if(e.port==4000)return 'LOGGER';
 return 'SISTEM'}
function iconOf(e){return e.icon?e.icon:emojiOf(e)}
function mainOf(e){return (e.msg!=null&&e.msg!=='')?e.msg:mainText(e)}
function fmtB(n){n=n||0;if(n>=1e6)return (n/1e6).toFixed(1)+' MB';if(n>=1000)return (n/1000).toFixed(1)+' KB';return n+' B'}
function maskTok(v){return (''+v).replace(/\b[0-9a-f]{32}\b/g,function(m){return m.slice(0,6)+'…'+m.slice(-4)})}
function normQ(raw){
 var s=''+(raw||''),qi=s.indexOf('?'),base=s,q='';
 if(qi>=0){base=s.slice(0,qi);q=s.slice(qi+1)}
 base=base.replace(/^https?:\/\/127\.0\.0\.1(:\d+)?/,'').replace(/^https?:\/\//,'');
 if(base.charAt(0)=='/')base=base.slice(1);
 if(q){var keep=[],ps=q.split('&');
  for(var i=0;i<ps.length;i++){var kv=ps[i];if(!kv)continue;
   var k=kv.split('=')[0],v=kv.split('=').slice(1).join('=');
   if(k=='rnd')continue;
   if(k=='v'&&/^0\./.test(v))continue;
   if(k=='t')continue;
   keep.push(kv)}
  q=keep.join('&')}
 return q?base+'?'+q:base}
function sidOf(e){
 var m=(''+(e.path||'')).match(/[?&]sid=([^&]+)/);if(m)return m[1];
 var x=''+(e.extra||'');
 m=x.match(/(?:open|ws upgrade) sid=([A-Za-z0-9]+)/)||x.match(/\bsid=([A-Za-z0-9]+)/);
 return m?m[1]:null}
function isSockio(e){return (''+(e.path||'')).indexOf('/socket.io/')>=0}
function loginchkOf(e){
 var p=''+(e.path||''),i=p.indexOf('?');
 if(i<0||p.indexOf('/loginchecknative')<0)return null;
 var ps=p.slice(i+1).split('&'),km=[],rest=[];
 for(var j=0;j<ps.length;j++){var kv=ps[j],k=kv.split('=')[0];
  if(k=='uid'||k=='username')km.push(kv);
  else if(k=='token'){var v=kv.split('=').slice(1).join('=');
   km.push('token='+(v.length>10?v.slice(0,6)+'…'+v.slice(-4):v))}
  else rest.push(kv)}
 return {file:'loginchecknative?'+km.join('&'),rest:rest.join('&')}}
function eventOf(e){
 var x=''+(e.extra||'');
 if(x.indexOf('EVENT (no ack): ')!=0)return null;
 var p=x.slice('EVENT (no ack): '.length),i=p.indexOf(' | ');
 var pk=i>0?p.slice(0,i):p,dt=null;
 if(i>0){dt=p.slice(i+3);
  var j=dt.lastIndexOf(' (');
  if(j>0&&dt.charAt(dt.length-1)==')')dt=dt.slice(0,j)}
 return {pkt:pk,dt:dt}}
function emojiOf(e){
 var k=e.kind||'',m=e.method||'',p=''+(e.path||''),x=''+(e.extra||'');
 if(k=='WATCH')return m=='N2'?'\uD83D\uDED1':'\u23F3';
 if(k=='CLIENT')return '\uD83D\uDC1E';
 if(k=='CRASH')return '\uD83D\uDC1E';
 if(e.port==9527)return '\uD83E\uDDFE';
 if(e.port==9530)return '\uD83D\uDCF2';
 if(e.port==5051)return '\uD83D\uDD11';
 if(e.port==5052)return '\uD83D\uDD79\uFE0F';
 if(e.port==5053)return '\uD83D\uDCAC';
 if(e.port==5054)return '\u2694\uFE0F';
 if(e.port==4000){
  if(k=='EXTRACT')return '\uD83E\uDDE9';
  if(m=='CRASHHOOK'||p.indexOf('CrashHook')==0)return '\uD83D\uDC1E';
  if(m=='OVERLAY')return '\uD83D\uDCF1';
  if(m=='BIND')return '\uD83C\uDF10';
  return '\uD83D\uDE80'}
 if(x.indexOf('long-poll timeout')==0)return '\u23F3';
 if(k=='WS')return '\uD83C\uDF10';
 if(p.indexOf('socket.io')==0)return '\uD83D\uDD11';
 if(p.indexOf('/socket.io/')>=0)return '\uD83D\uDD11';
 if(/\.(zip|mp3|png|jpg|jpeg|gif|webp|mp4)(\?|$)/.test(p))return '\uD83D\uDCE5';
 if(p.indexOf('/bs/upgrade/')>=0)return '\uD83C\uDF10';
 if(/\.html?(\?|$)/.test(p)||p.indexOf('manifest.json')>=0)return '\uD83D\uDCC4';
 if(p.indexOf('/bs/resource/properties/')>=0)return '\uD83D\uDDBC\uFE0F';
 return '\uD83D\uDCE5'}
function mainText(e){
 var k=e.kind||'',m=e.method||'',p=''+(e.path||''),x=''+(e.extra||'');
 if(k=='WATCH'||k=='BOOT'||k=='EXTRACT'||k=='LOGCAT')return p;
 if(k=='SYS')return (m=='BIND'?'BIND ':'')+p;
 if(k=='CRASH')return 'CRASH '+p;
 if(k=='CLIENT')return 'CLIENT '+(m||'event')+' — '+p;
 if(isSockio(e)){
  if(x.indexOf('long-poll timeout')==0){
   var cut=x.indexOf(' tanpa data');
   var tail=cut>0?x.slice(0,cut):x;
   return 'GET socket.io polling sid='+sidOf(e)+' → '+(e.status||0)+' · '+(e.durMs||0)+' ms · '+fmtB(e.respLen||0)+' — '+tail}
  return (m||'GET')+' '+p+' → '+(e.status||0)+' · '+(e.durMs||0)+' ms'}
 var lc=loginchkOf(e);
 var file=lc?lc.file:normQ(p);
 var t=(m||'GET')+' '+file+' → '+(e.status||0)+' · '+(e.durMs||0)+' ms';
 if(k!='WS'||(e.respLen||0)>0)t+=' · '+fmtB(e.respLen||0);
 return t}
function detailsOf(e){
 var out=[];
 if(e.msg!=null&&e.msg!==''){
  if(e.stack)out.push('stack: '+e.stack);
  return out}
 var extra=maskTok(e.extra||'');
 if(e.reqPreview)out.push('request: '+e.reqPreview);
 if(e.respPreview)out.push('response: '+e.respPreview);
 if(e.stack)out.push('stack: '+e.stack);
 if(extra&&extra.indexOf('DECODED-XOR')<0)out.push(extra);
 else if(extra.indexOf(' | DECODED-XOR: ')>=0){
  var i3=extra.indexOf(' | DECODED-XOR: '),hd=extra.substring(0,i3);
  if(hd)out.push(hd);
  var ls=extra.substring(i3+' | DECODED-XOR: '.length).split('\n');
  for(var j=0;j<ls.length;j++)out.push('DECODED-XOR: '+ls[j])}
 else if(extra)out.push(extra);
 return out}
function hhmm(e){return (''+(e.time||'')).substring(11,16)}
function lineHead(it){
 return it.time+' [ '+it.bagian+' ] '+it.icon+' '}
function itemOf(e){
 var err=(e.level||'')=='ERROR';
 var icon=iconOf(e),bag=bagOf(e);
 var dim=(icon=='\uD83D\uDCA4'||icon=='\uD83E\uDDE0');
 var warn=(icon=='\u23F3');
 return {seq:e.seq,time:hhmm(e),bagian:bag,icon:icon,err:err,dim:dim,warn:warn,
  main:mainOf(e)}}
function itemLines(it){
 var out=[lineHead(it)+it.main];
 return out}
function itemHtml(it){
 var ls=(''+it.main).split('\n');
 var h='<div class="ev'+(it.err?' r':'')+'"><span class=tm>'+esc(it.time)+'</span> <span class=bg style="color:'+(BG[it.bagian]||'#8fa3b8')+'">['+esc(it.bagian)+'</span> <span class=em>'+it.icon+'</span> <span class=em>'+esc(ls[0])+'</span>';
 for(var i=1;i<ls.length;i++)h+='<div class=sub>'+esc(ls[i])+'</div>';
 return h}
function pushEntry(e,emit){
 var it=itemOf(e);COPYL[e.seq]=itemLines(it);emit(it)}
function entryLines(e){
 var it=itemOf(e);
 return [lineHead(it)+it.main]}
function copyLines(e){
 if(COPYL[e.seq])return COPYL[e.seq];
 return entryLines(e)}
function emitItem(it){
 var tb=$('tb');
 var div=document.createElement('div');
 div.className='ln'+(it.err?' r':'')+(it.dim?' dim':'')+(it.warn?' y':'');
 div.setAttribute('data-seq',it.seq);
 div.innerHTML=itemHtml(it)+detailHtml(it.seq);
 tb.appendChild(div)}
function detailHtml(seq){
 var e=ENT[seq];if(!e)return '';
 var ds=detailsOf(e);if(!ds.length)return '';
 var w='<div class=dtl>';
 for(var i=0;i<ds.length;i++){w+='<div class=dl>'+esc(ds[i])+'</div>'}
 return w+'</div>'}
function append(list){var tb=$('tb'),sc=$('p-stream');
 var pin=sc.scrollTop+sc.clientHeight>=sc.scrollHeight-60;
 function emitA(it){emitItem(it);LASTSUM=lineHead(it)+it.main}
 for(var i=0;i<list.length;i++){
  var e=list[i];ENT[e.seq]=e;
  pushEntry(e,emitA);
  analyzeEntry(e)}
 var rs=tb.children;var over=rs.length-MAXC;
 for(var j2=0;j2<over;j2++)tb.removeChild(rs[0]);
 applyFilter();
 if(LASTSUM)$('sum').innerHTML='<b>terakhir:</b> '+esc(LASTSUM);
 if(pin)sc.scrollTop=sc.scrollHeight;
 $('bdg-arsip').textContent=arsipCount();
 refreshPanels()}
function plainText(e){var it=itemOf(e);return lineHead(it)+it.main}
function isBad(e){
 if((e.level||'')=='ERROR')return true;
 if((e.kind||'')=='CRASH')return true;
 if((e.kind||'')=='WATCH'&&(e.method||'')=='N2')return true;
 if((e.kind||'')=='CLIENT'){
  if((e.error||'').length)return true;
  var m=e.method||'',p=''+(e.path||'');
  if(m=='longtask'||m.indexOf('warn')>=0)return true;
  if(m=='watchdog'&&p.indexOf('tidak merespons')>=0)return true;
 }
 return false}
function pass(e){
 if(S.err&&!isBad(e))return false;
 if(S.q){var t=((e.msg||'')+' '+(e.bagian||'')+' '+(e.method||'')+' '+(e.path||'')+' '+(e.reqPreview||'')+' '+(e.respPreview||'')+' '+(e.extra||'')+' '+(e.error||'')+' '+(e.stack||'')).toLowerCase();if(t.indexOf(S.q)<0)return false}
 return true}
function applyFilter(){var rs=$('tb').children;
 for(var i=0;i<rs.length;i++){var e=ENT[rs[i].getAttribute('data-seq')];
  rs[i].style.display=(e&&!pass(e))?'none':''}}
function renderCrash(){fetch('/crash').then(function(r){return r.json()}).then(function(j){
 var w=$('crashbn');if(!j||!j.latest){w.style.display='none';w.innerHTML='';return}
 if(j.latest.name==CRASHLATEST&&w.style.display=='block')return;
 CRASHLATEST=j.latest.name;var t=j.latest.text||'';
 w.innerHTML='<div class=ch>'+ic('octagon')+' 💥 CRASH — '+esc(j.latest.name)+' ('+Math.round(j.latest.bytes/1024)+' KB)</div><div class=cd>crash Java di proses game — laporan mentah:</div><pre>'+esc(t)+'</pre>';
 w.style.display='block'}).catch(function(){})}
function flashSum(msg){$('sum').innerHTML='<b>'+esc(msg)+'</b>';
 setTimeout(function(){if(LASTSUM)$('sum').innerHTML='<b>terakhir:</b> '+esc(LASTSUM)},4000)}
function fallbackCopy(txt,done){
 var ta=document.createElement('textarea');ta.value=txt;
 ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);
 ta.focus();ta.select();
 try{if(document.execCommand('copy'))done();else flashSum('gagal salin — pakai /download arsip')}
 catch(e){flashSum('gagal salin — pakai /download arsip')}
 document.body.removeChild(ta)}
function doCopy(){var rows=$('tb').children,out=[],n=0;
 for(var i=0;i<rows.length;i++){var e=ENT[rows[i].getAttribute('data-seq')];
  if(e&&pass(e)){var ls=copyLines(e);for(var j=0;j<ls.length;j++)out.push(ls[j]);n++}}
 if(!out.length){flashSum('kosong — tidak ada baris yang lolos filter');return}
 var txt=out.join('\n');
 var done=function(){flashSum('tersalin '+n+' baris — tempel ke chat dev')};
 if(navigator.clipboard&&navigator.clipboard.writeText){
  navigator.clipboard.writeText(txt).then(done,function(){fallbackCopy(txt,done)})}
 else fallbackCopy(txt,done)}
$('q').oninput=function(){S.q=$('q').value.toLowerCase();applyFilter()};
$('errf').onclick=function(){S.err=!S.err;
 $('errf').classList.toggle('erron',S.err);applyFilter();
 flashSum(S.err?'filter ERROR aktif — tampil error saja':'filter ERROR mati — tampil semua')};
$('copy').onclick=doCopy;
$('pause').onclick=function(){S.auto=!S.auto;
 $('pause').innerHTML=ic(S.auto?'pause':'play');
 $('cursor').style.display=S.auto?'inline-block':'none';
 $('pausemark').textContent=S.auto?'':'jeda — pembaruan otomatis berhenti'};
function note(c2,icon,txt){var d=document.createElement('div');d.className='nt '+c2;d.innerHTML=ic(icon)+'<span> '+txt+'</span>';$('notices').appendChild(d)}

/* ================= TABS ================= */
var TABS=['stream','chain','kamus','action','dunia','sehat','arsip'];
function openTab(name){
 for(var i=0;i<TABS.length;i++){
  var t=TABS[i];
  var tab=document.querySelector('.tab[data-p="'+t+'"]');
  var pnl=$('p-'+t);
  var on=(t==name);
  if(tab)tab.classList.toggle('on',on);
  if(pnl)pnl.classList.toggle('on',on)}
 if(name=='chain')renderWire();
 if(name=='arsip')renderArsip()}
(function(){
 var tabs=document.querySelectorAll('.tab');
 for(var i=0;i<tabs.length;i++){
  (function(el){el.onclick=function(){openTab(el.getAttribute('data-p'))}})(tabs[i])}})();

/* ================= KAWAT (rantai port + nilai live /wire) ================= */
var WIRE=null;
function shortU(v){var s=(''+v).split('http://').join('').split('https://').join('');return s.length>34?s.slice(0,32)+'…':s}
function wireRow(k,desc,live,cls){
 var h='<div class="wrow'+(cls?' on':'')+'"><span class=wk>#'+k+'</span> <span class=wna>'+live.port+'</span>';
 if(desc)h+=' <span class=warrow>—</span> '+desc;
 if(live.n)h+=' <span class=warrow>·</span> '+live.n;
 return h+'</div>'}
function renderWire(){fetch('/wire').then(function(r){return r.json()}).then(function(j){
 WIRE=j;var w=$('wire');if(!j||!j.kamus){w.innerHTML='— /wire tidak tersedia —';return}
 var K=j.kamus;
 function nv(k){var st=K[k];if(!st)return {port:'?',n:''};
  var vals=st.nilai||{},ps=[];
  for(var vk in vals){var vv=(''+vals[vk]).split('http://').join('');
   ps.push(vk+'='+((vv.length>34)?vv.slice(0,32)+'…':vv))}
  return {port:st.port,n:ps.length?ps.join(' · '):''}}
 var h='';
 h+=wireRow('CONFIG-BIN','loker bin di APK: config_BS.properties → <span class=whl>setting_BS_Android.bin</span> (native ambil sekali di boot) <span class=wlock>TERKUNCI APK</span>',nv('CONFIG-BIN'));
 h+=wireRow('CONFIG-SERVER','isi bin kunci <span class=whl>url+update</span>: index-native.html + upgrade/all.zip <span class=wedit>EDIT LIVE (bin)</span>',nv('CONFIG-SERVER'),1);
 h+=wireRow('LOGIN-SERVER','isi bin <span class=whl>loginPort+loginWebPort</span>: loginchecknative + loginClient (TSSocketClient) <span class=wedit>EDIT LIVE</span>',nv('LOGIN-SERVER'),1);
 h+=wireRow('MAIN-SERVER','serverItem.url ACK GetServerList — verify XXTEA "verification" + handler.process <span class=wedit>EDIT LIVE</span>',nv('MAIN-SERVER'),1);
 h+=wireRow('CHAT-SERVER','serverItem.chaturl = ACK registChat _chatServerUrl <span class=wedit>EDIT LIVE</span>',nv('CHAT-SERVER'),1);
 h+=wireRow('DUNGEON-SERVER','serverItem.dungeonurl / myTeamServerSocketUrl ACK enterGame <span class=wedit>EDIT LIVE</span>',nv('DUNGEON-SERVER'),1);
 h+=wireRow('SDK-SERVER','QHinfo (APK) — 33 path SDK <span class=wlock>TERKUNCI APK</span>',nv('SDK-SERVER'));
 h+=wireRow('LOGGER','dashboard debug — fallback 4001 · monitor = android/data/server/monitor/ <span class=wedit>EDIT LIVE</span>',nv('LOGGER'));
 w.innerHTML=h;
 var up=[],bs=j.binds||{};
 for(var bk in bs)if(String(bs[bk]).indexOf('OK')>=0)up.push(bk);
 $('ports').innerHTML='<span class=wok>PORT HIDUP:</span> '+(up.join(' · ')||'-')}).catch(function(){})}

/* ================= KAMUS ================= */
var KAMUS=[
 ['TSSocketClient','4 klien socket game: <b>loginClient</b> · <b>mainClient</b> · <b>chatClient</b> · <b>dungeonClient</b>'],
 ['handler.process','semua request game: emit 42<id>["handler.process",{type,action,…}] → ACK 43<id>[{ret,data,serverTime,server0Time}]'],
 ['data (ACK)','JSON STRING (opsional LZString UTF-16) — client JSON.parse(data) — bukan objek langsung'],
 ['verify','challenge server → client (new TEA).encrypt(n,"verification") → ACK {ret:0} — kunci literal "verification"'],
 ['serverItem','{serverId,url,chaturl,dungeonurl,worldRoomId,guildRoomId,teamChatRoomId,teamDungeonChatRoom} — dipilih dari ACK GetServerList'],
 ['registChat','tiap 3 dtk ke login: ACK _success:true → serverItem.chaturl=_chatServerUrl + 4 roomId → clientStartChat'],
 ['myTeamServerSocketUrl','kunci ACK enterGame — MENIMPA serverItem.dungeonurl untuk dungeonClient'],
 ['loginchecknative','HTTP native (bukan socket) → loginServer+loginWebPort dari isi bin'],
 ['SaveUserEnterInfo','reportToLoginEnterInfo() ke socket LOGIN pasca enterGame → destroy login — TIDAK terkirim = loginSuccessCallBack gugur sebelum baris ini'],
 ['跳转','ts.runScene("OverScene",FIRSTENTER) — dijalankan SETELAH UserDataParser.saveUserData(e) selesai tanpa exception'],
 ['UserDataParser.saveUserData','parser kontrak dunia (panel DUNIA) — absen kunci wajib = exception = 跳转 tidak pernah terjadi'],
 ['ErrorHandler.ShowErrorTips','ret≠0 → tips error (ret "38" = reload, "22" = battle log)'],
 ['egret.Logger.showInfoLog / serverDebugLog','console game ([Logger]/[TEST]) — Log_Clean=false mengaktifkan → console → capture'],
 ['Log_Clean','kunci index-native.html — mod membalik true→false saat penyajian (logger game hidup)'],
 ['socket.io EIO=3','frame: 0 open · 2/3 ping/pong · 42 emit · 43 ack · 5 upgrade — polling → websocket upgrade'],
 ['Notify','satu-satunya jalur server→client (Kickout → runScene("Login") + toast id8)'],
 ['GetServerList','ACK {serverList[],history[]} — 1 server lokal + history[]'],
 ['enterGame','{type:"user",action:"enterGame",loginToken,userId,serverId,version:"1.0",language,gameVersion}']];
function renderKamus(){var b=$('kamusBody'),h='';
 for(var i=0;i<KAMUS.length;i++){var k=KAMUS[i];
  h+='<tr><td class=k>'+k[0]+'</td><td>'+k[1]+'</td></tr>'}
 b.innerHTML=h}

/* ================= ACTION — peta handler.process ↔ ACK ================= */
var ROWS={},ORDER=[],lastSeqA=0;
function framesOf(x){
 var out=[],re=/(kirim|terima)(?: \((\d+) B\)| (\d+):)4([23])(\d+)\[/g,m;
 while((m=re.exec(x))){
  var br=x.indexOf('[',m.index+m[0].length-1);
  if(br<0)continue;
  var end=x.indexOf(' · ',br);if(end<0)end=x.length;
  var frame=x.slice(br,end);
  out.push({dir:m[1],len:+(m[2]||m[3]||0),cmd:'4'+m[4],id:m[5],frame:frame,at:m.index})}
 return out}
function analyzeEntry(e){
 var fs=framesOf(e.extra||'');
 for(var i=0;i<fs.length;i++){var f=fs[i];
  var bag=bagOf(e),key=bag+'#'+f.id;
  if(f.cmd=='42'){
   if(!ROWS[key]){ROWS[key]={bag:bag,id:f.id,seq:e.seq,time:hhmm(e)};ORDER.push(key)}
   var row=ROWS[key];
   row.emit={len:f.len,frame:f.frame};
   try{var a=JSON.parse(f.frame);
    if(a[0]=='handler.process'){row.type=a[1]&&a[1].type;row.action=a[1]&&a[1].action}
    else row.action=a[0]}catch(t){}}
  else if(f.cmd=='43'){
   if(!ROWS[key]){ROWS[key]={bag:bag,id:f.id,seq:e.seq,time:hhmm(e),emit:null};ORDER.push(key)}
   var row2=ROWS[key];
   row2.ack={len:f.len,frame:f.frame,seq:e.seq,time:hhmm(e)};
   try{var env=JSON.parse(f.frame);var ev=env&&env[0];
    row2.ret=(ev&&ev.ret!==undefined)?ev.ret:'';
    row2.compress=!!(ev&&ev.compress);
    ingestDunia(row2,ev)}catch(t2){}}
 }
 if(e.kind=='CLIENT')CLIENTN++;
 var mm=(e.msg||'')+' '+(e.path||'');
 var m404=mm.match(/404 ([A-Za-z0-9_+.]+)/);
 if(m404)L404[m404[1]]=(L404[m404[1]]||0)+1;
 for(var p=0;p<PIPES.length;p++){var pi=PIPES[p];
  if(pi.re.test(e.msg||'')||pi.re.test(e.extra||'')){pi.line=lineHead(itemOf(e))+mainOf(e);pi.seq=e.seq;pi.ok=!/GAGAL|BELUM|tidak mengalir|tidak terjadi/.test(pi.line)}}
}
function statusOf(r){
 if(!r.emit)return r.ack?'ACK':'—';
 if(!r.ack)return 'DIAM';
 return 'ACK'}

function renderAction(){var b=$('actionBody'),h='',start=Math.max(0,ORDER.length-400);
 var nAck=0,nDiam=0,nBad=0;
 for(var i=start;i<ORDER.length;i++){var r=ROWS[ORDER[i]];
  var st=statusOf(r);
  if(st=='ACK'){nAck++;if(r.ret!==0&&r.ret!=='0'&&r.ret!=='')nBad++}
  else if(st=='DIAM')nDiam++;
  var chip=st=='ACK'?(r.ret===0||r.ret==='0'?'<span class="chip c-ok">ret 0</span>':'<span class="chip c-no">ret '+esc(r.ret)+'</span>')
   :st=='DIAM'?'<span class="chip c-empty">DIAM</span>':'<span class="chip c-run">menunggu</span>';
  h+='<tr><td>'+(r.ack?r.ack.time:r.time)+'</td><td class=k style="color:'+(BG[r.bag]||'#8fa3b8')+'">'+r.bag+'</td><td>'+esc((r.type||'?')+' / '+(r.action||'?'))+'</td><td>#'+r.id+'</td><td>'+((r.ack&&r.ack.len)||'')+'</td><td>'+chip+'</td></tr>'}
 b.innerHTML=h||'<tr><td colspan=6 style="color:#55677a">belum ada handler.process di stream</td></tr>';
 $('bdg-action').textContent=ORDER.length;
 $('actionSum').innerHTML='<b>'+ORDER.length+'</b> action · ACK <b>'+nAck+'</b> · DIAM <b>'+nDiam+'</b> · ret≠0 <b>'+nBad+'</b> — pasangan 42↔43 dibaca dari stream. <span class=bad>DIAM</span> = file ACK kosong/hilang: <b>main-server/&lt;type&gt;/&lt;action&gt;.json</b> (login: <b>login-server/&lt;nama&gt;.json</b>) — isi file = jawaban; edit live.'}

/* ================= DUNIA — kontrak saveUserData ================= */
var WORLD=null,lastSeqA=0,KONTRAK=[
 ['user',1,'userId dari n._id (812402)'],
 ['hangup',1,'setOnHook — lastSection=n._curLess'],
 ['summon',1,'setSummon — _summonTimes:{} for..in aman'],
 ['totalProps',1,'n=e.totalProps._items'],
 ['currency',1,'ts.currency=e.currency — number'],
 ['superSkill',1,'ARRAY — initSuperSkill n<e.length'],
 ['heros',1,'HerosManager.readByData — n=e._heros'],
 ['scheduleInfo',1,'AllRefreshCount.initData — {} aman'],
 ['curMainTask',1,'setMianTask — Object.keys(e).length'],
 ['backpackLevel',0,'setBackpack'],
 ['backpack',0,'setBackpack — dipanggil tanpa guard di rantai parser'],
 ['sign',0,'setSign — dipanggil tanpa guard'],
 ['signIn',0,'setSignIn'],
 ['equip',0,'setEquip → EquipInfoManager.readByData (guarded)'],
 ['weapon',0,'setEquip (guarded)'],
 ['genki',0,'setEquip (guarded)'],
 ['counterpart',0,'setCounterpart — dipanggil tanpa guard'],
 ['teamTechnology',0,'setTeamTechnology — dipanggil tanpa guard'],
 ['teamTraining',0,'setTeamTraining — dipanggil tanpa guard'],
 ['team',0,'setTeam'],
 ['mainTask',0,'setMainTask'],
 ['heroSkin',0,'e.heroSkin&&setSkinData(e.heroSkin)'],
 ['cellgameHaveSetHero',0,''],
 ['dragonEquiped',0,''],
 ['vipLog',0,''],['cardLog',0,''],['guide',0,''],['guildName',0,''],
 ['clickSystem',0,'{,_clickSys}'],['giftInfo',0,'{_fristRecharge,_haveGotVipRewrd,_buyVipGiftCount,_onlineGift,…}'],
 ['monthCard',0,''],['recharge',0,''],['timesInfo',0,''],
 ['userDownloadReward',0,'{_isClick,_haveGotDlReward,_isBind,_haveGotBindReward}'],
 ['YouTuberRecruit',0,'{_hidden}'],['userYouTuberRecruit',0,''],['timeMachine',0,''],
 ['_arenaTeam',0,''],['_arenaSuper',0,''],['timeBonusInfo',0,''],['onlineBulletin',0,''],
 ['karinStartTime',0,''],['karinEndTime',0,''],['serverVersion',0,''],['serverOpenDate',0,''],
 ['lastTeam',0,'{_lastTeamInfo}'],['heroImageVersion',0,''],['superImageVersion',0,''],
 ['training',0,'padipata'],['warInfo',0,''],['userWar',0,''],['serverId',0,'number'],
 ['headEffect',0,''],['userBallWar',0,''],['ballWarState',0,''],['ballBroadcast',0,''],
 ['ballWarInfo',0,'{topMsg,point,signed,fieldId}'],['guildActivePoints',0,''],
 ['enableShowQQ',0,''],['showQQ',0,''],['showQQVip',0,''],['showQQImg1',0,''],['showQQImg2',0,''],['showQQUrl',0,''],
 ['hideHeroes',0,''],['expedition',0,''],['timeTrial',0,''],['timeTrialNextOpenTime',0,''],['retrieve',0,''],
 ['battleMedal',0,''],['shopNewHeroes',0,''],['teamDungeon',0,''],['teamDungeonTask',0,''],
 ['teamDungeonSplBcst',0,''],['teamDungeonNormBcst',0,''],['teamDungeonHideInfo',0,''],
 ['teamDungeonInvitedFriends',0,''],['myTeamServerSocketUrl',0,'MENIMPA serverItem.dungeonurl → dungeonClient'],
 ['gemstone',0,''],['questionnaires',0,''],['resonance',0,''],['fastTeam',0,''],
 ['forbiddenChat',0,''],['gravity',0,''],['littleGame',0,''],
 ['globalWarBuffTag',0,''],['globalWarLastRank',0,''],['globalWarBuff',0,''],['globalWarBuffEndTime',0,''],
 ['imprint',0,''],['checkin',0,''],['userGuild',0,''],['userGuildPub',0,''],['guildLevel',0,''],
 ['guildTreasureMatchRet',0,''],['dungeon',0,''],['templeLess',0,''],
 ['broadcastRecord',0,'chatJoinRecord _record (opsional)'],['summonLog',0,'setSummomLogList'],['newUser',0,'opsional — analytics']];
function ingestDunia(row,ev){
 if(!ev)return;
 if(row.action!='enterGame')return;
 if(!(ev.ret===0||ev.ret==='0'))return;
 var d=ev.data;
 if(typeof d!='string')return;
 if(ev.compress){WORLD={at:row.ack?row.ack.time:'',compressed:true};return}
 var w=null;try{w=JSON.parse(d)}catch(t){return}
 WORLD={at:row.ack?row.ack.time:'',obj:w,keys:Object.keys(w)}}
function statOf(w,k){
 if(!w||!w.obj)return [null,''];
 if(!(k in w.obj))return ['no','TIDAK ADA'];
 var v=w.obj[k];
 if(v===null||v===''||((typeof v==='object')&&!Array.isArray(v)&&!Object.keys(v).length)||(Array.isArray(v)&&!v.length))return ['empty','KOSONG'];
 if(v===0)return ['empty','0'];
 return ['ok','']}
function shortJson(v){try{var s=JSON.stringify(v);return s.length>70?s.slice(0,68)+'…':s}catch(t){return ''}}
function renderDunia(){var b=$('duniaBody');
 if(!WORLD||!WORLD.obj){
  $('duniaSum').innerHTML=WORLD&&WORLD.compressed?'ACK enterGame terakhir TERKOMPRESI (LZString) — panel browser tidak membongkar; unduh /download':'belum ada ACK enterGame terbaca — masuk game sampai handler.process user/enterGame; panel membaca data dari ACK 43[id]';
  b.innerHTML='';$('bdg-dunia').textContent='0/'+KONTRAK.length;return}
 var w=WORLD.obj,nOk=0,nEm=0,nNo=0,nW=0,nWok=0,h='';
 for(var i=0;i<KONTRAK.length;i++){var k=KONTRAK[i],name=k[0],st=statOf(w,name);
  if(k[1])nW++;
  if(st[0]=='ok'){nOk++;if(k[1])nWok++}else if(st[0]=='empty')nEm++;else if(st[0]=='no')nNo++;
  var chip=st[0]=='ok'?'<span class="chip c-ok">ADA</span>':st[0]=='empty'?'<span class="chip c-empty">KOSONG</span>':'<span class="chip c-no">TIDAK ADA</span>';
  var isi=shortJson(w[name]);
  h+='<tr><td class=k>'+esc(name)+(k[1]?' <span class="chip c-wajib">WAJIB</span>':'')+'</td><td>'+chip+'</td><td>'+esc(isi)+'</td><td style="color:#55677a">'+k[2]+'</td></tr>'}
 b.innerHTML=h;
 $('bdg-dunia').textContent=nOk+'/'+KONTRAK.length;
 $('duniaSum').innerHTML='ACK enterGame @'+esc(WORLD.at||'?')+' · <b>WAJIB '+nWok+'/9</b> (absen = exception → 跳转 tidak pernah terjadi) · kontrak <b>'+KONTRAK.length+'</b> kunci: <b>'+nOk+'</b> ADA · '+nEm+' KOSONG · <span class=bad>'+nNo+'</span> TIDAK ADA<br>跳转 = ts.runScene("OverScene") dijalankan SETELAH parser selesai. Kunci TIDAK ADA = bagian dunia kosong — isi lewat <b>main-server/data/userState.json</b> (edit live, tanpa rebuild).'}

/* ================= SEHAT — pipa capture + 404 ================= */
var PIPES=[
 {name:'console wrap (window.console diganti)',re:/console wrap:/,ok:null,line:''},
 {name:'ExternalInterface hook (egret)',re:/ExternalInterface hook/,ok:null,line:''},
 {name:'io trap (Manager.onpacket/Socket.onevent)',re:/io trap/,ok:null,line:''},
 {name:'jembatan game (global TSSocketClient…)',re:/jembatan game/,ok:null,line:''},
 {name:'Log_Clean (logger game on/off)',re:/Log_Clean=/,ok:null,line:''},
 {name:'CrashHook (crash Java)',re:/CrashHook/,ok:null,line:''},
 {name:'capture client terinjeksi (5050)',re:/capture client terinjeksi/,ok:null,line:''},
 {name:'watcher 🎯 pasca-ACK enterGame',re:/🎯/,ok:null,line:''},
 {name:'extract server_root (bs/monitor)',re:/extract server_root/,ok:null,line:''}];
var CLIENTN=0,L404={};
function renderSehat(){var b=$('sehatBody'),h='',nOk=0,nBad=0,nNone=0;
 for(var i=0;i<PIPES.length;i++){var p=PIPES[i];
  var chip,dst;
  if(!p.line){chip='<span class="chip c-no">TIDAK TERLIHAT</span>';dst='<span style="color:#55677a">belum ada barisnya di stream</span>';nNone++}
  else if(p.ok){chip='<span class="chip c-ok">OK</span>';dst=p.line;nOk++}
  else{chip='<span class="chip c-no">MASALAH</span>';dst=p.line;nBad++}
  h+='<tr><td class=k>'+p.name+'</td><td>'+chip+'</td><td style="color:#93a7b9">'+esc(dst)+'</td></tr>'}
 b.innerHTML=h;
 $('sehatSum').innerHTML='pipa <b>'+nOk+'</b> OK · <span class=bad>'+nBad+'</span> MASALAH · '+nNone+' belum terlihat · aliran console game sesi ini: <b>'+CLIENTN+'</b> event (CLIENT).<br>'+(CLIENTN==0?'<span class=bad>console game TIDAK mengalir</span> — baris dalam game (error JS saat 跳转) tidak terlihat. Capture v5 hidup di dex → perbaikan pipa tangkap butuh REBUILD. Yang terlihat: sisi server (ACTION/DUNIA) + crash Java (CrashHook).':'console game mengalir — 💥 jserror dengan stack akan tampak di STREAM.')+'<br>跳转 = runScene("OverScene") setelah saveUserData — jika DUNIA WAJIB lengkap tapi 🎯 tetap "tidak terjadi", penyebab di luar kontrak kunci (butuh 💥 stack untuk menamai barisnya).';
 var ks=[],l4=$('lost404');for(var k in L404)ks.push(k+(L404[k]>1?' ×'+L404[k]:''));
 l4.textContent=ks.length?ks.join(' · '):'— belum ada 404 —'}

/* ================= ARSIP ================= */
function arsipCount(){var n=0;for(var k in ENT)n++;return n}
function renderArsip(){var b=$('arsipBody'),h=[],seqs=[];
 for(var k in ENT)seqs.push(+k);
 seqs.sort(function(a,b2){return a-b2});
 var cap=Math.min(seqs.length,20000);
 for(var i=0;i<cap;i++){var e=ENT[seqs[i]];var it=itemOf(e);
  h.push(esc(lineHead(it)+it.main))}
 b.innerHTML=h.join('<br>')||'— kosong —';
 $('bdg-arsip').textContent=arsipCount()}

/* ================= refresh terpadu ================= */
function refreshPanels(){
 renderAction();renderDunia();renderSehat()}

/* ================= POLL ================= */
function url(){return '/logs?mode=all&limit=1000&since='+S.since}
function poll(){
 if(!S.auto){setTimeout(poll,500);return}
 fetch(url()).then(function(r){return r.json()}).then(function(j){
  if(j.gap&&j.entries.length)note('nt-w','octagon','GAP: sebagian entri tidak muat di memori — arsip disk tetap utuh');
  if(j.entries.length){append(j.entries);S.since=j.seqNewest}
  var tot=(j.droppedGlobal||0)+(j.droppedPort||0);
  if(tot>0&&tot!==lastDrop){lastDrop=tot;note('nt-e','octagon','buffer penuh: '+tot+' entri terbuang — arsip disk tetap utuh')}
  pollN++;if(pollN%3==0)renderCrash();if(pollN%8==1)renderWire();
  setTimeout(poll,1200);
 }).catch(function(){setTimeout(poll,3000)})}
$('arsipBtn').onclick=renderArsip;
document.title='DB LOCAL SERVER :'+location.port;
paintIcons();renderKamus();renderCrash();renderWire();poll();
