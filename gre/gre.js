const $=s=>document.querySelector(s);
let words=[],trail=JSON.parse(localStorage.getItem('gre-trail')||'[]'),at=Math.max(0,trail.length-1);
let saved=JSON.parse(localStorage.getItem('bd-saved')||'[]');
let currentWord='',currentEntry=null,currentAudio='';
const C=new Map();

function updateSavedUI(){
  const cnt=$('#savedCount');
  if(cnt)cnt.textContent=saved.length;
  const btn=$('#saveGreBtn');
  if(btn){
    const isSaved=currentWord&&saved.some(x=>x.word.toLowerCase()===currentWord.toLowerCase());
    btn.classList.toggle('saved',!!isSaved);
    btn.textContent=isSaved?'★ Saved':'☆ Save Word';
  }
}

function speakText(word){
  if(!word||!('speechSynthesis' in window))return;
  try{
    window.speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(word);
    u.lang='en-US';
    window.speechSynthesis.speak(u);
  }catch{}
}

function pronounceCurrent(){
  if(!currentWord)return;
  if(currentAudio){
    new Audio(currentAudio).play().catch(()=>speakText(currentWord));
  }else{
    speakText(currentWord);
  }
}

async function local(w){
  const l=w[0].toLowerCase();
  if(!C.has(l))C.set(l,await fetch(`../data/${l}.json`).then(r=>r.json()));
  return C.get(l).find(x=>x.word.toLowerCase()===w.toLowerCase())||null;
}

async function api(w){
  try{
    const c=new AbortController(),t=setTimeout(()=>c.abort(),4000),r=await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`,{signal:c.signal});
    clearTimeout(t);
    return r.ok?(await r.json())[0]:null;
  }catch{return null}
}

function info(a){
  const m=a?.meanings?.[0]||{},d=m.definitions?.[0]||{},ph=a?.phonetics||[];
  const p=ph.find(x=>x.text)||{};
  const au=ph.find(x=>x.audio);
  const audioUrl=au&&au.audio?(au.audio.startsWith('//')?'https:'+au.audio:au.audio):'';
  return{p:p.text||a?.phonetic||'',audio:audioUrl,pos:m.partOfSpeech||'',def:d.definition||'',ex:d.example||'',syn:[...(d.synonyms||[]),...(m.synonyms||[])].slice(0,6)};
}

async function show(w){
  currentWord=w;
  currentAudio='';
  currentEntry=null;
  $('#card').classList.remove('flip');
  $('#front').textContent=w;
  $('#word').textContent=w;
  $('#bn').textContent='Loading details…';
  $('#pron').textContent='';
  $('#pos').textContent='';
  $('#def').textContent='';
  $('#example').textContent='';
  $('#syn').textContent='';
  updateSavedUI();
  buttons();
  const [e,a0]=await Promise.all([local(w),api(w)]),a=info(a0);
  if(currentWord!==w)return;
  currentEntry=e||{word:w};
  currentAudio=a.audio;
  $('#pron').textContent=a.p;
  $('#pos').textContent=a.pos||e?.part_of_speech?.join(' · ')||'';
  $('#bn').textContent=e?.bangla_meaning?.slice(0,3).join('; ')||'বাংলা অর্থ পাওয়া যায়নি';
  $('#def').textContent=a.def||e?.english_meaning?.slice(0,2).join('; ')||'';
  $('#example').textContent=a.ex||e?.examples?.[0]||'';
  $('#syn').textContent=a.syn.length?'Synonyms: '+a.syn.join(', '):'';
  buttons();
}

function add(){
  if(!words.length)return;
  const w=words[Math.floor(Math.random()*words.length)];
  trail=trail.slice(0,at+1);
  trail.push(w);
  if(trail.length>100)trail.shift();
  at=trail.length-1;
  localStorage.setItem('gre-trail',JSON.stringify(trail));
  show(w);
}

function buttons(){
  $('#prevBtn').disabled=at<=0;
  $('#nextBtn').disabled=at>=trail.length-1;
}

function toggleSaveGre(){
  if(!currentWord)return;
  saved=JSON.parse(localStorage.getItem('bd-saved')||'[]');
  const i=saved.findIndex(x=>x.word.toLowerCase()===currentWord.toLowerCase());
  if(i<0){
    saved.push(currentEntry||{word:currentWord});
  }else{
    saved.splice(i,1);
  }
  localStorage.setItem('bd-saved',JSON.stringify(saved));
  updateSavedUI();
}

$('#card').onclick=()=>$('#card').classList.toggle('flip');
$('#cardAudioBtn').onclick=e=>{e.stopPropagation();pronounceCurrent()};
$('#cardAudioBtn').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();pronounceCurrent()}};
$('#randomBtn').onclick=add;
$('#pronounceBtn').onclick=pronounceCurrent;
$('#saveGreBtn').onclick=toggleSaveGre;
$('#prevBtn').onclick=()=>{if(at>0)show(trail[--at])};
$('#nextBtn').onclick=()=>{if(at<trail.length-1)show(trail[++at])};

document.onkeydown=e=>{
  if(e.key==='ArrowLeft')$('#prevBtn').click();
  if(e.key==='ArrowRight')$('#nextBtn').click();
  if(e.key===' '&&document.activeElement!==$('#pronounceBtn')&&document.activeElement!==$('#saveGreBtn')&&document.activeElement!==$('#randomBtn')){
    e.preventDefault();
    $('#card').click();
  }
};

updateSavedUI();

(async()=>{
  try{
    const t=await fetch('./gre.txt',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.text()});
    words=[...new Set(t.replace(/^\uFEFF/,'').split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!/^[A-Z]$/.test(x)))];
    if(!words.length)throw Error();
    trail.length?show(trail[at]):add();
  }catch{
    $('#front').textContent='GRE list unavailable';
    $('#bn').textContent='Check gre/gre.txt on GitHub.';
  }
})();
