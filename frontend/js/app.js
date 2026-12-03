const CATS={expense:["Groceries","Rent & bills","EMI & loans","Transport & fuel","Health","Education","Mobile recharge","Eating out","Shopping","Entertainment","Subscriptions","Travel","Other","Emergency fund","Savings","Investments (SIP/FD)"],income:["Salary","Freelance","Business","Interest & dividends","Gift","Other"]};
const DEFAULT_MAP={"Groceries":"needs","Rent & bills":"needs","EMI & loans":"needs","Transport & fuel":"needs","Health":"needs","Education":"needs","Mobile recharge":"needs","Recharge & subscriptions":"needs","Eating out":"wants","Shopping":"wants","Entertainment":"wants","Subscriptions":"wants","Travel":"wants","Fun":"wants","Other":"wants","Emergency fund":"save","Savings":"save","Investments (SIP/FD)":"save"};
const cc=c=>"var(--v"+(Math.max(0,CATS.expense.indexOf(c))%8+1)+")";
const ct=c=>"var(--vt"+(Math.max(0,CATS.expense.indexOf(c))%8+1)+")";
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=n=>"₹"+n.toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const fm=n=>"₹"+Math.round(n).toLocaleString("en-IN");
const cf=n=>{const a=Math.abs(n);return(n<0?"−":"")+"₹"+(a>=1e7?(a/1e7).toFixed(2)+" Cr":a>=1e5?(a/1e5).toFixed(2)+" L":a>=1e3?(a/1e3).toFixed(1)+"k":Math.round(a))};
const mk=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
const todayStr=new Date().toISOString().slice(0,10);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const R=(n,f)=>Array.from({length:n},(_,k)=>f(k)).join("");
const INF="M50,25 C62,5 92,5 92,25 C92,45 62,45 50,25 C38,5 8,5 8,25 C8,45 38,45 50,25 Z";
const LOADERS=[
{n:"Spinner Arc",h:'<span class="l1"></span>'},
{n:"Bouncing Dots",h:'<span class="l2"><i></i><i></i><i></i></span>'},
{n:"Pulse Rings",h:'<span class="l3"><i></i><i></i></span>'},
{n:"Indeterminate Bar",h:'<span class="l4"><i></i></span>'},
{n:"Skeleton Shimmer",h:'<span class="l5"><i></i><i></i><i></i></span>'},
{n:"Orbit",h:'<span class="l6"><i></i></span>'},
{n:"Equalizer Bars",h:`<span class="l7">${R(5,k=>`<i style="--k:${k}"></i>`)}</span>`},
{n:"Square Morph",h:'<span class="l8"></span>'},
{n:"Liquid Fill",h:'<span class="l9"><i></i></span>'},
{n:"Dot Grid Wave",h:`<span class="l10">${R(9,k=>`<i style="--k:${Math.floor(k/3)+k%3}"></i>`)}</span>`},
{n:"Infinity Trail",h:`<svg class="l11" viewBox="0 0 100 50" aria-hidden="true"><path class="t" pathLength="200" d="${INF}"/><path class="m" pathLength="200" d="${INF}"/></svg>`},
{n:"Flipping Square",h:'<span class="l12"></span>'},
{n:"Gradient Ring",h:'<span class="l13"></span>'},
{n:"Typing Dots",h:'<span class="l14"><i></i><i></i><i></i></span>'},
{n:"Spoke Spinner",h:`<span class="l15">${R(8,k=>`<i style="--k:${k}"></i>`)}</span>`},
{n:"Percent Bar",h:'<span class="l16"><b></b><em></em></span>'},
{n:"Chasing Squares",h:`<span class="l17">${R(4,k=>`<i style="--k:${k}"></i>`)}</span>`},
{n:"Text Shimmer",h:'<span class="l18">Loading…</span>'},
{n:"Battery Charge",h:'<span class="l19"><i></i></span>'},
{n:"Bouncing Ball",h:'<span class="l20"><i></i><u></u></span>'}
];
let split={needs:50,wants:30,save:20},cmap={};
const bucketOf=c=>cmap[c]||DEFAULT_MAP[c]||"wants";
let col,acc=null,txs=[],budget=0,month=todayStr.slice(0,7),built=false,bt,curView="overview",tf="all";
if($("boot"))$("boot").innerHTML='<span class="ld">'+LOADERS[[0,5,15,19][Math.floor(Math.random()*4)]].h+'</span>';
const ST=l=>`<span class="ld">${LOADERS[l].h}</span>`;
const busy=(b,i)=>{const t=b.innerHTML;b.disabled=true;b.innerHTML='<span class="ld sm">'+LOADERS[i].h+'</span>';return()=>{b.disabled=false;b.innerHTML=t}};

const T0=performance.now();
const motionOn=()=>document.documentElement.getAttribute("data-motion")!=="off";
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let ANIM="full";try{ANIM=localStorage.getItem("ledgerly_anim")||"full"}catch(e){}
function applyMotion(){const off=ANIM==="off"||(ANIM==="auto"&&matchMedia("(prefers-reduced-motion:reduce)").matches);document.documentElement.setAttribute("data-motion",off?"off":"on")}
function setAnim(p){ANIM=p;try{localStorage.setItem("ledgerly_anim",p)}catch(e){}applyMotion();const x=$("anim");if(x)x.value=p}
applyMotion();
const LASTV={};
function countTo(el,val,f,key,dur=900){const from=LASTV[key]??0;LASTV[key]=val;cancelAnimationFrame(el._r);if(!motionOn()||from===val){el.textContent=f(val);return}el.classList.remove("bump");void el.offsetWidth;el.classList.add("bump");const t0=performance.now();const step=t=>{const p=clamp((t-t0)/dur,0,1),e=1-Math.pow(1-p,3);el.textContent=f(from+(val-from)*e);if(p<1)el._r=requestAnimationFrame(step)};el._r=requestAnimationFrame(step)}
function growIn(el){const go=()=>{el.querySelectorAll("[data-w]").forEach(x=>x.style.width=x.dataset.w);el.querySelectorAll("[data-h]").forEach(x=>x.style.height=x.dataset.h);el.querySelectorAll("[data-da]").forEach(x=>x.style.strokeDasharray=x.dataset.da);el.querySelectorAll("[data-so]").forEach(x=>x.style.strokeDashoffset="0")};if(motionOn())requestAnimationFrame(()=>requestAnimationFrame(go));else go()}
function put(el,html){if(el._l===html)return false;el._l=html;const first=!el._f;el._f=true;el.innerHTML=html;if(first&&motionOn()){el.classList.remove("swap");void el.offsetWidth;el.classList.add("swap")}growIn(el);return true}
function toast(msg,err){const t=document.createElement("div");t.className="toast";t.innerHTML=(err?"":'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="ck" d="M4 12l5 5L20 6"/></svg>')+esc(msg);$("toasts").appendChild(t);setTimeout(()=>{t.classList.add("out");setTimeout(()=>t.remove(),320)},2600)}
let pend=0,syncT;
function sync(p){pend++;const sy=$("sync");if(sy){clearTimeout(syncT);sy.innerHTML='<span class="ld sm">'+LOADERS[2].h+'</span> Syncing'}
  return Promise.resolve(p).finally(()=>{pend--;const e=$("sync");if(!pend&&e){e.textContent="Saved";syncT=setTimeout(()=>{if(!pend&&$("sync"))$("sync").textContent=""},2000)}})}
function confetti(){if(!motionOn())return;const cols=["var(--v1)","var(--v3)","var(--v5)","var(--pos)","var(--warn)"];for(let i=0;i<36;i++){const e=document.createElement("i");e.className="cf";e.style.cssText=`left:${Math.random()*100}vw;background:${cols[i%5]};--x:${(Math.random()-.5)*160}px;--r:${Math.random()*720}deg;--t:${1.8+Math.random()*1.4}s;animation-delay:${Math.random()*.4}s`;document.body.appendChild(e);setTimeout(()=>e.remove(),4000)}}
function shake(){const g=document.querySelector(".gate,.az");if(!g||!motionOn())return;g.classList.remove("shake");void g.offsetWidth;g.classList.add("shake")}
async function welcome(name){const f=(name||"").trim().split(/\s+/)[0];scr(`<h1>Welcome${f?", "+esc(f):""}</h1><p class="lbl">Getting your dashboard ready…</p><div style="display:flex;justify-content:center;margin:22px 0"><span class="ld">${LOADERS[18].h}</span></div>`);await wait(motionOn()?1700:0)}
let planChosen=false,firstSnap=false,THEME="light";
try{THEME=localStorage.getItem("ledgerly_theme")||"light"}catch(e){}
const IC_SUN='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const IC_MOON='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
function setTheme(t){if(window.__ready&&motionOn()){const r=document.documentElement;r.classList.add("theming");setTimeout(()=>r.classList.remove("theming"),650)}THEME=t;try{localStorage.setItem("ledgerly_theme",t)}catch(e){}document.documentElement.setAttribute("data-theme",t);
  const dark=t==="dark"||(t==="auto"&&matchMedia("(prefers-color-scheme:dark)").matches);
  const b=$("themebtn");if(b){b.innerHTML=dark?IC_SUN:IC_MOON;b.setAttribute("aria-label",dark?"Switch to light mode":"Switch to dark mode")}
  const x=$("themesel");if(x)x.value=t}
setTheme(THEME);
const PLANS=[["50-30-20","Balanced","A solid default for most people","Recommended"],["60-20-20","Higher costs","When rent and bills take more"],["70-20-10","Tight budget","Essentials come first"],["40-30-30","Saver","Build savings faster"],["custom","Custom","Set your own numbers"]];
let pickSel="50-30-20";
function drawPlanOpts(){
  $("popts").innerHTML=PLANS.map(p=>{const [a,b,c]=p[0]==="custom"?[split.needs,split.wants,split.save]:p[0].split("-").map(Number);
    return`<button type="button" class="popt" data-p="${p[0]}" aria-pressed="${pickSel===p[0]}"><span class="pt">${p[1]}${p[3]?` <em>${p[3]}</em>`:""}</span><span class="pd2">${p[2]}</span><span class="mini"><i style="flex:${a};background:var(--v1)"></i><i style="flex:${b};background:var(--v3)"></i><i style="flex:${c};background:var(--pos)"></i></span><span class="pn num">${p[0]==="custom"?"Your numbers":a+" / "+b+" / "+c}</span></button>`}).join("");
  $("pcust").hidden=pickSel!=="custom";$("perr").textContent=""}
function openPlan(first){
  const k=[split.needs,split.wants,split.save].join("-");
  pickSel=PLANS.some(p=>p[0]===k)?k:(planChosen?"custom":"50-30-20");
  $("c_n").value=split.needs;$("c_w").value=split.wants;$("c_s").value=split.save;
  $("pcancel").hidden=!planChosen;
  $("pt").textContent=planChosen?"Change your income split":"Choose how to split your income";
  drawPlanOpts();if(!$("pdlg").open)$("pdlg").showModal()}
const TICK='<svg class="tk" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';
let lastAdded="",goalShown=false;
document.addEventListener("pointerdown",e=>{const b=e.target.closest&&e.target.closest("button");if(!b||b.disabled||!motionOn())return;const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height)*2,sp=document.createElement("span");sp.className="rip";sp.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;b.appendChild(sp);setTimeout(()=>sp.remove(),650)});
let _tick=false;
addEventListener("scroll",()=>{if(_tick)return;_tick=true;requestAnimationFrame(()=>{_tick=false;const de=document.documentElement;de.style.setProperty("--sy",scrollY);const h=de.scrollHeight-innerHeight,sb=$("scrollbar");if(sb)sb.style.transform=`scaleX(${h>0?Math.min(scrollY/h,1):0})`})},{passive:true});
let tiltEl=null;
document.addEventListener("pointermove",e=>{if(!motionOn()||e.pointerType==="touch")return;const h=e.target.closest&&e.target.closest(".card.hero");
  if(h){const r=h.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;h.style.setProperty("--ry",(x*8).toFixed(2)+"deg");h.style.setProperty("--rx",(-y*8).toFixed(2)+"deg");tiltEl=h}
  else if(tiltEl){tiltEl.style.setProperty("--rx","0deg");tiltEl.style.setProperty("--ry","0deg");tiltEl=null}},{passive:true});
