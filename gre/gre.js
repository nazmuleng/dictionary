const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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

const BN_POS_LABELS = {
  n: ['N', 'Noun'],
  v: ['V', 'Verb'],
  vt: ['V', 'Verb'],
  vi: ['V', 'Verb'],
  adj: ['Adj', 'Adjective'],
  adv: ['Adv', 'Adverb'],
  prep: ['Prep', 'Preposition'],
  pro: ['Pro', 'Pronoun'],
  pron: ['Pro', 'Pronoun'],
  conj: ['Conj', 'Conjunction'],
  interj: ['Interj', 'Interjection'],
  int: ['Interj', 'Interjection'],
  phrase: ['Phrase', 'Phrase'],
  article: ['Art', 'Article'],
  art: ['Art', 'Article'],
  abbr: ['Abbr', 'Abbreviation'],
  noun: ['N', 'Noun'],
  verb: ['V', 'Verb'],
  adjective: ['Adj', 'Adjective'],
  adverb: ['Adv', 'Adverb'],
  preposition: ['Prep', 'Preposition'],
  conjunction: ['Conj', 'Conjunction'],
  pronoun: ['Pro', 'Pronoun']
};

const BN_POS_PAREN_RE = /\s*\((N|V|Vt|Vi|Adj|Adv|Prep|Pro|Pron|Conj|Interj|Int|Phrase|Article|Art|Abbr|Noun|Verb|Adjective|Adverb|Preposition|Conjunction|Pronoun)\.?\)\s*/gi;

function splitOutsideParens(str) {
  const parts = [];
  let cur = '';
  let depth = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '(') { depth += 1; cur += ch; }
    else if (ch === ')') { depth = Math.max(0, depth - 1); cur += ch; }
    else if ((ch === ',' || ch === ';') && depth === 0) {
      const t = cur.trim();
      if (t) parts.push(t);
      cur = '';
    } else {
      cur += ch;
    }
  }
  const tail = cur.trim();
  if (tail) parts.push(tail);
  return parts;
}

function splitNumberedBlocks(str) {
  if (!/(?:^|\s)1\.\s+/.test(str) || !/\s2\.\s+/.test(str)) return [str];
  return str.split(/(?:^|\s+)\d+\.\s+/).map(s => s.trim()).filter(Boolean);
}

function parseBanglaTerms(arr) {
  const items = [];
  const byKey = new Map();
  for (const raw of arr || []) {
    const s = String(raw || '').trim();
    if (!s) continue;
    for (const block of splitNumberedBlocks(s)) {
      for (const piece of splitOutsideParens(block)) {
        const tags = [];
        let clean = piece.replace(BN_POS_PAREN_RE, (_, tag) => {
          const norm = BN_POS_LABELS[String(tag || '').toLowerCase()];
          if (norm && !tags.some(t => t[0] === norm[0])) tags.push(norm);
          return ' ';
        });
        clean = clean.replace(/\s+/g, ' ').replace(/^[,\s;:]+|[,\s;:]+$/g, '');
        if (clean.endsWith('।') && clean.length < 28) clean = clean.slice(0, -1).trim();
        if (!clean) continue;
        const key = clean.toLowerCase();
        if (byKey.has(key)) {
          const ex = byKey.get(key);
          for (const t of tags) {
            if (!ex.tags.some(x => x[0] === t[0])) ex.tags.push(t);
          }
        } else {
          const entry = { text: clean, tags };
          byKey.set(key, entry);
          items.push(entry);
        }
      }
    }
  }
  return items;
}

function banglaCardHTML(arr) {
  const items = parseBanglaTerms(arr).slice(0, 6);
  if (!items.length) return '';
  return items.map((item, idx) => {
    const posBadges = item.tags
      .map(([shortTag, fullTag]) => `<span class="bn-pos" data-pos="${esc(shortTag)}" title="${esc(fullTag)}" aria-hidden="true"></span>`)
      .join('');
    const sep = idx < items.length - 1 ? '<span class="bn-comma" aria-hidden="true"></span> ' : '';
    return `<span class="bn-item"><span class="bn-term-static">${esc(item.text)}</span>${posBadges}</span>${sep}`;
  }).join('');
}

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

function cleanSpokenWord(w) {
  return String(w || '').replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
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
  if (meta) meta.setAttribute('content', dark ? '#112428' : '#e4f4f2');
  const btn = $('#themeBtn');
  if (btn) {
    const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    btn.title = label;
  }
}

