const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const S={items:[],page:1,size:12,cache:new Map(),saved:JSON.parse(localStorage.getItem('bd-saved')||'[]'),featured:null,view:'normal'};
const AUDIO_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
const PDF_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><polyline points="9 15 12 18 15 15"></polyline></svg>';

let preferredVoice=null;
function pickNaturalVoice(){
  if(!('speechSynthesis' in window))return null;
  const voices=window.speechSynthesis.getVoices();
  if(!voices.length)return null;
  const ranked=[
    v=>/natural|neural/i.test(v.name)&&/^en[-_](US|GB)/i.test(v.lang),
    v=>/google\s+us\s+english|google\s+uk\s+english/i.test(v.name),
    v=>/samantha|daniel|karen|moira|aria|jenny|guy|sonia|libby|serena/i.test(v.name)&&/^en/i.test(v.lang),
    v=>/^en[-_]US$/i.test(v.lang)&&!v.localService,
    v=>/^en[-_]GB$/i.test(v.lang)&&!v.localService,
    v=>/^en[-_]US$/i.test(v.lang),
    v=>/^en[-_]GB$/i.test(v.lang),
    v=>/^en/i.test(v.lang)
  ];
  for(const match of ranked){
    const found=voices.find(match);
    if(found)return found;
  }
  return voices[0];
}
if('speechSynthesis' in window){
  preferredVoice=pickNaturalVoice();
  if(window.speechSynthesis.onvoiceschanged!==undefined){
    window.speechSynthesis.onvoiceschanged=()=>{preferredVoice=pickNaturalVoice()};
  }
}

async function shard(l){if(S.cache.has(l))return S.cache.get(l);const r=await fetch(`data/${l}.json`);if(!r.ok)throw Error();const d=await r.json();S.cache.set(l,d);return d}
async function api(w){const key='api:'+w.toLowerCase();try{const old=JSON.parse(sessionStorage.getItem(key)||'null');if(old)return old;const c=new AbortController(),t=setTimeout(()=>c.abort(),4500),r=await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`,{signal:c.signal});clearTimeout(t);const d=r.ok?await r.json():[];sessionStorage.setItem(key,JSON.stringify(d));return d}catch{return[]}}

async function datamuseSyn(w){
  const key='dm-syn:'+w.toLowerCase();
  try{
    const old=JSON.parse(sessionStorage.getItem(key)||'null');
    if(Array.isArray(old))return old;
    const c=new AbortController(),t=setTimeout(()=>c.abort(),4500);
    const r=await fetch(`https://api.datamuse.com/words?rel_syn=${encodeURIComponent(w)}&max=10`,{signal:c.signal});
    clearTimeout(t);
    const d=r.ok?await r.json():[];
    const list=d.map(x=>x.word).filter(Boolean);
    sessionStorage.setItem(key,JSON.stringify(list));
    return list;
  }catch{return[]}
}

function apiInfo(rows){
  const o={pron:[],audio:'',defs:[],syn:[],ant:[],ex:[]};
  for(const a of rows){
    for(const p of a.phonetics||[]){
      if(p.text&&!o.pron.includes(p.text))o.pron.push(p.text);
      if(!o.audio&&p.audio)o.audio=p.audio.startsWith('//')?'https:'+p.audio:p.audio;
    }
    for(const m of a.meanings||[])for(const d of m.definitions||[]){
      if(d.definition)o.defs.push([m.partOfSpeech||'',d.definition]);
      if(d.example)o.ex.push(d.example);
      o.syn.push(...(d.synonyms||[]),...(m.synonyms||[]));
      o.ant.push(...(d.antonyms||[]),...(m.antonyms||[]));
    }
  }
  for(const k of ['syn','ant','ex'])o[k]=[...new Set(o[k])].slice(0,12);
  return o;
}

function speakText(word){
  if(!word||!('speechSynthesis' in window))return;
  try{
    window.speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(word);
    const v=preferredVoice||pickNaturalVoice();
    if(v){
      u.voice=v;
      u.lang=v.lang||'en-US';
    }else{
      u.lang='en-US';
    }
    u.rate=0.92;
    u.pitch=1;
    window.speechSynthesis.speak(u);
  }catch{}
}

function pronounceWord(word,audioUrl){
  if(audioUrl){
    const audio=new Audio(audioUrl);
    audio.play().catch(()=>speakText(word));
  }else{
    speakText(word);
  }
}

