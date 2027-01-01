const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const AUDIO_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
const PDF_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><polyline points="9 15 12 18 15 15"></polyline></svg>';
const CSV_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>';
const MOON_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
const REFRESH_ICON = '<svg class="refresh-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"></path><polyline points="21 3 21 9 15 9"></polyline></svg>';
const SUN_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';

function readJSON(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {}
}

function readRaw(storage, key, fallback = '') {
  try {
    return storage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeRaw(storage, key, value) {
  try {
    storage.setItem(key, value);
  } catch {}
}

const initialSaved = readJSON(localStorage, 'bd-saved', []);
const S = {
  items: [],
  page: 1,
  size: 12,
  cache: new Map(),
  saved: Array.isArray(initialSaved) ? initialSaved.filter(x => x && typeof x.word === 'string') : [],
  featured: null,
  view: 'normal',
  reqId: 0,
  sugReqId: 0,
  sugIndex: -1,
  savedFilter: '',
  clearTimer: null
};

const POS_MAP = {
  NN: 'noun', NNS: 'noun', NP: 'proper noun', NPS: 'proper noun',
  VB: 'verb', VBD: 'verb', VBG: 'verb', VBN: 'verb', VBP: 'verb', VBZ: 'verb',
  VV: 'verb', VVD: 'verb', VVG: 'verb', VVN: 'verb', VVP: 'verb', VVZ: 'verb',
  VH: 'verb', VHD: 'verb', VHG: 'verb', VHN: 'verb', VHP: 'verb', VHZ: 'verb',
  JJ: 'adjective', JJR: 'adjective', JJS: 'adjective', JJSS: 'adjective',
  RB: 'adverb', RBR: 'adverb', RBS: 'adverb', WRB: 'adverb',
  PP: 'pronoun', 'PP$': 'pronoun', 'PRP$R': 'pronoun', WP: 'pronoun', 'WP$': 'pronoun',
  DT: 'determiner', PDT: 'determiner', WDT: 'determiner',
  IN: 'preposition', CC: 'conjunction', CD: 'number',
  MD: 'modal verb', RP: 'particle', UH: 'interjection',
  TO: 'infinitive', FW: 'foreign word', EX: 'existential', POS: 'possessive'
};

function formatPOS(list) {
  if (!Array.isArray(list) || !list.length) return [];
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    const key = String(raw || '').trim();
    if (!key) continue;
    const mapped = POS_MAP[key] || POS_MAP[key.toUpperCase()];
    if (mapped) {
      if (!seen.has(mapped)) { seen.add(mapped); out.push(mapped); }
    } else if (/^[a-z][a-z\s-]{2,20}$/i.test(key) && key !== 'SYM' && key !== 'SENT') {
      const lower = key.toLowerCase();
      if (!seen.has(lower)) { seen.add(lower); out.push(lower); }
    }
  }
  return out;
}

const IPA_RE = /^[\/\[].+[\/\]]$|[ˈˌəɪʊɛæɔŋθðʃʒɑʌɒɜô]/;
function extractLocalIPA(list) {
  if (!Array.isArray(list)) return [];
  return dedupeCI(list.filter(p => typeof p === 'string' && IPA_RE.test(p.trim())));
}

function dedupeCI(arr) {
  const out = [];
  const seen = new Set();
  for (const item of arr || []) {
    const s = String(item ?? '').trim();
    if (!s) continue;
    const lower = s.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      out.push(s);
    }
  }
  return out;
}

function safeHttpUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const u = url.startsWith('//') ? 'https:' + url : url.trim();
  return /^https?:\/\//i.test(u) ? u : '';
}

function slimEntry(e) {
  return {
    word: e.word,
    pronunciation: Array.isArray(e.pronunciation) ? e.pronunciation : [],
    bangla_meaning: Array.isArray(e.bangla_meaning) ? e.bangla_meaning : [],
    english_meaning: Array.isArray(e.english_meaning) ? e.english_meaning : [],
    bangla_synonyms: Array.isArray(e.bangla_synonyms) ? e.bangla_synonyms : [],
    english_synonyms: Array.isArray(e.english_synonyms) ? e.english_synonyms : [],
    bangla_antonyms: Array.isArray(e.bangla_antonyms) ? e.bangla_antonyms : [],
    english_antonyms: Array.isArray(e.english_antonyms) ? e.english_antonyms : [],
    examples: Array.isArray(e.examples) ? e.examples : [],
    part_of_speech: Array.isArray(e.part_of_speech) ? e.part_of_speech : []
  };
}

function applyTheme(theme) {
  const dark = theme === 'dark';
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#0f171a' : '#107c75');
  const btn = $('#themeBtn');
  if (btn) {
    btn.innerHTML = dark ? SUN_ICON : MOON_ICON;
    const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }
}