function initHeaderScroll() {
  const header = document.querySelector('header');
  if (!header) return;
  let ticking = false;
  const update = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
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
    let rippleTimer = null;
    btn.onclick = () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.add('theme-fading');
      clearTimeout(themeFadeTimer);
      themeFadeTimer = setTimeout(() => document.documentElement.classList.remove('theme-fading'), 420);
      writeRaw(localStorage, 'bd-theme', next);
      applyTheme(next);
      btn.classList.remove('is-switching');
      requestAnimationFrame(() => {
        btn.classList.add('is-switching');
        clearTimeout(rippleTimer);
        rippleTimer = setTimeout(() => btn.classList.remove('is-switching'), 560);
      });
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
let currentAudioUrls = [];
const C = new Map();

function getPronounceBtns() {
  return document.querySelectorAll('.card-pronounce-btn');
}

function getSaveBtns() {
  return document.querySelectorAll('.card-save-btn');
}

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

/* -------- Natural, clear pronunciation engine -------- */
const ROBOT_VOICE_RE = /espeak|mbrola|festival|pico|rhvoice|compact|eloquence|albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|junior|kathy|pipe organ|princess|ralph|trinoids|whisper|wobble|zarvox|organ|jester|superstar|fred\b/i;

function scoreVoice(v) {
  if (!v || !/^en(?:[-_]|$)/i.test(v.lang || '')) return -999;
  const name = v.name || '';
  if (ROBOT_VOICE_RE.test(name)) return -500;
  let score = 0;
  if (/online\s*\(natural\)|\bnatural\b|\bneural\b|\bpremium\b|\benhanced\b/i.test(name)) score += 120;
  if (/google\s+(us|uk)\s+english/i.test(name)) score += 95;
  if (/\bsiri\b|ava|allison|zoe|nicky|samantha|daniel|karen|moira|tessa|serena|aria|jenny|guy|sonia|libby|ryan|natasha|olivia|emma|rishi/i.test(name)) score += 65;
  if (/^en[-_]US$/i.test(v.lang)) score += 22;
  else if (/^en[-_]GB$/i.test(v.lang)) score += 20;
  else score += 10;
  if (!v.localService) score += 24;
  return score;
}

function pickNaturalVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  let best = null;
  let bestScore = -100;
  for (const v of voices) {
    const sc = scoreVoice(v);
    if (sc > bestScore) {
      bestScore = sc;
      best = v;
    }
  }
  return bestScore > -100 ? best : null;
}

if ('speechSynthesis' in window && window.speechSynthesis.onvoiceschanged !== undefined) {
  window.speechSynthesis.onvoiceschanged = () => { pickNaturalVoice(); };
}

function rankAudioUrls(urls) {
  const unique = [];
  const seen = new Set();
  for (const raw of urls || []) {
    const u = safeHttpUrl(raw);
    if (u && !seen.has(u)) {
      seen.add(u);
      unique.push(u);
    }
  }
  const rank = u => {
    const low = u.toLowerCase();
    if (/[-_]us(\.mp3|\.ogg|\.wav|$)/i.test(low)) return 0;
    if (/[-_](uk|gb)(\.mp3|\.ogg|\.wav|$)/i.test(low)) return 1;
    if (/[-_]au(\.mp3|\.ogg|\.wav|$)/i.test(low)) return 2;
    return 3;
  };
  return unique.sort((a, b) => rank(a) - rank(b));
}

function updateSavedUI() {
  const isSaved = currentWord && saved.some(x => x.word.toLowerCase() === currentWord.toLowerCase());
  getSaveBtns().forEach(btn => {
    btn.classList.toggle('saved', !!isSaved);
    btn.title = isSaved ? 'In favorites — click to remove (S)' : 'Add to favorites (S)';
    btn.setAttribute('aria-label', isSaved ? 'Remove from favorites' : 'Add to favorites');
    btn.setAttribute('aria-pressed', isSaved ? 'true' : 'false');
  });
}

function syncFaceA11y() {
  const card = $('#card');
  if (!card) return;
  const flipped = card.classList.contains('flip');
  const front = card.querySelector('.face.front');
  const back = card.querySelector('.face.back');
  if (front) {
    front.setAttribute('aria-hidden', flipped ? 'true' : 'false');
    front.querySelectorAll('button, a').forEach(el => { el.tabIndex = flipped ? -1 : 0; });
  }
  if (back) {
    back.setAttribute('aria-hidden', flipped ? 'false' : 'true');
    back.querySelectorAll('button, a').forEach(el => { el.tabIndex = flipped ? 0 : -1; });
  }
}

/* -------- Animated Dice Roll (dynamic pip faces 1–6) -------- */
const DICE_PIPS = {
  1: [[12, 12]],
  2: [[8, 8], [16, 16]],
  3: [[8, 8], [12, 12], [16, 16]],
  4: [[8, 8], [16, 8], [8, 16], [16, 16]],
  5: [[8, 8], [16, 8], [12, 12], [8, 16], [16, 16]],
  6: [[8, 7.5], [16, 7.5], [8, 12], [16, 12], [8, 16.5], [16, 16.5]]
};
let currentDiceFace = 5;
let diceTimer = null;
let dicePipTimer = null;