/* ---------- authentication ---------- */
const ITER=600000,UNAME=/^[a-z0-9_.]{3,20}$/,EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const API_MODE=!!window.LEDGERLY_API;
async function HTTP(path,opt){const o=opt||{};const r=await fetch((window.LEDGERLY_API||"")+path,{method:o.method||"GET",credentials:"include",headers:{"Content-Type":"application/json"},body:o.body===undefined?undefined:JSON.stringify(o.body)});let d=null;try{d=await r.json()}catch(e){}if(!r.ok){const e=new Error((d&&d.error)||"Request failed");e.status=r.status;e.data=d||{};throw e}return d}
const b64=u=>btoa(String.fromCharCode(...u)),unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function hashPw(pw,salt,iter){const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveBits"]);return b64(new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:iter,hash:"SHA-256"},k,256)))}

const COMMON=["password","12345678","123456789","qwerty","iloveyou","admin123","welcome","letmein","abcd1234"];
function pwCheck(p,name){const cls=[/[a-z]/,/[A-Z]/,/\d/,/[^A-Za-z0-9]/].filter(r=>r.test(p)).length;let sc=0;if(p.length>=8)sc++;if(p.length>=12)sc++;if(cls>=3)sc++;if(cls===4&&p.length>=10)sc++;
  const low=p.toLowerCase(),fn=(name||"").trim().split(/\s+/)[0].toLowerCase(),bad=COMMON.some(c=>low.includes(c))||(fn.length>=3&&low.includes(fn));
  let msg="";if(p.length<8)msg="Use at least 8 characters.";else if(cls<3)msg="Mix at least three of: lower case, upper case, numbers, symbols.";else if(bad)msg="That is too common or contains your name.";
  return{ok:!msg,score:bad?Math.min(sc,1):sc,msg}}
function bindMeter(inp,nm,mi,mm){inp.addEventListener("input",()=>{const r=pwCheck(inp.value,nm());mi.style.width=inp.value?(r.score+1)*20+"%":"0";mi.style.background=r.score>=3?"var(--pos)":r.score>=2?"var(--warn)":"var(--neg)";mm.textContent=inp.value?(r.msg||"Strong enough"):""})}
const meterHtml=(a,b)=>`<div><div class="meter"><i id="${a}"></i></div><small id="${b}"></small></div>`;
async function saveAcc(p){if(API_MODE){const r=await HTTP("/api/auth/profile",{method:"POST",body:p});acc=Object.assign({},acc,r.user);return}acc=Object.assign({},acc,p);await col.doc("account").set(acc)}
const lockLeft=()=>Math.max(0,(acc.lockUntil||0)-Date.now());
async function regFail(what){const n=(acc.fails||0)+1,p={fails:n};if(n>=5)p.lockUntil=Date.now()+Math.min(30*2**(n-5),900)*1000;await saveAcc(p);const l=lockLeft();shake();return l>0?"Too many attempts. Try again in "+Math.ceil(l/1000)+" seconds.":(what||"Incorrect username or password")+". "+(5-n)+" attempt"+(5-n===1?"":"s")+" left before a temporary lock."}
const scr=h=>{$("app").innerHTML=`<div class="gate"><span class="logo lg">L</span>${h}</div>`};

function usernameSetup(){return new Promise(res=>{
  scr(`<h1>Choose a username</h1><p class="lbl">You will use it to log in.</p><form id="uf" style="grid-template-columns:1fr;text-align:left"><label>Username<input name="u" required maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="letters, numbers, . or _"></label><div class="out msg" id="aerr" role="alert"></div><button type="submit">Continue</button></form>`);
  $("uf").addEventListener("submit",async e=>{e.preventDefault();const u=e.target.u.value.trim().toLowerCase();
    if(!UNAME.test(u)){$("aerr").textContent="Use 3–20 letters, numbers, dots or underscores.";return}
    const done=busy(e.target.querySelector("button"),14);
    try{await saveAcc({username:u});res()}catch(err){$("aerr").textContent="Something went wrong. Please try again.";done()}})})}

function emailSetup(){return new Promise(res=>{
  scr(`<h1>Add your email</h1><p class="lbl">Add an email address to your account profile.</p><form id="ef" style="grid-template-columns:1fr;text-align:left"><label>Email address<input name="e" type="email" required autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="you@example.com"></label><div class="out msg" id="aerr" role="alert"></div><button type="submit">Continue</button></form>`);
  $("ef").addEventListener("submit",async e=>{e.preventDefault();const em=e.target.e.value.trim().toLowerCase();
    if(!EMAIL.test(em)){$("aerr").textContent="Enter a valid email address.";return}
    const done=busy(e.target.querySelector("button"),14);
    try{await saveAcc({email:em});res()}catch(err){$("aerr").textContent="Something went wrong. Please try again.";done()}})})}

function register(name){return new Promise(res=>{
  scr(`<h1>Create your account</h1><p class="lbl">Choose a username and a strong password to lock your Ledgerly.</p><form id="af" style="grid-template-columns:1fr;text-align:left"><label>Full name<input name="n" required maxlength="40" value="${esc(name)}" autocomplete="name"></label><label>Username<input name="u" required maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="letters, numbers, . or _"></label><label>Email address<input name="g" type="email" required autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="you@example.com"></label><label>Password<input name="p" type="password" required autocomplete="new-password"></label>${meterHtml("mi","mm")}<label>Confirm password<input name="c" type="password" required autocomplete="new-password"></label><div class="out msg" id="aerr" role="alert"></div><button type="submit">Create account</button></form>`);
  const f=$("af");bindMeter(f.p,()=>f.n.value,$("mi"),$("mm"));
  f.addEventListener("submit",async e=>{e.preventDefault();$("aerr").textContent="";
    const u=f.u.value.trim().toLowerCase(),g=f.g.value.trim().toLowerCase(),r=pwCheck(f.p.value,f.n.value);
    if(!UNAME.test(u)){$("aerr").textContent="Username: 3–20 letters, numbers, dots or underscores.";return}
    if(!EMAIL.test(g)){$("aerr").textContent="Enter a valid email address.";return}
    if(!r.ok){$("aerr").textContent=r.msg;return}if(f.p.value!==f.c.value){$("aerr").textContent="Passwords do not match.";return}
    const done=busy(f.querySelector("button"),12);
    try{const salt=crypto.getRandomValues(new Uint8Array(16));
      await saveAcc({name:f.n.value.trim(),username:u,email:g,salt:b64(salt),iter:ITER,hash:await hashPw(f.p.value,salt,ITER),created:Date.now(),fails:0,lockUntil:0,autolock:5});
      res()}catch(err){$("aerr").textContent="Something went wrong. Please try again.";done()}})})}

function login(){return new Promise(res=>{
  const hasU=!!acc.username;let mode="u";
  scr(`<h1>Welcome back${acc.name?", "+esc(acc.name):""}</h1><p class="lbl" id="lm">Log in to unlock Ledgerly.</p><form id="af" style="grid-template-columns:1fr;text-align:left"><label id="lu">Username<input name="u" autocomplete="username" autocapitalize="none" spellcheck="false"></label><label id="lg" hidden>Email address<input name="g" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="you@example.com"></label><label>Password<input name="p" type="password" required autocomplete="current-password"></label><div class="out msg" id="aerr" role="alert"></div><button type="submit" id="sb">Log in</button></form><button type="button" class="alt" id="swm" style="width:100%;margin-top:12px"></button>`);
  const f=$("af"),setMode=m=>{mode=m;$("lu").hidden=m!=="u";$("lg").hidden=m!=="g";f.u.required=m==="u";f.g.required=m==="g";$("swm").innerHTML=m==="u"?ENVELOPE+"Login with email":"Login with username";$("aerr").textContent=m==="g"&&!acc.email?"No email is linked yet. Log in with your username and add one.":""};
  if(hasU)setMode("u");else{$("lu").hidden=true;$("swm").hidden=true}
  $("swm").onclick=()=>setMode(mode==="u"?"g":"u");
  let tick;const upd=()=>{const l=lockLeft();if(l>0){$("sb").disabled=true;$("aerr").textContent="Too many attempts. Try again in "+Math.ceil(l/1000)+" seconds."}else{$("sb").disabled=false;if($("aerr").textContent.startsWith("Too many"))$("aerr").textContent="";clearInterval(tick)}};
  const arm=()=>{upd();clearInterval(tick);tick=setInterval(upd,1000)};if(lockLeft()>0)arm();
  try{if(sessionStorage.getItem("ledgerly_locked")){$("lm").textContent="Locked after inactivity. Log in to continue.";sessionStorage.removeItem("ledgerly_locked")}}catch(e){}
  f.addEventListener("submit",async e=>{e.preventDefault();if(lockLeft()>0)return;const pw=f.p.value;
    if(hasU&&mode==="g"&&!acc.email){$("aerr").textContent="No email is linked yet. Log in with your username and add one.";return}
    const done=busy($("sb"),14);$("aerr").textContent="";
    try{const it=acc.iter||150000,h=await hashPw(pw,unb64(acc.salt),it);
      const okId=!hasU?true:(mode==="g"?f.g.value.trim().toLowerCase()===(acc.email||"#"):f.u.value.trim().toLowerCase()===acc.username);
      if(!okId||h!==acc.hash){$("aerr").textContent=await regFail(mode==="g"?"Incorrect email or password":undefined);done();if(lockLeft()>0)arm();return}
      const p={fails:0,lockUntil:0};if(it<ITER){const sl=crypto.getRandomValues(new Uint8Array(16));p.salt=b64(sl);p.iter=ITER;p.hash=await hashPw(pw,sl,ITER)}
      await saveAcc(p);res(true)}catch(err){$("aerr").textContent="Something went wrong. Please try again.";done()}})})}

function apiGate(){return new Promise(res=>{
  let tab="login",note="";
  const render=()=>{
    const login=tab==="login";
    scr(`<h1>${login?"Welcome back":"Create your account"}</h1><p class="lbl" id="lm">${login?"Log in to your Ledgerly.":"Choose a username and a strong password."}</p><div class="seg tabs" role="radiogroup" aria-label="Log in or create account"><label><input type="radio" name="tb" value="login" ${login?"checked":""}>Log in</label><label><input type="radio" name="tb" value="register" ${login?"":"checked"}>Create account</label></div><form id="af" style="grid-template-columns:1fr;text-align:left">${login?`<label>Username or email<input name="i" required autocomplete="username" autocapitalize="none" spellcheck="false"></label><label>Password<input name="p" type="password" required autocomplete="current-password"></label>`:`<label>Full name<input name="n" required maxlength="40" autocomplete="name"></label><label>Username<input name="u" required maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="letters, numbers, . or _"></label><label>Email address<input name="g" type="email" required autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="you@example.com"></label><label>Password<input name="p" type="password" required autocomplete="new-password"></label>${meterHtml("mi","mm")}<label>Confirm password<input name="c" type="password" required autocomplete="new-password"></label>`}<div class="out msg" id="aerr" role="alert"></div><button type="submit" id="sb">${login?"Log in":"Create account"}</button></form>`);
    document.querySelectorAll('[name=tb]').forEach(r=>r.addEventListener("change",()=>{tab=r.value;render()}));
    if(note){toast(note);note=""}
    try{if(login&&sessionStorage.getItem("ledgerly_locked")){$("lm").textContent="Locked after inactivity. Log in to continue.";sessionStorage.removeItem("ledgerly_locked")}}catch(e){}
    const f=$("af");
    if(!login)bindMeter(f.p,()=>f.n.value,$("mi"),$("mm"));
    f.addEventListener("submit",async e=>{e.preventDefault();$("aerr").textContent="";
      if(login){const done=busy($("sb"),14);try{const r=await HTTP("/api/auth/login",{method:"POST",body:{identifier:f.i.value,password:f.p.value}});res(r.user)}catch(err){shake();$("aerr").textContent=err.message+(err.data&&err.data.attemptsLeft!==undefined?" "+err.data.attemptsLeft+" attempt"+(err.data.attemptsLeft===1?"":"s")+" left.":"");done()}return}
      const u=f.u.value.trim().toLowerCase(),g=f.g.value.trim().toLowerCase(),r=pwCheck(f.p.value,f.n.value);
      if(!UNAME.test(u)){$("aerr").textContent="Username: 3–20 letters, numbers, dots or underscores.";return}
      if(!EMAIL.test(g)){$("aerr").textContent="Enter a valid email address.";return}
      if(!r.ok){$("aerr").textContent=r.msg;return}if(f.p.value!==f.c.value){$("aerr").textContent="Passwords do not match.";return}
      const done=busy($("sb"),12);
      try{const r2=await HTTP("/api/auth/register",{method:"POST",body:{name:f.n.value.trim(),username:u,email:g,password:f.p.value}});res(r2.user)}catch(err){shake();$("aerr").textContent=err.message;done()}})};
  render();
})}
async function apiAuthFlow(){
  try{const r=await HTTP("/api/auth/me");acc=r.user;return acc.name}catch(e){if(e.status!==401)throw e}
  acc=await apiGate();return acc.name}

async function authFlow(name){
  let s=null;try{s=await col.doc("account").get()}catch(e){}
  acc=s&&s.exists?s.data():null;
  if(!acc)await register(name);else{let ok=false;while(!ok)ok=await login()}
  if(!acc.username)await usernameSetup();
  if(!acc.email)await emailSetup();
  return acc.name||name;
}
let idleMin=5,idleT,hiddenAt=0;
const lockNow=async()=>{try{sessionStorage.setItem("ledgerly_locked","1")}catch(e){}if(API_MODE){try{await HTTP("/api/auth/logout",{method:"POST"})}catch(e){}}location.reload()};
function armLock(){clearTimeout(idleT);if(idleMin>0)idleT=setTimeout(lockNow,idleMin*60000)}
["pointerdown","keydown","touchstart","scroll"].forEach(ev=>addEventListener(ev,()=>{if(built)armLock()},{passive:true}));
document.addEventListener("visibilitychange",()=>{if(!built)return;if(document.hidden)hiddenAt=Date.now();else if(idleMin>0&&hiddenAt&&Date.now()-hiddenAt>idleMin*60000)lockNow()});

let _pendS=false;
function saveSettings(now){clearTimeout(bt);const s=$("savest");if(s)s.innerHTML='<span class="ld sm">'+LOADERS[18].h+'</span> Saving…';_pendS=true;
  const run=()=>{_pendS=false;return sync(col.doc("settings").set({split,cmap,anim:ANIM,theme:THEME,plan:planChosen})).then(()=>{if(s)s.textContent="Saved"}).catch(()=>{if(s)s.textContent="Could not save"})};
  if(now)run();else bt=setTimeout(run,700)}
document.addEventListener("visibilitychange",()=>{if(document.hidden&&_pendS&&col)saveSettings(true)});
addEventListener("pagehide",()=>{if(_pendS&&col)saveSettings(true)});

/* ---------- app shell ---------- */
const VIEWS=["overview","transactions","pay","insights","plan","account"];
function shell(name){
  const ini=(name||"U").trim().split(/\s+/).map(w=>w[0]).slice(0,2).join("").toUpperCase();
  const catAll=[...new Set([...CATS.expense,...CATS.income])];
  $("app").innerHTML=`<div class="app">
  <aside class="side"><div class="brand"><span class="logo">L</span>Ledgerly</div>
    <nav class="nav" aria-label="Pages"><span class="ind" id="ind"></span>
      <a href="#overview" data-v="overview"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>Overview</a>
      <a href="#transactions" data-v="transactions"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>Transactions</a>
      <a href="#pay" data-v="pay"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>Pay</a>
      <a href="#insights" data-v="insights"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>Insights</a>
      <a href="#plan" data-v="plan"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.4 6.4"/></svg>Plan</a>
      <a href="#account" data-v="account"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/></svg>Account</a></nav>
    <div class="me"><span class="av">${esc(ini)}</span><div class="who"><b>${esc(name||"You")}</b><small class="mu" id="who_u">@${esc(acc.username||"")}</small></div><button class="ghost" id="lo">Log out</button></div></aside>
  <main class="main">
    <header class="top"><div><h1 id="ptitle">Overview</h1><div class="sub" id="sub">${ST(17)}</div></div>
      <div class="tr"><span class="sync" id="sync"></span><input type="month" id="month" value="${month}" aria-label="Month"><button type="button" class="icon" id="themebtn" aria-label="Switch between light and dark mode"></button><button id="addopen" class="pulse">+ Add</button></div></header>

    <div class="view" id="v-overview"><div class="bento">
      <section class="card hero s5"><i class="coin" style="--x:8%;--s:10px;--t:9s;--d:0s"></i><i class="coin" style="--x:24%;--s:7px;--t:11s;--d:2s"></i><i class="coin" style="--x:46%;--s:12px;--t:10s;--d:4s"></i><i class="coin" style="--x:63%;--s:8px;--t:12s;--d:1s"></i><i class="coin" style="--x:80%;--s:11px;--t:9.5s;--d:3s"></i><i class="coin" style="--x:92%;--s:6px;--t:13s;--d:5s"></i><h2>Left this month</h2><div class="bal num" id="bal">${ST(12)}</div>
        <div class="chips"><div class="chip"><small>Earned</small><b id="inc">–</b></div><div class="chip"><small>Spent</small><b id="exp">–</b></div></div>
        <div class="split" role="img" aria-label="Earned versus spent"><i class="b" id="sp"></i><i class="a" id="sv"></i></div></section>
      <section class="card s3"><h2>Money health</h2><div class="ring" id="ring"><div>${ST(8)}</div></div><div id="fac"></div></section>
      <section class="card s4"><h2>Safe to spend</h2><div id="safe">${ST(16)}</div></section>
      <section class="card coach s12"><span class="sp" id="spk"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/></svg></span><div id="motive">${ST(13)}</div></section>
      <section class="card s6"><h2>Where it went</h2><div id="dn">${ST(9)}</div></section>
      <section class="card s6"><h2>Last 6 months <span class="key"><i></i>In<i class="o"></i>Out</span></h2><div id="fl">${ST(6)}</div></section>
    </div></div>

    <div class="view" id="v-transactions" hidden><div class="bento">
      <section class="card s12 tb"><input id="q" type="search" placeholder="Search transactions" aria-label="Search"><div class="pl" id="tfs"><button type="button" class="chp on" data-t="all">All</button><button type="button" class="chp" data-t="income">Income</button><button type="button" class="chp" data-t="expense">Expense</button></div><select id="fcat" aria-label="Category"><option value="">All categories</option>${catAll.map(c=>`<option>${c}</option>`).join("")}</select><label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" id="allm"> All months</label></section>
      <section class="card s4 stat"><h2>Money in</h2><b class="num pos" id="t_in">–</b></section>
      <section class="card s4 stat"><h2>Money out</h2><b class="num" id="t_out">–</b></section>
      <section class="card s4 stat"><h2>Entries</h2><b class="num" id="t_n">–</b></section>
      <section class="card s12"><h2>History</h2><div id="txs"><div class="l5" style="width:100%"><i></i><i></i><i></i></div></div></section>
    </div></div>

    <div class="view" id="v-plan" hidden><div class="bento">
      <section class="card s7"><h2>Your income split <span id="savest" style="display:inline-flex;align-items:center;gap:4px;font-weight:400"></span></h2>
        <div class="plan-now"><div><small>Current plan</small><div class="pname num" id="pname">50 / 30 / 20</div></div><button type="button" class="alt" id="pchange">Change plan</button></div>
        <div class="alloc" id="alloc"></div>
        <div class="pin3"><div><span class="mu"><i style="background:var(--v1)"></i>Needs</span><b class="num" id="l_n">50%</b></div><div><span class="mu"><i style="background:var(--v3)"></i>Wants</span><b class="num" id="l_w">30%</b></div><div><span class="mu"><i style="background:var(--pos)"></i>Savings</span><b class="num" id="l_s">20%</b></div></div></section>
      <section class="card s5"><h2>This month</h2><div id="bk">${ST(3)}</div></section>
      <section class="card s12"><h2>Plan vs reality <span class="key"><i></i>Needs<i class="o"></i>Wants<i class="s"></i>Savings</span></h2><div id="pvr">${ST(6)}</div></section>
      
    </div></div>

    <div class="view" id="v-pay" hidden><div class="bento">
      <section class="card s12 payn"><span class="pill">Sample</span><div>Practice payments for your project. No real money moves and no card details are collected. Each successful payment is recorded as an expense.</div></section>
      <section class="card s7"><h2>New payment</h2>
        <div class="pl" id="pq" style="margin-bottom:18px"></div>
        <form id="payf" class="col">
          <div class="pgrid"><label>Payee<input id="pp_payee" name="pp_payee" required maxlength="40" placeholder="Who are you paying?"></label><label>Amount (₹)<input id="pp_amt" name="pp_amt" type="number" min="1" max="200000" step="0.01" required placeholder="0"></label></div>
          <label>Category<select id="pp_cat" name="pp_cat"></select></label>
          <div class="seg" role="radiogroup" aria-label="Payment method"><label><input type="radio" name="pm" value="UPI" checked>UPI</label><label><input type="radio" name="pm" value="Card">Card</label><label><input type="radio" name="pm" value="Net banking">Net banking</label></div>
          <label id="m_upi">UPI ID (sample)<input name="pupi" placeholder="name@bank"></label>
          <label id="m_card" hidden>Sample card<select name="pcard"><option>Visa •••• 4242</option><option>Mastercard •••• 4444</option></select></label>
          <label id="m_bank" hidden>Bank<select name="pbank" id="pbank"></select></label>
          <label>Test outcome<select name="pout"><option value="ok">Payment succeeds</option><option value="fail">Payment is declined</option></select></label>
          <button type="submit">Continue to pay</button></form></section>
      <section class="card s5"><h2>Recent payments</h2><div id="payhist"></div></section>
    </div></div>
    <div class="view" id="v-insights" hidden><div class="bento">
      <section class="card s12" id="i_conf">${ST(3)}</section>
      <section class="card s8"><h2>Month-end forecast <span class="pill" id="fcpill">Estimate</span></h2><div id="fcchart">${ST(6)}</div><div class="fcnums" id="fcnums"></div></section>
      <section class="card s4"><h2>Budget risk</h2><div id="rk">${ST(8)}</div></section>
      <section class="card s8"><h2>Daily spending <span class="pill">Last 30 days</span></h2><div id="dly">${ST(6)}</div></section>
      <section class="card s4"><h2>What we found</h2><div id="hl">${ST(13)}</div></section>
      <section class="card s4"><h2>Next month <span class="pill" id="regpill">Trend</span></h2><div id="reg">${ST(6)}</div></section>
      <section class="card s4"><h2>Weekday pattern</h2><div id="wkd">${ST(6)}</div></section>
      <section class="card s4"><h2>Key statistics</h2><div id="stt">${ST(9)}</div></section>
      <section class="card s6"><h2>Unusual and biggest purchases <span class="pill">Outlier check</span></h2><div id="anm">${ST(3)}</div></section>
      <section class="card s6"><h2>Spending tiers <span class="pill">k-means</span></h2><div id="km">${ST(9)}</div></section>
      <section class="card s12"><h2>Smart categoriser <span class="pill">Naive Bayes</span></h2><div class="nbwrap"><div><div id="nbs"></div></div><div><div class="nbrow"><input id="nbq" placeholder="Try a note, e.g. Swiggy dinner" aria-label="Try a note"></div><div class="pl" id="nbex" style="margin-bottom:14px"></div><div id="nbout"></div></div></div></section>
    </div></div>
    <div class="view" id="v-account" hidden><div class="bento">
      <section class="card s6"><h2>Profile</h2>
        <div class="prof"><span class="avbig" id="acc_av">U</span><div style="min-width:0"><b class="pn2" id="acc_name"></b><div class="mu" id="acc_user"></div></div></div>
        <div class="sg" style="grid-template-columns:repeat(3,1fr);margin:18px 0"><div class="tile"><small>Member since</small><b id="acc_since" style="font-size:.9rem"></b></div><div class="tile"><small>Transactions</small><b class="num" id="acc_tx">0</b></div><div class="tile"><small>Months tracked</small><b class="num" id="acc_mo">0</b></div></div>
        <form id="pf" class="col"><label>Full name<input id="pf_n" name="n" required maxlength="40" autocomplete="name"></label><label>Username<input id="pf_u" name="u" required maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="letters, numbers, . or _"></label><label>Email address<input id="pf_g" name="g" type="email" required autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="you@example.com"></label><div class="msg" id="pfm"></div><button type="submit">Save profile</button></form></section>
      <section class="card s6"><h2>Security</h2>
        <label>Auto-lock after inactivity<select id="alk"><option value="1">1 minute</option><option value="5">5 minutes</option><option value="15">15 minutes</option><option value="30">30 minutes</option><option value="0">Never</option></select></label>
        <div class="subh">Change password</div>
        <form id="cpf" class="col"><label>Current password<input name="o" type="password" required autocomplete="current-password"></label><label>New password<input name="p" type="password" required autocomplete="new-password"></label>${meterHtml("cmi","cmm")}<label>Confirm new password<input name="c" type="password" required autocomplete="new-password"></label><div class="msg" id="cpm"></div><button type="submit">Update password</button></form></section>
      <section class="card s12"><h2>Preferences</h2><div class="pgrid"><label>Theme<select id="themesel"><option value="light">Light</option><option value="dark">Dark</option><option value="auto">Follow my device</option></select></label><label>Animations<select id="anim"><option value="full">On</option><option value="auto">Follow my device</option><option value="off">Off</option></select></label></div></section>
    </div></div>
  </main></div>
  <dialog id="pdlg"><div><h2 id="pt" style="font-size:1.25rem;color:var(--ink);margin-bottom:6px">Choose how to split your income</h2>
    <p class="mu" style="margin:0 0 18px">Pick one plan to start. You can change it later from the Plan page.</p>
    <div class="popts" id="popts"></div>
    <div class="pcust" id="pcust" hidden><label>Needs %<input id="c_n" type="number" min="0" max="100"></label><label>Wants %<input id="c_w" type="number" min="0" max="100"></label><label>Savings %<input id="c_s" type="number" min="0" max="100"></label></div>
    <div class="msg out" id="perr" role="alert" style="margin-top:10px"></div>
    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button type="button" class="ghost" id="pcancel">Cancel</button><button type="button" id="pok">Use this plan</button></div></div></dialog>
  <dialog id="paydlg"><div id="pbody"></div></dialog>
  <dialog id="dlg"><form id="f"><h2 class="full" style="font-size:1.1rem;color:var(--ink);margin-bottom:0;justify-content:space-between">New transaction<button type="button" class="ghost" id="dclose" aria-label="Close">×</button></h2>
    <div class="seg full" role="radiogroup" aria-label="Type"><label><input type="radio" name="type" value="expense" checked>Expense</label><label><input type="radio" name="type" value="income">Income</label></div>
    <label class="full">Amount (₹)<input id="amt" name="amt" type="number" min="0.01" step="0.01" required placeholder="0"></label>
    <label>Category<select name="cat" id="cat"></select></label><label>Paid by<select name="mode"><option>UPI</option><option>Cash</option><option>Card</option><option>Net banking</option></select></label>
    <label>Date<input name="date" type="date" required value="${todayStr}"></label><label>Note<input name="note" maxlength="60" placeholder="Optional"></label><div class="full sug" id="sug"></div>
    <button class="full" type="submit" id="addbtn">Add transaction</button></form></dialog>`;
  const fillCats=()=>{$("cat").innerHTML=CATS[document.querySelector('[name=type]:checked').value].map(c=>`<option>${c}</option>`).join("")};
  document.querySelectorAll('[name=type]').forEach(r=>r.addEventListener("change",fillCats));fillCats();
  $("addopen").onclick=()=>{catTouched=false;$("sug").innerHTML="";$("dlg").showModal()};
  $("cat").addEventListener("change",()=>{catTouched=true});
  $("f").addEventListener("input",e=>{if(e.target.name==="note"||e.target.name==="type")suggest()});
  initInsights();$("dclose").onclick=()=>$("dlg").close();
  $("month").addEventListener("change",e=>{month=e.target.value||month;render()});
  $("f").addEventListener("submit",async e=>{
    e.preventDefault();const f=e.target,d=new FormData(f),amt=parseFloat(d.get("amt"));if(!(amt>0))return;
    const done=busy($("addbtn"),1);
    try{lastAdded="tx_"+Date.now();await sync(col.doc(lastAdded).set({type:d.get("type"),amt,cat:d.get("cat"),mode:d.get("mode"),date:d.get("date"),note:d.get("note").trim()}));toast("Transaction added");
      month=d.get("date").slice(0,7);$("month").value=month;f.amt.value="";f.note.value="";$("addbtn").innerHTML=TICK+" Added";if(motionOn())await wait(650);$("dlg").close()}
    catch(err){alert("Could not save. "+(err&&err.message||"Please try again."))}
    done();
  });
  $("txs").addEventListener("click",async e=>{const b=e.target.closest("button[data-id]");if(!b)return;b.disabled=true;b.innerHTML='<span class="ld sm">'+LOADERS[11].h+'</span>';const row=b.closest(".tx");if(row&&motionOn()){row.classList.add("gone");await wait(340)}try{await sync(col.doc(b.dataset.id).delete());toast("Transaction deleted")}catch(err){if(row)row.classList.remove("gone");b.disabled=false;b.textContent="×"}});
  $("q").addEventListener("input",render);$("fcat").addEventListener("change",render);$("allm").addEventListener("change",render);
  document.querySelectorAll("#tfs .chp").forEach(b=>b.addEventListener("click",()=>{tf=b.dataset.t;document.querySelectorAll("#tfs .chp").forEach(c=>c.classList.toggle("on",c===b));render()}));
  $("pchange").onclick=()=>openPlan();
  $("popts").addEventListener("click",e=>{const b=e.target.closest(".popt");if(!b)return;pickSel=b.dataset.p;drawPlanOpts()});
  $("pcancel").onclick=()=>$("pdlg").close();
  $("pdlg").addEventListener("cancel",e=>{if(!planChosen)e.preventDefault()});
  $("pok").onclick=()=>{let a,b,c;
    if(pickSel==="custom"){a=+$("c_n").value||0;b=+$("c_w").value||0;c=+$("c_s").value||0;if(a+b+c!==100){$("perr").textContent="The three numbers must add up to 100 (now "+(a+b+c)+").";return}}
    else{[a,b,c]=pickSel.split("-").map(Number)}
    split={needs:a,wants:b,save:c};planChosen=true;$("pdlg").close();render();saveSettings(true);toast("Plan saved")};
  $("themebtn").onclick=()=>{const dark=THEME==="dark"||(THEME==="auto"&&matchMedia("(prefers-color-scheme:dark)").matches);setTheme(dark?"light":"dark");saveSettings();$("themebtn").classList.add("spin");setTimeout(()=>$("themebtn").classList.remove("spin"),500)};setTheme(THEME);
  
  
  
  $("lo").onclick=e=>{e.currentTarget.innerHTML='<span class="ld sm">'+LOADERS[7].h+'</span>';setTimeout(async()=>{if(API_MODE){try{await HTTP("/api/auth/logout",{method:"POST"})}catch(x){}}location.reload()},500)};
  initAccount();initPay();
  built=true;window.__ready=true;idleMin=acc.autolock??5;armLock();
  addEventListener("hashchange",route);route();
}

const TITLES={overview:"Overview",transactions:"Transactions",plan:"Plan",pay:"Pay",insights:"Insights",account:"Account"};
function placeInd(){const a=document.querySelector(".nav a.on"),n=$("ind");if(!a||!n)return;try{const nv=a.parentElement;if(nv.scrollWidth>nv.clientWidth)nv.scrollTo({left:a.offsetLeft-(nv.clientWidth-a.offsetWidth)/2,behavior:"smooth"})}catch(e){}n.style.width=a.offsetWidth+"px";n.style.height=a.offsetHeight+"px";n.style.transform=`translate(${a.offsetLeft}px,${a.offsetTop}px)`}
addEventListener("resize",()=>placeInd());
function route(){
  const h=(location.hash||"").slice(1);curView=VIEWS.includes(h)?h:"overview";
  VIEWS.forEach(v=>{$("v-"+v).hidden=v!==curView});
  document.querySelectorAll(".nav a").forEach(a=>a.classList.toggle("on",a.dataset.v===curView));placeInd();
  const hr=new Date().getHours(),first=(acc.name||"there").split(/\s+/)[0];
  $("ptitle").textContent=curView==="overview"?(hr<12?"Good morning":hr<17?"Good afternoon":"Good evening")+", "+first:TITLES[curView];
  $("month").style.display=curView==="account"||curView==="plan"||curView==="insights"||curView==="pay"?"none":"";
  $("addopen").style.display=curView==="account"||curView==="pay"?"none":"";
  window.scrollTo(0,0);
  {const tt=$("ptitle");tt.classList.remove("tin2");void tt.offsetWidth;tt.classList.add("tin2")}if(curView==="account")renderAcc();
  document.querySelectorAll("#v-"+curView+" [id]").forEach(e=>{e._l=null;e._f=false});Object.keys(LASTV).forEach(k=>delete LASTV[k]);
  if(motionOn()){const cards=[...document.querySelectorAll("#v-"+curView+" .card")];
    cards.forEach((c,i)=>{c.classList.remove("in");c.classList.add("zc");c.style.transitionDelay=i*80+"ms";requestAnimationFrame(()=>requestAnimationFrame(()=>c.classList.add("in")))});
    setTimeout(()=>cards.forEach(c=>{c.classList.remove("zc","in");c.style.transitionDelay=""}),1600)}
  render();
}

/* ---------- sample payments ---------- */
const PAYEES=[["Electricity bill","Rent & bills",1800],["House rent","Rent & bills",18000],["Mobile recharge","Mobile recharge",599],["Groceries","Groceries",1200],["Netflix","Subscriptions",649],["Fuel","Transport & fuel",1500],["Pharmacy","Health",450],["College fees","Education",25000]];
const BANKS=["State Bank of India","HDFC Bank","ICICI Bank","Axis Bank"];
let payDraft=null;
const payRows=(p,ref,when)=>`<div class="rcp">${[["Paid to",esc(p.payee)],["Category",esc(p.cat)],["Method",esc(p.method)+" · "+esc(p.detail)],ref?["Reference",esc(ref)]:null,when?["Date",esc(when)]:null].filter(Boolean).map(r=>`<div><span class="mu">${r[0]}</span><b>${r[1]}</b></div>`).join("")}</div>`;
function initPay(){
  $("pq").innerHTML=PAYEES.map((p,i)=>`<button type="button" class="chp" data-i="${i}">${p[0]}</button>`).join("");
  $("pq").addEventListener("click",e=>{const b=e.target.closest(".chp");if(!b)return;const p=PAYEES[+b.dataset.i];$("pp_payee").value=p[0];$("pp_cat").value=p[1];$("pp_amt").value=p[2];document.querySelectorAll("#pq .chp").forEach(c=>c.classList.toggle("on",c===b))});
  $("pp_cat").innerHTML=CATS.expense.map(c=>`<option>${c}</option>`).join("");
  $("pbank").innerHTML=BANKS.map(b=>`<option>${b}</option>`).join("");
  const showM=()=>{const m=document.querySelector("[name=pm]:checked").value;$("m_upi").hidden=m!=="UPI";$("m_card").hidden=m!=="Card";$("m_bank").hidden=m!=="Net banking"};
  document.querySelectorAll("[name=pm]").forEach(r=>r.addEventListener("change",showM));showM();
  $("payf").addEventListener("submit",e=>{e.preventDefault();const f=e.target,amt=parseFloat(f.pp_amt.value),m=document.querySelector("[name=pm]:checked").value;
    if(!(amt>0)||amt>200000){toast("Enter an amount up to ₹2,00,000",1);return}
    payDraft={payee:f.pp_payee.value.trim(),cat:f.pp_cat.value,amt,method:m,detail:m==="UPI"?(f.pupi.value.trim()||"sample@upi"):m==="Card"?f.pcard.value:f.pbank.value,outcome:f.pout.value};openPay()});
  $("paydlg").addEventListener("cancel",e=>{if($("paydlg").dataset.busy)e.preventDefault()});
}
function openPay(){const p=payDraft;$("paydlg").dataset.busy="";
  $("pbody").innerHTML=`<h2 style="font-size:1.2rem;color:var(--ink);margin-bottom:2px">Confirm payment</h2><div class="num bigamt">${fmt(p.amt)}</div>${payRows(p)}<div class="sample">Sample checkout. No real money is charged and no card details are collected.</div><div class="prow"><button type="button" class="ghost" id="pcx">Cancel</button><button type="button" id="pgo">Pay ${fm(p.amt)}</button></div>`;
  if(!$("paydlg").open)$("paydlg").showModal();
  $("pcx").onclick=()=>$("paydlg").close();$("pgo").onclick=runPay}
async function runPay(){const p=payDraft,dlg=$("paydlg");dlg.dataset.busy="1";
  $("pbody").innerHTML=`<div class="pstage"><span class="ld">${LOADERS[5].h}</span><b>Contacting your bank…</b></div>`;await wait(motionOn()?1300:200);
  $("pbody").innerHTML=`<div class="pstage"><span class="ld">${LOADERS[15].h}</span><b>Authorising payment…</b></div>`;await wait(motionOn()?1400:200);
  dlg.dataset.busy="";
  if(p.outcome==="fail"){
    $("pbody").innerHTML=`<div class="pstage"><div class="bad"><svg viewBox="0 0 52 52" width="76" height="76" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M18 18l16 16M34 18L18 34"/></svg></div><h2>Payment declined</h2><p class="mu" style="margin:0">The sample bank declined this payment. Nothing was charged.</p></div><div class="prow"><button type="button" class="ghost" id="pcx">Close</button><button type="button" id="pretry">Try again</button></div>`;
    $("pcx").onclick=()=>dlg.close();$("pretry").onclick=openPay;toast("Payment declined",1);return}
  const ref="LDG-"+todayStr.replace(/-/g,"")+"-"+Math.random().toString(36).slice(2,7).toUpperCase(),when=new Date().toLocaleString("en-IN",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}),id="tx_"+Date.now();
  try{await sync(col.doc(id).set({type:"expense",amt:p.amt,cat:p.cat,mode:p.method,date:todayStr,note:"Paid to "+p.payee,ref,via:"pay"}));lastAdded=id}
  catch(err){$("pbody").innerHTML=`<div class="pstage"><h2>Could not record it</h2><p class="mu" style="margin:0">Something went wrong while saving. Please try again.</p></div><div class="prow"><button type="button" id="pcx">Close</button></div>`;$("pcx").onclick=()=>dlg.close();return}
  $("pbody").innerHTML=`<div class="pstage"><div class="ok"><svg viewBox="0 0 52 52" width="76" height="76" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M14 27l8 8 16-17"/></svg></div><h2>Payment successful</h2><div class="num bigamt" style="margin:0">${fmt(p.amt)}</div></div>${payRows(p,ref,when)}<div class="sample">Recorded in your transactions as an expense.</div><div class="prow"><button type="button" class="alt" id="pcopy">Copy reference</button><button type="button" id="pdone">Done</button></div>`;
  $("pdone").onclick=()=>dlg.close();
  $("pcopy").onclick=async()=>{try{await navigator.clipboard.writeText(ref);$("pcopy").textContent="Copied"}catch(e){$("pcopy").textContent=ref}};
  $("payf").reset();document.querySelectorAll("#pq .chp").forEach(c=>c.classList.remove("on"));$("m_upi").hidden=false;$("m_card").hidden=true;$("m_bank").hidden=true;
  toast("Payment successful")}