function initBookLogo() {
  const brand = document.querySelector('.brand');
  if (!brand) return;
  const lastLeaf = brand.querySelector('.book-leaf-2');
  if (!lastLeaf) return;
  const prefersReduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let resetTimer = null;

  const finish = () => {
    clearTimeout(resetTimer);
    resetTimer = null;
    brand.classList.remove('is-turning');
  };

  const trigger = e => {
    if (e && e.pointerType === 'touch') return;
    if (prefersReduced() || brand.classList.contains('is-turning')) return;
    brand.classList.add('is-turning');
    clearTimeout(resetTimer);
    resetTimer = setTimeout(finish, 1450);
  };

  brand.addEventListener('pointerenter', trigger);
  brand.addEventListener('focus', () => {
    try {
      if (brand.matches(':focus-visible')) trigger();
    } catch {}
  });
  lastLeaf.addEventListener('animationend', e => {
    if (e.target === lastLeaf && e.animationName === 'bookPageTurn2') finish();
  });
}

function initTheme() {
  applyTheme(readRaw(localStorage, 'bd-theme', 'light') === 'dark' ? 'dark' : 'light');
  const btn = $('#themeBtn');
  if (btn) {
    let themeFadeTimer = null;
    let iconAnimTimer = null;
    btn.onclick = () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.add('theme-fading');
      clearTimeout(themeFadeTimer);
      themeFadeTimer = setTimeout(() => document.documentElement.classList.remove('theme-fading'), 400);
      writeRaw(localStorage, 'bd-theme', next);
      applyTheme(next);
      btn.classList.remove('is-switching');
      void btn.offsetWidth;
      btn.classList.add('is-switching');
      clearTimeout(iconAnimTimer);
      iconAnimTimer = setTimeout(() => btn.classList.remove('is-switching'), 480);
    };
  }
}

window.addEventListener('storage', e => {
  if (e.key === 'bd-theme') applyTheme(e.newValue === 'dark' ? 'dark' : 'light');
  if (e.key === 'bd-saved') {
    const next = readJSON(localStorage, 'bd-saved', []);
    S.saved = Array.isArray(next) ? next.filter(x => x && typeof x.word === 'string') : [];
    updateSavedCount();
    if (S.view === 'saved') renderSavedWords({ push: false, animate: false });
  }
});

let preferredVoice = null;
function pickNaturalVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const ranked = [
    v => /natural|neural/i.test(v.name) && /^en[-_](US|GB)/i.test(v.lang),
    v => /google\s+us\s+english|google\s+uk\s+english/i.test(v.name),
    v => /samantha|daniel|karen|moira|aria|jenny|guy|sonia|libby|serena/i.test(v.name) && /^en/i.test(v.lang),
    v => /^en[-_]US$/i.test(v.lang) && !v.localService,
    v => /^en[-_]GB$/i.test(v.lang) && !v.localService,
    v => /^en[-_]US$/i.test(v.lang),
    v => /^en[-_]GB$/i.test(v.lang),
    v => /^en/i.test(v.lang)
  ];
  for (const match of ranked) {
    const found = voices.find(match);
    if (found) return found;
  }
  return voices[0];
}
if ('speechSynthesis' in window) {
  preferredVoice = pickNaturalVoice();
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = () => { preferredVoice = pickNaturalVoice(); };
  }
}

async function shard(l) {
  if (S.cache.has(l)) return S.cache.get(l);
  const r = await fetch(`data/${l}.json`);
  if (!r.ok) throw new Error(`Failed to load data/${l}.json (${r.status})`);
  const d = await r.json();
  S.cache.set(l, d);
  return d;
}

async function api(w) {
  const key = 'api:' + w.toLowerCase();
  const cached = readJSON(sessionStorage, key, null);
  if (Array.isArray(cached)) return cached;
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 4500);
  try {
    const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`, { signal: c.signal });
    if (r.ok) {
      const d = await r.json();
      const rows = Array.isArray(d) ? d : [];
      writeJSON(sessionStorage, key, rows);
      return rows;
    }
    if (r.status === 404) {
      writeJSON(sessionStorage, key, []);
    }
    return [];
  } catch {
    return [];
  } finally {
    clearTimeout(t);
  }
}

async function datamuseSyn(w) {
  const key = 'dm-syn:' + w.toLowerCase();
  const cached = readJSON(sessionStorage, key, null);
  if (Array.isArray(cached)) return cached;
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 4500);
  try {
    const r = await fetch(`https://api.datamuse.com/words?rel_syn=${encodeURIComponent(w)}&max=10`, { signal: c.signal });
    if (!r.ok) return [];
    const d = await r.json();
    const list = Array.isArray(d) ? d.map(x => x.word).filter(Boolean) : [];
    writeJSON(sessionStorage, key, list);
    return list;
  } catch {
    return [];
  } finally {
    clearTimeout(t);
  }
}

