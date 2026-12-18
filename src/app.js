/* Birdseye Companion · demo app */
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ESC_MIN=5; /* minutes before an unacknowledged act alert escalates */

/* ---------- colours, same scale as Birdseye ---------- */
const STOPS=[[0,[48,209,160]],[2.5,[155,225,93]],[5,[255,214,10]],[7,[255,159,10]],[8.8,[255,69,58]],[10,[255,40,70]]];
function rgb(v){v=clamp(v,0,10);for(let i=1;i<STOPS.length;i++){if(v<=STOPS[i][0]){const[a,ca]=STOPS[i-1],[b,cb]=STOPS[i];const t=(v-a)/(b-a||1);return ca.map((c,j)=>Math.round(c+(cb[j]-c)*t))}}return STOPS[5][1]}
const col=v=>`rgb(${rgb(v).join(',')})`;
const colA=(v,a)=>`rgba(${rgb(v).join(',')},${a})`;
const band=v=>v>=8.8?'Severe':v>=7?'High':v>=5?'Elevated':v>=2.5?'Guarded':'Low';
const f1=v=>(Math.round(v*10)/10).toFixed(1);

/* ---------- state ---------- */
const SK='beco_v1';
let S;try{S=JSON.parse(localStorage.getItem(SK))}catch(e){}
function fresh(){return{mode:'avi',t0:{},ack:{},steps:{},desk:{},read:{},duty:true,tier:'aw',lockDet:{avi:'full',bal:'min'},crit:true,call:true}}
if(!S||!S.t0)S=fresh();
const save=()=>{try{localStorage.setItem(SK,JSON.stringify(S))}catch(e){}};
let V={tab:'alerts',stack:[]};
const M=()=>MODES[S.mode];
function ensureT0(m){if(!S.t0[m])S.t0[m]=Date.now();save()}
ensureT0(S.mode);
const T0=()=>S.t0[S.mode];
const atOf=a=>T0()-a.ago*60e3;
const now=()=>Date.now();

function ago(ts){const m=Math.max(0,Math.round((now()-ts)/60e3));if(m<1)return'just now';if(m<60)return m+' min ago';const h=Math.floor(m/60);return h+' h '+(m%60?m%60+' min ':'')+'ago'}
const hm=ts=>new Date(ts).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
function inH(h){if(h<.5)return'now';const t=new Date(now()+h*36e5);const d=new Date();const dd=Math.round((new Date(t.toDateString())-new Date(d.toDateString()))/864e5);const day=dd===0?'today':dd===1?'tomorrow':t.toLocaleDateString('en-GB',{weekday:'short'});return`${day} ${hm(t)}`}

