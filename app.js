const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const AUDIO_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
const PDF_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><polyline points="9 15 12 18 15 15"></polyline></svg>';
const CSV_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>';
const REFRESH_ICON = '<svg class="refresh-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"></path><polyline points="21 3 21 9 15 9"></polyline></svg>';

const PRACTICE_QUESTIONS = [
  { id: 1, sentence: 'Researchers conducted a rigorous ______ of the census figures.', answer: 'analysis', explanation: '“Analysis” is the noun form of “analyse”. The adjective “rigorous” is followed by a noun.' },
  { id: 2, sentence: 'The council must evaluate the ______ impact of the new road.', answer: 'environmental', explanation: 'An adjective is needed to describe “impact”. “Environmental” is the adjective form of “environment”.' },
  { id: 3, sentence: 'The policy produced a ______ drop in urban emissions.', answer: 'significant', explanation: '“Significant” is the adjective that describes the size or importance of the drop.' },
  { id: 4, sentence: 'Fuel-efficient vehicles are more ______ for long-distance travel.', answer: 'economical', explanation: '“Economical” means cost-saving or efficient. “Economic” usually relates to the economy.' },
  { id: 5, sentence: 'The government introduced new ______ to protect consumer data.', answer: 'legislation', explanation: '“Legislation” is an uncountable noun meaning a set or body of laws, so it does not take a plural “s”.' },
  { id: 6, sentence: 'Data privacy breaches have become a common ______.', answer: 'occurrence', explanation: '“Occurrence” is the noun form of “occur”. Remember its double “c” and double “r”.' },
  { id: 7, sentence: 'More than 600 survey ______ completed the questionnaire.', answer: 'respondents', explanation: '“Respondents” refers to the people who answer a survey or questionnaire.' },
  { id: 8, sentence: 'The figures were deliberately ______ to mislead the public.', answer: 'misinterpreted', explanation: '“Misinterpreted” means interpreted incorrectly. The past participle is needed after “were”.' },
  { id: 9, sentence: 'The study found considerable ______ in reading scores across regions.', answer: 'variation', explanation: '“Variation” is the noun form used to describe differences or changes.' },
  { id: 10, sentence: 'Addressing unemployment requires deep ______ reform.', answer: 'structural', explanation: '“Structural” describes changes to the basic organisation or system of something.' },
  { id: 11, sentence: 'Governments should ______ the long-term effects of new policies.', answer: 'assess', explanation: '“Assess” means to evaluate or judge the effects, value, or importance of something.' },
  { id: 12, sentence: 'Universities should adopt a flexible ______ to digital learning.', answer: 'approach', explanation: '“Adopt an approach” is a natural academic collocation. As a noun, “approach” is followed by “to”.' },
  { id: 13, sentence: 'It is often ______ that higher salaries guarantee job satisfaction.', answer: 'assumed', explanation: '“Assumed” means accepted as true without firm proof. The passive structure “it is assumed that” is common in academic writing.' },
  { id: 14, sentence: 'Public libraries provide significant ______ to local communities.', answer: 'benefits', explanation: '“Benefits” is the plural noun meaning advantages or positive results.' },
  { id: 15, sentence: 'Renewable energy now ______ nearly 40% of the electricity supply.', answer: 'constitutes', explanation: '“Constitutes” means makes up or forms a part of something. The singular subject “energy” takes “constitutes”.' },
  { id: 16, sentence: 'A broad ______ of society took part in the consultation.', answer: 'cross-section', explanation: '“A cross-section of society” is a fixed expression meaning a representative mix of people.' },
  { id: 17, sentence: 'Municipal leaders must ______ a coherent housing strategy.', answer: 'formulate', explanation: '“Formulate” means to develop or express a plan, strategy, or idea systematically.' },
  { id: 18, sentence: 'Farmers ______ most of their income from seasonal exports.', answer: 'derive', explanation: 'The pattern is “derive something from something”. Here, farmers derive income from exports.' },
  { id: 19, sentence: 'The findings are strongly ______ of a long-term demographic shift.', answer: 'indicative', explanation: 'The adjective “indicative” is commonly used with “of” to mean showing or suggesting something.' },
  { id: 20, sentence: 'The council issued restrictions ______ to older diesel vehicles.', answer: 'specific', explanation: '“Specific to” means relating particularly to one thing or group.' }
];
let practiceQueue = [];
let lastPracticeId = null;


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
    if (ch === '(') {
      depth += 1;
      cur += ch;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
      cur += ch;
    } else if ((ch === ',' || ch === ';') && depth === 0) {
      const trimmed = cur.trim();
      if (trimmed) parts.push(trimmed);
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
  return str
    .split(/(?:^|\s+)\d+\.\s+/)
    .map(s => s.trim())
    .filter(Boolean);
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
        if (clean.endsWith('।') && clean.length < 28) {
          clean = clean.slice(0, -1).trim();
        }
        if (!clean) continue;
        const key = clean.toLowerCase();
        if (byKey.has(key)) {
          const existing = byKey.get(key);
          for (const t of tags) {
            if (!existing.tags.some(x => x[0] === t[0])) existing.tags.push(t);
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

function cleanSpokenWord(w) {
  return String(w || '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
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

window.addEventListener('storage', e => {
  if (e.key === 'bd-theme') applyTheme(e.newValue === 'dark' ? 'dark' : 'light');
  if (e.key === 'bd-saved') {
    const next = readJSON(localStorage, 'bd-saved', []);
    S.saved = Array.isArray(next) ? next.filter(x => x && typeof x.word === 'string') : [];
    updateSavedCount();
    if (S.view === 'saved') renderSavedWords({ push: false, animate: false });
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

async function shard(l) {
  if (S.cache.has(l)) return S.cache.get(l);
  const r = await fetch(`data/${l}.json`);
  if (!r.ok) throw new Error(`Failed to load data/${l}.json (${r.status})`);
  const d = await r.json();
  S.cache.set(l, d);
  return d;
}

async function api(w) {
  const clean = cleanSpokenWord(w);
  if (!clean) return [];
  const key = 'api:' + clean.toLowerCase();
  const cached = readJSON(sessionStorage, key, null);
  if (Array.isArray(cached)) return cached;
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 4500);
  try {
    const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`, { signal: c.signal });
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
  const o = { pron: [], audio: '', audioUrls: [], defs: [], syn: [], ant: [], ex: [] };
  if (!Array.isArray(rows)) return o;
  const rawAudios = [];
  for (const a of rows) {
    for (const p of a.phonetics || []) {
      if (p.text && !o.pron.includes(p.text)) o.pron.push(p.text);
      if (p.audio) rawAudios.push(p.audio);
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
  o.audioUrls = rankAudioUrls(rawAudios);
  o.audio = o.audioUrls[0] || '';
  for (const k of ['syn', 'ant', 'ex']) o[k] = dedupeCI(o[k]).slice(0, 12);
  return o;
}

let activeAudioBtn = null;
let activeAudioTimer = null;
let activeAudioEl = null;
let activeSpeakDelay = null;
let audioPlayToken = 0;

function clearSpeakingUI() {
  clearTimeout(activeAudioTimer);
  activeAudioTimer = null;
  clearTimeout(activeSpeakDelay);
  activeSpeakDelay = null;
  if (activeAudioBtn) {
    activeAudioBtn.classList.remove('is-speaking');
    activeAudioBtn = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.onended = null;
      activeAudioEl.onerror = null;
      activeAudioEl.oncanplay = null;
      activeAudioEl.pause();
      activeAudioEl.removeAttribute('src');
    } catch {}
    activeAudioEl = null;
  }
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch {}
  }
}

function speakText(word, token) {
  if (token !== audioPlayToken) return;
  if (!word || !('speechSynthesis' in window)) {
    if (token === audioPlayToken) clearSpeakingUI();
    return;
  }
  const run = () => {
    if (token !== audioPlayToken) return;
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
      const done = () => { if (token === audioPlayToken) clearSpeakingUI(); };
      u.onend = done;
      u.onerror = done;
      synth.speak(u);
    } catch {
      if (token === audioPlayToken) clearSpeakingUI();
    }
  };
  const synth = window.speechSynthesis;
  if (synth.speaking || synth.pending) {
    try { synth.cancel(); } catch {}
    activeSpeakDelay = setTimeout(run, 75);
  } else {
    run();
  }
}

function playAudioSequence(urls, word, token) {
  if (token !== audioPlayToken) return;
  if (!urls.length) {
    speakText(word, token);
    return;
  }
  const [url, ...rest] = urls;
  const audio = new Audio();
  audio.preload = 'auto';
  audio.volume = 1;
  audio.playbackRate = 1;
  activeAudioEl = audio;
  let settled = false;
  const failToNext = () => {
    if (settled || token !== audioPlayToken) return;
    settled = true;
    clearTimeout(loadGuard);
    if (activeAudioEl === audio) activeAudioEl = null;
    playAudioSequence(rest, word, token);
  };
  const loadGuard = setTimeout(failToNext, 2600);
  audio.oncanplay = () => { clearTimeout(loadGuard); };
  audio.onended = () => {
    if (settled || token !== audioPlayToken) return;
    settled = true;
    clearTimeout(loadGuard);
    clearSpeakingUI();
  };
  audio.onerror = failToNext;
  audio.src = url;
  const p = audio.play();
  if (p && typeof p.catch === 'function') {
    p.catch(failToNext);
  }
}

async function pronounceWord(word, audioUrl, btn) {
  const clean = cleanSpokenWord(word);
  if (!clean) return;
  const token = ++audioPlayToken;
  clearSpeakingUI();
  if (btn) {
    activeAudioBtn = btn;
    btn.classList.add('is-speaking');
    activeAudioTimer = setTimeout(() => {
      if (token === audioPlayToken) clearSpeakingUI();
    }, 6500);
  }

  let urls = [];
  if (audioUrl) urls.push(audioUrl);
  const cached = readJSON(sessionStorage, 'api:' + clean.toLowerCase(), null);
  if (Array.isArray(cached)) {
    urls = rankAudioUrls([...urls, ...apiInfo(cached).audioUrls]);
  }

  // Lazy-fetch real human pronunciation MP3 if missing (e.g. from Favorites or early click)
  if (!urls.length && !Array.isArray(cached)) {
    const rows = await Promise.race([
      api(clean),
      new Promise(resolve => setTimeout(() => resolve([]), 2200))
    ]);
    if (token !== audioPlayToken) return;
    urls = apiInfo(rows).audioUrls;
  }

  playAudioSequence(urls, clean, token);
}

/* -------- Rendering helpers -------- */
function clickable(s) {
  return `<a class="term" href="?q=${encodeURIComponent(s)}" data-q="${esc(s)}">${esc(s)}</a>`;
}
function plain(s) { return esc(s); }
function values(a) { return a?.length ? a.map(clickable).join('<span class="sep" aria-hidden="true">; </span>') : ''; }
function banglaValues(a) {
  const items = parseBanglaTerms(a);
  if (!items.length) return '';
  return `<span class="bn-list">${items.map((item, idx) => {
    const posBadges = item.tags
      .map(([shortTag, fullTag]) => `<span class="bn-pos" data-pos="${esc(shortTag)}" title="${esc(fullTag)}" aria-hidden="true"></span>`)
      .join('');
    const sep = idx < items.length - 1 ? '<span class="bn-comma" aria-hidden="true"></span> ' : '';
    return `<span class="bn-item"><a class="term bn-term" href="?q=${encodeURIComponent(item.text)}" data-q="${esc(item.text)}">${esc(item.text)}</a>${posBadges}</span>${sep}`;
  }).join('')}</span>`;
}
function prose(a) { return a?.length ? a.map(plain).join('<span class="sep" aria-hidden="true">; </span>') : ''; }
function pronHTML(a) { return a?.length ? a.map(p => `<span class="pron-text">${esc(p)}</span>`).join('<span class="sep" aria-hidden="true"> · </span>') : ''; }
function posHTML(a) {
  const tags = formatPOS(a);
  return tags.length ? `<span class="pos-list">${tags.map(t => `<span class="pos-tag">${esc(t)}</span>`).join('')}</span>` : '';
}
function row(k, v, field = '') {
  return v ? `<div class="row"${field ? ` data-field="${field}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>` : '';
}
function isSavedWord(w) { return S.saved.some(x => x.word.toLowerCase() === String(w).toLowerCase()); }

function updateSavedCount(bump = false) {
  const badge = $('#savedCount');
  if (!badge) return;
  const n = S.saved.length;
  badge.textContent = n ? String(n) : '';
  badge.hidden = !n;
  if (bump && n) {
    badge.classList.remove('is-bumped');
    requestAnimationFrame(() => {
      badge.classList.add('is-bumped');
      setTimeout(() => badge.classList.remove('is-bumped'), 380);
    });
  }
}

function buildEntryInner(e, a) {
  const prons = a.pron?.length ? a.pron : extractLocalIPA(e.pronunciation);
  const defs = (a.defs || []).map(x => `${x[0] ? `<b>${esc(x[0])}</b> ` : ''}${plain(x[1])}`).join('<br>');
  const engSyn = dedupeCI([...(e.english_synonyms || []), ...(a.syn || [])]);
  const engAnt = dedupeCI([...(e.english_antonyms || []), ...(a.ant || [])]);
  const examples = dedupeCI([...(e.examples || []), ...(a.ex || [])]);
  const saved = isSavedWord(e.word);
  return `<div class="title"><h1><a class="term headline" href="?q=${encodeURIComponent(e.word)}" data-q="${esc(e.word)}">${esc(e.word)}</a></h1><button class="star ${saved ? 'on' : ''}" type="button" data-save="${esc(e.word)}" title="${saved ? 'Remove from favorites' : 'Add to favorites'}" aria-label="${saved ? 'Remove ' + esc(e.word) + ' from favorites' : 'Add ' + esc(e.word) + ' to favorites'}" aria-pressed="${saved ? 'true' : 'false'}">${saved ? '★' : '☆'}</button><button class="audio" type="button" data-word="${esc(e.word)}" data-audio="${esc(a.audio || '')}" title="Pronounce word" aria-label="Pronounce ${esc(e.word)}">${AUDIO_ICON}</button></div><dl>${row('Pronunciation', pronHTML(prons), 'pron')}${row('Part of speech', posHTML(e.part_of_speech), 'pos')}${row('বাংলা অর্থ', banglaValues(e.bangla_meaning), 'bn')}${row('English meaning', prose(e.english_meaning), 'em')}${row('Definitions', defs, 'defs')}${row('বাংলা সমার্থক', banglaValues(e.bangla_synonyms), 'bn-syn')}${row('English synonyms', values(engSyn), 'en-syn')}${row('বাংলা বিপরীতার্থক', banglaValues(e.bangla_antonyms), 'bn-ant')}${row('English antonyms', values(engAnt), 'en-ant')}${row('Examples', prose(examples), 'ex')}</dl>`;
}

function view(e, a, idx) {
  return `<article class="entry" data-entry-idx="${idx ?? 0}" data-entry-word="${esc(e.word)}">${buildEntryInner(e, a)}</article>`;
}

function patchEntryRow(dl, field, label, html, afterFields = []) {
  if (!dl || !html) return;
  let existing = dl.querySelector(`[data-field="${field}"]`);
  if (existing) {
    const dd = existing.querySelector('dd');
    if (dd && dd.innerHTML !== html) dd.innerHTML = html;
    return;
  }
  const tpl = document.createElement('template');
  tpl.innerHTML = row(label, html, field);
  const node = tpl.content.firstElementChild;
  let anchor = null;
  for (const f of afterFields) {
    const candidate = dl.querySelector(`[data-field="${f}"]`);
    if (candidate) { anchor = candidate; break; }
  }
  if (anchor && anchor.nextSibling) dl.insertBefore(node, anchor.nextSibling);
  else if (anchor) dl.appendChild(node);
  else dl.appendChild(node);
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

// Smoothly patch only enriched fields without rebuilding Bangla meanings or breaking active text selection
function enrichEntryEl(el, e, reqId) {
  const clean = cleanSpokenWord(e.word);
  if (!clean) return;
  const cached = readJSON(sessionStorage, 'api:' + clean.toLowerCase(), null);
  if (Array.isArray(cached)) return;
  api(clean).then(rows => {
    if (reqId !== S.reqId || !el.isConnected) return;
    const info = apiInfo(rows);
    if (!info.pron.length && !info.audio && !info.defs.length && !info.syn.length && !info.ant.length && !info.ex.length) return;
    const audioBtn = el.querySelector('.audio[data-word]');
    if (audioBtn && info.audio) audioBtn.dataset.audio = info.audio;
    const dl = el.querySelector('dl');
    if (!dl) return;
    if (info.pron.length) {
      const existingPron = dl.querySelector('[data-field="pron"]');
      if (existingPron) existingPron.querySelector('dd').innerHTML = pronHTML(info.pron);
      else dl.insertAdjacentHTML('afterbegin', row('Pronunciation', pronHTML(info.pron), 'pron'));
    }
    if (info.defs.length) {
      const defs = info.defs.map(x => `${x[0] ? `<b>${esc(x[0])}</b> ` : ''}${plain(x[1])}`).join('<br>');
      patchEntryRow(dl, 'defs', 'Definitions', defs, ['em', 'bn', 'pos', 'pron']);
    }
    if (info.syn.length) {
      const engSyn = dedupeCI([...(e.english_synonyms || []), ...info.syn]);
      patchEntryRow(dl, 'en-syn', 'English synonyms', values(engSyn), ['bn-syn', 'defs', 'em', 'bn']);
    }
    if (info.ant.length) {
      const engAnt = dedupeCI([...(e.english_antonyms || []), ...info.ant]);
      patchEntryRow(dl, 'en-ant', 'English antonyms', values(engAnt), ['bn-ant', 'en-syn', 'bn-syn', 'defs']);
    }
    if (info.ex.length) {
      const examples = dedupeCI([...(e.examples || []), ...info.ex]);
      patchEntryRow(dl, 'ex', 'Examples', prose(examples), ['en-ant', 'bn-ant', 'en-syn', 'defs']);
    }
  });
}

function render() {
  const reqId = S.reqId;
  const from = (S.page - 1) * S.size;
  const part = S.items.slice(from, from + S.size);
  const resultsEl = $('#results');
  resultsEl.innerHTML = part.map((e, i) => {
    const cached = readJSON(sessionStorage, 'api:' + cleanSpokenWord(e.word).toLowerCase(), null);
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
  const bnTerms = parseBanglaTerms(e.bangla_meaning).map(x => x.text);
  const bn = bnTerms.length ? bnTerms.join(', ') : (e.bangla_meaning || []).join(', ');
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
<title>Favorites — Bangla Dictionary</title>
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
    <h1>Favorites — Bangla Dictionary</h1>
    <span>${total} favorite${total === 1 ? '' : 's'} · ${esc(today)}</span>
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
    a.download = `favorites-${new Date().toISOString().slice(0, 10)}.csv`;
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
    container.innerHTML = '<p class="loading">No favorites match that filter.</p>';
    return;
  }
  container.innerHTML = list.map((e, idx) => `<div class="saved-item"><span class="saved-num">${idx + 1}</span><button class="saved-word" type="button" data-q="${esc(e.word)}">${esc(e.word)}</button><button class="audio" type="button" data-word="${esc(e.word)}" title="Pronounce ${esc(e.word)}" aria-label="Pronounce ${esc(e.word)}">${AUDIO_ICON}</button><button class="remove-saved" type="button" data-remove="${esc(e.word)}" title="Remove ${esc(e.word)} from favorites" aria-label="Remove ${esc(e.word)} from favorites">×</button></div>`).join('');
}

function renderSavedWords(opts = {}) {
  S.reqId += 1;
  S.view = 'saved';
  setSavedActive(true);
  document.title = 'Favorites · Bangla Dictionary';
  if (opts.push !== false && location.search !== '?view=saved' && location.search !== '?view=favorites') {
    history.pushState({ view: 'saved' }, '', '?view=saved');
  }
  $('#homeActions').hidden = true;
  $('#practicePanel').hidden = true;
  $('#featured').hidden = true;
  $('#pagination').innerHTML = '';
  const list = S.saved;
  $('#status').textContent = list.length ? '' : 'No favorites yet';
  if (!list.length) {
    $('#results').innerHTML = '';
    return;
  }
  const filterHtml = list.length > 5
    ? `<input id="savedFilter" class="saved-filter" type="search" placeholder="Filter favorites…" value="${esc(S.savedFilter)}" aria-label="Filter favorites">`
    : '';
  const header = `<div class="saved-header"><span class="saved-meta">${list.length} favorite${list.length === 1 ? '' : 's'}</span><div class="saved-toolbar">${filterHtml}<button id="exportCsvBtn" class="export-csv-btn" type="button">${CSV_ICON}<span>Export CSV</span></button><button id="exportPdfBtn" class="export-pdf-btn" type="button">${PDF_ICON}<span>Export PDF</span></button><button id="clearSavedBtn" class="clear-saved-btn" type="button">Clear all</button></div></div>`;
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
  $('#homeActions').hidden = true;
  $('#practicePanel').hidden = true;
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


function normalizePracticeAnswer(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[.!?,;:]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function nextPracticeQuestion() {
  if (!practiceQueue.length) {
    practiceQueue = PRACTICE_QUESTIONS.filter(q => q.id !== lastPracticeId);
    for (let i = practiceQueue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [practiceQueue[i], practiceQueue[j]] = [practiceQueue[j], practiceQueue[i]];
    }
  }
  const q = practiceQueue.pop();
  lastPracticeId = q.id;
  return q;
}

function openPractice() {
  S.reqId += 1;
  S.view = 'normal';
  S.featured = null;
  S.items = [];
  setSavedActive(false);
  $('#homeActions').hidden = false;
  $('#practicePanel').hidden = false;
  $('#featured').hidden = true;
  $('#results').innerHTML = '';
  $('#pagination').innerHTML = '';
  $('#status').textContent = '';

  const q = nextPracticeQuestion();
  $('#practiceSentence').textContent = q.sentence;
  $('#practiceInput').value = '';
  $('#practiceInput').disabled = false;
  $('#practiceCheckBtn').hidden = false;
  $('#practiceFeedback').hidden = true;
  $('#practiceFeedback').className = 'practice-feedback';
  $('#practiceFeedback').innerHTML = '';
  $('#practiceNextBtn').hidden = true;
  $('#practiceForm').dataset.answer = q.answer;
  $('#practiceForm').dataset.explanation = q.explanation;
  $('#practiceInput').focus({ preventScroll: true });
}

function checkPracticeAnswer(event) {
  event.preventDefault();
  const input = $('#practiceInput');
  const value = normalizePracticeAnswer(input.value);
  if (!value) {
    input.focus();
    return;
  }

  const answer = $('#practiceForm').dataset.answer;
  const explanation = $('#practiceForm').dataset.explanation;
  const correct = value === normalizePracticeAnswer(answer);
  const feedback = $('#practiceFeedback');
  feedback.className = `practice-feedback ${correct ? 'is-correct' : 'is-incorrect'}`;
  feedback.innerHTML = `
    <p class="practice-result"><strong>${correct ? 'Correct!' : 'Not quite.'}</strong></p>
    <p class="practice-answer"><strong>Answer:</strong> ${esc(answer)}</p>
    <p class="practice-explanation">${esc(explanation)}</p>
  `;
  feedback.hidden = false;
  input.disabled = true;
  $('#practiceCheckBtn').hidden = true;
  $('#practiceNextBtn').hidden = false;
}

async function random(opts = {}) {
  const reqId = ++S.reqId;
  S.view = 'normal';
  setSavedActive(false);
  $('#status').textContent = '';
  $('#homeActions').hidden = false;
  $('#practicePanel').hidden = true;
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
  const cached = readJSON(sessionStorage, 'api:' + cleanSpokenWord(e.word).toLowerCase(), null);
  $('#featured').hidden = false;
  $('#featured').innerHTML = `<div class="feature-head"><p class="feature-kicker">Random word</p><button id="anotherWordBtn" class="refresh-btn" type="button">${REFRESH_ICON}<span>Another word</span></button></div>${view(e, apiInfo(cached || []), 0)}`;
  const refresh = $('#anotherWordBtn');
  if (refresh) refresh.onclick = () => {
    refresh.classList.remove('is-refreshing');
    requestAnimationFrame(() => refresh.classList.add('is-refreshing'));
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
        requestAnimationFrame(() => {
          b.classList.add('just-saved');
          setTimeout(() => b.classList.remove('just-saved'), 440);
        });
      }
      b.textContent = isNowSaved ? '★' : '☆';
      b.title = isNowSaved ? 'Remove from favorites' : 'Add to favorites';
      b.setAttribute('aria-label', isNowSaved ? `Remove ${w} from favorites` : `Add ${w} to favorites`);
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
  if (q) {
    // Allow drag-selecting / copying a single word without accidentally navigating
    const sel = window.getSelection ? window.getSelection().toString() : '';
    if (sel && sel.trim().length > 0) {
      e.preventDefault();
      return;
    }
    if (q.tagName === 'A' && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;
    e.preventDefault();
    search(q.dataset.q);
  }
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
  }, 90);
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

$('#randomWordBtn').onclick = () => random();
$('#practiceBtn').onclick = openPractice;
$('#practiceForm').addEventListener('submit', checkPracticeAnswer);
$('#practiceNextBtn').onclick = openPractice;

window.addEventListener('popstate', () => {
  const p = new URLSearchParams(location.search);
  const qParam = p.get('q');
  if (qParam) search(qParam, { push: false });
  else if (p.get('view') === 'saved' || p.get('view') === 'favorites') renderSavedWords({ push: false });
  else {
    S.reqId += 1;
    S.view = 'normal';
    S.featured = null;
    S.items = [];
    setSavedActive(false);
    $('#searchInput').value = '';
    $('#homeActions').hidden = false;
    $('#practicePanel').hidden = true;
    $('#featured').hidden = true;
    $('#results').innerHTML = '';
    $('#pagination').innerHTML = '';
    $('#status').textContent = '';
    document.title = 'Bangla Dictionary';
  }
});

initTheme();
initHeaderScroll();
initBookLogo();
updateSavedCount();

const params = new URLSearchParams(location.search);
const initQ = params.get('q');
if (initQ) search(initQ, { push: false });
else if (params.get('view') === 'saved' || params.get('view') === 'favorites') renderSavedWords({ push: false });
else { $('#homeActions').hidden = false; $('#featured').hidden = true; }