function apiInfo(rows) {
  const o = { pron: [], audio: '', defs: [], syn: [], ant: [], ex: [] };
  if (!Array.isArray(rows)) return o;
  for (const a of rows) {
    for (const p of a.phonetics || []) {
      if (p.text && !o.pron.includes(p.text)) o.pron.push(p.text);
      if (!o.audio && p.audio) o.audio = safeHttpUrl(p.audio);
    }
    for (const m of a.meanings || []) {
      for (const d of m.definitions || []) {
        if (d.definition) o.defs.push([m.partOfSpeech || '', d.definition]);
        if (d.example) o.ex.push(d.example);
        o.syn.push(...(d.synonyms || []), ...(m.synonyms || []));
        o.ant.push(...(d.antonyms || []), ...(m.antonyms || []));
      }
    }
  }
  for (const k of ['syn', 'ant', 'ex']) o[k] = dedupeCI(o[k]).slice(0, 12);
  return o;
}

let activeAudioBtn = null;
let activeAudioTimer = null;
let activeAudioEl = null;

function clearSpeakingUI() {
  clearTimeout(activeAudioTimer);
  activeAudioTimer = null;
  if (activeAudioBtn) {
    activeAudioBtn.classList.remove('is-speaking');
    activeAudioBtn = null;
  }
  if (activeAudioEl) {
    try { activeAudioEl.pause(); } catch {}
    activeAudioEl = null;
  }
}

function markSpeaking(btn) {
  clearSpeakingUI();
  if (!btn) return;
  activeAudioBtn = btn;
  btn.classList.add('is-speaking');
  activeAudioTimer = setTimeout(clearSpeakingUI, 3500);
}

function speakText(word, btn) {
  if (!word || !('speechSynthesis' in window)) {
    clearSpeakingUI();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(word);
    const v = preferredVoice || pickNaturalVoice();
    if (v) {
      u.voice = v;
      u.lang = v.lang || 'en-US';
    } else {
      u.lang = 'en-US';
    }
    u.rate = 0.92;
    u.pitch = 1;
    const stop = () => { if (!btn || activeAudioBtn === btn) clearSpeakingUI(); };
    u.onend = stop;
    u.onerror = stop;
    window.speechSynthesis.speak(u);
  } catch {
    clearSpeakingUI();
  }
}

function pronounceWord(word, audioUrl, btn) {
  markSpeaking(btn);
  const safeUrl = safeHttpUrl(audioUrl) || (() => {
    const cached = readJSON(sessionStorage, 'api:' + String(word || '').toLowerCase(), null);
    return cached ? apiInfo(cached).audio : '';
  })();
  if (safeUrl) {
    const audio = new Audio(safeUrl);
    activeAudioEl = audio;
    const stop = () => { if (activeAudioEl === audio) clearSpeakingUI(); };
    audio.onended = stop;
    audio.onerror = () => { if (activeAudioEl === audio) speakText(word, btn); };
    audio.play().catch(() => {
      if (activeAudioBtn === btn) speakText(word, btn);
    });
  } else {
    speakText(word, btn);
  }
}

function clickable(s) {
  return `<button class="term" type="button" data-q="${esc(s)}">${esc(s)}</button>`;
}
function plain(s) { return esc(s); }
function values(a) { return a?.length ? a.map(clickable).join('<span class="sep">; </span>') : ''; }
function prose(a) { return a?.length ? a.map(plain).join('<span class="sep">; </span>') : ''; }
function pronHTML(a) { return a?.length ? a.map(p => `<span class="pron-text">${esc(p)}</span>`).join('<span class="sep"> · </span>') : ''; }
function posHTML(a) {
  const tags = formatPOS(a);
  return tags.length ? `<span class="pos-list">${tags.map(t => `<span class="pos-tag">${esc(t)}</span>`).join('')}</span>` : '';
}
function row(k, v) { return v ? `<div class="row"><dt>${k}</dt><dd>${v}</dd></div>` : ''; }
function isSavedWord(w) { return S.saved.some(x => x.word.toLowerCase() === String(w).toLowerCase()); }

function updateSavedCount(bump = false) {
  const badge = $('#savedCount');
  if (!badge) return;
  const n = S.saved.length;
  badge.textContent = n ? String(n) : '';
  badge.hidden = !n;
  if (bump && n) {
    badge.classList.remove('is-bumped');
    void badge.offsetWidth;
    badge.classList.add('is-bumped');
    setTimeout(() => badge.classList.remove('is-bumped'), 380);
  }
}