/* alert state */
function ackOf(a){if(S.ack[S.mode+a.id])return{by:'You',ts:S.ack[S.mode+a.id]};if(a.pre)return{by:a.pre.by,role:a.pre.role,ts:T0()-a.pre.ago*60e3};return null}
function escState(a){if(a.lvl!=='act'||ackOf(a))return null;const dl=atOf(a)+ESC_MIN*60e3;const left=dl-now();return{left,gone:left<=0}}
const mmss=ms=>{ms=Math.max(0,ms);const s=Math.ceil(ms/1e3);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const isRead=a=>S.read[S.mode+a.id]||ackOf(a);
const stepKey=(a,i)=>S.mode+a.id+'#'+i;
function peakOf(series){let p=series[0];for(const x of series)if(x[1]>p[1])p=x;return{h:p[0],v:p[1]}}
const ALL=()=>M().alerts;
const byId=id=>ALL().find(a=>a.id===id);

/* ---------- icons ---------- */
const I={
 bell:'<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 crew:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.2a3 3 0 0 1 0 5.6M18 14a6 6 0 0 1 3 6"/>',
 plane:'<path d="M10.2 20.5 12 16l1.8 4.5M4 13l8-2.2L20 13M12 3c.9 0 1.5 1.5 1.5 3v12.5h-3V6c0-1.5.6-3 1.5-3Z"/>',
 hotel:'<path d="M3 20V6M3 16h18v4M21 16v-4a3 3 0 0 0-3-3h-7v7"/><circle cx="7" cy="11.5" r="2"/>',
 ap:'<path d="M12 3v18M5 9l7-3 7 3M7 21h10"/><circle cx="12" cy="12" r="2"/>',
 people:'<circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="7" r="2.5"/><circle cx="12" cy="11" r="2.5"/><path d="M2 19a5 5 0 0 1 8-3.5M22 19a5 5 0 0 0-8-3.5M7 21a5 5 0 0 1 10 0"/>',
 cyber:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v3"/>',
 shield:'<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z"/>',
 signal:'<path d="M12 12v9M8.5 8.5a5 5 0 0 1 7 0M5.6 5.6a9 9 0 0 1 12.8 0"/><circle cx="12" cy="12" r="1.3"/>',
 ship:'<path d="M3 15h18l-2.5 5h-13L3 15ZM6 15V9h12v6M12 9V4M9 6h6"/>',
 bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
 flame:'<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4.5 2-7 2 1 3 3 3 4 1-2 1-5 1-8Z"/>',
 rail:'<rect x="6" y="3" width="12" height="13" rx="3"/><path d="M6 10h12M9 20l-2 2M15 20l2 2M9 13.5h.01M15 13.5h.01"/>',
 truck:'<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
 desk:'<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
 phone:'<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2"/>',
 check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 back:'<path d="m15 18-6-6 6-6"/>',
 chev:'<path d="m9 6 6 6-6 6"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 expand:'<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
 nav:'<path d="M3 11 21 3l-8 18-2-8-8-2Z"/>',
 web:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
 hand:'<path d="M7 11V5.5a1.5 1.5 0 0 1 3 0V11M10 10V4a1.5 1.5 0 0 1 3 0v6M13 10V5.5a1.5 1.5 0 0 1 3 0V12M16 9.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8L3 16.5a1.6 1.6 0 0 1 2.4-2L7 16"/>',
 dots:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
 lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 face:'<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9v1.5M15 9v1.5M12 9v4h-1M9 16a4.5 4.5 0 0 0 6 0"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>'};
const ic=(k,o='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${o}>${I[k]||I.shield}</svg>`;

/* ---------- maps (same Web Mercator frame as Birdseye) ---------- */
const MW=2000,MY84=938.6004,MR=MW/(2*Math.PI),RAD=Math.PI/180;
function proj(lat,lon){lat=clamp(lat,-85,85);return[MW/2+MW*lon/360,MY84-MR*Math.log(Math.tan(Math.PI/4+lat*RAD/2))]}
function frame(bbox,w,h){const[s,wl,n,e]=bbox;const a=proj(n,wl),b=proj(s,e);let x0=a[0],y0=a[1],x1=b[0],y1=b[1];
 const bw=x1-x0,bh=y1-y0,ar=w/h;if(bw/bh>ar){const nh=bw/ar;y0-=(nh-bh)/2;y1=y0+nh}else{const nw=bh*ar;x0-=(nw-bw)/2;x1=x0+nw}
 return{x0,y0,x1,y1,k:(x1-x0)/w}}
const kmU=(km,lat)=>km/(111.32*Math.cos(lat*RAD))*MW/360;
const LK={route:['#8bdbf7','4 3',1.6],cable:['#83ddd5','',2],gas:['#d6a2ff','',2],data:['#7fa7ff','2 3',1.4],rail:['#e6edf5','5 3',1.8],road:['#ffd60a','',1.8]};
function mapSVG(spec,w,h,opt={}){
 const F=frame(spec.bbox,w,h),k=F.k,vb=`${F.x0} ${F.y0} ${F.x1-F.x0} ${F.y1-F.y0}`;
 let g='';
 for(const[cc,a,b,c,d,p]of GEO){if(c<F.x0||a>F.x1||d<F.y0||b>F.y1)continue;g+=`<path d="${p}"/>`}
 let z='',l='',p='',t='';
 const fs=(opt.fs||10.5)*k;
 const lab=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||fs}" fill="${o.c||'#dfe8f1'}" ${o.anc?`text-anchor="${o.anc}"`:''} paint-order="stroke" stroke="#0d1622" stroke-width="${3*k}" stroke-linejoin="round" font-weight="${o.w||500}">${esc(s)}</text>`;
 for(const it of spec.items||[]){
  if(it.type==='zone'){const[x,y]=proj(...it.ll),r=Math.max(kmU(it.km,it.ll[0]),7*k),c=col(it.v);
   z+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${colA(it.v,.20)}" stroke="${c}" stroke-width="${1.3*k}" ${it.dash?`stroke-dasharray="${4*k} ${3*k}"`:''}/>`;
   if(it.pulse)z+=`<circle class="pulse" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${1.5*k}"/>`}
  else if(it.type==='line'){const L=LK[it.kind]||LK.route;const pts=it.pts.map(q=>proj(...q));
   l+=`<polyline points="${pts.map(q=>q.join(',')).join(' ')}" fill="none" stroke="${L[0]}" stroke-width="${L[2]*k}" ${L[1]?`stroke-dasharray="${L[1].split(' ').map(v=>v*k).join(' ')}"`:''} stroke-linecap="round" opacity=".95"/>`;
   if(it.lbl&&!opt.nolbl){const m=pts[Math.floor((pts.length-1)/2)],n2=pts[Math.floor((pts.length-1)/2)+1]||m;const mx=(m[0]+n2[0])/2,my=(m[1]+n2[1])/2;t+=lab(mx+5*k,my-5*k,it.lbl,{c:L[0],fs:fs*.92})}}
  else if(it.type==='pt'){const[x,y]=proj(...it.ll);
   if(it.kind==='ship'){p+=`<path d="M${x} ${y-7*k} L${x+5*k} ${y+5*k} L${x} ${y+2.5*k} L${x-5*k} ${y+5*k}Z" fill="#ff4a79" stroke="#fff" stroke-width="${.8*k}"/>`}
   else{const cc=it.kind==='ap'?'#8bdbf7':it.kind==='port'?'#83ddd5':it.kind==='city'?'#bdc9d8':'#ffffff';p+=`<circle cx="${x}" cy="${y}" r="${(it.quiet?2.4:3.2)*k}" fill="${cc}" stroke="#0d1622" stroke-width="${1.2*k}"/>`}
   if(!opt.nolbl&&!it.quiet)t+=lab(x+6*k,y-6*k,it.lbl,{w:600})}}
 return`<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect x="${F.x0}" y="${F.y0}" width="${F.x1-F.x0}" height="${F.y1-F.y0}" fill="#112030"/><g fill="#223346" stroke="rgba(110,140,168,.5)" stroke-width="${.7*k}" stroke-linejoin="round">${g}</g>${z}${l}${p}${t}</svg>`}

/* proximity view for a place (crew hotel): distances to scale, no street map */
function proxSVG(P,w,h){const cx=w/2,cy=h/2+6,px=Math.min(w,h)/2/360; /* px per metre, 360 m radius */
 const ang=(P.dir-90)*RAD,ix=cx+Math.cos(ang)*P.dist*px,iy=cy+Math.sin(ang)*P.dist*px;
 let s=`<svg viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#112030"/>`;
 for(const r of[100,250,500])s+=`<circle cx="${cx}" cy="${cy}" r="${r*px}" fill="none" stroke="rgba(139,219,247,.18)" stroke-dasharray="3 4"/><text x="${cx-r*px*.71-4}" y="${cy+r*px*.71+4}" text-anchor="end" font-size="10" fill="rgba(242,245,248,.45)">${r} m</text>`;
 s+=`<circle cx="${ix}" cy="${iy}" r="${P.cordon*px}" fill="rgba(255,69,58,.16)" stroke="#ff453a" stroke-dasharray="4 3"/><circle class="pulse" cx="${ix}" cy="${iy}" r="7" fill="none" stroke="#ff453a" stroke-width="1.5"/><circle cx="${ix}" cy="${iy}" r="5" fill="#ff453a"/>`;
 s+=`<text x="${ix+10}" y="${iy-10}" font-size="11" font-weight="600" fill="#ffb3ad">Police cordon</text>`;
 s+=`<line x1="${cx}" y1="${cy}" x2="${ix}" y2="${iy}" stroke="rgba(255,255,255,.35)" stroke-dasharray="2 3"/><text x="${(cx+ix)/2+8}" y="${(cy+iy)/2+12}" font-size="11" fill="#dfe8f1" font-weight="600">${P.dist} m</text>`;
 s+=`<rect x="${cx-7}" y="${cy-7}" width="14" height="14" rx="3" fill="#8bdbf7" stroke="#0d1622" stroke-width="1.5"/><text x="${cx}" y="${cy+24}" text-anchor="middle" font-size="11" font-weight="600" fill="#dfe8f1">Crew hotel · 3 crew</text>`;
 s+=`<text x="${w-12}" y="20" text-anchor="end" font-size="11" fill="rgba(242,245,248,.55)">N ↑</text></svg>`;return s}

/* sparkline */
function spark(series,w=300,h=46,opt={}){const pk=peakOf(series);const X=hh=>hh/72*w,Y=v=>h-4-(v/10)*(h-8);
 const pts=series.map(([a,b])=>[X(a),Y(b)]);const d='M'+pts.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join(' L');
 const c=col(pk.v);const id='g'+Math.random().toString(36).slice(2,7);
 return`<svg class="${opt.cls||'spark'}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".32"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>
 ${opt.mini?'':[24,48].map(x=>`<line x1="${X(x)}" y1="0" x2="${X(x)}" y2="${h}" stroke="rgba(255,255,255,.07)"/>`).join('')}
 <path d="${d} L${w} ${h} L0 ${h}Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${opt.mini?1.5:2}" vector-effect="non-scaling-stroke"/>
 ${opt.mini?'':`<circle cx="${X(pk.h)}" cy="${Y(pk.v)}" r="3.5" fill="${c}"/><circle cx="2" cy="${Y(series[0][1])}" r="3.5" fill="#fff"/>`}</svg>`}

/* ---------- screen chrome ---------- */
const phone=$('#phone');
/* iOS standalone: use the full screen height so nothing is left empty under the tab bar */
(function(){const sa=navigator.standalone||matchMedia('(display-mode: standalone)').matches;if(!sa)return;const de=document.documentElement;de.classList.add('pwa');
 const fit=()=>{const port=matchMedia('(orientation: portrait)').matches;const a=screen.width,b=screen.height;const h=/iP(hone|od|ad)/.test(navigator.userAgent)?(port?Math.max(a,b):Math.min(a,b)):innerHeight;de.style.setProperty('--fullh',Math.max(h,innerHeight)+'px')};
 fit();addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,300))})();