function clickable(s){return `<button class="term" type="button" data-q="${esc(s)}">${esc(s)}</button>`}
function plain(s){return esc(s)}
function values(a){return a?.length?a.map(clickable).join('<span class="sep">; </span>'):''}
function prose(a){return a?.length?a.map(plain).join('<span class="sep">; </span>'):''}
function row(k,v){return v?`<div class="row"><dt>${k}</dt><dd>${v}</dd></div>`:''}
function saved(w){return S.saved.some(x=>x.word.toLowerCase()===w.toLowerCase())}

function view(e,a){
  const defs=(a.defs||[]).map(x=>`${x[0]?`<b>${esc(x[0])}</b> `:''}${plain(x[1])}`).join('<br>');
  return `<article class="entry"><div class="title"><h1><button class="term headline" type="button" data-q="${esc(e.word)}">${esc(e.word)}</button></h1><button class="star ${saved(e.word)?'on':''}" type="button" data-save="${esc(e.word)}" title="Save word">${saved(e.word)?'★':'☆'}</button><button class="audio" type="button" data-word="${esc(e.word)}" data-audio="${esc(a.audio||'')}" title="Pronounce word" aria-label="Pronounce ${esc(e.word)}">${AUDIO_ICON}</button></div><dl>${row('Pronunciation',values(a.pron))}${row('Part of speech',values(e.part_of_speech))}${row('বাংলা অর্থ',values(e.bangla_meaning))}${row('English meaning',values(e.english_meaning))}${row('Definitions',defs)}${row('বাংলা সমার্থক',values(e.bangla_synonyms))}${row('English synonyms',values([...(e.english_synonyms||[]),...(a.syn||[])]))}${row('বাংলা বিপরীতার্থক',values(e.bangla_antonyms))}${row('English antonyms',values([...(e.english_antonyms||[]),...(a.ant||[])]))}${row('Examples',prose([...(e.examples||[]),...(a.ex||[])]))}</dl></article>`;
}

async function enrich(list){return Promise.all(list.map(async e=>({e,a:apiInfo(await api(e.word))})))}

function setSavedActive(isActive){
  const b=$('#savedBtn');
  if(b)b.classList.toggle('active',!!isActive);
}

async function render(){
  const from=(S.page-1)*S.size,part=S.items.slice(from,from+S.size);
  $('#results').innerHTML='<p class="loading">Loading details…</p>';
  const all=await enrich(part);
  $('#results').innerHTML=all.map(x=>view(x.e,x.a)).join('');
  const pages=Math.ceil(S.items.length/S.size),p=$('#pagination');
  p.innerHTML='';
  if(pages>1)for(const [x,n] of [['‹ Previous',S.page-1],['Next ›',S.page+1]]){
    const b=document.createElement('button');
    b.type='button';
    b.textContent=x;
    b.disabled=n<1||n>pages;
    b.onclick=()=>{S.page=n;render();scrollTo({top:0,behavior:'smooth'})};
    p.appendChild(b);
  }
}