function buildEntryInner(e, a) {
  const prons = a.pron?.length ? a.pron : extractLocalIPA(e.pronunciation);
  const defs = (a.defs || []).map(x => `${x[0] ? `<b>${esc(x[0])}</b> ` : ''}${plain(x[1])}`).join('<br>');
  const engSyn = dedupeCI([...(e.english_synonyms || []), ...(a.syn || [])]);
  const engAnt = dedupeCI([...(e.english_antonyms || []), ...(a.ant || [])]);
  const examples = dedupeCI([...(e.examples || []), ...(a.ex || [])]);
  const saved = isSavedWord(e.word);
  return `<div class="title"><h1><button class="term headline" type="button" data-q="${esc(e.word)}">${esc(e.word)}</button></h1><button class="star ${saved ? 'on' : ''}" type="button" data-save="${esc(e.word)}" title="${saved ? 'Remove from saved words' : 'Save word'}" aria-label="${saved ? 'Remove ' + esc(e.word) + ' from saved words' : 'Save ' + esc(e.word)}" aria-pressed="${saved ? 'true' : 'false'}">${saved ? '★' : '☆'}</button><button class="audio" type="button" data-word="${esc(e.word)}" data-audio="${esc(a.audio || '')}" title="Pronounce word" aria-label="Pronounce ${esc(e.word)}">${AUDIO_ICON}</button></div><dl>${row('Pronunciation', pronHTML(prons))}${row('Part of speech', posHTML(e.part_of_speech))}${row('বাংলা অর্থ', values(e.bangla_meaning))}${row('English meaning', values(e.english_meaning))}${row('Definitions', defs)}${row('বাংলা সমার্থক', values(e.bangla_synonyms))}${row('English synonyms', values(engSyn))}${row('বাংলা বিপরীতার্থক', values(e.bangla_antonyms))}${row('English antonyms', values(engAnt))}${row('Examples', prose(examples))}</dl>`;
}

function view(e, a, idx) {
  return `<article class="entry" data-entry-idx="${idx ?? 0}" data-entry-word="${esc(e.word)}">${buildEntryInner(e, a)}</article>`;
}

function setSavedActive(isActive) {
  const b = $('#savedBtn');
  if (b) {
    b.classList.toggle('active', !!isActive);
    if (isActive) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
}

function renderPagination() {
  const pages = Math.ceil(S.items.length / S.size);
  const p = $('#pagination');
  p.innerHTML = '';
  if (pages <= 1) return;

  const prev = document.createElement('button');
  prev.type = 'button';
  prev.textContent = '‹ Previous';
  prev.disabled = S.page <= 1;
  prev.onclick = () => { S.page -= 1; render(); scrollTo({ top: 0, behavior: 'smooth' }); };

  const info = document.createElement('span');
  info.className = 'page-info';
  info.textContent = `Page ${S.page} of ${pages}`;

  const next = document.createElement('button');
  next.type = 'button';
  next.textContent = 'Next ›';
  next.disabled = S.page >= pages;
  next.onclick = () => { S.page += 1; render(); scrollTo({ top: 0, behavior: 'smooth' }); };

  p.append(prev, info, next);
}

async function runWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      results[idx] = await fn(items[idx], idx);
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, worker);
  await Promise.all(workers);
  return results;
}

function enrichEntryEl(el, e, reqId) {
  const cached = readJSON(sessionStorage, 'api:' + e.word.toLowerCase(), null);
  if (Array.isArray(cached)) return;
  api(e.word).then(rows => {
    if (reqId !== S.reqId || !el.isConnected) return;
    const info = apiInfo(rows);
    if (!info.pron.length && !info.audio && !info.defs.length && !info.syn.length && !info.ant.length && !info.ex.length) return;
    el.innerHTML = buildEntryInner(e, info);
  });
}

function render() {
  const reqId = S.reqId;
  const from = (S.page - 1) * S.size;
  const part = S.items.slice(from, from + S.size);
  const resultsEl = $('#results');
  resultsEl.innerHTML = part.map((e, i) => {
    const cached = readJSON(sessionStorage, 'api:' + e.word.toLowerCase(), null);
    return view(e, apiInfo(cached || []), i);
  }).join('');
  renderPagination();

  part.forEach((e, i) => {
    const el = resultsEl.querySelector(`[data-entry-idx="${i}"]`);
    if (el) enrichEntryEl(el, e, reqId);
  });
}

function showError(msg, retryFn) {
  const box = document.createElement('div');
  box.className = 'error-box';
  const p = document.createElement('p');
  p.textContent = msg;
  box.appendChild(p);
  if (retryFn) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'refresh-btn';
    btn.textContent = 'Try again';
    btn.onclick = retryFn;
    box.appendChild(btn);
  }
  $('#results').innerHTML = '';
  $('#results').appendChild(box);
}