function setDiceFace(n) {
  const g = $('#dicePips');
  if (!g || !DICE_PIPS[n]) return;
  currentDiceFace = n;
  g.innerHTML = DICE_PIPS[n].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="1.7"></circle>`).join('');
}

function rollDice() {
  const btn = $('#randomBtn');
  if (!btn) return;
  let next = 1 + Math.floor(Math.random() * 6);
  if (next === currentDiceFace) next = (next % 6) + 1;
  btn.classList.remove('is-rolling');
  clearTimeout(diceTimer);
  clearTimeout(dicePipTimer);
  void btn.offsetWidth;
  btn.classList.add('is-rolling');
  dicePipTimer = setTimeout(() => setDiceFace(next), 180);
  diceTimer = setTimeout(() => btn.classList.remove('is-rolling'), 580);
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
let activeGreSpeakDelay = null;
let greAudioToken = 0;

function clearGreSpeaking() {
  clearTimeout(activeGreTimer);
  activeGreTimer = null;
  clearTimeout(activeGreSpeakDelay);
  activeGreSpeakDelay = null;
  getPronounceBtns().forEach(btn => btn.classList.remove('is-speaking'));
  if (activeGreAudio) {
    try {
      activeGreAudio.onended = null;
      activeGreAudio.onerror = null;
      activeGreAudio.oncanplay = null;
      activeGreAudio.pause();
      activeGreAudio.removeAttribute('src');
    } catch {}
    activeGreAudio = null;
  }
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch {}
  }
}

function speakText(word, token) {
  if (token !== greAudioToken) return;
  if (!word || !('speechSynthesis' in window)) {
    if (token === greAudioToken) clearGreSpeaking();
    return;
  }
  const run = () => {
    if (token !== greAudioToken) return;
    try {
      const synth = window.speechSynthesis;
      if (synth.paused) synth.resume();
      const u = new SpeechSynthesisUtterance(word);
      const v = pickNaturalVoice();
      if (v) {
        u.voice = v;
        u.lang = v.lang || 'en-US';
      } else {
        u.lang = 'en-US';
      }
      u.rate = 1;
      u.pitch = 1;
      u.volume = 1;
      const done = () => { if (token === greAudioToken) clearGreSpeaking(); };
      u.onend = done;
      u.onerror = done;
      synth.speak(u);
    } catch {
      if (token === greAudioToken) clearGreSpeaking();
    }
  };
  const synth = window.speechSynthesis;
  if (synth.speaking || synth.pending) {
    try { synth.cancel(); } catch {}
    activeGreSpeakDelay = setTimeout(run, 75);
  } else {
    run();
  }
}

function playGreAudioSequence(urls, word, token) {
  if (token !== greAudioToken) return;
  if (!urls.length) {
    speakText(word, token);
    return;
  }
  const [url, ...rest] = urls;
  const audio = new Audio();
  audio.preload = 'auto';
  audio.volume = 1;
  audio.playbackRate = 1;
  activeGreAudio = audio;
  let settled = false;
  const failToNext = () => {
    if (settled || token !== greAudioToken) return;
    settled = true;
    clearTimeout(loadGuard);
    if (activeGreAudio === audio) activeGreAudio = null;
    playGreAudioSequence(rest, word, token);
  };
  const loadGuard = setTimeout(failToNext, 2600);
  audio.oncanplay = () => { clearTimeout(loadGuard); };
  audio.onended = () => {
    if (settled || token !== greAudioToken) return;
    settled = true;
    clearTimeout(loadGuard);
    clearGreSpeaking();
  };
  audio.onerror = failToNext;
  audio.src = url;
  const p = audio.play();
  if (p && typeof p.catch === 'function') {
    p.catch(failToNext);
  }
}

async function pronounceCurrent(e) {
  if (e) e.stopPropagation();
  const clean = cleanSpokenWord(currentWord);
  if (!clean) return;
  const token = ++greAudioToken;
  clearGreSpeaking();
  getPronounceBtns().forEach(btn => btn.classList.add('is-speaking'));
  activeGreTimer = setTimeout(() => {
    if (token === greAudioToken) clearGreSpeaking();
  }, 6500);

  let urls = currentAudioUrls.slice();
  const cached = readJSON(sessionStorage, 'api:' + clean.toLowerCase(), null);
  if (!urls.length && Array.isArray(cached)) {
    urls = info(cached[0]).audioUrls;
  }
  if (!urls.length && !Array.isArray(cached)) {
    const a0 = await Promise.race([
      api(clean),
      new Promise(resolve => setTimeout(() => resolve(null), 2200))
    ]);
    if (token !== greAudioToken) return;
    urls = info(a0).audioUrls;
    if (urls.length) currentAudioUrls = urls;
  }
  playGreAudioSequence(urls, clean, token);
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
    const stripped = cleanSpokenWord(w).toLowerCase();
    if (stripped && stripped !== w.toLowerCase()) {
      return list.find(x => x.word.toLowerCase() === stripped) || null;
    }
    return null;
  } catch {
    return null;
  }
}

async function api(w) {
  const clean = cleanSpokenWord(w);
  if (!clean) return null;
  const key = 'api:' + clean.toLowerCase();
  const cached = readJSON(sessionStorage, key, null);
  if (Array.isArray(cached)) return cached[0] || null;
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 4500);
  try {
    const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`, { signal: c.signal });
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
  const audioUrls = rankAudioUrls(ph.map(x => x.audio).filter(Boolean));
  return {
    p: p.text || a?.phonetic || '',
    audio: audioUrls[0] || '',
    audioUrls,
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
  requestAnimationFrame(() => {
    wrap.classList.add(`is-entering-${direction}`);
    clearTimeout(cardEnterTimer);
    cardEnterTimer = setTimeout(() => {
      wrap.classList.remove('is-entering-next', 'is-entering-prev', 'is-entering-random');
    }, 440);
  });
}