function renderPay(){const L=T().filter(t=>t.via==="pay").sort((a,b)=>b.id.localeCompare(a.id)).slice(0,8);
  put($("payhist"),L.length?L.map(t=>{const nm=(t.note||"").replace("Paid to ","");return`<div class="tx" style="--i:0"><span class="ic" style="background:${cc(t.cat)};color:${ct(t.cat)}">${esc((nm||"P")[0])}</span><div class="tm"><div>${esc(nm)}</div><div class="meta">${esc(t.ref||"")} · ${esc(t.mode||"")} · ${fd(t.date)}</div></div><span class="amt">−${fmt(t.amt)}</span><span class="pill">Sample</span></div>`}).join(""):`<div class="empty">No sample payments yet. Make one on the left.</div>`)}

/* ---------- account page ---------- */
function renderAcc(){
  const ini=(acc.name||"U").trim().split(/\s+/).map(w=>w[0]).slice(0,2).join("").toUpperCase();
  $("acc_av").textContent=ini;$("acc_name").textContent=acc.name||"";$("acc_user").textContent="@"+(acc.username||"")+(acc.email?" · "+acc.email:"");
  $("acc_since").textContent=new Date(acc.created||Date.now()).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
  $("acc_tx").textContent=txs.length;$("acc_mo").textContent=new Set(txs.map(t=>(t.date||"").slice(0,7)).filter(Boolean)).size;
  $("pf_n").value=acc.name||"";$("pf_u").value=acc.username||"";$("pf_g").value=acc.email||"";{const o=$("cpf").o,hp=acc.hasPassword!==false;o.required=hp;o.parentElement.firstChild.textContent=hp?"Current password":"Current password (none yet, leave empty)"}$("alk").value=String(acc.autolock??5);
}
function initAccount(){
  bindMeter($("cpf").p,()=>acc.name,$("cmi"),$("cmm"));
  $("pf").addEventListener("submit",async e=>{e.preventDefault();const f=e.target,m=$("pfm");m.className="msg out";m.textContent="";
    const n=f.n.value.trim().replace(/\s+/g," "),u=f.u.value.trim().toLowerCase(),g=f.g.value.trim().toLowerCase();
    if(n.length<2){m.textContent="Enter your full name.";return}
    if(!UNAME.test(u)){m.textContent="Username: 3–20 letters, numbers, dots or underscores.";return}
    if(!EMAIL.test(g)){m.textContent="Enter a valid email address.";return}
    const done=busy(f.querySelector("button"),14);
    try{await sync(saveAcc({name:n,username:u,email:g}));m.className="msg pos";m.textContent="Profile updated.";toast("Profile updated");
      const wb=document.querySelector(".who b"),wu=$("who_u"),av=document.querySelector(".me .av");
      if(wb)wb.textContent=n;if(wu)wu.textContent="@"+u;if(av)av.textContent=n.split(/\s+/).map(w=>w[0]).slice(0,2).join("").toUpperCase();
      renderAcc();done()}catch(err){m.textContent=(err&&err.data&&err.message)||"Something went wrong.";done()}});
  $("cpf").addEventListener("submit",async e=>{e.preventDefault();const f=e.target,m=$("cpm");m.className="msg out";m.textContent="";
    const r=pwCheck(f.p.value,acc.name);if(!r.ok){m.textContent=r.msg;return}if(f.p.value!==f.c.value){m.textContent="Passwords do not match.";return}
    const done=busy(f.querySelector("button"),12);
    try{if(API_MODE){await sync(HTTP("/api/auth/password",{method:"POST",body:{current:f.o.value,next:f.p.value}}))}else{if(await hashPw(f.o.value,unb64(acc.salt),acc.iter||150000)!==acc.hash){m.textContent="Current password is incorrect.";done();return}
      const sl=crypto.getRandomValues(new Uint8Array(16));await sync(saveAcc({salt:b64(sl),iter:ITER,hash:await hashPw(f.p.value,sl,ITER)}))}
      f.reset();$("cmi").style.width="0";$("cmm").textContent="";m.className="msg pos";m.textContent="Password updated.";toast("Password updated");done()}catch(err){m.textContent=(err&&err.data&&err.message)||"Something went wrong.";done()}});
  $("alk").addEventListener("change",async e=>{idleMin=+e.target.value;armLock();try{await saveAcc({autolock:idleMin});toast("Auto-lock updated")}catch(err){}});
  $("themesel").value=THEME;$("themesel").addEventListener("change",e=>{setTheme(e.target.value);saveSettings()});
  $("anim").value=ANIM;$("anim").addEventListener("change",e=>{setAnim(e.target.value);saveSettings()});
}