async function resolveSavedDetails(item) {
  let e = item;
  if ((!e.bangla_meaning?.length || !e.english_synonyms?.length) && e.word) {
    const shardName = /^[a-z]/i.test(e.word) ? e.word[0].toLowerCase() : 'other';
    try {
      const d = await shard(shardName);
      const found = d.find(x => x.word.toLowerCase() === e.word.toLowerCase());
      if (found) e = found;
    } catch {}
  }
  const apiData = apiInfo(await api(e.word));
  const bn = (e.bangla_meaning || []).join(', ');
  let engSyn = [...(e.english_synonyms || []), ...(apiData.syn || [])]
    .map(s => String(s).trim())
    .filter(s => s && !/[\u0980-\u09FF]/.test(s) && s.toLowerCase() !== e.word.toLowerCase());
  engSyn = dedupeCI(engSyn);
  if (!engSyn.length) {
    const fallback = await datamuseSyn(e.word);
    engSyn = dedupeCI(fallback.filter(s => s && !/[\u0980-\u09FF]/.test(s) && s.toLowerCase() !== e.word.toLowerCase()));
  }
  const pos = formatPOS(e.part_of_speech).join(', ');
  return { word: e.word, bn, pos, syn: engSyn.slice(0, 10).join(', ') };
}

async function exportSavedPDF(btn) {
  if (!S.saved.length) return;
  const orig = btn.innerHTML;
  const total = S.saved.length;
  let done = 0;
  btn.disabled = true;
  btn.textContent = `Preparing PDF (0/${total})…`;
  try {
    const dataRows = await runWithConcurrency(S.saved, 6, async item => {
      const r = await resolveSavedDetails(item);
      done += 1;
      btn.textContent = `Preparing PDF (${done}/${total})…`;
      return r;
    });
    const rows = dataRows.map(r => `<tr><td class="w">${esc(r.word)}</td><td class="bn">${esc(r.bn)}</td><td class="syn">${esc(r.syn)}</td></tr>`);
    const today = new Date().toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' });
    const docHtml = `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8">
<title>Saved Words — Bangla Dictionary</title>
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
  .doc-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 10px;
    padding-bottom: 6px;
    border-bottom: 2px solid #107c75;
  }
  .doc-head h1 { margin: 0; font-size: 14pt; color: #107c75; }
  .doc-head span { font-size: 9pt; color: #667085; }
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
  <div class="doc-head">
    <h1>Saved Words — Bangla Dictionary</h1>
    <span>${total} word${total === 1 ? '' : 's'} · ${esc(today)}</span>
  </div>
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

    const oldFrame = document.getElementById('pdfPrintFrame');
    if (oldFrame) oldFrame.remove();
    const frame = document.createElement('iframe');
    frame.id = 'pdfPrintFrame';
    frame.style.position = 'fixed';
    frame.style.right = '0';
    frame.style.bottom = '0';
    frame.style.width = '0';
    frame.style.height = '0';
    frame.style.border = '0';
    document.body.appendChild(frame);

    const doc = frame.contentDocument || frame.contentWindow.document;
    doc.open();
    doc.write(docHtml);
    doc.close();

    const triggerPrint = () => {
      setTimeout(() => {
        try {
          frame.contentWindow.focus();
          frame.contentWindow.onafterprint = () => frame.remove();
          frame.contentWindow.print();
        } catch {}
      }, 250);
    };
    if (doc.fonts && doc.fonts.ready) {
      Promise.race([doc.fonts.ready, new Promise(r => setTimeout(r, 2500))]).then(triggerPrint);
    } else {
      setTimeout(triggerPrint, 600);
    }
  } finally {
    btn.disabled = false;
    btn.innerHTML = orig;
  }
}

function csvCell(val) {
  let s = String(val ?? '');
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

async function exportSavedCSV(btn) {
  if (!S.saved.length) return;
  const orig = btn.innerHTML;
  const total = S.saved.length;
  let done = 0;
  btn.disabled = true;
  btn.textContent = `Exporting (0/${total})…`;
  try {
    const dataRows = await runWithConcurrency(S.saved, 6, async item => {
      const r = await resolveSavedDetails(item);
      done += 1;
      btn.textContent = `Exporting (${done}/${total})…`;
      return r;
    });
    const lines = [
      ['Word', 'Bengali Meaning', 'Part of Speech', 'Synonyms'].map(csvCell).join(','),
      ...dataRows.map(r => [r.word, r.bn, r.pos, r.syn].map(csvCell).join(','))
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `saved-words-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } finally {
    btn.disabled = false;
    btn.innerHTML = orig;
  }
}

