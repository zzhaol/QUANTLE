(function(){
const MAX=5, LSK='quantle-state-v1';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------- time (Hong Kong) ----------
function hkParts(d=new Date()){const p={};new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(d).forEach(x=>p[x.type]=x.value);return p}
function today(){const p=hkParts();return `${p.year}-${p.month}-${p.day}`}
function addDays(ds,n){const[y,m,d]=ds.split('-').map(Number);return new Date(Date.UTC(y,m-1,d)+n*864e5).toISOString().slice(0,10)}
function untilMidnight(){const p=hkParts();const s=86400-(+p.hour*3600+ +p.minute*60+ +p.second);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(x).padStart(2,'0')}`}
function prettyDate(ds){const[y,m,d]=ds.split('-').map(Number);return new Date(Date.UTC(y,m-1,d)).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}

// ---------- state ----------
let S={days:{},updated:0};
try{const raw=localStorage.getItem(LSK);if(raw)S=Object.assign(S,JSON.parse(raw))}catch(e){}
let TODAY=today();
const UI={tab:'play',ch:null,q:0,fresh:-1,err:''};

function entry(ds,ch,create){let d=S.days[ds];if(!d){if(!create)return null;d=S.days[ds]={}}
  if(!d[ch]){if(!create)return null;d[ch]=[{g:[],s:0},{g:[],s:0}]}return d[ch]}
const qDone=e=>e.s||e.g.length>=MAX;
function chStatus(ds,ch){const e=entry(ds,ch);if(!e)return'new';if(e.every(qDone))return'done';return(e[0].g.length||e[1].g.length)?'live':'new'}

function computeStats(){
  const dates=Object.keys(S.days).sort();const ch={};let points=0,solved=0,played=0;
  const dayDone=[];
  for(const c of CHAPTERS)ch[c.id]={points:0,solved:0,played:0,streak:0,best:0,lastWin:''};
  for(const ds of dates){let any=false;
    for(const c of CHAPTERS){const e=S.days[ds][c.id];if(!e)continue;const X=ch[c.id];
      for(const q of e){if(!qDone(q))continue;X.played++;played++;if(q.s){X.solved++;solved++;const pt=MAX+1-q.g.length;X.points+=pt;points+=pt}}
      if(e.every(qDone)){any=true;if(e.every(q=>q.s)){X.streak=(X.lastWin===addDays(ds,-1))?X.streak+1:1;X.best=Math.max(X.best,X.streak);X.lastWin=ds}else{X.streak=0}}}
    if(any)dayDone.push(ds)}
  let streak=0,best=0,last='';for(const ds of dayDone){streak=(last===addDays(ds,-1))?streak+1:1;best=Math.max(best,streak);last=ds}
  return{points,solved,played,streak,best,lastDay:last,ch}}
const liveStreak=(n,last)=>(last===TODAY||last===addDays(TODAY,-1))?n:0;

function save(){S.updated=Date.now();try{localStorage.setItem(LSK,JSON.stringify(S))}catch(e){}}

// ---------- rendering ----------
const fmtG=x=>{if(!Number.isFinite(x))return'?';const a=Math.abs(x);if(a>=1e6)return x.toExponential(2);return String(+x.toFixed(4))};
function pipsHTML(e){return [0,1].map(i=>{const q=e&&e[i];let c='';if(q){if(q.s)c='hit';else if(q.g.length>=MAX)c='miss';else if(q.g.length)c='live'}return`<span class="pip ${c}"></span>`}).join('')}

function renderPlay(){
  const st=computeStats();
  const rows=CHAPTERS.map(c=>{const e=entry(TODAY,c.id),s=chStatus(TODAY,c.id);const X=st.ch[c.id];const sk=liveStreak(X.streak,X.lastWin);
    const lbl=s==='done'?(e.every(q=>q.s)?'Solved · back tomorrow':'Done · back tomorrow'):s==='live'?'In progress':'2 new questions';
    return`<button class="row" data-open="${c.id}"><span class="chnum">CH ${c.num}</span><span><div class="chname">${esc(c.name)}</div><div class="chblurb">${esc(c.blurb)}</div></span><span class="state"><span class="pips">${pipsHTML(e)}</span><span class="meta">${lbl}${sk?' · streak '+sk:''}</span></span></button>`}).join('');
  const doneCount=CHAPTERS.filter(c=>chStatus(TODAY,c.id)==='done').length;
  return `<div class="list">${rows}</div>
  <div class="legend"><span><span class="pip hit"></span>Solved</span><span><span class="pip miss"></span>Out of tries</span><span><span class="pip live"></span>In progress</span><span>${doneCount}/7 chapters done today</span></div>`}

function renderChapter(){
  const c=CHAPTERS.find(x=>x.id===UI.ch);const qs=dailyQuestions(c.id,TODAY);const e=entry(TODAY,c.id,true);
  const qi=UI.q,Q=qs[qi],E=e[qi];const done=qDone(E);
  const tries=Array.from({length:MAX},(_,i)=>{const g=E.g[i];if(g===undefined)return`<div class="try"></div>`;
    const hit=checkAnswer(g,Q.answer);const cls=hit?'hit':'miss';const dir=hit?'correct':(Q.answer>g?'↑ higher':'↓ lower');
    return`<div class="try ${cls}${UI.fresh===i?' new':''}"><span class="v">${esc(fmtG(g))}</span><span class="d">${dir}</span></div>`}).join('');
  const misses=E.g.filter(g=>!checkAnswer(g,Q.answer)).length;
  const hints=Q.hints.map((h,i)=>i<misses?`<div class="hint"><b>Hint ${i+1}.</b> ${h}</div>`:'').join('')+
    (!done&&misses<3?`<div class="locked">Hint ${misses+1} of 3 unlocks after ${misses?'another':'a'} wrong try.</div>`:'');
  const form=done?'':`<form class="answer" id="ansForm" autocomplete="off"><input id="ans" inputmode="text" placeholder="e.g. 2/11 or 0.182" aria-label="Your answer" autocomplete="off" spellcheck="false"><button class="btn" type="submit">Submit</button></form><div class="err" id="err" role="alert">${esc(UI.err)}</div>`;
  const sol=done?`<div class="sol ${E.s?'win':''}"><span class="k">${E.s?`Solved in ${E.g.length} ${E.g.length===1?'try':'tries'}`:'Out of tries'} · answer ${esc(Q.show)}</span>${Q.sol}</div>`:'';
  const other=1-qi,oDone=qDone(e[other]);
  let footer='';
  if(done&&!e.every(qDone))footer=`<div class="rowbtns"><button class="btn accent" data-q="${other}">Go to question ${other+1}</button></div>`;
  if(e.every(qDone))footer=finishHTML(c,e);
  return`<button class="back" data-back>← All chapters</button>
  <div class="card">
    <div class="qhead"><div><div class="eyebrow">Chapter ${c.num} · ${prettyDate(TODAY)}</div><h1>${esc(c.name)}</h1></div>
      <div class="qtabs" role="tablist">${[0,1].map(i=>`<button role="tab" aria-selected="${i===qi}" data-q="${i}"><span class="pip ${e[i].s?'hit':e[i].g.length>=MAX?'miss':e[i].g.length?'live':''}"></span>Q${i+1}</button>`).join('')}</div></div>
    <div class="prompt">${Q.text}</div>
    <div class="tries" aria-label="Your tries">${tries}</div>
    ${form}${hints}${sol}${footer}
    ${done?'':`<p class="note">Type a fraction (3/8) or a decimal rounded to 3 places (0.375). Tries left: ${MAX-E.g.length}.</p>`}
  </div>`}

function shareText(c,e){const rows=e.map((q,i)=>`Q${i+1} ${q.g.map((g,j)=>(q.s&&j===q.g.length-1)?'🟩':'⬛').join('')} ${q.s?q.g.length:'X'}/${MAX}`);return`Quantle · Ch ${c.num} ${c.name}\n${TODAY}\n${rows.join('\n')}\n${location.origin+location.pathname}`}
function finishHTML(c,e){const st=computeStats(),X=st.ch[c.id];const used=e.reduce((s,q)=>s+q.g.length,0);
  return`<div class="done"><h2>${e.every(q=>q.s)?'Chapter solved':'Chapter done'} for today</h2>
  <div class="stats" style="width:100%"><div class="stat"><div class="n">${used}</div><div class="l">Tries used today</div></div><div class="stat"><div class="n">${liveStreak(X.streak,X.lastWin)}</div><div class="l">Chapter streak</div></div><div class="stat"><div class="n">${X.best}</div><div class="l">Best streak</div></div></div>
  <div class="share" id="shareTxt">${esc(shareText(c,e))}</div>
  <div class="rowbtns"><button class="btn" data-copy>Copy result</button><button class="btn ghost" data-back>Play another chapter</button></div>
  <p class="note">New questions in <b class="cd">${untilMidnight()}</b>. You can still review both solutions above.</p></div>`}

function renderStats(){
  const st=computeStats();const solvedToday=CHAPTERS.reduce((n,c)=>n+((entry(TODAY,c.id)||[]).filter(q=>q.s).length),0);
  return `<div class="card"><h2>Your stats</h2><div class="stats">
    <div class="stat"><div class="n">${solvedToday}/14</div><div class="l">Solved today</div></div>
    <div class="stat"><div class="n">${liveStreak(st.streak,st.lastDay)}</div><div class="l">Day streak</div></div>
    <div class="stat"><div class="n">${st.best}</div><div class="l">Best day streak</div></div>
    <div class="stat"><div class="n">${st.solved}/${st.played}</div><div class="l">Solved all-time</div></div></div>
    <p class="note">A day counts toward your streak when you finish at least one chapter. Your progress is saved in this browser only.</p></div>`}

function renderHow(){return`<div class="card how"><h2>How to play</h2><ol>
  <li>Pick a chapter. Each one is based on a topic from classic quant interview prep.</li>
  <li>Every chapter has 2 new questions a day, the same for everyone.</li>
  <li>You get 5 tries per question. A wrong try tells you whether the answer is higher (↑) or lower (↓) and unlocks a hint.</li>
  <li>Answer with a fraction (2/11) or a decimal rounded to 3 places (0.182). Whole numbers are fine as they are.</li>
  <li>Chapters are independent: running out of tries in one never affects another.</li>
  <li>When both questions are done, the chapter locks until midnight Hong Kong time. Come back tomorrow, just like Wordle.</li></ol>
  <p class="note">All questions are original warm-ups written for Quantle. Each answer was checked by a separate brute-force or simulation script before going into the game.</p></div>`}

function render(){
  document.querySelectorAll('nav.tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===UI.tab)));
  $('#tDate').innerHTML=`<b>${prettyDate(TODAY)}</b>`;
  const v=$('#view');const old=$('#ans'),keep=old?old.value:'';
  v.innerHTML=UI.tab==='stats'?renderStats():UI.tab==='how'?renderHow():UI.ch?renderChapter():renderPlay();
  UI.fresh=-1;
  const inp=$('#ans');if(inp&&!UI.clear)inp.value=keep;UI.clear=false;
  if(inp&&UI.focus){inp.focus();UI.focus=false}
}

// ---------- events ----------
document.addEventListener('click',ev=>{
  const t=ev.target.closest('button');if(!t)return;
  if(t.dataset.tab){UI.tab=t.dataset.tab;UI.err='';if(UI.tab!=='play')UI.ch=null;render();window.scrollTo(0,0);return}
  if(t.dataset.open){UI.ch=t.dataset.open;const e=entry(TODAY,UI.ch);UI.q=e&&qDone(e[0])&&!qDone(e[1])?1:0;UI.err='';UI.focus=true;render();window.scrollTo(0,0);return}
  if(t.hasAttribute('data-back')){UI.ch=null;UI.err='';UI.tab='play';render();window.scrollTo(0,0);return}
  if(t.dataset.q!==undefined){UI.q=+t.dataset.q;UI.err='';UI.focus=true;render();return}
  if(t.hasAttribute('data-copy')){const txt=$('#shareTxt').textContent;const done=()=>{t.textContent='Copied';setTimeout(()=>{t.textContent='Copy result'},1600)};
    try{navigator.clipboard.writeText(txt).then(done,()=>selectShare())}catch(e){selectShare()}return}
});
function selectShare(){const el=$('#shareTxt');const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r)}
document.addEventListener('input',ev=>{if(ev.target.id==='ans'){UI.err='';const e=$('#err');if(e)e.textContent=''}});
document.addEventListener('submit',ev=>{
  ev.preventDefault();
  if(ev.target.id==='ansForm'){
    const raw=$('#ans').value;const g=parseGuess(raw);
    if(g===null){UI.err='Enter an answer first.';$('#err').textContent=UI.err;return}
    if(Number.isNaN(g)){UI.err='Use a number like 0.375, 12 or a fraction like 3/8.';$('#err').textContent=UI.err;return}
    const e=entry(TODAY,UI.ch,true)[UI.q];if(qDone(e))return;
    if(e.g.some(x=>Math.abs(x-g)<1e-12)){UI.err='You already tried that one.';$('#err').textContent=UI.err;return}
    const Q=dailyQuestions(UI.ch,TODAY)[UI.q];
    e.g.push(g);if(checkAnswer(g,Q.answer))e.s=1;UI.fresh=e.g.length-1;UI.err='';UI.focus=!qDone(e);UI.clear=true;
    save();render();return}
});

// ---------- clock ----------
setInterval(()=>{const t=today();if(t!==TODAY){TODAY=t;UI.err='';render()}
  const cd=untilMidnight();$('#tCount').innerHTML=`Next set in <b>${cd}</b>`;document.querySelectorAll('.cd').forEach(x=>x.textContent=cd)},1000);
$('#tCount').innerHTML=`Next set in <b>${untilMidnight()}</b>`;
render();

})();