/* ---------- data science & machine learning ---------- */
let catTouched=false;
const T=()=>txs;
const FIXED=["Rent & bills","EMI & loans"];
const isVar=t=>t.type==="expense"&&bucketOf(t.cat)!=="save";
const dayKey=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const dailyMap=l=>{const m={};l.forEach(t=>{m[t.date]=(m[t.date]||0)+t.amt});return m};
const quant=(a,q)=>{const x=[...a].sort((p,r)=>p-r),i=(x.length-1)*q,lo=Math.floor(i),hi=Math.ceil(i);return x[lo]+(x[hi]-x[lo])*(i-lo)};
const median=a=>quant(a,.5),mean=a=>a.reduce((x,y)=>x+y,0)/(a.length||1),stdev=a=>{const m=mean(a);return Math.sqrt(mean(a.map(v=>(v-m)**2)))};
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function ols(y){const n=y.length,xm=(n-1)/2,ym=mean(y);let sxy=0,sxx=0;y.forEach((v,i)=>{sxy+=(i-xm)*(v-ym);sxx+=(i-xm)**2});const b=sxx?sxy/sxx:0,a=ym-b*xm,res=y.map((v,i)=>v-(a+b*i));return{a,b,sd:n>2?Math.sqrt(res.reduce((q,r)=>q+r*r,0)/(n-2)):0,pred:a+b*n}}
function kmeans1(v,k){const s=[...v].sort((a,b)=>a-b);let c=[s[0],s[Math.floor(s.length/2)],s[s.length-1]].slice(0,k),asg=[];for(let it=0;it<40;it++){asg=v.map(x=>{let b=0,d=1e9;c.forEach((y,i)=>{const dd=Math.abs(x-y);if(dd<d){d=dd;b=i}});return b});const nc=c.map((y,i)=>{const m=v.filter((_,j)=>asg[j]===i);return m.length?mean(m):y});if(nc.every((y,i)=>Math.abs(y-c[i])<1e-9))break;c=nc}return{c,asg}}
function monthlyTotals(l){const m={};l.filter(isVar).forEach(t=>{const k=t.date.slice(0,7);m[k]=(m[k]||0)+t.amt});return m}

