/* MONITOR — dashboard 4000, nuansa natural (no version label, no tabs).
 * ONE stream: HH:MM icon message · verbatim NDJSON · details shown inline ·
 * no ×N merge · copy = exact render. Data from /logs + /crash only.
 *
 * v3 LABEL — aturan owner: "kalau error ya katakan error, kalau config
 * salah ya katakan salah pada log, semua tertangkap dan jelas sesuai
 * bahasa main.min.js". Baris kini MENYEBUT statusnya sendiri:
 *   ERROR         — baris itu sendiri faktanya gagal (field level/status/
 *                   error/stack dari logger, teks FAILED · corrupted ·
 *                   MISSING · not found · seed failed · bind FAILED ·
 *                   ret N≠0 · "result":false · client never sent '5' ·
 *                   console.error game · jserror · media/xhr/fetch gagal)
 *   CONFIG-SALAH  — file config/data server faktanya salah saat diminta:
 *                   404 pada .json/.bin · seed file kosong (".json empty")
 *                   → EVENT (no ack) · no file to answer · file missing ·
 *                   SDK-CONFIG corrupted/write failed · dataFile
 *                   missing/corrupt (userState) · ❓ login (bin tanpa
 *                   loginPort)
 *   WARN          — console.warn game · longtask · EXCESSIVE_RESOURCE_USAGE
 * Label HANYA diambil dari fakta baris itu sendiri — metadata logger dan
 * teks yang sudah ada — NOL tafsiran, NOL baris sintetis. Bahasa isi baris
 * tetap asli (main.min.js verbatim, Mandarin tetap Mandarin). Baris sehat
 * tanpa label — termasuk "— 0 KB" (fakta dex: sizeOf membulatkan <100000 B
 * ke floor KB, jadi "0 KB" = file < 1 KB BERISI konten, bukan kosong).
 *
 * v4 — dari paste owner 17:48 ("ini error server yg config salah" +
 * CrashHook "lebih dari sampah di pajang paling atas gak ada fungsi"):
 *   CONFIG-SALAH  — balasan enterGame adalah TEMPLATE KOSONG (fakta field
 *                   di payload itu sendiri: user._id "" · _nickName
 *                   "Player" · serverId 0 · heros._heros {} · backpack [])
 *                   — data server salah, bukan akun sungguhan
 *   ERROR         — WS close sesudah balasan template kosong (klien
 *                   menutup socket setelah menerima data kosong)
 *   HIDE          — 2 baris boot CrashHook disembunyikan dari stream
 *                   (perintah owner: sampah; NDJSON di disk tetap utuh) */