function topBar(){const m=M();return`<div class="top"><div class="brand"><img src="${LOGO_FULL}" alt="" style="height:26px;width:29px;object-fit:cover;object-position:left"><div><b>Birdseye</b><small>Companion</small></div></div>
 <button class="modesw" data-x="mode"><i class="${S.duty?'':'off'}" style="${S.duty?'':'background:var(--ink4);box-shadow:none'}"></i>${esc(m.name)}${ic('down')}</button></div>`}
function tabBar(){const n=ALL().filter(a=>a.lvl==='act'&&!ackOf(a)).length;
 const b=(k,l,i)=>`<button data-tab="${k}" class="${V.tab===k?'on':''}">${ic(i)}${k==='alerts'&&n?`<span class="bd">${n}</span>`:''}${l}</button>`;
 return`<div class="tabs">${b('alerts','Alerts','bell')}${b('sits','Situations','layers')}${b('me','Me','user')}</div>`}

function overall(){const m=M();let cur={v:0},pk={v:0};
 for(const a of ALL()){if(a.lvl==='info')continue;if(a.v>cur.v)cur={v:a.v,a};const p=peakOf(a.series);if(p.v>pk.v)pk={v:p.v,h:p.h,a}}
 for(const s of m.sits){if(s.s[0][1]>cur.v)cur={v:s.s[0][1],s};const p=peakOf(s.s);if(p.v>pk.v)pk={v:p.v,h:p.h,s}}
 return{cur,pk}}

/* ---------- alerts tab ---------- */
function alertCard(a){const ak=ackOf(a),es=escState(a),pk=peakOf(a.series);
 let foot='';
 if(es)foot=es.gone?`<span class="esc gone">${ic('phone','width="13" height="13"')} Escalated to ${esc(M().deputyShort)}</span>`:`<span class="esc" data-esc="${a.id}">${ic('clock','width="13" height="13"')} Escalates in ${mmss(es.left)}</span>`;
 else if(ak)foot=`<span class="ackd">✓ ${ak.by==='You'?'You acknowledged':esc(ak.by)+' is on it'}</span>`;
 if(S.desk[S.mode+a.id])foot+=`<span class="dsk">${ic('desk','width="13" height="13"')} On your desk</span>`;
 return`<button class="ac ${a.lvl} ${a.lvl!=='act'&&ak?'done':''}" data-al="${a.id}"><div class="h"><span class="tag ${a.lvl}">${a.lvl.toUpperCase()}</span>${esc(a.cat)}<span style="margin-left:auto">${ago(atOf(a))}</span></div>
 <div class="t">${esc(a.title)}</div><div class="s">${esc(a.exp[0][1])} · ${esc(a.exp[0][2])}</div>
 <div class="f"><span class="sc" style="--c:${col(a.v)}">${f1(a.v)}</span><span>${pk.v>a.v+.2?`→ ${f1(pk.v)} ${pk.h?'in '+pk.h+' h':''}`:band(a.v)}</span>${foot}${!isRead(a)?'<span class="unr"></span>':''}</div></button>`}