function theilSen(y){const n=y.length,sl=[];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)sl.push((y[j]-y[i])/(j-i));const b=median(sl),a=median(y.map((v,i)=>v-b*i)),res=y.map((v,i)=>v-(a+b*i));return{b,a,sd:1.4826*median(res.map(Math.abs)),pred:a+b*n}}
function erf(x){const sg=Math.sign(x);x=Math.abs(x);const t=1/(1+.3275911*x);return sg*(1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x))}
const normCdf=z=>.5*(1+erf(z/Math.SQRT2));
function forecast(list){
  const sp=list.filter(isVar);if(!sp.length)return null;
  const now=new Date(todayStr+"T00:00"),mkey=mk(now),dim=new Date(now.getFullYear(),now.getMonth()+1,0).getDate(),today=now.getDate();
  const cur=sp.filter(t=>t.date.startsWith(mkey)),curFixed=sumA(cur.filter(t=>FIXED.includes(t.cat)));
  const prevKey=mk(new Date(now.getFullYear(),now.getMonth()-1,1)),prevFixed=sumA(sp.filter(t=>t.date.startsWith(prevKey)&&FIXED.includes(t.cat)));
  const remFixed=Math.max(0,prevFixed-curFixed),byDay=dailyMap(cur),actual=[];let c=0;
  for(let d=1;d<=today;d++){c+=byDay[mkey+"-"+String(d).padStart(2,"0")]||0;actual.push(c)}
  const rem=dim-today,curVar=sumA(cur.filter(t=>!FIXED.includes(t.cat)));
  const firstS=sp.reduce((m,t)=>t.date<m?t.date:m,"9999-99-99"),histDays=Math.max(0,Math.round((now-new Date(firstS+"T00:00"))/864e5));
  const hist=sp.filter(t=>!FIXED.includes(t.cat)&&t.date<todayStr);
  let band=[],ends=null,p10,p50,p90,prob,mode;
  if(hist.length>=8&&histDays>=14){
    mode="Monte Carlo · 800 runs";
    const dm=dailyMap(hist),daily=[];for(let i=0;i<histDays;i++){const d=new Date(firstS+"T00:00");d.setDate(d.getDate()+i);daily.push(dm[dayKey(d)]||0)}
    const N=800,rand=rng(daily.length*7919+Math.round(sumA(sp))%9973),paths=[];
    for(let n=0;n<N;n++){let cum=c;const p=[];for(let k=1;k<=rem;k++){cum+=daily[Math.floor(rand()*daily.length)]+remFixed/Math.max(rem,1);p.push(cum)}paths.push(p)}
    ends=paths.map(p=>p.length?p[p.length-1]:c).sort((a,b)=>a-b);const q=(a,p)=>a[Math.min(a.length-1,Math.floor(p*a.length))];
    for(let k=0;k<rem;k++){const col=paths.map(p=>p[k]).sort((a,b)=>a-b);band.push([q(col,.1),q(col,.5),q(col,.9)])}
    p10=q(ends,.1);p50=q(ends,.5);p90=q(ends,.9);prob=lim=>ends.filter(e=>e<=lim).length/ends.length;
  }else{
    mode="Early estimate";
    const rate=curVar>0?curVar/Math.max(today,1):(hist.length?sumA(hist)/Math.max(histDays,1):0);
    const n=Math.max(cur.filter(t=>!FIXED.includes(t.cat)).length,hist.length,1),spr=Math.min(.6,Math.max(.12,1/Math.sqrt(n)));
    p50=c+remFixed+rate*rem;p10=c+remFixed+rate*rem*(1-spr);p90=c+remFixed+rate*rem*(1+spr);
    for(let k=1;k<=rem;k++){const fx=remFixed*k/Math.max(rem,1);band.push([c+fx+rate*k*(1-spr),c+fx+rate*k,c+fx+rate*k*(1+spr)])}
    const sd=Math.max((p90-p10)/2.563,1);prob=lim=>normCdf((lim-p50)/sd);
  }
  return{dim,today,actual,band,ends,spent:c,p10,p50,p90,prob,mode}
}
function fcSvg(F,lim){
  const W=600,H=230,L=46,R_=12,Tp=12,B=26,ymax=Math.max(F.p90,lim||0,F.spent)*1.08||1;
  const x=d=>L+(d-1)/Math.max(F.dim-1,1)*(W-L-R_),y=v=>Tp+(1-v/ymax)*(H-Tp-B);
  let g="";for(let i=0;i<=4;i++){const v=ymax*i/4;g+=`<line x1="${L}" x2="${W-R_}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="var(--line)"/><text x="${L-6}" y="${(y(v)+4).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--muted)">${cf(v)}</text>`}
  [1,Math.round(F.dim/2),F.dim].forEach(d=>{g+=`<text x="${x(d).toFixed(1)}" y="${H-6}" text-anchor="middle" font-size="10" fill="var(--muted)">${d}</text>`});
  const act=F.actual.map((v,i)=>`${i?"L":"M"}${x(i+1).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  let band="",med="";
  if(F.band.length){const up=F.band.map((b,k)=>`${x(F.today+1+k).toFixed(1)} ${y(b[2]).toFixed(1)}`),dn=F.band.map((b,k)=>`${x(F.today+1+k).toFixed(1)} ${y(b[0]).toFixed(1)}`).reverse(),x0=x(F.today).toFixed(1),y0=y(F.spent).toFixed(1);
    band=`<path class="fcb" d="M${x0} ${y0} L${up.join(" L")} L${dn.join(" L")} Z" fill="var(--violet)" opacity=".16"/>`;
    med=`<path class="fcb" d="M${x0} ${y0} ${F.band.map((b,k)=>`L${x(F.today+1+k).toFixed(1)} ${y(b[1]).toFixed(1)}`).join(" ")}" fill="none" stroke="var(--violet)" stroke-width="2.5" stroke-dasharray="6 5"/>`}
  const lm=lim>0?`<line x1="${L}" x2="${W-R_}" y1="${y(lim).toFixed(1)}" y2="${y(lim).toFixed(1)}" stroke="var(--warn)" stroke-dasharray="3 4" stroke-width="1.5"/><text x="${W-R_}" y="${(y(lim)-5).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--warn)">Limit</text>`:"";
  return`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Cumulative spending with forecast" style="display:block">${g}${lm}${band}${med}<path class="fcl" d="${act}" pathLength="1" fill="none" stroke="var(--violet)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="stroke-dasharray:1;stroke-dashoffset:1" data-so="1"/><circle class="pd" cx="${x(F.today).toFixed(1)}" cy="${y(F.spent).toFixed(1)}" r="5" fill="var(--violet)"/><circle cx="${x(F.today).toFixed(1)}" cy="${y(F.spent).toFixed(1)}" r="5" fill="var(--violet)" stroke="var(--surface)" stroke-width="2"/></svg>`}
function anomalies(sp){const by={};sp.forEach(t=>(by[t.cat]=by[t.cat]||[]).push(t));const out=[],seen=new Set();
  Object.values(by).forEach(arr=>{if(arr.length<6)return;const a=arr.map(t=>t.amt),med=median(a),mad=median(a.map(v=>Math.abs(v-med)));
    arr.forEach(t=>{const z=mad>0?.6745*(t.amt-med)/mad:(t.amt>med*1.5?6:0);if(z>3.5){out.push({t,z,med});seen.add(t.id)}})});
  const vr=sp.filter(t=>!FIXED.includes(t.cat));
  if(vr.length>=5){const la=vr.map(t=>Math.log10(Math.max(t.amt,1))),med=median(la),mad=median(la.map(v=>Math.abs(v-med)));
    vr.forEach((t,i)=>{if(seen.has(t.id))return;const z=mad>0?.6745*(la[i]-med)/mad:0;if(z>3.5)out.push({t,z,med:Math.pow(10,med)})})}
  return out.sort((a,b)=>b.z-a.z).slice(0,5)}
const SEED={"swiggy zomato restaurant cafe dinner lunch breakfast biryani pizza snacks":"Eating out","bigbasket blinkit zepto grocery groceries vegetables milk kirana fruits":"Groceries","uber ola rapido metro petrol diesel fuel auto bus cab taxi ride toll irctc":"Transport & fuel","netflix spotify prime hotstar subscription youtube membership renewal":"Subscriptions","amazon flipkart myntra ajio meesho shopping clothes shoes":"Shopping","electricity water gas rent wifi broadband maintenance":"Rent & bills","emi loan":"EMI & loans","doctor pharmacy medicine medicines hospital clinic dentist":"Health","recharge jio airtel vodafone mobile prepaid":"Mobile recharge","movie movies cinema pvr game concert":"Entertainment","sip mutual fund invest stocks":"Investments (SIP/FD)","flight train hotel trip holiday":"Travel","school college course fees tuition":"Education"};
const tok=t=>(String(t).toLowerCase().match(/[a-z]{3,}/g)||[]);
function nbTrain(rows){const cls={},vocab=new Set();let n=0;
  const add=(c,toks,w)=>{const k=cls[c]||(cls[c]={n:0,tc:{},tt:0});k.n+=w;n+=w;toks.forEach(t=>{k.tc[t]=(k.tc[t]||0)+w;k.tt+=w;vocab.add(t)})};
  Object.entries(SEED).forEach(([words,c])=>words.split(" ").forEach(w=>add(c,[w],8)));
  rows.forEach(r=>add(r.cat,r.toks,1));
  return{cls,vocab,V:vocab.size,n}}
function nbScores(m,toks){const nc=Object.keys(m.cls).length,out=Object.entries(m.cls).map(([c,k])=>{let lp=Math.log((k.n+1)/(m.n+nc));toks.forEach(t=>{lp+=Math.log(((k.tc[t]||0)+1)/(k.tt+m.V))});return[c,lp]});
  const mx=Math.max(...out.map(o=>o[1])),ex=out.map(o=>[o[0],Math.exp(o[1]-mx)]),z=ex.reduce((s,o)=>s+o[1],0);return ex.map(o=>({c:o[0],p:o[1]/z})).sort((a,b)=>b.p-a.p)}
let _nb={sig:"",v:null};
function getNB(){const rows=T().filter(t=>t.type==="expense"&&t.note&&t.note.trim().length>=3).map(t=>({cat:t.cat,toks:tok(t.note)})).filter(r=>r.toks.length);
  const sig="r"+rows.length+"|"+rows.reduce((s,r)=>s+r.cat.length*3+r.toks.length,0);if(_nb.sig===sig)return _nb.v;
  let acc=null;if(rows.length>=15){const tr=rows.filter((_,i)=>i%5!==4),te=rows.filter((_,i)=>i%5===4),m=nbTrain(tr);let ok=0;te.forEach(r=>{const tk=r.toks.filter(t=>m.vocab.has(t));if(tk.length&&nbScores(m,tk)[0].c===r.cat)ok++});acc=te.length?ok/te.length:null}
  const v={m:nbTrain(rows),n:rows.length,acc};_nb={sig,v};return v}
function nbPredict(note){const m=getNB().m,tk=tok(note).filter(t=>m.vocab.has(t));return tk.length?nbScores(m,tk).slice(0,3):null}
function suggest(){const f=$("f"),box=$("sug"),d=new FormData(f);if(d.get("type")==="income"){box.innerHTML="";return}
  const note=(d.get("note")||"").trim();if(note.length<3){box.innerHTML="";return}
  const r=nbPredict(note);if(!r){box.innerHTML="";return}const top=r[0];
  if(top.p>.8&&!catTouched)f.cat.value=top.c;
  box.innerHTML=`<span class="sugc"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/></svg>Suggested <b>${esc(top.c)}</b> · ${Math.round(top.p*100)}%<button type="button" class="alt" id="useSug">Use</button></span>`;
  $("useSug").onclick=()=>{f.cat.value=top.c;catTouched=true;box.innerHTML=""}}

function renderInsights(){
  const L=T(),now=new Date(todayStr+"T00:00"),mkey=mk(now),sp=L.filter(isVar),vr=sp.filter(t=>!FIXED.includes(t.cat)),base=vr.length?vr:sp;
  const none=m=>`<div class="empty">${m}</div>`,plural=(n,w)=>n+" "+w+(n===1?"":"s");
  const firstS=L.reduce((m,t)=>t.date&&t.date<m?t.date:m,"9999-99-99"),days=L.length?Math.max(1,Math.round((now-new Date(firstS+"T00:00"))/864e5)+1):0;
  const lvl=L.length>=60&&days>=45?"High":L.length>=15&&days>=14?"Medium":"Low",pct=Math.round(Math.min(L.length/60,1)*50+Math.min(days/45,1)*50);
  put($("i_conf"),L.length?`<div class="confrow"><div><b style="font-size:1.05rem">Data confidence: <span class="pill ${lvl==="High"?"ok":lvl==="Medium"?"":"warn"}">${lvl}</span></b><div class="mu" style="margin-top:6px">Built from ${plural(L.length,"transaction")} over ${plural(days,"day")}. Every new entry updates these insights straight away, and they get sharper as your history grows.</div></div><div class="confbar"><div class="bar" style="height:8px"><i style="width:0;background:var(--v1)" data-w="${pct}%"></i></div><small>${pct}% of a full picture</small></div></div>`:`<div class="confrow"><div><b style="font-size:1.05rem">No data yet</b><div class="mu" style="margin-top:6px">Add your first transaction and the charts and patterns below appear immediately.</div></div></div>`);

  // forecast + risk
  const F=forecast(L),incNow=sumA(L.filter(t=>t.type==="income"&&t.date.startsWith(mkey))),lim=incNow*(100-split.save)/100;
  $("fcpill").textContent=F?F.mode:"Estimate";
  if(!F){const m=none("Add a spending transaction to see your forecast.");put($("fcchart"),m);put($("fcnums"),"");put($("rk"),m)}
  else{put($("fcchart"),fcSvg(F,lim));
    put($("fcnums"),`<div><small>Spent so far</small><b class="num">${fm(F.spent)}</b></div><div><small>Likely month-end</small><b class="num">${fm(F.p50)}</b></div><div><small>Range (P10 to P90)</small><b class="num">${cf(F.p10)}–${cf(F.p90)}</b></div>`);
    const early=F.mode==="Early estimate"?`<p class="mu" style="font-size:.8rem;text-align:center;margin:8px 0 0">Early estimate. It tightens as you log more days.</p>`:"";
    if(lim>0){const pr=F.prob(lim),pc=Math.round(pr*100),col=pr>=.8?"var(--pos)":pr>=.5?"var(--warn)":"var(--neg)";
      if(put($("rk"),`<div class="ring" id="rkring" style="--c:${col}"><div><b class="num">${pc}%</b><small>${pr>=.8?"Low risk":pr>=.5?"Watch out":"High risk"}</small></div></div><p class="mu" style="text-align:center;margin:0">chance you finish within your ${fm(lim)} spending limit</p>${early}`)){const rr=$("rkring");requestAnimationFrame(()=>rr.style.setProperty("--p",pc))}}
    else put($("rk"),`<div class="big num" style="text-align:center">${fm(F.p50)}</div><div class="sub" style="text-align:center">projected spending this month</div><p class="mu" style="text-align:center;margin:14px 0 0">Add this month’s salary to compare it with a spending limit.</p>${early}`)}

  // weekday pattern (computed first so highlights can use it)
  let wkPeak="";
  if(!base.length)put($("wkd"),none("Add a spending transaction to see your weekday pattern."));
  else{const fS=base.reduce((m,t)=>t.date<m?t.date:m,"9999-99-99"),d0=new Date(fS+"T00:00"),cnt=Array(7).fill(0),sm=Array(7).fill(0),dset=new Set(base.map(t=>t.date));
    for(let d=new Date(d0);d<=now;d.setDate(d.getDate()+1))cnt[(d.getDay()+6)%7]++;
    base.forEach(t=>{sm[(new Date(t.date+"T00:00").getDay()+6)%7]+=t.amt});
    const avg=sm.map((v,i)=>cnt[i]?v/cnt[i]:v),mx=Math.max(...avg,1),pk=avg.indexOf(Math.max(...avg)),N=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],NF=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
    if(dset.size>=2)wkPeak=`You spend most on ${NF[pk]}s, about ${fm(avg[pk])} a day.`;
    put($("wkd"),`<div class="fl" style="margin-bottom:12px">${avg.map((v,i)=>`<div class="fc"><div class="fb rb"><i style="height:0;--d:${i*70}ms;${i===pk?"":"background:var(--v3)"}" data-h="${v/mx*100}%" title="${fm(v)}"></i></div><small>${N[i]}</small></div>`).join("")}</div><div class="mu">${dset.size>=2?`You spend most on <b style="color:var(--ink)">${NF[pk]}s</b>, about ${fm(avg[pk])} a day.`:`One spending day so far (${NF[pk]}). The pattern builds as you add more days.`}</div>`)}

  // daily spending, last 30 days
  if(!base.length)put($("dly"),none("Add a spending transaction to see your daily spending."));
  else{const dm=dailyMap(base),ds=[];for(let i=29;i>=0;i--){const d=new Date(now);d.setDate(d.getDate()-i);ds.push(d)}
    const vals=ds.map(d=>dm[dayKey(d)]||0),mxv=Math.max(...vals,1),span=Math.min(30,Math.max(1,days)),avgD=vals.reduce((a,b)=>a+b,0)/span;
    put($("dly"),`<div class="dbars">${vals.map((v,i)=>`<i class="${dayKey(ds[i])===todayStr?"td":""}" style="height:0;--d:${i*20}ms" data-h="${v/mxv*100}%" title="${ds[i].toLocaleDateString("en-IN",{day:"numeric",month:"short"})}: ${fm(v)}"></i>`).join("")}</div><div class="dax"><span>${ds[0].toLocaleDateString("en-IN",{day:"numeric",month:"short"})}</span><span>Average ${fm(avgD)} a day</span><span>Today</span></div>`)}

  // key statistics
  if(!base.length)put($("stt"),none("Add a spending transaction to see your statistics."));
  else{const dm=dailyMap(base),totB=sumA(base),mn=totB/Math.max(1,days),dl=[];for(let i=0;i<days;i++){const d=new Date(firstS+"T00:00");d.setDate(d.getDate()+i);dl.push(dm[dayKey(d)]||0)}
    const sd=stdev(dl),med=median(base.map(t=>t.amt)),byc={};sp.forEach(t=>byc[t.cat]=(byc[t.cat]||0)+t.amt);
    const [tc,tv]=Object.entries(byc).sort((a,b)=>b[1]-a[1])[0],spM=sumA(sp.filter(t=>t.date.startsWith(mkey))),sr=incNow>0?Math.round((incNow-spM)/incNow*100)+"%":"–";
    put($("stt"),`<div class="sg"><div class="tile"><small>Average a day</small><b class="num">${fm(mn)}</b></div><div class="tile"><small>Median purchase</small><b class="num">${fm(med)}</b></div><div class="tile"><small>Daily variation</small><b class="num">${days>=3&&mn?Math.round(sd/mn*100)+"%":"–"}</b></div><div class="tile"><small>Top category</small><b>${esc(tc)}</b></div><div class="tile"><small>Share of spend</small><b class="num">${Math.round(tv/sumA(sp)*100)}%</b></div><div class="tile"><small>Saved this month</small><b class="num">${sr}</b></div></div>`)}

  // what we found
  const hl=[];
  if(L.length){
    const byc={};sp.forEach(t=>byc[t.cat]=(byc[t.cat]||0)+t.amt);const ent=Object.entries(byc).sort((a,b)=>b[1]-a[1]),tot=sumA(sp);
    if(ent.length)hl.push(`${esc(ent[0][0])} is your biggest expense: ${fm(ent[0][1])}, ${Math.round(ent[0][1]/tot*100)}% of spending.`);
    else hl.push(`Income of ${fm(sumA(L.filter(t=>t.type==="income")))} is recorded. Add expenses to see where it goes.`);
    if(sp.length){const bg=[...sp].sort((a,b)=>b.amt-a.amt)[0];hl.push(`Largest purchase: ${esc(bg.note||bg.cat)}, ${fm(bg.amt)} on ${fd(bg.date)}.`)}
    if(wkPeak)hl.push(wkPeak);
    const prevKey=mk(new Date(now.getFullYear(),now.getMonth()-1,1)),prevSo=sumA(base.filter(t=>t.date.startsWith(prevKey)&&+t.date.slice(8,10)<=now.getDate())),curSo=sumA(base.filter(t=>t.date.startsWith(mkey)));
    if(prevSo>0){const dv=Math.round((curSo-prevSo)/prevSo*100);hl.push(dv===0?"Spending matches the same point last month.":`Spending is ${Math.abs(dv)}% ${dv>0?"higher":"lower"} than the same point last month.`)}
    if(incNow>0){const spM=sumA(sp.filter(t=>t.date.startsWith(mkey)));hl.push(`You have kept ${Math.round((incNow-spM)/incNow*100)}% of this month’s income.`)}
    if(F)hl.push(`Likely month-end spending: ${fm(F.p50)}.`)}
  put($("hl"),hl.length?`<ul class="hl">${hl.slice(0,6).map(x=>`<li><i></i><span>${x}</span></li>`).join("")}</ul>`:none("Add a transaction and your findings appear here."));

  // next month
  const mt=monthlyTotals(L),keys=Object.keys(mt).filter(k=>k<mkey).sort().slice(-5),ys=keys.map(k=>mt[k]),labs=keys.map(k=>new Date(k+"-01T00:00"));
  if(F){ys.push(F.p50);labs.push(new Date(now.getFullYear(),now.getMonth(),1))}
  if(!ys.length){put($("reg"),none("Add a spending transaction to see monthly trends."));$("regpill").textContent="Trend"}
  else{let pred,sd,slope=null,method;
    if(ys.length>=3){const o=theilSen(ys);pred=o.pred;sd=o.sd;slope=o.b;method="Theil–Sen trend"}
    else if(ys.length===2){pred=(ys[0]+ys[1])/2;sd=Math.abs(ys[0]-ys[1])/2;slope=ys[1]-ys[0];method="Two-month average"}
    else{pred=ys[0];sd=ys[0]*.3;method="This month’s pace"}
    $("regpill").textContent=method;pred=Math.max(pred,0);
    const mx=Math.max(...ys,pred+sd)*1.05||1,lt=labs[labs.length-1],nd=new Date(lt.getFullYear(),lt.getMonth()+1,1),sh=d=>d.toLocaleDateString("en-IN",{month:"short"});
    const bars=ys.map((v,i)=>`<div class="fc"><div class="fb rb"><i ${F&&i===ys.length-1?'class="pr" ':""}style="height:0;--d:${i*80}ms" data-h="${v/mx*100}%" title="${fm(v)}"></i></div><small>${sh(labs[i])}</small></div>`).join("")+`<div class="fc"><div class="fb rb"><i class="pr" style="height:0;--d:${ys.length*80}ms" data-h="${pred/mx*100}%"></i></div><small>${sh(nd)}</small></div>`;
    put($("reg"),`<div class="fl" style="margin-bottom:14px">${bars}</div><b class="num" style="font-size:1.3rem">${fm(pred)}</b> <span class="mu">± ${fm(sd)} expected in ${sh(nd)}</span>${slope!==null?`<div style="margin-top:6px;font-size:.88rem;color:${slope>0?"var(--neg)":"var(--pos)"}">${slope>0?"Rising":"Falling"} about ${fm(Math.abs(slope))} a month</div>`:`<div class="mu" style="margin-top:6px;font-size:.88rem">Based on this month’s pace. It improves with more months.</div>`}<div class="mu" style="font-size:.8rem;margin-top:4px">Striped bars are projections.</div>`)}

  // unusual and biggest purchases
  const an=anomalies(sp),shown=new Set(an.map(x=>x.t.id)),big=[...sp].sort((a,b)=>b.amt-a.amt).filter(t=>!shown.has(t.id)).slice(0,Math.max(0,4-an.length));
  const row=(t,meta,neg)=>`<div class="an"><span class="ic" style="background:${cc(t.cat)};color:${ct(t.cat)}">${esc(t.cat[0])}</span><div class="tm"><div>${esc(t.note||t.cat)}</div><div class="meta">${meta}</div></div><span class="amt ${neg?"neg":""}">${fmt(t.amt)}</span></div>`;
  put($("anm"),sp.length?an.map(({t,med})=>row(t,`Unusual · ${esc(t.cat)} · ${fd(t.date)} · ${(t.amt/med).toFixed(1)}× usual ${fm(med)}`,true)).join("")+big.map(t=>row(t,`Biggest · ${esc(t.cat)} · ${fd(t.date)}`,false)).join("")+(an.length?"":`<div class="mu" style="font-size:.85rem;margin-top:10px">Nothing unusual yet. This list shows your biggest purchases until outliers appear.</div>`):none("Add a spending transaction to see your biggest purchases."));

  // spending tiers
  if(!base.length)put($("km"),none("Add a spending transaction to see your spending tiers."));
  else{const am=base.map(t=>t.amt),tot=am.reduce((a,b)=>a+b,0),k=Math.min(3,am.length);let cl;
    if(am.length<2)cl=[{n:1,avg:am[0],sum:am[0]}];
    else{const km=kmeans1(am.map(a=>Math.log10(Math.max(a,1))),k);cl=[...Array(k).keys()].map(i=>{const m=am.filter((_,j)=>km.asg[j]===i);return{n:m.length,avg:mean(m),sum:m.reduce((a,b)=>a+b,0)}}).filter(c=>c.n).sort((a,b)=>a.avg-b.avg)}
    const names=cl.length===1?["All purchases"]:cl.length===2?["Smaller","Larger"]:["Everyday","Regular","Big-ticket"];
    put($("km"),cl.map((c,i)=>{const p=Math.round(c.sum/tot*100);return`<div class="km"><div style="display:flex;justify-content:space-between;gap:8px"><span><b>${names[i]}</b> <span class="mu">${plural(c.n,"purchase")} · avg ${fm(c.avg)}</span></div><b class="num">${p}%</b></div><div class="bar" style="margin-top:6px"><i style="width:0;--d:${i*120}ms" data-w="${p}%"></i></div></div>`}).join("")+`<div class="mu" style="font-size:.85rem">Share of your spending in each tier.${am.length<12?" Tiers firm up with more purchases.":""}</div>`)}

  // categoriser
  const nb=getNB();
  put($("nbs"),`<div class="sg"><div class="tile"><small>Notes learned</small><b class="num">${nb.n}</b></div><div class="tile"><small>Held-out accuracy</small><b class="num">${nb.acc==null?"–":Math.round(nb.acc*100)+"%"}</b></div></div>`+(nb.acc==null?`<div class="mu" style="margin-top:8px;font-size:.85rem">It already knows common names like Swiggy or Uber. Add ${Math.max(0,15-nb.n)} more notes to measure accuracy.</div>`:""));
}
function initInsights(){$("nbex").innerHTML=["Swiggy dinner","Uber to office","Netflix renewal","Pharmacy bill","BigBasket order"].map(x=>`<button type="button" class="chp sm">${x}</button>`).join("");$("nbex").addEventListener("click",e=>{const b=e.target.closest(".chp");if(!b)return;$("nbq").value=b.textContent;$("nbq").dispatchEvent(new Event("input"))});$("nbq").addEventListener("input",()=>{const v=$("nbq").value.trim(),r=v?nbPredict(v):null;$("nbout").innerHTML=!v?"":r?r.map(x=>`<div class="km"><div style="display:flex;justify-content:space-between"><span>${esc(x.c)}</span><b class="num">${Math.round(x.p*100)}%</b></div><div class="bar" style="margin-top:6px"><i style="width:${x.p*100}%"></i></div></div>`).join(""):`<div class="mu">No known words yet. Add more notes.</div>`})}

/* ---------- dashboard data ---------- */
function health(inc,spent,emi){
  const sr=inc>0?(inc-spent)/inc:0,s1=clamp(sr/.2*40,0,40);
  const s2=budget>0?clamp((1-Math.max(0,spent/budget-1)*2)*30,0,30):15;
  const er=inc>0?emi/inc:0,s3=inc>0?clamp((1-Math.max(0,er-.3)/.3)*30,0,30):15;
  return [["Savings",s1,40],["Budget",s2,30],["EMI",s3,30]];
}
const sumA=x=>x.reduce((s,t)=>s+t.amt,0);
const fd=d=>new Date(d+"T00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"});
function dlabel(d){const t=new Date(todayStr+"T00:00"),x=new Date(d+"T00:00"),n=Math.round((t-x)/864e5);return n===0?"Today":n===1?"Yesterday":x.toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:x.getFullYear()===t.getFullYear()?undefined:"numeric"})}

function render(){
  if(!built)return;
  const stats=m=>{const l=T().filter(t=>t.date&&t.date.startsWith(m)),ex=l.filter(t=>t.type==="expense");
    const need=sumA(ex.filter(t=>bucketOf(t.cat)==="needs")),want=sumA(ex.filter(t=>bucketOf(t.cat)==="wants")),put_=sumA(ex.filter(t=>bucketOf(t.cat)==="save"));
    return{l,ex,inc:sumA(l.filter(t=>t.type==="income")),need,want,put:put_,exp:need+want+put_,spent:need+want}};
  const S=stats(month),{ex,inc,need,want,put:saved,exp,spent}=S;
  const emi=sumA(ex.filter(t=>t.cat==="EMI & loans"));
  budget=Math.round(inc*(100-split.save)/100);
  const bal=inc-exp,tot=inc+exp,[y,m]=month.split("-").map(Number);
  const limN=inc*split.needs/100,limW=inc*split.wants/100,goal=inc*split.save/100,free=Math.max(0,inc-exp);
  $("addopen").classList.toggle("pulse",T().length===0);
  const mlabel=new Date(y,m-1,1).toLocaleDateString("en-IN",{month:"long",year:"numeric"});
  $("sub").textContent=curView==="overview"?mlabel+" · "+S.l.length+(S.l.length===1?" transaction":" transactions"):curView==="transactions"?"Search and filter every entry":curView==="plan"?"Decide where your income goes · "+mlabel:curView==="pay"?"Make a sample payment and it is recorded for you":curView==="insights"?"Machine learning and statistics on your own spending":"Your profile and security";

  // overview
  countTo($("bal"),bal,v=>(v<0?"−":"")+fm(Math.abs(v)),"bal");countTo($("inc"),inc,fm,"inc");countTo($("exp"),exp,fm,"exp");
  $("sp").style.width=tot?exp/tot*100+"%":"0";$("sv").style.width=tot?inc/tot*100+"%":"0";
  const F=health(inc,spent,emi),score=Math.round(F.reduce((a,f)=>a+f[1],0)),sc=score>=70?"var(--pos)":score>=40?"var(--warn)":"var(--neg)";
  const ring=$("ring");ring.style.setProperty("--c",sc);ring.classList.toggle("strong",!!inc&&score>=70);const rk=inc?score:0;requestAnimationFrame(()=>ring.style.setProperty("--p",rk));
  ring.innerHTML=`<div><b class="num" id="scn">${inc?"0":"–"}</b><small>${!inc?"no data":score>=70?"Strong":score>=40?"Fair":"Tight"}</small></div>`;
  if(inc)countTo($("scn"),score,v=>String(Math.round(v)),"score",1100);
  put($("fac"),F.map((f,i)=>`<div class="mf"><span>${f[0]}</span><div class="bar"><i style="width:0;--d:${i*120}ms;background:${sc}" data-w="${inc?f[1]/f[2]*100:0}%"></i></div></div>`).join(""));
  const isNow=month===todayStr.slice(0,7),dim=new Date(y,m,0).getDate(),dayNow=new Date().getDate(),daysLeft=isNow?dim-dayNow+1:0,pool=budget>0?budget-spent:bal;
  const perDay=daysLeft?Math.max(0,pool/daysLeft):0;
  if(put($("safe"),!isNow?`<div class="sub">Available for the current month.</div>`:(!inc?`<div class="sub" style="font-size:1rem;margin-top:4px">Add your salary to see how much is safe to spend each day.</div>`:pool<=0?`<div class="big num neg">₹0</div><div class="sub">a day · limit reached</div>`:`<div class="big num" id="sbig">₹0</div><div class="sub">a day · ${daysLeft} day${daysLeft>1?"s":""} left</div>`)+(budget>0?`<div class="bk" style="margin:18px 0 0"><div class="r"><span class="mu">Budget used</span><span><b class="num">${fm(spent)}</b> <span class="mu">/ ${fm(budget)}</span></span></div><div class="bar" style="margin-top:8px;height:8px"><i style="width:0;--d:120ms;background:${spent>budget?"var(--neg)":"var(--v1)"}" data-w="${Math.min(spent/budget*100,100)}%"></i></div></div>`:"")+`<div class="days" aria-hidden="true">${R(dim,k=>`<i class="${k<dayNow?"p":""}${k===dayNow-1?" now":""}" style="--k:${k}"></i>`)}</div>`)&&$("sbig"))countTo($("sbig"),perDay,fm,"sbig");

  const by={};ex.filter(t=>bucketOf(t.cat)!=="save").forEach(t=>by[t.cat]=(by[t.cat]||0)+t.amt);
  let rows=Object.entries(by).sort((a,b)=>b[1]-a[1]);
  if(rows.length>5){const rest=rows.slice(4).reduce((a,r)=>a+r[1],0);rows=rows.slice(0,4).concat([["Others",rest]])}
  if(!rows.length)put($("dn"),`<div class="empty">No spending recorded yet.</div>`);
  else{const C=2*Math.PI*40;let off=0;
    const segs=rows.map(([c,v],i)=>{const len=v/spent*C,s_=`<circle r="40" cx="50" cy="50" fill="none" stroke-width="14" style="stroke:${c==="Others"?"var(--v8)":cc(c)};stroke-dasharray:0 ${C};--d:${i*140}ms" data-da="${Math.max(len-1.5,.1)} ${C}" stroke-dashoffset="${-off}"/>`;off+=len;return s_}).join("");
    put($("dn"),`<div class="dn"><div class="dw"><svg viewBox="0 0 100 100" width="132" height="132" style="transform:rotate(-90deg)" role="img" aria-label="Spending by category"><circle r="40" cx="50" cy="50" fill="none" stroke-width="14" style="stroke:var(--line)"/>${segs}</svg><div class="dc"><b class="num">${cf(spent)}</b><small>spent</small></div></div><div class="dl">${rows.map(([c,v],i)=>`<div class="lr" style="--i:${i}"><i style="background:${c==="Others"?"var(--v8)":cc(c)}"></i><span>${esc(c)}</span><b>${Math.round(v/spent*100)}%</b></div>`).join("")}</div></div>`)}
  const arr=[];for(let i=5;i>=0;i--){const d=new Date(y,m-1-i,1),st=stats(mk(d));arr.push({l:d.toLocaleDateString("en-IN",{month:"short"}),inc:st.inc,out:st.spent})}
  const mx=Math.max(1,...arr.flatMap(a=>[a.inc,a.out]));
  put($("fl"),`<div class="fl">${arr.map((a,i)=>`<div class="fc"><div class="fb"><i style="height:0;--d:${i*90}ms" data-h="${a.inc/mx*100}%" title="In ${fm(a.inc)}"></i><i class="o" style="height:0;--d:${i*90+60}ms" data-h="${a.out/mx*100}%" title="Out ${fm(a.out)}"></i></div><small>${a.l}</small></div>`).join("")}</div>`);

  const ovAmt=Math.max(0,need-limN)+Math.max(0,want-limW),over=[need>limN?"Needs":"",want>limW?"Wants":""].filter(Boolean).join(" and ");
  let msg,clr="var(--violet)";const GOAL="Savings goal reached. Move it into an SIP or FD.";
  if(!inc)msg="Add your salary to start your plan.";
  else if(inc-exp<0){clr="var(--neg)";msg=`You’re ${fm(exp-inc)} over this month. Pause the wants for a few days.`}
  else if(over){clr="var(--warn)";msg=`${over} are ${fm(ovAmt)} over the limit. Skip one want this week.`}
  else if(saved>=goal){clr="var(--pos)";msg=GOAL}
  else msg=`On track. ${fm(goal-saved)} more reaches your savings goal.${free>0?` ${fm(free)} is unassigned, so log it as savings.`:""}`;
  $("spk").style.background=clr;
  if($("motive").dataset.m!==msg){$("motive").dataset.m=msg;$("motive").innerHTML=msg.replace(/([.!?])\s+/g,"$1\u0001").split("\u0001").map((x,i)=>`<span class="ln" style="--i:${i}">${esc(x)}</span>`).join("")}
  if(msg===GOAL&&!goalShown){goalShown=true;confetti()}else if(msg!==GOAL)goalShown=false;

  // transactions
  const q=($("q").value||"").toLowerCase().trim(),fc=$("fcat").value;
  const L=($("allm").checked?T().slice():S.l.slice()).filter(t=>(tf==="all"||t.type===tf)&&(!fc||t.cat===fc)&&(!q||((t.note||"")+" "+t.cat).toLowerCase().includes(q))).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
  countTo($("t_in"),sumA(L.filter(t=>t.type==="income")),fm,"tin");countTo($("t_out"),sumA(L.filter(t=>t.type==="expense")),fm,"tout");countTo($("t_n"),L.length,v=>String(Math.round(v)),"tn",600);
  let last="",html="",idx=0;
  L.forEach(t=>{if(t.date!==last){last=t.date;html+=`<div class="dh">${dlabel(t.date)}</div>`}const inn=t.type==="income";
    html+=`<div class="tx${t.id===lastAdded?" flash":""}" style="--i:${Math.min(idx++,14)}"><span class="ic" style="background:${inn?"var(--pos)":cc(t.cat)};color:${inn?"#fff":ct(t.cat)}">${esc((t.cat||"?")[0])}</span><div class="tm"><div>${esc(t.note||t.cat)}</div><div class="meta">${esc(t.cat)} · ${esc(t.mode||"")}</div></div><span class="amt ${inn?"pos":""}">${inn?"+":"−"}${fmt(t.amt)}</span><button class="ghost" data-id="${esc(t.id)}" aria-label="Delete transaction">×</button></div>`});
  put($("txs"),L.length?html:`<div class="empty">No transactions match. Use + Add to create one.</div>`);

  // plan
  const B=[["Needs",need,limN,"var(--v1)",1,split.needs],["Wants",want,limW,"var(--v3)",1,split.wants],["Savings",saved,goal,"var(--pos)",0,split.save]];
  put($("bk"),inc>0?B.map(([n,v,lim,c,sp,pc],i)=>{const p=lim>0?v/lim*100:0;return`<div class="bk"><div class="r"><span>${n} <span class="mu">${pc}%</span></span><span><b class="num">${fm(v)}</b> <span class="mu">/ ${fm(lim)}</span></span></div><div class="bar"><i style="width:0;--d:${i*140}ms;background:${sp&&v>lim?"var(--neg)":c}" data-w="${Math.min(p,100)}%"></i></div></div>`}).join(""):`<div class="empty">Add this month’s salary to see your split.</div>`);
  
  $("alloc").innerHTML=[[split.needs,"var(--v1)"],[split.wants,"var(--v3)"],[split.save,"var(--pos)"]].map(([v,c])=>`<span style="flex:${v};background:${c}">${v>=8?v+"%":""}</span>`).join("");
  $("pname").textContent=[split.needs,split.wants,split.save].join(" / ");$("l_n").textContent=split.needs+"%";$("l_w").textContent=split.wants+"%";$("l_s").textContent=split.save+"%";
  const pv=[];for(let i=5;i>=0;i--){const d=new Date(y,m-1-i,1),st=stats(mk(d));pv.push({l:d.toLocaleDateString("en-IN",{month:"short"}),has:st.inc>0,n:st.inc?st.need/st.inc:0,w:st.inc?st.want/st.inc:0,s:st.inc?st.put/st.inc:0})}
  put($("pvr"),`<div class="pv">${pv.map((a,i)=>`<div class="fc"><div class="stk" title="${a.has?`Needs ${Math.round(a.n*100)}% · Wants ${Math.round(a.w*100)}% · Savings ${Math.round(a.s*100)}%`:"No income recorded"}">${a.has?`<div class="sb"><i style="height:0;--d:${i*90}ms;background:var(--v1)" data-h="${Math.min(a.n,1.3)/1.3*100}%"></i><i style="height:0;--d:${i*90+60}ms;background:var(--v3)" data-h="${Math.min(a.w,1.3)/1.3*100}%"></i><i style="height:0;--d:${i*90+120}ms;background:var(--pos)" data-h="${Math.min(a.s,1.3)/1.3*100}%"></i></div>`:""}</div><small>${a.l}</small></div>`).join("")}</div><div class="mu" style="font-size:.85rem;margin-top:12px">Each bar shows where that month’s income went. The dashed line is 100% of income. Your plan: ${split.needs} / ${split.wants} / ${split.save}.</div>`);
  if(curView==="insights")renderInsights();
  if(curView==="pay")renderPay();
  if(curView==="account"){$("acc_tx").textContent=txs.length;$("acc_mo").textContent=new Set(txs.map(t=>(t.date||"").slice(0,7)).filter(Boolean)).size}
}

(async function init(){
  let db=null,user=null;
  try{[db,user]=await Promise.all([LedgerlyRuntime.use("db"),LedgerlyRuntime.use("user")])}
  catch(e){console.error("Ledgerly runtime initialization failed:",e);$("boot").innerHTML="";$("gmsg").textContent="Ledgerly could not initialize. Check your connection and reload.";return}
  if(!db||!user){$("boot").innerHTML="";$("gmsg").textContent="Your Ledgerly account is unavailable. Check your connection and reload.";return}
  let name="";
  if(API_MODE){
    col=db.collection("data");await wait(Math.max(0,1300-(performance.now()-T0)));
    try{name=await apiAuthFlow()}catch(e){$("boot").innerHTML="";$("gmsg").textContent="We cannot reach the Ledgerly server. Check that it is running, then reload.";return}
  }else{
    const id=await user.id();
    if(!id){$("boot").innerHTML="";$("gmsg").textContent="We couldn’t identify your account. Sign in and reload.";return}
    try{const p=(await user.profiles([id]))[id];name=(p&&p.name)||""}catch(e){}
    col=db.collection("data/users/"+id);await wait(Math.max(0,1300-(performance.now()-T0)));
    name=await authFlow(name);
  }
  await welcome(name);shell(name);
  const timer=setTimeout(()=>{$("txs").innerHTML='<div class="empty"><span class="ld">'+LOADERS[2].h+'</span> Still connecting to your data…</div>'},10000);
  col.onSnapshot(snap=>{
    clearTimeout(timer);
    txs=[];snap.docs.forEach(d=>{const v=d.data();if(!v)return;
      if(d.id==="settings"){
        if(v.anim&&v.anim!==ANIM)setAnim(v.anim);if(v.theme&&v.theme!==THEME)setTheme(v.theme);if(v.cmap)cmap=v.cmap;
        if(v.split){split=Object.assign(split,v.split);if(v.plan!==false)planChosen=true}
      }else if(d.id.startsWith("tx_"))txs.push(Object.assign({id:d.id},v))});
    if(!firstSnap){firstSnap=true;if(!planChosen)setTimeout(()=>openPlan(),500)}
    render();
  },err=>{clearTimeout(timer);$("txs").innerHTML='<div class="empty">Could not load your data. '+esc(err&&err.message||"Check your connection and reload.")+'</div>'});
})();
