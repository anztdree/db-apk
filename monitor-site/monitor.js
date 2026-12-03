var S={since:0,q:'',auto:true,err:false};
var ENT={},MAXC=3000,pollN=0,LASTSUM='',CRASHLATEST='',lastDrop=-1;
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
var BG={'SISTEM':'#8fa3b8','SDK-SERVER':'#e0b34d','LOGIN-SERVER':'#59d98c','MAIN-SERVER':'#4fc3dd','CHAT-SERVER':'#c792ea','DUNGEON-SERVER':'#f2994a'};
function bagOf(e){
 if(e.bagian)return e.bagian;
 return bagianOf(e)}
function bagianOf(e){
 if(e.port==9530)return 'SDK-SERVER';
 if(e.port==5051)return 'LOGIN-SERVER';
 if(e.port==5052)return 'MAIN-SERVER';
 if(e.port==5053)return 'CHAT-SERVER';
 if(e.port==5054)return 'DUNGEON-SERVER';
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
function factSep(s){var out=[],d=0,cur='';
 for(var i=0;i<s.length;i++){var c=s.charAt(i);
  if(c=='(')d++;
  if(c==')')d=d>0?d-1:0;
  if((c==','||c==';')&&d==0){var t=cur.trim();if(t)out.push(t);cur=''}
  else cur+=c}
 var t2=cur.trim();if(t2)out.push(t2);
 return out.join(' · ')}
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
 var h='<div class="ev'+(it.err?' r':'')+'"><span class=tm>'+esc(it.time)+'</span> <span class=bg style="color:'+(BG[it.bagian]||'#8fa3b8')+'">['+esc(it.bagian)+']</span> <span class=em>'+it.icon+'</span> <span class=em>'+esc(ls[0])+'</span>';
 for(var i=1;i<ls.length;i++)h+='<div class=sub>'+esc(ls[i])+'</div>';
 return h}
function pushEntry(e,emit){
 var it=itemOf(e);COPYL[e.seq]=itemLines(it);emit(it)}
function entryLines(e,dup){
 var it=itemOf(e);
 var out=[lineHead(it)+it.main];
 return out}
function normPath(p){return (''+p).replace(/[?&](rnd|v)=[^&]*/g,'')}
function dupKey(e){
 var k=e.kind||'';
 if(k!='HTTP'&&k!='WS')return null;
 if((e.status||0)>=400)return null;
 var pv=e.respPreview;if(!pv)return null;
 return e.port+' '+normPath(e.path)+' '+(e.respLen||0)+' '+pv}
function isDup(e){var k=dupKey(e);if(k==null)return false;
 if(SEEN[k])return true;SEEN[k]=1;return false}
function copyLines(e){
 if(COPYL[e.seq])return COPYL[e.seq];
 return entryLines(e,isDup(e))}
function textLines(list){
 var out=[];
 for(var i=0;i<list.length;i++){
  var ls=itemLines(itemOf(list[i]));
  for(var j=0;j<ls.length;j++)out.push(ls[j])}
 return out}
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
function append(list){var tb=$('tb'),sc=$('stream');
 var pin=sc.scrollTop+sc.clientHeight>=sc.scrollHeight-60;
 function emitA(it){emitItem(it);LASTSUM=lineHead(it)+it.main}
 for(var i=0;i<list.length;i++){
  var e=list[i];ENT[e.seq]=e;
  pushEntry(e,emitA);
 }
 var rs=tb.children;var over=rs.length-MAXC;
 for(var j2=0;j2<over;j2++)tb.removeChild(rs[0]);
 applyFilter();
 if(LASTSUM)$('sum').innerHTML='<b>terakhir:</b> '+esc(LASTSUM);
 if(pin)sc.scrollTop=sc.scrollHeight}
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
function renderWire(){fetch('/wire').then(function(r){return r.json()}).then(function(j){
 var w=$('wire');if(!j||!j.kamus){w.innerHTML='';return}
 var h='',K=j.kamus,order=['CONFIG-BIN','CONFIG-SERVER','LOGIN-SERVER','MAIN-SERVER','CHAT-SERVER','DUNGEON-SERVER','SDK-SERVER','LOGGER'];
 for(var i=0;i<order.length;i++){var k=order[i],st=K[k];if(!st)continue;
  h+='<div class=wl><span class=wk>#'+k+'</span> <span class=wna>'+st.port+'</span> — ';
  var nv=[],vals=st.nilai||{};
  for(var vk in vals){var vv=(''+vals[vk]).split('http://').join('');
   nv.push(vk+'='+((vv.length>28)?vv.slice(0,26)+'…':vv))}
  h+=(nv.length?nv.join(' · '):'—')+'</div>'}
 var up=[],bs=j.binds||{};
 for(var bk in bs)if(String(bs[bk]).indexOf('OK')>=0)up.push(bk);
 h+='<div class=wl><span class=wok>PORT HIDUP:</span> '+(up.join(' · ')||'-')+'</div>';
 w.innerHTML=h}).catch(function(){})}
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
document.title='DB LOCAL SERVER :'+location.port;
paintIcons();renderCrash();renderWire();poll();