function vAlerts(){const m=M(),o=overall();const all=ALL();
 const left=T0()-m.leftMin*60e3;const nNew=all.filter(a=>atOf(a)>left);
 const act=all.filter(a=>a.lvl==='act'),watch=all.filter(a=>a.lvl==='watch'),info=all.filter(a=>a.lvl==='info');
 const drv=o.cur.a?o.cur.a.title:o.cur.s.t,pdrv=o.pk.a?(o.pk.a.cat):o.pk.s.t;
 const showW=S.tier!=='a';
 return`${topBar()}<div class="scroll" id="sc">
 <div class="over" style="--c:${col(o.cur.v)};--pc:${col(o.pk.v)};--ca:${colA(o.cur.v,.13)}">
  <div class="lbl">${esc(m.domain)} risk · ${esc(m.client)}</div>
  <div class="row" style="margin-top:6px"><div><div class="big">${f1(o.cur.v)}</div></div><div style="padding-bottom:4px"><div class="band">${band(o.cur.v)}</div><div class="tr">now</div></div>
  <div class="pk"><div class="lbl">Peak 72 h</div><b>${f1(o.pk.v)}</b><div class="tr">${o.pk.h?inH(o.pk.h):'now'}</div></div></div>
  <div class="drv"><b style="color:var(--ink)">Driver:</b> ${esc(drv)}${o.pk.v>o.cur.v?`<br><b style="color:var(--ink)">Peak:</b> ${esc(pdrv)}`:''}</div></div>
 <div class="since"><span class="duty ${S.duty?'':'off'}"></span><span>${S.duty?'On duty':'Off duty'} · away from your desk for <b>${Math.floor((now()-left)/36e5)} h ${Math.round((now()-left)/6e4)%60} min</b> · ${nNew.length} new</span></div>
 <div class="sec">Act<span class="n">${act.length}</span></div>${act.map(alertCard).join('')||'<div class="empty">Nothing that needs action</div>'}
 ${showW?`<div class="sec">Watch<span class="n">${watch.length}</span></div>${watch.map(alertCard).join('')}`:`<div class="empty">Watch alerts are muted on this phone (Me › Notify me for).</div>`}
 ${info.length?`<div class="sec">Information</div>${info.map(alertCard).join('')}`:''}
 <div class="foot">Demonstration scenario · simulated data<br>Full picture, map layers and forecasts stay on your Birdseye workstation.</div></div>${tabBar()}`}

/* ---------- alert detail ---------- */
function exRow([k,b,s]){return`<div class="ex"><div class="ic">${ic(k)}</div><div><b>${esc(b)}</b><span>${esc(s)}</span></div></div>`}
function stepRow(a,s,i){const st=S.steps[stepKey(a,i)];let small=s.d?`<small>${esc(s.d)}</small>`:'';let right='';
 if(st){small=`<small class="okc">✓ ${esc(s.res)} · ${hm(st)}</small>`;
  if(s.replies){const el=(now()-st)/1e3;const got=s.replies.filter(r=>el>=r[0]);small+=got.map(r=>`<small class="okc">${esc(r[1])}</small>`).join('');
   small+=got.length<s.replies.length?`<small>${got.length} of ${s.replies.length} answered…</small>`:`<small class="okc"><b>All ${s.replies.length} crew safe</b></small>`}}
 else if(s.desk)right=`<span class="pill desk">${ic('desk','width="12" height="12" style="vertical-align:-2px"')} At desk</span>`;
 else if(s.one)right=`<button class="pill" data-step="${a.id}#${i}">${esc(s.one)}</button>`;
 return`<div class="st ${st?'dn':''}"><span class="n">${st?'✓':i+1}</span><div class="tx">${esc(s.t)}${small}</div>${right}</div>`}