async function exportSavedPDF(btn){
  if(!S.saved.length)return;
  const orig=btn.innerHTML;
  btn.disabled=true;
  btn.textContent='Preparing PDF…';
  try{
    const rows=await Promise.all(S.saved.map(async item=>{
      let e=item;
      if((!e.bangla_meaning?.length||!e.english_synonyms?.length)&&/^[a-z]/i.test(e.word||'')){
        try{
          const d=await shard(e.word[0].toLowerCase());
          const found=d.find(x=>x.word.toLowerCase()===e.word.toLowerCase());
          if(found)e=found;
        }catch{}
      }
      const apiData=apiInfo(await api(e.word));
      const bn=(e.bangla_meaning||[]).join(', ');
      let engSyn=[...(e.english_synonyms||[]),...(apiData.syn||[])]
        .map(s=>String(s).trim())
        .filter(s=>s&&!/[\u0980-\u09FF]/.test(s)&&s.toLowerCase()!==e.word.toLowerCase());
      engSyn=[...new Set(engSyn.map(s=>s.toLowerCase()))].map(lower=>engSyn.find(s=>s.toLowerCase()===lower));
      if(!engSyn.length){
        const fallback=await datamuseSyn(e.word);
        engSyn=fallback.filter(s=>s&&!/[\u0980-\u09FF]/.test(s)&&s.toLowerCase()!==e.word.toLowerCase());
      }
      const syn=engSyn.slice(0,10).join(', ');
      return `<tr><td class="w">${esc(e.word)}</td><td class="bn">${esc(bn)}</td><td class="syn">${esc(syn)}</td></tr>`;
    }));

    const docHtml=`<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8">
<title> </title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap" rel="stylesheet">
<style>
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    color: #17212b;
    font-family: "Noto Sans Bengali", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    font-size: 10.5pt;
    line-height: 1.5;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; break-inside: avoid; }
  th {
    text-align: left;
    font-weight: 700;
    font-size: 9.5pt;
    letter-spacing: .03em;
    text-transform: uppercase;
    color: #fff;
    background: #107c75;
    padding: 8px 10px;
    border: 1px solid #0d6660;
  }
  th.c-w { width: 22%; }
  th.c-bn { width: 38%; }
  th.c-syn { width: 40%; }
  td {
    padding: 8px 10px;
    border: 1px solid #dfe4ea;
    vertical-align: top;
    word-wrap: break-word;
    overflow-wrap: anywhere;
  }
  tbody tr:nth-child(even) td { background: #f4faf9; }
  td.w { font-weight: 700; color: #107c75; }
  td.bn { font-family: "Noto Sans Bengali", sans-serif; }
  td.syn { color: #344054; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
</style>
</head>
<body>
  <table>
    <thead>
      <tr>
        <th class="c-w">Word</th>
        <th class="c-bn">Bengali Meaning</th>
        <th class="c-syn">Synonyms</th>
      </tr>
    </thead>
    <tbody>
      ${rows.join('')}
    </tbody>
  </table>
</body>
</html>`;

    const oldFrame=document.getElementById('pdfPrintFrame');
    if(oldFrame)oldFrame.remove();
    const frame=document.createElement('iframe');
    frame.id='pdfPrintFrame';
    frame.style.position='fixed';
    frame.style.right='0';
    frame.style.bottom='0';
    frame.style.width='0';
    frame.style.height='0';
    frame.style.border='0';
    document.body.appendChild(frame);

    const doc=frame.contentDocument||frame.contentWindow.document;
    doc.open();
    doc.write(docHtml);
    doc.close();

    const triggerPrint=()=>{
      setTimeout(()=>{
        frame.contentWindow.focus();
        frame.contentWindow.print();
      },250);
    };
    if(doc.fonts&&doc.fonts.ready){
      Promise.race([doc.fonts.ready,new Promise(r=>setTimeout(r,2500))]).then(triggerPrint);
    }else{
      setTimeout(triggerPrint,600);
    }
  }finally{
    btn.disabled=false;
    btn.innerHTML=orig;
  }
}

function renderSavedWords(){
  S.view='saved';
  setSavedActive(true);
  $('#featured').hidden=true;
  $('#pagination').innerHTML='';
  const list=S.saved;
  $('#status').textContent=list.length?'':'No saved words yet';
  if(!list.length){
    $('#results').innerHTML='';
    return;
  }
  const toolbar=`<div class="saved-toolbar"><button id="exportPdfBtn" class="export-pdf-btn" type="button">${PDF_ICON}<span>Export PDF</span></button></div>`;
  const grid=`<div class="saved-list">${list.map((e,idx)=>`<div class="saved-item"><span class="saved-num">${idx+1}</span><button class="saved-word" type="button" data-q="${esc(e.word)}">${esc(e.word)}</button><button class="audio" type="button" data-word="${esc(e.word)}" title="Pronounce ${esc(e.word)}" aria-label="Pronounce ${esc(e.word)}">${AUDIO_ICON}</button><button class="remove-saved" type="button" data-remove="${esc(e.word)}" title="Remove ${esc(e.word)}" aria-label="Remove ${esc(e.word)}">×</button></div>`).join('')}</div>`;
  $('#results').innerHTML=toolbar+grid;
  const pdfBtn=$('#exportPdfBtn');
  if(pdfBtn)pdfBtn.onclick=()=>exportSavedPDF(pdfBtn);
}