var S={since:0,q:'',auto:true,err:false};
var ENT={},MAXC=6000,pollN=0,LASTSUM='',CRASHLATEST='',lastDrop=-1;
var COPYL={};
function $(id){return document.getElementById(id)}
function esc(x){return (x==null?'':''+x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function svg(p){return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>'}
var IC={};
IC.flame=svg("<path d='M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z'/>");
IC.octagon=svg("<polygon points='7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2'/><line x1='12' y1='8' x2='12' y2='12'/><line x1='12' y1='16' x2='12.01' y2='16'/>");
IC.pause=svg("<rect x='6' y='4' width='4' height='16' rx='1'/><rect x='14' y='4' width='4' height='16' rx='1'/>");
IC.play=svg("<polygon points='5 3 19 12 5 21 5 3'/>");
IC.copy=svg("<rect x='9' y='9' width='13' height='13' rx='2' ry='2'/><path d='M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'/>");
function ic(n){return IC[n]||IC.octagon}
function paintIcons(){var all=document.querySelectorAll('[data-ic]');
 for(var i=0;i<all.length;i++)all[i].innerHTML=ic(all[i].getAttribute('data-ic'));
 $('pause').innerHTML=ic(S.auto?'pause':'play');
 $('errf').innerHTML=ic('octagon');
 $('copy').innerHTML=ic('copy')}
/* ---- icon + main text: fields from NDJSON as-is; old archive rows fall back ---- */
function iconOf(e){return e.icon?e.icon:emojiOf(e)}
function mainOf(e){return (e.msg!=null&&e.msg!=='')?e.msg:mainText(e)}
function maskTok(v){return (''+v).replace(/\b[0-9a-f]{32}\b/g,function(m){return m.slice(0,6)+'…'+m.slice(-4)})}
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
/* ---- FALLBACK for old archive rows (no msg) — server words as-is ---- */
function emojiOf(e){
 var k=e.kind||'',m=e.method||'',p=''+(e.path||''),x=''+(e.extra||'');
 if(k=='WATCH')return m=='N2'?'\uD83D\uDED1':'\u23F3';
 if(k=='CLIENT')return '\uD83D\uDC1E';
 if(k=='CRASH')return '\uD83D\uDC1E';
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
function fmtB(n){n=n||0;if(n>=1e6)return (n/1e6).toFixed(1)+' MB';if(n>=1000)return (n/1000).toFixed(1)+' KB';return n+' B'}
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
/* ---- v3 LABEL: klasifikasi dari fakta baris itu sendiri ---- */
var ERRW=/FAILED|failed|corrupted|\bcorrupt\b|MISSING|not found|not responding|never sent|not started the WS probe|— FAIL|login-server error|connection failed|seed failed|open failed|start failed|write failed|bind FAILED/;
var CFGW=/SDK-CONFIG (corrupted|write failed)|dataFile missing\/corrupt|❓ login|\.json empty|\.bin empty|no file to answer|file missing/;
function rowText(e){
 return (e.msg!=null&&e.msg!=='')?(''+e.msg):((''+(e.error||''))+' '+(''+(e.respPreview||''))+' '+(''+(e.reqPreview||''))+' '+(''+(e.extra||'')))}
function factText(e){
 return rowText(e)+' '+(''+(e.error||''))+' '+(''+(e.respPreview||''))+' '+(''+(e.extra||''))+' '+(''+(e.stack||''))}
function baseOf(p){var s=''+(p||''),i=s.lastIndexOf('/');return i>=0?s.slice(i+1):s}
function isCfgPath(e){
 return /\.(json|bin)($|\?)/i.test(baseOf(e.path||''))||/\.(json|bin)(\s|$)/i.test(''+(e.msg||''))}
function retNonZero(t){
 var m=t.match(/\bret (\d+)/);if(m&&+m[1]!==0)return true;
 m=t.match(/"ret":(\d+)/);if(m&&+m[1]!==0)return true;
 return false}
/* ---- v4: enterGame template kosong = CONFIG-SALAH · WS close sesudahnya = ERROR · boot CrashHook = hidden (perintah owner) ---- */
var CLSO={},TG=false;
var CLSW=/WS[ \u00B7]*(close|closed|ended)/;
var HIDE=/CrashHook installed|default uncaught handler replaced/;
function hidden(e){
 return HIDE.test(''+(e.msg||''))||HIDE.test(''+(e.path||''))||HIDE.test(''+(e.extra||''))}
function hasRet0(s){return s.indexOf('"ret":0')>=0||s.indexOf('ret 0')>=0}
function isTemplateAck(t){
 if((''+t).indexOf('enterGame')<0)return false;
 var s=(''+t).replace(/\\/g,'');
 if(!hasRet0(s))return false;
 return s.indexOf('_id":""')>=0
  &&s.indexOf('_nickName":"Player"')>=0
  &&s.indexOf('"serverId":0')>=0
  &&s.indexOf('"heros":{"_heros":{}}')>=0
  &&s.indexOf('"backpack":[]')>=0}
function preTrack(e){
 var t=factText(e);
 if(isTemplateAck(t)){TG=true;CLSO[e.seq]='CONFIG';return}
 if(TG&&CLSW.test(t)){TG=false;CLSO[e.seq]='ERROR'}}
function classify(e){
 var pre=CLSO[e.seq];if(pre)return pre;
 if(e.kind=='CRASH')return 'ERROR';
 if((e.level||'')=='ERROR')return 'ERROR';
 if((e.level||'')=='WARN')return 'WARN';
 if((e.status||0)>=400)return isCfgPath(e)?'CONFIG':'ERROR';
 var t=factText(e);
 if(CFGW.test(t))return 'CONFIG';
 if(t.indexOf('EVENT (no ack)')>=0)return /\.json empty|\.bin empty|no file to answer|file missing/.test(t)?'CONFIG':'ERROR';
 if(retNonZero(t))return 'ERROR';
 if(t.indexOf('"result":false')>=0&&t.indexOf('"note"')<0&&e.port==9530)return 'ERROR';
 if((e.error||'').length)return 'ERROR';
 if((e.stack||'').length)return 'ERROR';
 if(e.kind=='CLIENT'){
  var m=e.method||'',p=''+(e.path||'');
  if(m=='watchdog'&&p.indexOf('not responding')>=0)return 'ERROR'}
 if(ERRW.test(t))return 'ERROR';
 if(e.kind=='CLIENT'){
  var m2=e.method||'';
  if(m2=='longtask'||m2=='EXCESSIVE_RESOURCE_USAGE'||m2.indexOf('warn')>=0)return 'WARN'}
 return null}
function labelOf(cls){
 return cls=='CONFIG'?'CONFIG-SALAH':cls}
/* ---- details shown directly under the line (no click) ---- */
function detailsOf(e){
 var out=[];
 if(e.msg!=null&&e.msg!==''){
  if(e.error)out.push('error: '+e.error);
  if(e.reqPreview)out.push('request: '+e.reqPreview);
  if(e.respPreview)out.push('response: '+e.respPreview);
  if(e.stack)out.push('stack: '+e.stack);
  var x2=maskTok(e.extra||'');
  if(x2&&(x2.indexOf('sid=')>=0||x2.indexOf('EVENT (no ack)')==0||x2.indexOf('frame:')>=0||x2.indexOf('DECODED-XOR')>=0))out.push(x2);
  return out}
 var extra=maskTok(e.extra||'');
 if(e.reqPreview)out.push('request: '+e.reqPreview);
 if(e.respPreview)out.push('response: '+e.respPreview);
 if(e.error)out.push('error: '+e.error);
 if(e.stack)out.push('stack: '+e.stack);
 if(extra&&extra.indexOf('DECODED-XOR')<0)out.push(extra);
 else if(extra.indexOf(' | DECODED-XOR: ')>=0){
  var i3=extra.indexOf(' | DECODED-XOR: '),hd=extra.substring(0,i3);
  if(hd)out.push(hd);
  var ls=extra.substring(i3+' | DECODED-XOR: '.length).split('\n');
  for(var j=0;j<ls.length;j++)out.push('DECODED-XOR: '+ls[j])}
 else if(extra)out.push(extra);
 return out}
/* ---- line = HH:MM icon LABEL message (label only when the row is one) ---- */
function hhmm(e){return (''+(e.time||'')).substring(11,16)}
function lineHead(it){
 return it.time+' '+it.icon+' '}
function lineText(it){
 return lineHead(it)+(it.label?it.label+' ':'')+it.main}
function itemOf(e){
 var cls=classify(e);
 var icon=iconOf(e);
 var dim=(icon=='\uD83D\uDCA4');
 var warn=(cls=='WARN');
 return {seq:e.seq,time:hhmm(e),icon:icon,err:cls=='ERROR',cfg:cls=='CONFIG',dim:dim,warn:warn,
  label:cls?labelOf(cls):null,cls:cls,
  main:mainOf(e)}}
function itemLines(it){
 return [lineText(it)]}
function itemHtml(it){
 var ls=(''+it.main).split('\n');
 var lb=it.label?'<span class="lb lb-'+(it.cls=='CONFIG'?'c':(it.cls=='WARN'?'w':'e'))+'">'+esc(it.label)+'</span> ':'';
 var rc=it.err?' r':(it.cfg?' c':(it.warn?' y':''));
 var h='<div class="ev'+rc+'"><span class=tm>'+esc(it.time)+'</span> <span class=em>'+it.icon+'</span> '+lb+'<span class=em>'+esc(ls[0])+'</span>';
 for(var i=1;i<ls.length;i++)h+='<div class=sub>'+esc(ls[i])+'</div>';
 return h}
function pushEntry(e,emit){
 var it=itemOf(e);COPYL[e.seq]=itemLines(it);emit(it)}
function entryLines(e){
 var it=itemOf(e);
 return [lineText(it)]}
function normPath(p){return (''+p).replace(/[?&](rnd|v)=[^&]*/g,'')}
function isDup(e){return false}
function copyLines(e){
 if(hidden(e))return [];
 if(COPYL[e.seq])return COPYL[e.seq];
 return entryLines(e)}
function emitItem(it){
 var tb=$('tb');
 var div=document.createElement('div');
 var rc=it.err?' r':(it.cfg?' c':(it.warn?' y':''));
 div.className='ln'+rc+(it.dim?' dim':'');
 div.setAttribute('data-seq',it.seq);
 div.innerHTML=itemHtml(it)+detailHtml(it.seq);
 tb.appendChild(div)}
function detailHtml(seq){
 var e=ENT[seq];if(!e)return '';
 var ds=detailsOf(e);if(!ds.length)return '';
 var w='<div class=dtl>';
 for(var i=0;i<ds.length;i++){w+='<div class=dl>'+esc(ds[i])+'</div>'}
 return w+'</div>'}
function append(list){var tb=$('tb'),sc=$('p-stream')||$('stream');
 var pin=sc.scrollTop+sc.clientHeight>=sc.scrollHeight-60;
 function emitA(it){emitItem(it);LASTSUM=lineText(it)}
 for(var i=0;i<list.length;i++){
  var e=list[i];
  if(hidden(e))continue;
  ENT[e.seq]=e;
  preTrack(e);
  pushEntry(e,emitA);
 }
 var rs=tb.children;var over=rs.length-MAXC;
 for(var j2=0;j2<over;j2++)tb.removeChild(rs[0]);
 applyFilter();
 if(LASTSUM)$('sum').innerHTML='<b>last:</b> '+esc(LASTSUM);
 if(pin)sc.scrollTop=sc.scrollHeight}
function plainText(e){var it=itemOf(e);return lineText(it)}
/* ---- filter & copy (text = EXACT rendered text) ---- */
function isBad(e){return classify(e)!=null}
function pass(e){
 if(hidden(e))return false;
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
 w.innerHTML='<div class=ch>'+ic('octagon')+' 💥 CRASH — '+esc(j.latest.name)+' ('+Math.round(j.latest.bytes/1024)+' KB)</div><div class=cd>java crash in the game process — raw report:</div><pre>'+esc(t)+'</pre>';
 w.style.display='block'}).catch(function(){})}
function flashSum(msg){$('sum').innerHTML='<b>'+esc(msg)+'</b>';
 setTimeout(function(){if(LASTSUM)$('sum').innerHTML='<b>last:</b> '+esc(LASTSUM)},4000)}
function fallbackCopy(txt,done){
 var ta=document.createElement('textarea');ta.value=txt;
 ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);
 ta.focus();ta.select();
 try{if(document.execCommand('copy'))done();else flashSum('copy failed — use the /download archive')}
 catch(e){flashSum('copy failed — use the /download archive')}
 document.body.removeChild(ta)}
function doCopy(){var rows=$('tb').children,out=[],n=0;
 for(var i=0;i<rows.length;i++){var e=ENT[rows[i].getAttribute('data-seq')];
  if(e&&pass(e)){var ls=copyLines(e);for(var j=0;j<ls.length;j++)out.push(ls[j]);n++}}
 if(!out.length){flashSum('empty — no lines pass the filter');return}
 var txt=out.join('\n');
 var done=function(){flashSum('copied '+n+' lines — paste into the dev chat')};
 if(navigator.clipboard&&navigator.clipboard.writeText){
  navigator.clipboard.writeText(txt).then(done,function(){fallbackCopy(txt,done)})}
 else fallbackCopy(txt,done)}
$('q').oninput=function(){S.q=$('q').value.toLowerCase();applyFilter()};
$('errf').onclick=function(){S.err=!S.err;
 $('errf').classList.toggle('erron',S.err);applyFilter();
 flashSum(S.err?'ERROR / CONFIG-SALAH filter on — showing problem lines only':'filter off — showing all')};
$('copy').onclick=doCopy;
$('pause').onclick=function(){S.auto=!S.auto;
 $('pause').innerHTML=ic(S.auto?'pause':'play');
 $('cursor').style.display=S.auto?'inline-block':'none';
 $('pausemark').textContent=S.auto?'':'paused — auto update stopped'};
function note(c2,icon,txt){var d=document.createElement('div');d.className='nt '+c2;d.innerHTML=ic(icon)+'<span> '+txt+'</span>';$('notices').appendChild(d)}
function url(){return '/logs?mode=all&limit=1000&since='+S.since}
function poll(){
 if(!S.auto){setTimeout(poll,500);return}
 fetch(url()).then(function(r){return r.json()}).then(function(j){
  if(j.gap&&j.entries.length)note('nt-w','octagon','GAP: some entries did not fit in memory — the disk archive stays complete');
  if(j.entries.length){append(j.entries);S.since=j.seqNewest}
  var tot=(j.droppedGlobal||0)+(j.droppedPort||0);
  if(tot>0&&tot!==lastDrop){lastDrop=tot;note('nt-e','octagon','buffer full: '+tot+' entries dropped — the disk archive stays complete')}
  pollN++;if(pollN%3==0)renderCrash();
  setTimeout(poll,1200);
 }).catch(function(){setTimeout(poll,3000)})}
document.title='DB LOCAL SERVER :'+location.port;
paintIcons();
poll();