function vAlert(id){const a=byId(id);if(!a)return vAlerts();const m=M();S.read[S.mode+a.id]=now();save();
 const ak=ackOf(a),es=escState(a),pk=peakOf(a.series),dk=S.desk[S.mode+a.id];
 let ban='';
 if(es)ban=es.gone?`<div class="banner">${ic('phone')}<div><b>Escalated to ${esc(m.deputyShort)}.</b> Acknowledge to take it back.</div></div>`:`<div class="banner">${ic('clock')}<div><b>Not acknowledged.</b> Escalates to ${esc(m.deputyShort)} in <b data-esc="${a.id}">${mmss(es.left)}</b>.</div></div>`;
 else if(ak&&ak.by!=='You')ban=`<div class="banner ok">${ic('check')}<div><b>${esc(ak.by)}</b> (${esc(ak.role)}) acknowledged ${ago(ak.ts)} and is on it.</div></div>`;
 if(dk)ban+=`<div class="banner cy">${ic('desk')}<div><b>Waiting on ${esc(m.desk.name)}</b>, ${esc(m.desk.place)}. Birdseye opens this alert, map zoomed in, when you sign in.</div></div>`;
 const team=(a.teamNow||[]);
 let mapH='';
 if(a.prox)mapH=`<div class="map" style="height:190px">${proxSVG(a.prox,358,190)}<a class="exp" href="https://www.openstreetmap.org/?mlat=${a.prox.ll[0]}&mlon=${a.prox.ll[1]}#map=17/${a.prox.ll[0]}/${a.prox.ll[1]}" target="_blank" rel="noopener" title="Open street map">${ic('nav')}</a><span class="cap">Distances to scale · no street map</span></div>`;
 else if(a.map)mapH=`<div class="map" data-full="${a.id}">${mapSVG(a.map,358,178)}<button class="exp" data-full="${a.id}">${ic('expand')}</button><span class="cap">${esc(a.map.caption||'Locator')}</span></div>`;
 else mapH=`<div class="nomap">${esc(a.nomap||'')}</div>`;
 const todo=a.steps.length;
 return`<div class="nav" id="nv"><button class="bk" data-x="back">${ic('back')}Alerts</button><span class="ttl"></span></div>
 <div class="scroll fade-in" id="sc" style="padding-bottom:calc(84px + var(--sab))"><div class="dt">
  <div class="meta"><span class="tag ${a.lvl}">${a.lvl.toUpperCase()}</span>${esc(a.cat)} · ${ago(atOf(a))}</div>
  <h2>${esc(a.title)}</h2>${ban}
  <p class="what">${esc(a.what)}</p>
  <div class="kv"><div style="--c:${col(a.v)}"><small>Now</small><span class="sv">${f1(a.v)}</span></div><div style="--c:${col(pk.v)}"><small>Peak</small><span class="sv">${f1(pk.v)}</span><div style="font-size:11px;color:var(--ink3)">${pk.h?inH(pk.h):'now'}</div></div><div><small>When</small><b style="font-size:12.5px">${esc(a.win)}</b></div></div>
  <div class="blk"><div class="hd">Why it matters to you</div>${a.exp.map(exRow).join('')}${mapH}</div>
  <div class="blk"><div class="hd">72 h outlook<span>${esc(a.lik)} · confidence ${esc(a.conf)}</span></div><div style="padding:0 12px 10px">${spark(a.series)}<div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--ink4)"><span>Now</span><span>+24 h</span><span>+48 h</span><span>+72 h</span></div></div></div>
  ${todo?`<div class="blk"><div class="hd">First steps<span>from your playbook</span></div>${a.steps.map((s,i)=>stepRow(a,s,i)).join('')}</div>`:''}
  ${team.length?`<div class="blk"><div class="hd">Also on this</div>${team.map(t=>`<div class="tm"><span class="av">${esc(t[0])}</span><div><b>${esc(t[1])}</b><br><span>${esc(t[2])}</span></div></div>`).join('')}</div>`:''}
  <div class="blk"><div class="hd">Based on<span>${a.src.length} source${a.src.length>1?'s':''}</span></div><div class="src">${a.src.map(s=>`<div><em>${esc(s[0])}</em><span>${esc(s[1])}</span></div>`).join('')}</div></div>
  <div class="foot" style="margin-bottom:10px">Situation detail, signals, map layers and the decision log are on Birdseye.</div>
 </div></div>
 <div class="act-bar">${!ak||(ak.by!=='You'&&a.lvl==='act'&&!ak)?'':''}
  ${ackOf(a)?`<button class="btn sq s2" data-x="more" data-id="${a.id}" aria-label="More">${ic('dots')}</button><button class="btn pri" data-x="desk" data-id="${a.id}">${ic('desk')}Get to Birdseye</button>`
   :`<button class="btn sq s2" data-x="more" data-id="${a.id}" aria-label="More">${ic('dots')}</button><button class="btn s2" data-x="desk" data-id="${a.id}">${ic('desk')}Birdseye</button><button class="btn pri" data-x="ack" data-id="${a.id}">${ic('check')}Acknowledge</button>`}
 </div>`}

/* full-screen locator */
function showFull(id){const a=byId(id);if(!a||!a.map)return;const r=phone.getBoundingClientRect();const w=r.width,h=r.height-120;
 const el=document.createElement('div');el.className='full fade-in';
 const kinds=new Set(a.map.items.map(i=>i.kind||i.type));
 const lg=[['zone','Threat area, colour = RiskScore','rgba(255,159,10,.7)'],['route','Your flights','#8bdbf7'],['cable','Power cable','#83ddd5'],['gas','Gas pipeline','#d6a2ff'],['data','Data cable','#7fa7ff'],['rail','Rail','#e6edf5'],['road','Road','#ffd60a'],['ship','Vessel of interest','#ff4a79'],['ap','Airport','#8bdbf7'],['port','Port','#83ddd5']].filter(x=>kinds.has(x[0]));
 el.innerHTML=`<div class="nav sh"><button class="bk" data-x="closefull">${ic('back')}Back</button><span class="ttl">${esc(a.title)}</span></div><div style="flex:1;position:relative;overflow:hidden"><div style="position:absolute;inset:0">${mapSVG(a.map,w,h,{fs:12})}</div></div><div class="lg">${lg.map(x=>`<span><i style="background:${x[2]}"></i>${x[1]}</span>`).join('')}<span style="width:100%;color:var(--ink4)">${esc(a.map.caption||'Locator only. Layers, timeline and measuring are on Birdseye.')}</span></div>`;
 
 phone.appendChild(el)}

/* ---------- situations tab ---------- */
function vSits(){const m=M();const sits=[...m.sits].sort((a,b)=>b.s[0][1]-a.s[0][1]);
 const items=sits.filter(s=>s.ll).map(s=>({type:'zone',ll:s.ll,km:S.mode==='avi'?260:38,v:s.s[0][1],pulse:s.al&&byId(s.al).lvl==='act'?1:0}));
 return`${topBar()}<div class="scroll" id="sc"><div class="h1">Situations</div>
 <div class="ovmap">${mapSVG({bbox:m.overview.bbox,items},358,200,{nolbl:1})}<span class="cap" style="position:absolute;left:10px;bottom:8px;font-size:10.5px;color:var(--ink3);background:rgba(16,25,37,.75);padding:2px 7px;border-radius:6px">${sits.length} active · colour = RiskScore now</span></div>
 <div class="sec">Ranked by RiskScore now<span class="n">${sits.length}</span></div>
 <div class="grp">${sits.map(s=>{const pk=peakOf(s.s);return`<button class="li" data-sit="${s.id}"><div style="min-width:0;flex:1"><div class="t">${esc(s.t)}</div><div class="s">${esc(s.r)}</div></div>${spark(s.s,54,22,{mini:1,cls:'mini'})}<div class="r" style="--c:${col(s.s[0][1])}"><b>${f1(s.s[0][1])}</b><small>peak ${f1(pk.v)}</small></div></button>`}).join('')}</div>
 <div class="foot">Situations are clusters of related signals, scored 0–10 for the next 72 hours.<br>Demonstration scenario · simulated data</div></div>${tabBar()}`}