function renderSavedGrid(container, list) {
  if (!list.length) {
    container.innerHTML = '<p class="loading">No saved words match that filter.</p>';
    return;
  }
  container.innerHTML = list.map((e, idx) => `<div class="saved-item"><span class="saved-num">${idx + 1}</span><button class="saved-word" type="button" data-q="${esc(e.word)}">${esc(e.word)}</button><button class="audio" type="button" data-word="${esc(e.word)}" title="Pronounce ${esc(e.word)}" aria-label="Pronounce ${esc(e.word)}">${AUDIO_ICON}</button><button class="remove-saved" type="button" data-remove="${esc(e.word)}" title="Remove ${esc(e.word)}" aria-label="Remove ${esc(e.word)}">×</button></div>`).join('');
}

function renderSavedWords(opts = {}) {
  S.reqId += 1;
  S.view = 'saved';
  setSavedActive(true);
  document.title = 'Saved Words · Bangla Dictionary';
  if (opts.push !== false && location.search !== '?view=saved') {
    history.pushState({ view: 'saved' }, '', '?view=saved');
  }
  $('#featured').hidden = true;
  $('#pagination').innerHTML = '';
  const list = S.saved;
  $('#status').textContent = list.length ? '' : 'No saved words yet';
  if (!list.length) {
    $('#results').innerHTML = '';
    return;
  }
  const filterHtml = list.length > 5
    ? `<input id="savedFilter" class="saved-filter" type="search" placeholder="Filter saved words…" value="${esc(S.savedFilter)}" aria-label="Filter saved words">`
    : '';
  const header = `<div class="saved-header"><span class="saved-meta">${list.length} saved word${list.length === 1 ? '' : 's'}</span><div class="saved-toolbar">${filterHtml}<button id="exportCsvBtn" class="export-csv-btn" type="button">${CSV_ICON}<span>Export CSV</span></button><button id="exportPdfBtn" class="export-pdf-btn" type="button">${PDF_ICON}<span>Export PDF</span></button><button id="clearSavedBtn" class="clear-saved-btn" type="button">Clear all</button></div></div>`;
  const enterCls = opts.animate === false ? '' : ' is-entering';
  $('#results').innerHTML = header + `<div id="savedGrid" class="saved-list${enterCls}"></div>`;

  const grid = $('#savedGrid');
  const applyFilter = () => {
    const f = S.savedFilter.trim().toLowerCase();
    const filtered = f ? S.saved.filter(x => x.word.toLowerCase().includes(f) || (x.bangla_meaning || []).some(m => m.includes(f))) : S.saved;
    renderSavedGrid(grid, filtered);
  };
  applyFilter();

  const filterInput = $('#savedFilter');
  if (filterInput) {
    filterInput.oninput = e => { grid.classList.remove('is-entering'); S.savedFilter = e.target.value; applyFilter(); };
  }
  const pdfBtn = $('#exportPdfBtn');
  if (pdfBtn) pdfBtn.onclick = () => exportSavedPDF(pdfBtn);
  const csvBtn = $('#exportCsvBtn');
  if (csvBtn) csvBtn.onclick = () => exportSavedCSV(csvBtn);
  const clearBtn = $('#clearSavedBtn');
  if (clearBtn) {
    clearBtn.onclick = () => {
      if (!clearBtn.classList.contains('confirm')) {
        clearBtn.classList.add('confirm');
        clearBtn.textContent = 'Confirm clear?';
        clearTimeout(S.clearTimer);
        S.clearTimer = setTimeout(() => {
          clearBtn.classList.remove('confirm');
          clearBtn.textContent = 'Clear all';
        }, 4000);
        return;
      }
      clearTimeout(S.clearTimer);
      S.saved = [];
      S.savedFilter = '';
      writeJSON(localStorage, 'bd-saved', S.saved);
      updateSavedCount();
      renderSavedWords({ push: false });
    };
  }
}

