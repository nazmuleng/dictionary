const $ = s => document.querySelector(s);

const MOON_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
const SUN_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';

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
  try { return storage.getItem(key) ?? fallback; } catch { return fallback; }
}

function writeRaw(storage, key, value) {
  try { storage.setItem(key, value); } catch {}
}

function safeHttpUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const u = url.startsWith('//') ? 'https:' + url : url.trim();
  return /^https?:\/\//i.test(u) ? u : '';
}

function formatPOS(list) {
  if (!Array.isArray(list) || !list.length) return [];
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    const key = String(raw || '').trim();
    const mapped = POS_MAP[key] || POS_MAP[key.toUpperCase()];
    if (mapped && !seen.has(mapped)) { seen.add(mapped); out.push(mapped); }
  }
  return out;
}

function dedupeCI(arr) {
  const out = [];
  const seen = new Set();
  for (const item of arr || []) {
    const s = String(item ?? '').trim();
    if (!s) continue;
    const lower = s.toLowerCase();
    if (!seen.has(lower)) { seen.add(lower); out.push(s); }
  }
  return out;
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

const rawTrail = readJSON(localStorage, 'gre-trail', []);
let words = [];
let trail = Array.isArray(rawTrail) ? rawTrail.filter(w => typeof w === 'string' && w.trim()) : [];
let at = Math.max(0, trail.length - 1);
const rawSaved = readJSON(localStorage, 'bd-saved', []);
let saved = Array.isArray(rawSaved) ? rawSaved.filter(x => x && typeof x.word === 'string') : [];
let currentWord = '';
let currentEntry = null;
let currentAudio = '';
const C = new Map();

function updateSavedCount() {
  const badge = $('#savedCount');
  if (!badge) return;
  badge.textContent = saved.length ? String(saved.length) : '';
  badge.hidden = !saved.length;
}

window.addEventListener('storage', e => {
  if (e.key === 'bd-theme') applyTheme(e.newValue === 'dark' ? 'dark' : 'light');
  if (e.key === 'bd-saved') {
    const next = readJSON(localStorage, 'bd-saved', []);
    saved = Array.isArray(next) ? next.filter(x => x && typeof x.word === 'string') : [];
    updateSavedUI();
    updateSavedCount();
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

function updateSavedUI() {
  const btn = $('#saveGreBtn');
  if (!btn) return;
  const isSaved = currentWord && saved.some(x => x.word.toLowerCase() === currentWord.toLowerCase());
  btn.classList.toggle('saved', !!isSaved);
  btn.textContent = isSaved ? '★' : '☆';
  btn.title = isSaved ? 'Saved — click to remove (S)' : 'Save word (S)';
  btn.setAttribute('aria-label', isSaved ? 'Remove from saved words' : 'Save word');
  btn.setAttribute('aria-pressed', isSaved ? 'true' : 'false');
}

function updateMeta() {
  const el = $('#meta');
  if (!el || !words.length) return;
  el.textContent = trail.length
    ? `Card ${at + 1} of ${trail.length} · ${words.length.toLocaleString()} GRE words`
    : `${words.length.toLocaleString()} GRE words`;
}

let activeGreAudio = null;
let activeGreTimer = null;

function clearGreSpeaking() {
  clearTimeout(activeGreTimer);
  activeGreTimer = null;
  const btn = $('#pronounceBtn');
  if (btn) btn.classList.remove('is-speaking');
  if (activeGreAudio) {
    try { activeGreAudio.pause(); } catch {}
    activeGreAudio = null;
  }
}

function speakText(word) {
  if (!word || !('speechSynthesis' in window)) {
    clearGreSpeaking();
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
    u.onend = clearGreSpeaking;
    u.onerror = clearGreSpeaking;
    window.speechSynthesis.speak(u);
  } catch {
    clearGreSpeaking();
  }
}

function pronounceCurrent(e) {
  if (e) e.stopPropagation();
  if (!currentWord) return;
  clearGreSpeaking();
  const btn = $('#pronounceBtn');
  if (btn) btn.classList.add('is-speaking');
  activeGreTimer = setTimeout(clearGreSpeaking, 3500);
  if (currentAudio) {
    const audio = new Audio(currentAudio);
    activeGreAudio = audio;
    audio.onended = () => { if (activeGreAudio === audio) clearGreSpeaking(); };
    audio.onerror = () => { if (activeGreAudio === audio) speakText(currentWord); };
    audio.play().catch(() => speakText(currentWord));
  } else {
    speakText(currentWord);
  }
}

async function local(w) {
  try {
    const l = w[0].toLowerCase();
    if (!C.has(l)) {
      const r = await fetch(`../data/${l}.json`);
      if (!r.ok) return null;
      C.set(l, await r.json());
    }
    const list = C.get(l);
    const exact = list.find(x => x.word.toLowerCase() === w.toLowerCase());
    if (exact) return exact;
    const stripped = w.replace(/\([^)]+\)/g, '').trim().toLowerCase();
    if (stripped && stripped !== w.toLowerCase()) {
      return list.find(x => x.word.toLowerCase() === stripped) || null;
    }
    return null;
  } catch {
    return null;
  }
}

async function api(w) {
  const key = 'api:' + w.toLowerCase();
  const cached = readJSON(sessionStorage, key, null);
  if (Array.isArray(cached)) return cached[0] || null;
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 4500);
  try {
    const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`, { signal: c.signal });
    if (r.ok) {
      const d = await r.json();
      const rows = Array.isArray(d) ? d : [];
      writeJSON(sessionStorage, key, rows);
      return rows[0] || null;
    }
    if (r.status === 404) {
      writeJSON(sessionStorage, key, []);
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

function info(a) {
  const m = a?.meanings?.[0] || {};
  const d = m.definitions?.[0] || {};
  const ph = a?.phonetics || [];
  const p = ph.find(x => x.text) || {};
  const au = ph.find(x => x.audio);
  const audioUrl = au && au.audio ? safeHttpUrl(au.audio) : '';
  return {
    p: p.text || a?.phonetic || '',
    audio: audioUrl,
    pos: m.partOfSpeech || '',
    def: d.definition || '',
    ex: d.example || '',
    syn: dedupeCI([...(d.synonyms || []), ...(m.synonyms || [])]).slice(0, 6)
  };
}

let cardEnterTimer = null;
function glideCard(direction) {
  const wrap = document.querySelector('.card-wrap');
  if (!wrap) return;
  wrap.classList.remove('is-entering-next', 'is-entering-prev', 'is-entering-random');
  if (!direction) return;
  void wrap.offsetWidth;
  wrap.classList.add(`is-entering-${direction}`);
  clearTimeout(cardEnterTimer);
  cardEnterTimer = setTimeout(() => {
    wrap.classList.remove('is-entering-next', 'is-entering-prev', 'is-entering-random');
  }, 460);
}

async function show(w, direction = 'random') {
  currentWord = w;
  currentAudio = '';
  currentEntry = null;
  $('#card').classList.remove('flip');
  glideCard(direction);
  $('#card').setAttribute('aria-label', `Flip flashcard for ${w}`);
  $('#front').textContent = w;
  $('#word').textContent = w;
  $('#bn').textContent = 'Loading details…';
  $('#pron').textContent = '';
  $('#pos').textContent = '';
  $('#def').textContent = '';
  $('#example').textContent = '';
  $('#syn').textContent = '';
  const link = $('#fullEntryLink');
  if (link) {
    link.href = `../?q=${encodeURIComponent(w.replace(/\([^)]+\)/g, '').trim())}`;
    link.hidden = false;
  }
  updateSavedUI();
  updateMeta();
  buttons();

  const [e, a0] = await Promise.all([local(w), api(w)]);
  if (currentWord !== w) return;
  const a = info(a0);
  currentEntry = slimEntry(e || { word: w });
  currentAudio = a.audio;
  $('#pron').textContent = a.p;
  $('#pos').textContent = a.pos || formatPOS(e?.part_of_speech).join(' · ') || '';
  $('#bn').textContent = e?.bangla_meaning?.slice(0, 3).join('; ') || 'বাংলা অর্থ পাওয়া যায়নি';
  $('#def').textContent = a.def || e?.english_meaning?.slice(0, 2).join('; ') || '';
  $('#example').textContent = a.ex || e?.examples?.[0] || '';
  const mergedSyn = dedupeCI([...(a.syn || []), ...(e?.english_synonyms || [])]).slice(0, 6);
  $('#syn').textContent = mergedSyn.length ? 'Synonyms: ' + mergedSyn.join(', ') : '';
  buttons();
}

function add() {
  if (!words.length) return;
  let w = words[Math.floor(Math.random() * words.length)];
  if (words.length > 1 && w === currentWord) {
    w = words[(words.indexOf(w) + 1 + Math.floor(Math.random() * (words.length - 1))) % words.length];
  }
  trail = trail.slice(0, at + 1);
  trail.push(w);
  if (trail.length > 100) trail.shift();
  at = trail.length - 1;
  writeJSON(localStorage, 'gre-trail', trail);
  show(w, 'random');
}

function buttons() {
  $('#prevBtn').disabled = at <= 0;
  $('#nextBtn').disabled = at >= trail.length - 1;
}

function toggleSaveGre(e) {
  if (e) e.stopPropagation();
  if (!currentWord) return;
  const latest = readJSON(localStorage, 'bd-saved', []);
  saved = Array.isArray(latest) ? latest.filter(x => x && typeof x.word === 'string') : [];
  const i = saved.findIndex(x => x.word.toLowerCase() === currentWord.toLowerCase());
  if (i < 0) saved.push(slimEntry(currentEntry || { word: currentWord }));
  else saved.splice(i, 1);
  const didSave = i < 0;
  writeJSON(localStorage, 'bd-saved', saved);
  updateSavedUI();
  updateSavedCount();
  const badge = $('#savedCount');
  if (badge && !badge.hidden) {
    badge.classList.remove('is-bumped');
    void badge.offsetWidth;
    badge.classList.add('is-bumped');
    setTimeout(() => badge.classList.remove('is-bumped'), 380);
  }
  const saveBtn = $('#saveGreBtn');
  if (didSave && saveBtn) {
    saveBtn.classList.remove('just-saved');
    void saveBtn.offsetWidth;
    saveBtn.classList.add('just-saved');
    setTimeout(() => saveBtn.classList.remove('just-saved'), 460);
  }
}

$('#card').onclick = e => {
  if (e.target.closest('a')) return;
  const sel = window.getSelection ? window.getSelection().toString() : '';
  if (sel && sel.trim().length > 0) return;
  $('#card').classList.toggle('flip');
};
$('#randomBtn').onclick = add;
$('#pronounceBtn').onclick = pronounceCurrent;
$('#saveGreBtn').onclick = toggleSaveGre;
$('#prevBtn').onclick = () => { if (at > 0) show(trail[--at], 'prev'); };
$('#nextBtn').onclick = () => { if (at < trail.length - 1) show(trail[++at], 'next'); };

document.onkeydown = e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.key === 'ArrowLeft') $('#prevBtn').click();
  else if (e.key === 'ArrowRight') $('#nextBtn').click();
  else if (e.key === 'p' || e.key === 'P') pronounceCurrent();
  else if (e.key === 's' || e.key === 'S') toggleSaveGre();
  else if (e.key === 'r' || e.key === 'R') add();
  else if (e.key === ' ' && !e.target.closest('a,button')) {
    e.preventDefault();
    $('#card').click();
  }
};

initTheme();
initBookLogo();
updateSavedUI();
updateSavedCount();

(async () => {
  try {
    const r = await fetch('./gre.txt', { cache: 'no-store' });
    if (!r.ok) throw new Error('Failed to load gre.txt');
    const t = await r.text();
    words = [...new Set(t.replace(/^\uFEFF/, '').split(/\r?\n/).map(x => x.trim()).filter(x => x && !/^[A-Z]$/.test(x)))];
    if (!words.length) throw new Error('Empty GRE word list');
    trail.length ? show(trail[at]) : add();
  } catch {
    $('#front').textContent = 'GRE list unavailable';
    $('#bn').textContent = 'Check gre/gre.txt on GitHub.';
  }
})();