function vSit(id){const m=M(),s=m.sits.find(x=>x.id===id);if(!s)return vSits();const pk=peakOf(s.s);
 return`<div class="nav"><button class="bk" data-x="back">${ic('back')}Situations</button></div><div class="scroll fade-in" id="sc"><div class="dt">
 <div class="meta">${esc(s.r)}</div><h2>${esc(s.t)}</h2><p class="what">${esc(s.what||'No alert for you in this situation right now. Birdseye keeps watching it and will alert you when your exposure or the score changes.')}</p>
 <div class="kv"><div style="--c:${col(s.s[0][1])}"><small>Now</small><span class="sv">${f1(s.s[0][1])}</span></div><div style="--c:${col(pk.v)}"><small>Peak</small><span class="sv">${f1(pk.v)}</span><div style="font-size:11px;color:var(--ink3)">${pk.h?inH(pk.h):'now'}</div></div><div><small>Band</small><b>${band(pk.v)}</b></div></div>
 <div class="blk"><div class="hd">72 h outlook</div><div style="padding:0 12px 10px">${spark(s.s)}</div></div>
 ${s.ll?`<div class="blk"><div class="hd">Where</div><div class="map">${mapSVG({bbox:[s.ll[0]-(S.mode==='avi'?6:1.3),s.ll[1]-(S.mode==='avi'?9:2.6),s.ll[0]+(S.mode==='avi'?6:1.3),s.ll[1]+(S.mode==='avi'?9:2.6)],items:[{type:'zone',ll:s.ll,km:S.mode==='avi'?160:28,v:pk.v}]},358,178)}<span class="cap">Locator</span></div></div>`:''}
 <div class="foot">Full assessment, signals and actors are on Birdseye.</div></div></div>`}

/* ---------- me tab ---------- */
function vMe(){const m=M();const seg=(k,opts,v)=>`<div class="seg">${opts.map(([val,l])=>`<button data-set="${k}" data-v="${val}" class="${v===val?'on':''}">${l}</button>`).join('')}</div>`;
 const tg=(k,v)=>`<span class="tg ${v?'on':''}" data-tg="${k}"></span>`;
 return`${topBar()}<div class="scroll" id="sc"><div class="h1">Me</div>
 <div class="grp"><div class="li"><span class="av" style="width:40px;height:40px;font-size:13px">ME</span><div><div class="t">${esc(m.role)}</div><div class="s">${esc(m.client)}${m.clientNote?' · '+esc(m.clientNote):''}</div></div></div>
  <button class="li" data-tg="duty"><div><div class="t">On duty</div><div class="s">${S.duty?'Alerts reach this phone':'Alerts go to '+esc(m.deputyShort)}</div></div>${tg('duty',S.duty)}</button></div>
 <div class="sec">Notify me for</div><div style="margin:0 16px 14px">${seg('tier',[['a','Act only'],['aw','Act and Watch']],S.tier)}</div>
 <div class="sec">Lock screen shows</div><div style="margin:0 16px 4px">${seg('lockDet',[['full','Full alert'],['min','Severity only']],S.lockDet[S.mode])}</div>
 <div style="margin:0 16px 14px;font-size:12px;color:var(--ink3)">${S.lockDet[S.mode]==='min'?'Nothing about the threat or your assets is visible on a locked phone.':'Title and your exposure are visible on a locked phone.'}</div>
 <div class="sec">If I don't respond</div><div class="grp">
  <button class="li" data-tg="crit"><div><div class="t">Act alerts break through silent mode</div><div class="s">Critical alert sound</div></div>${tg('crit',S.crit)}</button>
  <button class="li" data-tg="call"><div><div class="t">Call me after 3 minutes</div><div class="s">Automated voice call for act alerts</div></div>${tg('call',S.call)}</button>
  <div class="li"><div><div class="t">Escalate after ${ESC_MIN} minutes</div><div class="s">To ${esc(m.deputy)}</div></div></div></div>
 <div class="sec">My Birdseye workstation</div><div class="grp"><div class="li"><div class="ic" style="color:var(--cyan)">${ic('desk','width="22" height="22"')}</div><div><div class="t">${esc(m.desk.name)}</div><div class="s">${esc(m.desk.place)} · ${esc(m.desk.eta)}</div></div></div></div>
 <div class="sec">Demo</div><div style="margin:0 16px 8px">${seg('mode',[['avi','Aviation'],['bal','Baltic Corridor']],S.mode)}</div>
 <div class="grp"><button class="li" data-x="lock"><div><div class="t">Lock screen with a new alert</div><div class="s">Start of the demo story</div></div><span class="val">${ic('chev','width="16" height="16"')}</span></button>
  <button class="li" data-x="inapp"><div><div class="t">New alert while using the app</div><div class="s">Banner at the top</div></div><span class="val">${ic('chev','width="16" height="16"')}</span></button>
  <button class="li" data-x="reset"><div><div class="t" style="color:#ff8a80">Reset demo</div><div class="s">Clears acknowledgements and steps</div></div></button></div>
 <div class="foot">Birdseye Companion · Manukai · demonstration scenario with simulated data.<br>Settings are stored on this device only.</div></div>${tabBar()}`}

/* ---------- render ---------- */
let lastKey='';
function render(anim){const top=V.stack[V.stack.length-1];let h,key;
 if(top&&top.v==='alert'){h=vAlert(top.id);key='a'+top.id}else if(top&&top.v==='sit'){h=vSit(top.id);key='s'+top.id}
 else{key=V.tab;h=V.tab==='sits'?vSits():V.tab==='me'?vMe():vAlerts()}
 const keep=key===lastKey;const sc=$('#sc');const y=keep&&sc?sc.scrollTop:0;
 let el=phone.querySelector('.screen');if(!el){el=document.createElement('div');el.className='screen';phone.prepend(el)}
 el.innerHTML=h;lastKey=key;const ns=$('#sc');if(ns){ns.scrollTop=y;if(!keep&&anim==='back')ns.classList.add('fade-back');
  const nv=$('#nv');if(nv)ns.addEventListener('scroll',()=>{nv.classList.toggle('sh',ns.scrollTop>4);const tt=nv.querySelector('.ttl');if(tt){const a=top&&byId(top.id);tt.textContent=ns.scrollTop>70&&a?a.title:''}},{passive:true})}}