async function search(q){
  q=q.trim();
  if(!q)return;
  S.view='search';
  setSavedActive(false);
  $('#searchInput').value=q;
  $('#featured').hidden=true;
  $('#status').textContent='Searching…';
  let out=[];
  if(/^[a-z]/i.test(q)){
    const d=await shard(q[0].toLowerCase()),z=q.toLowerCase();
    out=d.filter(e=>e.word.toLowerCase()===z);
    if(!out.length)out=d.filter(e=>e.word.toLowerCase().startsWith(z)).slice(0,120);
  }else{
    const sets=await Promise.all('abcdefghijklmnopqrstuvwxyz'.split('').map(shard));
    for(const e of sets.flat()){
      if(['bangla_meaning','bangla_synonyms','bangla_antonyms'].some(k=>(e[k]||[]).some(v=>v.includes(q))))out.push(e);
      if(out.length===120)break;
    }
  }
  S.items=out;
  S.page=1;
  history.replaceState(null,'',`?q=${encodeURIComponent(q)}`);
  $('#status').textContent=out.length?`${out.length} result${out.length===1?'':'s'}`:'No matching word found';
  await render();
}

async function random(){
  setSavedActive(false);
  const l='abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random()*26)],d=await shard(l),r=d.filter(e=>e.bangla_meaning?.length),e=r[Math.floor(Math.random()*r.length)];
  S.featured=e;
  $('#featured').hidden=false;
  $('#featured').innerHTML=`<p class="feature-kicker">Word of the day</p>${view(e,apiInfo(await api(e.word)))}`;
}

function toggleSave(w){
  const pool=[S.featured,...S.items,...S.saved].filter(Boolean),e=pool.find(x=>x.word.toLowerCase()===w.toLowerCase());
  if(!e)return;
  const i=S.saved.findIndex(x=>x.word.toLowerCase()===w.toLowerCase());
  const isNowSaved=i<0;
  isNowSaved?S.saved.push(e):S.saved.splice(i,1);
  localStorage.setItem('bd-saved',JSON.stringify(S.saved));
  document.querySelectorAll('[data-save]').forEach(b=>{
    if(b.dataset.save.toLowerCase()===w.toLowerCase()){
      b.classList.toggle('on',isNowSaved);
      b.textContent=isNowSaved?'★':'☆';
    }
  });
}

function removeSaved(w){
  const i=S.saved.findIndex(x=>x.word.toLowerCase()===w.toLowerCase());
  if(i<0)return;
  S.saved.splice(i,1);
  localStorage.setItem('bd-saved',JSON.stringify(S.saved));
  renderSavedWords();
}

function handle(e){
  const rm=e.target.closest('[data-remove]');
  if(rm){
    e.stopPropagation();
    removeSaved(rm.dataset.remove);
    return;
  }
  const a=e.target.closest('[data-audio], [data-word]');
  if(a&&a.classList.contains('audio')){
    e.stopPropagation();
    pronounceWord(a.dataset.word||'',a.dataset.audio||'');
    return;
  }
  const s=e.target.closest('[data-save]');
  if(s){
    toggleSave(s.dataset.save);
    return;
  }
  const q=e.target.closest('[data-q]');
  if(q)search(q.dataset.q);
}

$('#results').onclick=handle;
$('#featured').onclick=handle;

let timer;
$('#searchInput').oninput=e=>{
  clearTimeout(timer);
  const q=e.target.value.trim().toLowerCase(),box=$('#suggestions');
  if(!/^[a-z]/.test(q)){box.hidden=true;return}
  timer=setTimeout(async()=>{
    const d=await shard(q[0]),m=d.filter(x=>x.word.toLowerCase().startsWith(q)).slice(0,10);
    box.innerHTML=m.map(x=>`<button type="button" data-v="${esc(x.word)}">${esc(x.word)}</button>`).join('');
    box.hidden=!m.length;
  },100);
};
$('#suggestions').onclick=e=>{const b=e.target.closest('[data-v]');if(b){$('#suggestions').hidden=true;search(b.dataset.v)}};
$('#searchForm').onsubmit=e=>{e.preventDefault();$('#suggestions').hidden=true;search($('#searchInput').value)};
$('#savedBtn').onclick=()=>{
  history.replaceState(null,'','?view=saved');
  renderSavedWords();
};

const params=new URLSearchParams(location.search);
const q=params.get('q');
if(q){search(q)}else if(params.get('view')==='saved'){renderSavedWords()}else{random()}