async function search(q, opts = {}) {
  q = String(q || '').trim();
  if (!q) return;
  const reqId = ++S.reqId;
  S.view = 'search';
  setSavedActive(false);
  closeSuggestions();
  $('#searchInput').value = q;
  $('#featured').hidden = true;
  $('#pagination').innerHTML = '';
  $('#status').textContent = 'Searching…';
  document.title = `${q} · Bangla Dictionary`;

  const nextUrl = `?q=${encodeURIComponent(q)}`;
  if (opts.push !== false && location.search !== nextUrl) {
    history.pushState({ q }, '', nextUrl);
  }

  let out = [];
  try {
    if (/^[a-z]/i.test(q)) {
      const d = await shard(q[0].toLowerCase());
      if (reqId !== S.reqId) return;
      const z = q.toLowerCase();
      out = d.filter(e => e.word.toLowerCase() === z);
      if (!out.length) out = d.filter(e => e.word.toLowerCase().startsWith(z)).slice(0, 120);
    } else if (/[\u0980-\u09FF]/.test(q)) {
      const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
      const batchSize = 4;
      for (let i = 0; i < letters.length && out.length < 120; i += batchSize) {
        const batch = letters.slice(i, i + batchSize);
        const sets = await Promise.all(batch.map(shard));
        if (reqId !== S.reqId) return;
        for (const e of sets.flat()) {
          if (['bangla_meaning', 'bangla_synonyms', 'bangla_antonyms'].some(k => (e[k] || []).some(v => v.includes(q)))) {
            out.push(e);
            if (out.length === 120) break;
          }
        }
        const done = Math.min(i + batchSize, letters.length);
        if (done < letters.length && out.length < 120) {
          $('#status').textContent = `Searching Bangla meanings (${done}/${letters.length})…`;
        }
      }
      if (out.length < 120) {
        try {
          const other = await shard('other');
          if (reqId !== S.reqId) return;
          for (const e of other) {
            if (['bangla_meaning', 'bangla_synonyms', 'bangla_antonyms'].some(k => (e[k] || []).some(v => v.includes(q)))) {
              out.push(e);
              if (out.length === 120) break;
            }
          }
        } catch {}
      }
    } else {
      const other = await shard('other');
      if (reqId !== S.reqId) return;
      const z = q.toLowerCase();
      out = other.filter(e => e.word.toLowerCase() === z);
      if (!out.length) out = other.filter(e => e.word.toLowerCase().startsWith(z)).slice(0, 120);
    }
  } catch {
    if (reqId !== S.reqId) return;
    $('#status').textContent = 'Could not load dictionary data';
    showError('Please check your connection and try again.', () => search(q, { push: false }));
    return;
  }

  if (reqId !== S.reqId) return;
  S.items = out;
  S.page = 1;
  $('#status').textContent = out.length ? `${out.length}${out.length === 120 ? '+' : ''} result${out.length === 1 ? '' : 's'}` : 'No matching word found';
  render();
}

async function random(opts = {}) {
  const reqId = ++S.reqId;
  S.view = 'normal';
  setSavedActive(false);
  $('#status').textContent = '';
  $('#results').innerHTML = '';
  $('#pagination').innerHTML = '';
  document.title = 'Bangla Dictionary';
  if (opts.push && location.search) {
    history.pushState({ view: 'home' }, '', './');
  }

  const l = 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)];
  let e = null;
  try {
    const d = await shard(l);
    if (reqId !== S.reqId) return;
    const pool = d.filter(x => x.bangla_meaning?.length);
    if (!pool.length) return;
    e = pool[Math.floor(Math.random() * pool.length)];
  } catch {
    if (reqId !== S.reqId) return;
    $('#featured').hidden = true;
    showError('Could not load dictionary data.', () => random());
    return;
  }

  S.featured = e;
  const cached = readJSON(sessionStorage, 'api:' + e.word.toLowerCase(), null);
  $('#featured').hidden = false;
  $('#featured').innerHTML = `<div class="feature-head"><p class="feature-kicker">Word of the day</p><button id="anotherWordBtn" class="refresh-btn" type="button">${REFRESH_ICON}<span>Another word</span></button></div>${view(e, apiInfo(cached || []), 0)}`;
  const refresh = $('#anotherWordBtn');
  if (refresh) refresh.onclick = () => {
    refresh.classList.remove('is-refreshing');
    void refresh.offsetWidth;
    refresh.classList.add('is-refreshing');
    random();
  };
  const articleEl = $('#featured .entry');
  if (articleEl) enrichEntryEl(articleEl, e, reqId);
}

function toggleSave(w) {
  const pool = [S.featured, ...S.items, ...S.saved].filter(Boolean);
  const found = pool.find(x => x.word.toLowerCase() === w.toLowerCase());
  if (!found) return;
  const i = S.saved.findIndex(x => x.word.toLowerCase() === w.toLowerCase());
  const isNowSaved = i < 0;
  if (isNowSaved) S.saved.push(slimEntry(found));
  else S.saved.splice(i, 1);
  writeJSON(localStorage, 'bd-saved', S.saved);
  updateSavedCount(true);
  document.querySelectorAll('[data-save]').forEach(b => {
    if (b.dataset.save.toLowerCase() === w.toLowerCase()) {
      b.classList.toggle('on', isNowSaved);
      b.classList.remove('just-saved');
      if (isNowSaved) {
        void b.offsetWidth;
        b.classList.add('just-saved');
        setTimeout(() => b.classList.remove('just-saved'), 460);
      }
      b.textContent = isNowSaved ? '★' : '☆';
      b.title = isNowSaved ? 'Remove from saved words' : 'Save word';
      b.setAttribute('aria-label', isNowSaved ? `Remove ${w} from saved words` : `Save ${w}`);
      b.setAttribute('aria-pressed', isNowSaved ? 'true' : 'false');
    }
  });
}