/* ---------- sheets, toast ---------- */
function toast(t){let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';phone.appendChild(e)}e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),2400)}
function sheet(html){closeSheet(true);const sc=document.createElement('div');sc.className='scrim';const sh=document.createElement('div');sh.className='sheet';sh.innerHTML='<div class="grab"></div>'+html;
 phone.append(sc,sh);requestAnimationFrame(()=>{sc.classList.add('on');sh.classList.add('on')});sc.addEventListener('click',()=>closeSheet())}
function closeSheet(now_){const sh=phone.querySelector('.sheet'),sc=phone.querySelector('.scrim');if(!sh)return;if(now_){sh.remove();sc&&sc.remove();return}sh.classList.remove('on');sc&&sc.classList.remove('on');setTimeout(()=>{sh.remove();sc&&sc.remove()},320)}
const opt=(x,i,b,s,extra='',on='')=>`<button class="opt ${on}" ${x}><span class="ic">${ic(i)}</span><span><b>${b}</b><span>${s}</span></span>${extra||`<span class="chev">${ic('chev','width="16" height="16"')}</span>`}</button>`;
function modeSheet(){sheet(`<h3>Switch demo</h3><p class="sub">Each demo has its own scenario, alerts and workstation.</p>
 ${opt('data-mode="avi"','plane','Aviation','Corvane Executive Aviation · fictional business jet operator','',S.mode==='avi'?'on':'')}
 ${opt('data-mode="bal"','ship','Baltic Corridor','Critical infrastructure · sea, rail, road, air, energy','',S.mode==='bal'?'on':'')}`)}
function deskSheet(id){const m=M(),a=byId(id),dk=S.desk[S.mode+id];
 const maps=m.desk.ll?`https://www.openstreetmap.org/directions?route=%3B${m.desk.ll[0]}%2C${m.desk.ll[1]}`:null;
 sheet(`<h3>Get to Birdseye</h3><p class="sub">Continue on a big screen with the full map, forecast and decision log.</p>
 ${opt(`data-x="senddesk" data-id="${id}"`,'desk',dk?`Waiting on ${esc(m.desk.name)}`:`Send to my workstation`,dk?`Opens this alert when you sign in at ${esc(m.desk.place)}`:`${esc(m.desk.name)} · ${esc(m.desk.place)}`,dk?`<span class="chev" style="color:var(--ok)">${ic('check','width="18" height="18"')}</span>`:'',dk?'on':'')}
 ${maps?`<a class="opt" href="${maps}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><span class="ic">${ic('nav')}</span><span><b>Directions to ${esc(m.desk.place)}</b><span>${esc(m.desk.eta)}</span></span><span class="chev">${ic('chev','width="16" height="16"')}</span></a>`:opt('data-x="noop"','nav',`${esc(m.desk.place)}`,esc(m.desk.eta))}
 ${opt(`data-x="call" data-who="${esc(m.desk2)}"`,'phone',`Call ${esc(m.desk2)}`,'Talk it through while you travel')}
 <a class="opt" href="${m.desk.web}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><span class="ic">${ic('web')}</span><span><b>Open Birdseye here</b><span>Full web app, best on a tablet or laptop</span></span><span class="chev">${ic('chev','width="16" height="16"')}</span></a>`)}
function moreSheet(id){const m=M(),a=byId(id);
 sheet(`<h3>${esc(a.title)}</h3><p class="sub">${esc(a.cat)} · ${ago(atOf(a))}</p>
 ${opt(`data-x="handover" data-id="${id}"`,'hand',`Hand over to ${esc(m.deputyShort)}`,'They get the alert with your note; escalation stops')}
 ${opt(`data-x="call" data-who="${esc(m.desk2)}"`,'phone',`Call ${esc(m.desk2)}`,'')}
 ${opt(`data-x="copy" data-id="${id}"`,'copy','Copy short brief','Title, exposure, window and first steps as text')}`)}

/* ---------- lock screen & notifications ---------- */
function pushAlert(){return ALL().find(a=>a.push)}
function notifHTML(a,ts){const min=S.lockDet[S.mode]==='min';
 return`<img src="${LOGO_APP}" alt=""><div style="min-width:0;flex:1"><div class="a"><b>BIRDSEYE</b><i>${ts?'now':''}</i></div>
 <div class="b">${a.lvl==='act'?'ACT':'WATCH'} · ${min?esc(M().name):esc(a.cat)}</div><div class="c">${min?'New alert. Unlock to view.':esc(a.lock)}</div></div>`}
function showLock(){closeSheet(true);{const t=$('#toast');t&&t.classList.remove('on')}const old=$('#lock');if(old)old.remove();
 /* restart the push alert so the escalation clock starts now */
 const a=pushAlert();S.t0[S.mode]=now();delete S.ack[S.mode+a.id];delete S.read[S.mode+a.id];
 Object.keys(S.steps).forEach(k=>{if(k.startsWith(S.mode+a.id+'#'))delete S.steps[k]});Object.keys(S.desk).forEach(k=>{if(k===S.mode+a.id)delete S.desk[k]});save();
 V={tab:'alerts',stack:[]};render();
 const d=new Date();const el=document.createElement('div');el.id='lock';
 el.innerHTML=`<button class="skip" data-x="unlock">Skip</button><div class="lk">${ic('lock')}</div><div class="dt0">${d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</div><div class="clk">${hm(d)}</div>
 <div class="faceid">${ic('face','width="74" height="74" stroke-width="1.2"')}</div>
 <div class="ns"><button class="nt" data-x="opennotif">${notifHTML(a,1)}</button><div class="nt stack">2 more from Birdseye</div></div><div class="hint">Tap the notification</div><div class="bar"></div>`;
 phone.appendChild(el);
 setTimeout(()=>{el.querySelectorAll('.nt').forEach(n=>n.classList.add('on'));try{navigator.vibrate&&navigator.vibrate([180,90,180])}catch(e){}},900)}
function unlock(open){const el=$('#lock');if(!el)return;el.classList.add('unl');
 setTimeout(()=>{if(open){V.stack=[{v:'alert',id:pushAlert().id}];render()}el.classList.add('gone');setTimeout(()=>el.remove(),500)},open?650:250)}
function inApp(){const m=M();const a=pushAlert();
 S.t0[S.mode]=now();delete S.ack[S.mode+a.id];delete S.read[S.mode+a.id];Object.keys(S.steps).forEach(k=>{if(k.startsWith(S.mode+a.id+'#'))delete S.steps[k]});delete S.desk[S.mode+a.id];save();
 V={tab:'alerts',stack:[]};render();
 let b=$('#iab');if(b)b.remove();b=document.createElement('div');b.id='iab';b.innerHTML=`<button class="nt" data-x="openiab">${notifHTML(Object.assign({},a),1).replace('Unlock to view.','Tap to view.')}</button>`;phone.appendChild(b);
 setTimeout(()=>b.classList.add('on'),400);try{navigator.vibrate&&navigator.vibrate([180,90,180])}catch(e){}
 setTimeout(()=>{b.classList.remove('on');setTimeout(()=>b.remove(),500)},7000)}

/* ---------- events ---------- */
phone.addEventListener('click',e=>{
 const t=e.target.closest('[data-x],[data-tab],[data-al],[data-sit],[data-step],[data-mode],[data-set],[data-tg],[data-full]');if(!t)return;
 if(t.dataset.tab){V.tab=t.dataset.tab;V.stack=[];render();return}
 if(t.dataset.al){V.stack.push({v:'alert',id:t.dataset.al});render();return}
 if(t.dataset.sit){const s=M().sits.find(x=>x.id===t.dataset.sit);V.stack.push(s&&s.al?{v:'alert',id:s.al}:{v:'sit',id:t.dataset.sit});render();return}
 if(t.dataset.full&&!e.target.closest('a')){showFull(t.dataset.full);return}
 if(t.dataset.mode){S.mode=t.dataset.mode;ensureT0(S.mode);V={tab:V.tab,stack:[]};save();closeSheet();render();toast(M().name+' demo');return}
 if(t.dataset.set){const k=t.dataset.set,v=t.dataset.v;if(k==='mode'){S.mode=v;ensureT0(v);toast(M().name+' demo')}else if(k==='lockDet')S.lockDet[S.mode]=v;else S[k]=v;save();render();return}
 if(t.dataset.tg){const k=t.dataset.tg;S[k]=!S[k];save();render();if(k==='duty')toast(S.duty?'On duty: alerts reach this phone':'Off duty: alerts go to '+M().deputyShort);return}
 if(t.dataset.step){const[id,i]=t.dataset.step.split('#');const a=byId(id);S.steps[stepKey(a,+i)]=now();save();render();toast(a.steps[+i].res);
  if(a.steps[+i].replies)a.steps[+i].replies.forEach(r=>setTimeout(()=>{if(lastKey==='a'+id)render()},r[0]*1e3+60));return}
 const x=t.dataset.x,id=t.dataset.id;
 if(x==='back'){V.stack.pop();render('back')}
 else if(x==='mode')modeSheet();
 else if(x==='ack'){S.ack[S.mode+id]=now();save();render();toast('Acknowledged. Escalation stopped.');setTimeout(()=>deskSheet(id),700)}
 else if(x==='desk')deskSheet(id);
 else if(x==='more')moreSheet(id);
 else if(x==='senddesk'){S.desk[S.mode+id]=now();if(!S.ack[S.mode+id]&&!(byId(id).pre))S.ack[S.mode+id]=now();save();closeSheet();render();toast(`Sent to ${M().desk.name}. It opens when you sign in.`)}
 else if(x==='call'){closeSheet();toast(`Calling ${t.dataset.who}… (demo)`)}
 else if(x==='handover'){S.ack[S.mode+id]=now();save();closeSheet();render();toast(`Handed over to ${M().deputyShort}`)}
 else if(x==='copy'){const a=byId(id);const txt=`[${a.lvl.toUpperCase()}] ${a.title}\n${a.what}\nExposure: ${a.exp.map(e=>e[1]+' ('+e[2]+')').join('; ')}\nWhen: ${a.win}. Score ${f1(a.v)} now, peak ${f1(peakOf(a.series).v)}.\nFirst steps: ${a.steps.map((s,i)=>(i+1)+'. '+s.t).join(' ')}\n(Birdseye demo, simulated data)`;
  closeSheet();(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>toast('Brief copied'),()=>toast('Copy not available here'))}
 else if(x==='lock')showLock();
 else if(x==='inapp')inApp();
 else if(x==='reset'){S=fresh();ensureT0('avi');save();V={tab:'alerts',stack:[]};render();toast('Demo reset')}
 else if(x==='opennotif')unlock(true);
 else if(x==='unlock')unlock(false);
 else if(x==='openiab'){const b=$('#iab');b&&b.remove();V.stack=[{v:'alert',id:pushAlert().id}];render()}
 else if(x==='closefull'){const f=phone.querySelector('.full');f&&f.remove()}
});
document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea'))return;if(e.key==='l'||e.key==='L')showLock();if(e.key==='r'||e.key==='R'){S=fresh();ensureT0('avi');save();V={tab:'alerts',stack:[]};render();toast('Demo reset')}if(e.key==='n'||e.key==='N')inApp()});

/* live countdowns and check-in replies */
setInterval(()=>{let need=false;document.querySelectorAll('[data-esc]').forEach(el=>{const a=byId(el.dataset.esc);const es=a&&escState(a);if(!es||es.gone){need=true;return}const txt=mmss(es.left);if(el.tagName==='B')el.textContent=txt;else el.lastChild.textContent=' Escalates in '+txt});if(need&&!phone.querySelector('.sheet'))render()},1000);

/* start: lock screen once per browser session, then straight into the app */
render();
let started=false;try{started=sessionStorage.getItem('beco_started')}catch(e){}
if(!started||/[?&]lock/.test(location.search)){try{sessionStorage.setItem('beco_started','1')}catch(e){}showLock()}
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