async function show(w, direction = 'random') {
  clearGreSpeaking();
  currentWord = w;
  currentAudioUrls = [];
  currentEntry = null;
  const card = $('#card');
  if (card.classList.contains('flip')) {
    card.classList.add('no-flip-anim');
    card.classList.remove('flip');
    syncFaceA11y();
    void card.offsetWidth;
    card.classList.remove('no-flip-anim');
  } else {
    syncFaceA11y();
  }
  glideCard(direction);
  card.setAttribute('aria-label', `Flip flashcard for ${w}`);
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
    link.href = `../?q=${encodeURIComponent(cleanSpokenWord(w))}`;
    link.hidden = false;
  }
  updateSavedUI();
  updateMeta();
  buttons();

  const [e, a0] = await Promise.all([local(w), api(w)]);
  if (currentWord !== w) return;
  const a = info(a0);
  currentEntry = slimEntry(e || { word: w });
  currentAudioUrls = a.audioUrls;
  $('#pron').textContent = a.p;
  $('#pos').textContent = a.pos || formatPOS(e?.part_of_speech).join(' · ') || '';
  const bnHtml = banglaCardHTML(e?.bangla_meaning);
  if (bnHtml) $('#bn').innerHTML = bnHtml;
  else $('#bn').textContent = 'বাংলা অর্থ পাওয়া যায়নি';
  $('#def').textContent = a.def || e?.english_meaning?.slice(0, 2).join('; ') || '';
  $('#example').textContent = a.ex || e?.examples?.[0] || '';
  const mergedSyn = dedupeCI([...(a.syn || []), ...(e?.english_synonyms || [])]).slice(0, 6);
  $('#syn').textContent = mergedSyn.length ? 'Synonyms: ' + mergedSyn.join(', ') : '';
  buttons();
}

function add(animateDice = false) {
  if (!words.length) return;
  if (animateDice) rollDice();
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
  const didSave = i < 0;
  if (didSave) saved.push(slimEntry(currentEntry || { word: currentWord }));
  else saved.splice(i, 1);
  writeJSON(localStorage, 'bd-saved', saved);
  updateSavedUI();
  updateSavedCount();
  const badge = $('#savedCount');
  if (badge && !badge.hidden) {
    badge.classList.remove('is-bumped');
    requestAnimationFrame(() => {
      badge.classList.add('is-bumped');
      setTimeout(() => badge.classList.remove('is-bumped'), 380);
    });
  }

}

const cardEl = $('#card');
cardEl.addEventListener('click', e => {
  if (e.target.closest('a, .card-tools')) return;
  const sel = window.getSelection ? window.getSelection().toString() : '';
  if (sel && sel.trim().length > 0) return;
  cardEl.classList.toggle('flip');
  syncFaceA11y();
});
cardEl.addEventListener('keydown', e => {
  if (e.target !== cardEl) return;
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    cardEl.classList.toggle('flip');
    syncFaceA11y();
  }
});

$('#randomBtn').onclick = () => add(true);
getPronounceBtns().forEach(btn => { btn.onclick = pronounceCurrent; });
getSaveBtns().forEach(btn => { btn.onclick = toggleSaveGre; });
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
  else if (e.key === 'r' || e.key === 'R') add(true);
  else if (e.key === ' ' && !e.target.closest('a,button,#card')) {
    e.preventDefault();
    cardEl.classList.toggle('flip');
    syncFaceA11y();
  }
};

initTheme();
initHeaderScroll();
initBookLogo();
updateSavedUI();
updateSavedCount();
syncFaceA11y();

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