function removeSaved(w, itemEl) {
  const perform = () => {
    const i = S.saved.findIndex(x => x.word.toLowerCase() === w.toLowerCase());
    if (i < 0) return;
    S.saved.splice(i, 1);
    writeJSON(localStorage, 'bd-saved', S.saved);
    updateSavedCount(true);
    renderSavedWords({ push: false, animate: false });
  };
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (itemEl && !reduced) {
    if (itemEl.classList.contains('is-removing')) return;
    itemEl.classList.add('is-removing');
    setTimeout(perform, 210);
  } else {
    perform();
  }
}

function handle(e) {
  const rm = e.target.closest('[data-remove]');
  if (rm) {
    e.stopPropagation();
    removeSaved(rm.dataset.remove, rm.closest('.saved-item'));
    return;
  }
  const a = e.target.closest('.audio[data-word]');
  if (a) {
    e.stopPropagation();
    pronounceWord(a.dataset.word || '', a.dataset.audio || '', a);
    return;
  }
  const s = e.target.closest('[data-save]');
  if (s) {
    toggleSave(s.dataset.save);
    return;
  }
  const q = e.target.closest('[data-q]');
  if (q) search(q.dataset.q);
}

function closeSuggestions() {
  const box = $('#suggestions');
  box.hidden = true;
  S.sugIndex = -1;
  $('#searchInput').setAttribute('aria-expanded', 'false');
}

function updateActiveSuggestion() {
  const btns = [...$('#suggestions').querySelectorAll('button')];
  btns.forEach((b, idx) => {
    const active = idx === S.sugIndex;
    b.setAttribute('aria-selected', active ? 'true' : 'false');
    if (active) b.scrollIntoView({ block: 'nearest' });
  });
}

$('#results').onclick = handle;
$('#featured').onclick = handle;

let timer;
$('#searchInput').oninput = e => {
  clearTimeout(timer);
  const raw = e.target.value.trim();
  const q = raw.toLowerCase();
  const box = $('#suggestions');
  if (!raw || /[\u0980-\u09FF]/.test(raw)) {
    closeSuggestions();
    return;
  }
  const isAlpha = /^[a-z]/.test(q);
  const shardName = isAlpha ? q[0] : 'other';
  const reqId = ++S.sugReqId;
  timer = setTimeout(async () => {
    try {
      const d = await shard(shardName);
      if (reqId !== S.sugReqId || $('#searchInput').value.trim().toLowerCase() !== q) return;
      const m = d.filter(x => x.word.toLowerCase().startsWith(q)).slice(0, 10);
      if (!m.length) {
        closeSuggestions();
        return;
      }
      S.sugIndex = -1;
      box.innerHTML = m.map((x, i) => `<button type="button" role="option" aria-selected="false" id="sug-${i}" data-v="${esc(x.word)}">${esc(x.word)}</button>`).join('');
      box.hidden = false;
      $('#searchInput').setAttribute('aria-expanded', 'true');
    } catch {
      closeSuggestions();
    }
  }, 100);
};

$('#searchInput').onkeydown = e => {
  const box = $('#suggestions');
  const btns = [...box.querySelectorAll('button')];
  if (e.key === 'Escape') {
    closeSuggestions();
    return;
  }
  if (box.hidden || !btns.length) return;
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    S.sugIndex = (S.sugIndex + 1) % btns.length;
    updateActiveSuggestion();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    S.sugIndex = S.sugIndex <= 0 ? btns.length - 1 : S.sugIndex - 1;
    updateActiveSuggestion();
  } else if (e.key === 'Enter' && S.sugIndex >= 0 && btns[S.sugIndex]) {
    e.preventDefault();
    const val = btns[S.sugIndex].dataset.v;
    closeSuggestions();
    search(val);
  }
};

$('#suggestions').onclick = e => {
  const b = e.target.closest('[data-v]');
  if (b) {
    closeSuggestions();
    search(b.dataset.v);
  }
};

document.addEventListener('click', e => {
  if (!e.target.closest('#searchForm')) closeSuggestions();
});

$('#searchForm').onsubmit = e => {
  e.preventDefault();
  closeSuggestions();
  search($('#searchInput').value);
};

$('#savedBtn').onclick = () => {
  renderSavedWords();
};

window.addEventListener('popstate', () => {
  const p = new URLSearchParams(location.search);
  const qParam = p.get('q');
  if (qParam) search(qParam, { push: false });
  else if (p.get('view') === 'saved') renderSavedWords({ push: false });
  else {
    $('#searchInput').value = '';
    random();
  }
});

initTheme();
initBookLogo();
updateSavedCount();

const params = new URLSearchParams(location.search);
const initQ = params.get('q');
if (initQ) search(initQ, { push: false });
else if (params.get('view') === 'saved') renderSavedWords({ push: false });
else random();
