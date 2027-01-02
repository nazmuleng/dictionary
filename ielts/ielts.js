const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const AUDIO_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
const STAR_SVG = '<svg class="star-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><polygon points="12 2.5 14.95 8.48 21.55 9.44 16.77 14.09 17.9 20.66 12 17.56 6.1 20.66 7.23 14.09 2.45 9.44 9.05 8.48 12 2.5"></polygon></svg>';

const STORAGE_AWL_STATUS = 'ielts-awl-status-v1';
const STORAGE_LEX_STATUS = 'ielts-5k-status-v1';
const STORAGE_QUIZ = 'ielts-quiz-draft-v1';
const STORAGE_PLAN = 'ielts-plan-checks-v1';
const STORAGE_SAVED = 'bd-saved';

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

let ieltsData = null;
let lexData = null;
let lexLoading = null;
let awlStatus = readJSON(STORAGE_AWL_STATUS, {});
let lexStatus = readJSON(STORAGE_LEX_STATUS, {});
let saved = readJSON(STORAGE_SAVED, []);
let quizDraft = readJSON(STORAGE_QUIZ, {});
let planChecks = readJSON(STORAGE_PLAN, {});
let activeTab = 'awl';
let activePlan = 'sprint7';
let lexPage = 1;
const LEX_PAGE_SIZE = 30;
let lexFiltered = [];

let fcDeckList = [];
let fcIndex = 0;
let fcCurrentItem = null;

/* Local Bangla dictionary shard cache */
const dictCache = new Map();
const bnResolved = new Map();

/* -------- Theme & Header (shared site contract) -------- */
function setThemeColorMeta(theme) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#112428' : '#e4f4f2');
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  setThemeColorMeta(theme);
  const btn = $('#themeBtn');
  if (btn) {
    const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
  }
}

function initTheme() {
  let savedTheme = 'light';
  try { savedTheme = localStorage.getItem('bd-theme') === 'dark' ? 'dark' : 'light'; } catch {}
  applyTheme(savedTheme);
  const btn = $('#themeBtn');
  if (!btn) return;
  btn.onclick = () => {
    const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = cur === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('bd-theme', next); } catch {}
    btn.classList.remove('is-rippling');
    requestAnimationFrame(() => {
      btn.classList.add('is-rippling');
      setTimeout(() => btn.classList.remove('is-rippling'), 560);
    });
  };
}

function initHeaderScroll() {
  const h = document.querySelector('header');
  if (!h) return;
  const sync = () => h.classList.toggle('is-scrolled', window.scrollY > 8);
  sync();
  window.addEventListener('scroll', sync, { passive: true });
}

function initBookLogo() {
  const brand = document.querySelector('.brand');
  const logo = brand && brand.querySelector('.book-logo');
  if (!brand || !logo) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduce) return;
  const DURATION = 1220;
  let running = false, hovered = false, timer = null;
  function flipOnce() {
    if (running) return;
    running = true;
    logo.classList.remove('is-flipping');
    void logo.offsetWidth;
    logo.classList.add('is-flipping');
    clearTimeout(timer);
    timer = setTimeout(() => {
      logo.classList.remove('is-flipping');
      running = false;
    }, DURATION);
  }
  setTimeout(flipOnce, 220);
  if (canHover) {
    brand.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' || hovered) return;
      hovered = true;
      flipOnce();
    });
    brand.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse') return;
      hovered = false;
    });
  }
}

/* -------- Bangla Lookup Engine -------- */
const UK_US_MAP = {
  analyse: 'analyze',
  contextualise: 'contextualize',
  emphasise: 'emphasize',
  labour: 'labor',
  organisation: 'organization',
  organise: 'organize',
  recognise: 'recognize',
  summarise: 'summarize',
  categorise: 'categorize',
  maximise: 'maximize',
  minimise: 'minimize',
  criticise: 'criticize',
  modernise: 'modernize',
  utilise: 'utilize',
  realise: 'realize',
  prioritise: 'prioritize',
  behaviour: 'behavior',
  colour: 'color',
  favour: 'favor',
  neighbour: 'neighbor',
  programme: 'program',
  centre: 'center',
  defence: 'defense',
  licence: 'license'
};

async function loadShard(ch) {
  const key = /^[a-z]$/.test(ch) ? ch : 'other';
  if (!dictCache.has(key)) {
    dictCache.set(key, fetch(`../data/${key}.json`)
      .then(r => r.ok ? r.json() : [])
      .then(arr => {
        const m = new Map();
        for (const e of arr) {
          if (e && e.word) m.set(e.word.toLowerCase(), e);
        }
        return m;
      })
      .catch(() => new Map()));
  }
  return dictCache.get(key);
}

async function findDictEntry(word) {
  const w = String(word || '').trim().toLowerCase();
  if (!w) return null;
  if (bnResolved.has(w)) return bnResolved.get(w);
  const candidates = [w];
  if (UK_US_MAP[w]) candidates.push(UK_US_MAP[w]);
  if (w.endsWith('ise')) candidates.push(w.slice(0, -3) + 'ize');
  if (w.endsWith('isation')) candidates.push(w.slice(0, -7) + 'ization');
  if (w.endsWith('our')) candidates.push(w.slice(0, -3) + 'or');
  if (w.endsWith('re')) candidates.push(w.slice(0, -2) + 'er');
  // Reverse US -> UK too
  for (const [uk, us] of Object.entries(UK_US_MAP)) {
    if (w === us) candidates.push(uk);
  }
  let found = null;
  for (const c of [...new Set(candidates)]) {
    const shard = await loadShard(c[0]);
    if (shard.has(c)) {
      found = shard.get(c);
      break;
    }
  }
  bnResolved.set(w, found);
  return found;
}

function formatBanglaShort(entry) {
  if (!entry || !entry.bangla_meaning) return '';
  const raw = String(entry.bangla_meaning).replace(/<[^>]*>/g, '').trim();
  if (!raw) return '';
  const parts = raw.split(/\s*[,;।]\s*/).filter(Boolean).slice(0, 5);
  return parts.map(p => `<span class="bn-term-static">${esc(p)}</span>`).join(', ');
}

function slimSavedEntry(word, meaning, pos = '', entryObj = null) {
  if (entryObj) {
    return {
      word: entryObj.word || word,
      part_of_speech: entryObj.part_of_speech || pos,
      pronunciation: entryObj.pronunciation || '',
      bangla_meaning: entryObj.bangla_meaning || '',
      english_definition: entryObj.english_definition || meaning,
      examples: entryObj.examples || [],
      synonyms: entryObj.synonyms || []
    };
  }
  return {
    word,
    part_of_speech: pos,
    pronunciation: '',
    bangla_meaning: '',
    english_definition: meaning,
    examples: [],
    synonyms: []
  };
}

/* -------- Audio Engine (natural MP3-first + clean TTS fallback) -------- */
const audioCache = new Map();
let currentAudio = null;
let audioToken = 0;
let activeAudioBtns = [];

function clearSpeaking() {
  activeAudioBtns.forEach(b => b.classList.remove('is-speaking'));
  activeAudioBtns = [];
}

function stopAllAudio() {
  audioToken++;
  if (currentAudio) {
    try { currentAudio.pause(); currentAudio.currentTime = 0; } catch {}
    currentAudio = null;
  }
  if ('speechSynthesis' in window) {
    try { speechSynthesis.cancel(); } catch {}
  }
  clearSpeaking();
}

function pickAudioUrl(entries) {
  const urls = [];
  for (const e of entries) {
    for (const p of (e.phonetics || [])) {
      if (p.audio && p.audio.trim()) urls.push(p.audio.trim());
    }
  }
  if (!urls.length) return '';
  return (
    urls.find(u => /-us\.mp3$/i.test(u)) ||
    urls.find(u => /-uk\.mp3$/i.test(u)) ||
    urls.find(u => /-au\.mp3$/i.test(u)) ||
    urls[0]
  );
}

async function fetchWordAudioUrl(word) {
  const key = word.toLowerCase().trim();
  if (audioCache.has(key)) return audioCache.get(key);
  try {
    const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(key)}`);
    if (!r.ok) { audioCache.set(key, ''); return ''; }
    const data = await r.json();
    const url = Array.isArray(data) ? pickAudioUrl(data) : '';
    audioCache.set(key, url);
    return url;
  } catch {
    audioCache.set(key, '');
    return '';
  }
}

function pickNaturalVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang));
  if (!voices.length) return null;
  const score = v => {
    const n = `${v.name} ${v.voiceURI}`.toLowerCase();
    let s = 0;
    if (/natural|neural|online/.test(n)) s += 100;
    if (/aria|jenny|guy|sonia|ryan|libby|samantha|ava|allison|serena|daniel|karen|moira/.test(n)) s += 60;
    if (/google us english|google uk english/.test(n)) s += 55;
    if (/enhanced|premium/.test(n)) s += 45;
    if (/en[-_]us/i.test(v.lang)) s += 20;
    else if (/en[-_]gb/i.test(v.lang)) s += 18;
    if (/espeak|mbrola|festival|flite/.test(n)) s -= 100;
    return s;
  };
  voices.sort((a, b) => score(b) - score(a));
  return voices[0];
}

function speakTTS(word, token) {
  if (token !== audioToken) return;
  if (!('speechSynthesis' in window)) { clearSpeaking(); return; }
  const u = new SpeechSynthesisUtterance(word);
  const voice = pickNaturalVoice();
  if (voice) { u.voice = voice; u.lang = voice.lang; }
  else u.lang = 'en-US';
  u.rate = 0.94;
  u.pitch = 1;
  u.onend = () => { if (token === audioToken) clearSpeaking(); };
  u.onerror = () => { if (token === audioToken) clearSpeaking(); };
  try { speechSynthesis.speak(u); } catch { clearSpeaking(); }
}

async function pronounceWord(word, btns = []) {
  const clean = String(word || '').trim();
  if (!clean) return;
  stopAllAudio();
  const token = audioToken;
  activeAudioBtns = btns.filter(Boolean);
  activeAudioBtns.forEach(b => b.classList.add('is-speaking'));
  // For single words try real human MP3 first; multi-word phrases go straight to natural TTS
  if (!/\s/.test(clean)) {
    const url = await fetchWordAudioUrl(clean);
    if (token !== audioToken) return;
    if (url) {
      const audio = new Audio(url);
      currentAudio = audio;
      audio.onended = () => { if (token === audioToken) clearSpeaking(); };
      audio.onerror = () => { if (token === audioToken) speakTTS(clean, token); };
      try {
        await audio.play();
        return;
      } catch {
        if (token !== audioToken) return;
      }
    }
  }
  speakTTS(clean, token);
}

/* -------- Favorites Sync (shared with Dictionary & GRE via bd-saved) -------- */
function isWordSaved(word) {
  const lw = String(word || '').toLowerCase();
  return saved.some(x => (x.word || '').toLowerCase() === lw);
}

function updateSavedCount() {
  const badge = $('#savedCount');
  if (badge) {
    badge.textContent = String(saved.length);
    badge.hidden = saved.length === 0;
  }
  updateStats();
}

async function toggleSaveWord(word, meaning, pos = '') {
  const lw = word.toLowerCase();
  const idx = saved.findIndex(x => (x.word || '').toLowerCase() === lw);
  if (idx >= 0) {
    saved.splice(idx, 1);
  } else {
    const entryObj = await findDictEntry(word);
    saved.unshift(slimSavedEntry(word, meaning, pos, entryObj));
  }
  writeJSON(STORAGE_SAVED, saved);
  updateSavedCount();
  syncAllSaveButtons();
}

function syncAllSaveButtons() {
  $$('[data-save-word]').forEach(btn => {
    const on = isWordSaved(btn.dataset.saveWord);
    btn.classList.toggle('saved', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.title = on ? 'In favorites — click to remove' : 'Add to favorites';
    btn.setAttribute('aria-label', on ? 'Remove from favorites' : 'Add to favorites');
  });
  updateFcSaveUI();
}

/* -------- Status / Mastery Helpers -------- */
const STATUS_ORDER = ['unseen', 'learning', 'mastered'];
const STATUS_LABEL = { unseen: 'Unseen', learning: 'Learning', mastered: 'Mastered' };

function getAwlStatus(id) {
  return awlStatus[String(id)] || 'unseen';
}

function setAwlStatus(id, st) {
  if (st === 'unseen') delete awlStatus[String(id)];
  else awlStatus[String(id)] = st;
  writeJSON(STORAGE_AWL_STATUS, awlStatus);
  updateStats();
}

function getLexStatus(id) {
  return lexStatus[String(id)] || 'unseen';
}

function setLexStatus(id, st) {
  if (st === 'unseen') delete lexStatus[String(id)];
  else lexStatus[String(id)] = st;
  writeJSON(STORAGE_LEX_STATUS, lexStatus);
}

function cycleStatus(cur) {
  const i = STATUS_ORDER.indexOf(cur);
  return STATUS_ORDER[(i + 1) % STATUS_ORDER.length];
}

function updateStats() {
  if (!ieltsData) return;
  let mastered = 0, learning = 0, favCount = 0;
  for (const e of ieltsData.entries) {
    const st = getAwlStatus(e.id);
    if (st === 'mastered') mastered++;
    else if (st === 'learning') learning++;
    if (isWordSaved(e.headword)) favCount++;
  }
  if (lexData) {
    const awlSet = new Set(ieltsData.entries.map(e => e.headword.toLowerCase()));
    for (const it of lexData.items) {
      if (!awlSet.has(it[1].toLowerCase()) && isWordSaved(it[1])) favCount++;
    }
  }
  $('#statMastered').textContent = String(mastered);
  $('#statLearning').textContent = String(learning);
  $('#statFav').textContent = String(favCount);
  const pct = Math.round((mastered / ieltsData.entries.length) * 100);
  $('#ieltsProgressBar').style.width = `${pct}%`;
}

/* -------- Tab Switching -------- */
function switchTab(tab) {
  activeTab = tab;
  stopAllAudio();
  $$('.tab-btn').forEach(b => {
    const on = b.dataset.tab === tab;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  $$('.tab-panel').forEach(p => {
    const on = p.id === `tab-${tab}`;
    p.classList.toggle('active', on);
    p.hidden = !on;
  });
  if (tab === 'lexicon') {
    ensureLexicon().then(() => renderLexicon());
  } else if (tab === 'cards') {
    const deck = $('#fcDeck').value;
    if (deck.startsWith('lex-') || deck === 'favorites') {
      ensureLexicon().then(() => buildDeck());
    } else {
      buildDeck();
    }
  }
}

/* -------- Tab 1: AWL Sublist 1 -------- */
function populateAwlThemes() {
  const themes = [...new Set(ieltsData.entries.map(e => e.theme))].sort();
  const sel = $('#awlTheme');
  themes.forEach(t => {
    const o = document.createElement('option');
    o.value = t;
    o.textContent = t;
    sel.appendChild(o);
  });
}

function renderAwl() {
  const q = $('#awlSearch').value.trim().toLowerCase();
  const theme = $('#awlTheme').value;
  const stFilter = $('#awlStatus').value;

  const list = ieltsData.entries.filter(e => {
    const st = getAwlStatus(e.id);
    if (theme !== 'all' && e.theme !== theme) return false;
    if (stFilter === 'saved' && !isWordSaved(e.headword)) return false;
    else if (stFilter !== 'all' && stFilter !== 'saved' && st !== stFilter) return false;
    if (q) {
      const hay = `${e.headword} ${e.meaning} ${e.theme} ${e.source_forms || ''} ${e.collocations_str || ''} ${e.example || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  $('#awlCount').textContent = `Showing ${list.length} of ${ieltsData.entries.length} AWL Sublist 1 word families`;
  const grid = $('#awlGrid');
  if (!list.length) {
    grid.innerHTML = '<div class="empty-state">No AWL word families match your current filters.</div>';
    return;
  }

  grid.innerHTML = list.map(e => {
    const st = getAwlStatus(e.id);
    const on = isWordSaved(e.headword);
    const formsHtml = Object.entries(e.forms_by_pos || {})
      .filter(([, v]) => v)
      .map(([k, v]) => `<span><b>${esc(k)}:</b> ${esc(v)}</span>`)
      .join('');
    return `
      <article class="awl-card status-${st}" data-awl-id="${e.id}">
        <div class="awl-card-head">
          <div class="awl-title-group">
            <span class="awl-num">#${e.id}</span>
            <span class="awl-word">${esc(e.headword)}</span>
            <div class="awl-badges">
              <span class="pill">${esc(e.core_pos)}</span>
              <span class="pill">${esc(e.theme)}</span>
            </div>
          </div>
          <div class="card-inline-tools">
            <button class="mini-btn" type="button" data-speak="${esc(e.headword)}" title="Pronounce" aria-label="Pronounce ${esc(e.headword)}">${AUDIO_SVG}</button>
            <button class="mini-btn ${on ? 'saved' : ''}" type="button" data-save-word="${esc(e.headword)}" data-save-meaning="${esc(e.meaning)}" data-save-pos="${esc(e.core_pos)}" aria-pressed="${on ? 'true' : 'false'}" title="${on ? 'In favorites — click to remove' : 'Add to favorites'}" aria-label="${on ? 'Remove from favorites' : 'Add to favorites'}">${STAR_SVG}</button>
          </div>
        </div>
        <p class="awl-bn" data-bn-word="${esc(e.headword)}" hidden></p>
        <p class="awl-meaning">${esc(e.meaning)}</p>
        ${formsHtml ? `<div class="awl-forms">${formsHtml}</div>` : ''}
        ${e.collocations_str ? `<p class="awl-colloc"><strong>Collocations:</strong> ${esc(e.collocations_str)}</p>` : ''}
        ${e.example ? `<p class="awl-example">${esc(e.example)}</p>` : ''}
        ${e.exam_tip ? `<p class="awl-tip"><strong>Tip:</strong> ${esc(e.exam_tip)}</p>` : ''}
        <div class="awl-foot">
          <button class="status-toggle is-${st}" type="button" data-cycle-awl="${e.id}">${STATUS_LABEL[st]}</button>
          <a class="entry-link" href="../?q=${encodeURIComponent(e.headword)}">Full entry →</a>
        </div>
      </article>
    `;
  }).join('');

  hydrateBanglaElements(grid);
}

async function hydrateBanglaElements(root) {
  const els = Array.from(root.querySelectorAll('[data-bn-word]'));
  for (const el of els) {
    const w = el.dataset.bnWord;
    if (!w) continue;
    const entry = await findDictEntry(w);
    if (!el.isConnected) return;
    const bn = formatBanglaShort(entry);
    if (bn) {
      el.innerHTML = bn;
      el.hidden = false;
    } else {
      el.hidden = true;
    }
  }
}

/* -------- Tab 2: 5,000 IELTS Words (lazy-loaded) -------- */
async function ensureLexicon() {
  if (lexData) return lexData;
  if (!lexLoading) {
    $('#lexCount').textContent = 'Loading 5,000 IELTS words…';
    lexLoading = fetch('ielts-5000.json?v=15')
      .then(r => {
        if (!r.ok) throw new Error('Could not load ielts-5000.json');
        return r.json();
      })
      .then(d => {
        lexData = d;
        populateLexFilters();
        updateStats();
        return d;
      })
      .catch(err => {
        showError('Could not load the 5,000 IELTS word list. Serve this site over HTTP or GitHub Pages rather than opening the file directly.');
        $('#lexCount').textContent = '';
        lexLoading = null;
        return null;
      });
  }
  return lexLoading;
}

function populateLexFilters() {
  const lvSel = $('#lexLevel');
  if (lvSel.options.length > 1) return;
  lexData.levels.forEach((lv, i) => {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = `${lv.code} (${lv.cefr})`;
    lvSel.appendChild(o);
  });
  refreshLexTopics();
}

function refreshLexTopics() {
  const lvVal = $('#lexLevel').value;
  const tpSel = $('#lexTopic');
  const prev = tpSel.value;
  tpSel.innerHTML = '<option value="all">All topics</option>';
  lexData.topics.forEach((tp, idx) => {
    if (lvVal !== 'all' && String(tp.level) !== lvVal) return;
    const o = document.createElement('option');
    o.value = String(idx);
    o.textContent = tp.name;
    tpSel.appendChild(o);
  });
  if ([...tpSel.options].some(o => o.value === prev)) tpSel.value = prev;
  else tpSel.value = 'all';
}

function renderLexicon(resetPage = false) {
  if (!lexData) return;
  if (resetPage) lexPage = 1;
  const q = $('#lexSearch').value.trim().toLowerCase();
  const lvVal = $('#lexLevel').value;
  const tpVal = $('#lexTopic').value;
  const stFilter = $('#lexStatus').value;

  lexFiltered = lexData.items.filter(it => {
    const [id, word, meaning, lvIdx, tpIdx] = it;
    if (lvVal !== 'all' && String(lvIdx) !== lvVal) return false;
    if (tpVal !== 'all' && String(tpIdx) !== tpVal) return false;
    const st = getLexStatus(id);
    if (stFilter === 'saved' && !isWordSaved(word)) return false;
    else if (stFilter !== 'all' && stFilter !== 'saved' && st !== stFilter) return false;
    if (q) {
      if (!word.toLowerCase().includes(q) && !meaning.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(lexFiltered.length / LEX_PAGE_SIZE));
  if (lexPage > totalPages) lexPage = totalPages;
  const start = (lexPage - 1) * LEX_PAGE_SIZE;
  const slice = lexFiltered.slice(start, start + LEX_PAGE_SIZE);

  $('#lexCount').textContent = `Showing ${slice.length ? start + 1 : 0}–${start + slice.length} of ${lexFiltered.length.toLocaleString()} IELTS words`;
  const grid = $('#lexGrid');

  if (!slice.length) {
    grid.innerHTML = '<div class="empty-state">No words match your current filters.</div>';
    $('#lexPager').hidden = true;
    return;
  }

  grid.innerHTML = slice.map(it => {
    const [id, word, meaning, lvIdx, tpIdx] = it;
    const lv = lexData.levels[lvIdx];
    const tp = lexData.topics[tpIdx];
    const st = getLexStatus(id);
    const on = isWordSaved(word);
    return `
      <article class="lex-card status-${st}" data-lex-id="${id}">
        <div class="awl-card-head">
          <div class="awl-title-group">
            <span class="lex-word">${esc(word)}</span>
            <div class="awl-badges">
              <span class="pill pill-level">${esc(lv ? lv.cefr : '')}</span>
              <span class="pill">${esc(tp ? tp.name : '')}</span>
            </div>
          </div>
          <div class="card-inline-tools">
            <button class="mini-btn" type="button" data-speak="${esc(word)}" title="Pronounce" aria-label="Pronounce ${esc(word)}">${AUDIO_SVG}</button>
            <button class="mini-btn ${on ? 'saved' : ''}" type="button" data-save-word="${esc(word)}" data-save-meaning="${esc(meaning)}" data-save-pos="IELTS ${esc(lv ? lv.cefr : '')}" aria-pressed="${on ? 'true' : 'false'}" title="${on ? 'In favorites — click to remove' : 'Add to favorites'}" aria-label="${on ? 'Remove from favorites' : 'Add to favorites'}">${STAR_SVG}</button>
          </div>
        </div>
        <p class="lex-bn" data-bn-word="${esc(word)}" hidden></p>
        <p class="lex-meaning">${esc(meaning)}</p>
        <div class="awl-foot">
          <button class="status-toggle is-${st}" type="button" data-cycle-lex="${id}">${STATUS_LABEL[st]}</button>
          <a class="entry-link" href="../?q=${encodeURIComponent(word)}">Full entry →</a>
        </div>
      </article>
    `;
  }).join('');

  $('#lexPager').hidden = totalPages <= 1;
  $('#lexPageInfo').textContent = `Page ${lexPage} of ${totalPages}`;
  $('#lexPrevBtn').disabled = lexPage <= 1;
  $('#lexNextBtn').disabled = lexPage >= totalPages;

  hydrateBanglaElements(grid);
}

/* -------- Tab 3: Flashcards (same rock-solid 3D engine as GRE) -------- */
const DICE_PIPS = {
  1: [[12, 12]],
  2: [[8, 8], [16, 16]],
  3: [[8, 8], [12, 12], [16, 16]],
  4: [[8, 8], [16, 8], [8, 16], [16, 16]],
  5: [[8, 8], [16, 8], [12, 12], [8, 16], [16, 16]],
  6: [[8, 7.5], [16, 7.5], [8, 12], [16, 12], [8, 16.5], [16, 16.5]]
};
let curDiceFace = 5;
let diceT1 = null, diceT2 = null;

function setIeltsDiceFace(n) {
  const g = $('#ieltsDicePips');
  if (!g || !DICE_PIPS[n]) return;
  curDiceFace = n;
  g.innerHTML = DICE_PIPS[n].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="1.7"></circle>`).join('');
}

function rollIeltsDice() {
  const btn = $('#ieltsRandomBtn');
  if (!btn) return;
  let next = 1 + Math.floor(Math.random() * 6);
  if (next === curDiceFace) next = (next % 6) + 1;
  btn.classList.remove('is-rolling');
  clearTimeout(diceT1);
  clearTimeout(diceT2);
  void btn.offsetWidth;
  btn.classList.add('is-rolling');
  diceT1 = setTimeout(() => setIeltsDiceFace(next), 180);
  diceT2 = setTimeout(() => btn.classList.remove('is-rolling'), 580);
}

function awlToCard(e) {
  return {
    kind: 'awl',
    id: e.id,
    word: e.headword,
    badge: `AWL #${e.id} · ${e.theme}`,
    frontSub: e.core_pos,
    metaLine: `${e.core_pos} · ${e.theme}`,
    meaning: e.meaning,
    colloc: e.collocations_str ? `Collocations: ${e.collocations_str}` : '',
    example: e.example || '',
    tip: e.exam_tip ? `Exam tip: ${e.exam_tip}` : '',
    pos: e.core_pos
  };
}

function lexToCard(it) {
  const [id, word, meaning, lvIdx, tpIdx] = it;
  const lv = lexData.levels[lvIdx];
  const tp = lexData.topics[tpIdx];
  return {
    kind: 'lex',
    id,
    word,
    badge: lv ? `${lv.code} · ${lv.cefr}` : 'IELTS',
    frontSub: tp ? tp.name : '',
    metaLine: `${lv ? lv.code + ' (' + lv.cefr + ')' : ''}${tp ? ' · ' + tp.name : ''}`,
    meaning,
    colloc: '',
    example: '',
    tip: '',
    pos: lv ? `IELTS ${lv.cefr}` : 'IELTS'
  };
}

function buildDeck() {
  const val = $('#fcDeck').value;
  let cards = [];
  if (val === 'awl-all') {
    cards = ieltsData.entries.map(awlToCard);
  } else if (val === 'awl-todo') {
    cards = ieltsData.entries.filter(e => getAwlStatus(e.id) !== 'mastered').map(awlToCard);
  } else if (val === 'awl-mastered') {
    cards = ieltsData.entries.filter(e => getAwlStatus(e.id) === 'mastered').map(awlToCard);
  } else if (val === 'lex-all' && lexData) {
    cards = lexData.items.map(lexToCard);
  } else if (val.startsWith('lex-') && lexData) {
    const lvIdx = Number(val.slice(4));
    cards = lexData.items.filter(it => it[3] === lvIdx).map(lexToCard);
  } else if (val === 'favorites') {
    const awlFav = ieltsData.entries.filter(e => isWordSaved(e.headword)).map(awlToCard);
    const seen = new Set(awlFav.map(c => c.word.toLowerCase()));
    const lexFav = lexData ? lexData.items.filter(it => !seen.has(it[1].toLowerCase()) && isWordSaved(it[1])).map(lexToCard) : [];
    cards = [...awlFav, ...lexFav];
  }
  fcDeckList = cards;
  fcIndex = 0;
  renderFcCard(null);
}

function syncFcFaceA11y() {
  const card = $('#fcCard');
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

function updateFcSaveUI() {
  const on = fcCurrentItem && isWordSaved(fcCurrentItem.word);
  $$('.fc-save-btn').forEach(btn => {
    btn.classList.toggle('saved', !!on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.title = on ? 'In favorites — click to remove (S)' : 'Add to favorites (S)';
    btn.setAttribute('aria-label', on ? 'Remove from favorites' : 'Add to favorites');
  });
}

function updateFcStatusChips() {
  const cur = !fcCurrentItem ? 'unseen'
    : (fcCurrentItem.kind === 'awl' ? getAwlStatus(fcCurrentItem.id) : getLexStatus(fcCurrentItem.id));
  $$('[data-set-status]').forEach(btn => {
    btn.classList.toggle('active', !!fcCurrentItem && btn.dataset.setStatus === cur);
    btn.disabled = !fcCurrentItem;
  });
}

function animateFcWrap(dir) {
  const wrap = $('#fcCardWrap');
  if (!wrap || !dir) return;
  const cls = dir === 'next' ? 'is-entering-next' : dir === 'prev' ? 'is-entering-prev' : 'is-entering-random';
  wrap.classList.remove('is-entering-next', 'is-entering-prev', 'is-entering-random');
  void wrap.offsetWidth;
  wrap.classList.add(cls);
}

function renderFcCard(dir = null) {
  stopAllAudio();
  const card = $('#fcCard');
  if (card.classList.contains('flip')) {
    card.classList.add('no-flip-anim');
    card.classList.remove('flip');
    syncFcFaceA11y();
    void card.offsetWidth;
    card.classList.remove('no-flip-anim');
  } else {
    syncFcFaceA11y();
  }

  if (!fcDeckList.length) {
    fcCurrentItem = null;
    $('#fcBadge').textContent = '';
    $('#fcFront').textContent = 'No cards in this deck';
    $('#fcFrontSub').textContent = 'Switch deck or save/flag words first.';
    $('#fcWord').textContent = '';
    $('#fcMetaLine').textContent = '';
    $('#fcBn').textContent = '';
    $('#fcBn').hidden = true;
    $('#fcMeaning').textContent = '';
    $('#fcColloc').hidden = true;
    $('#fcExample').hidden = true;
    $('#fcTip').hidden = true;
    $('#fcFullLink').hidden = true;
    $('#fcMeta').textContent = '0 cards';
    $('#fcPrevBtn').disabled = true;
    $('#fcNextBtn').disabled = true;
    updateFcSaveUI();
    updateFcStatusChips();
    return;
  }

  const item = fcDeckList[fcIndex];
  fcCurrentItem = item;
  const tokenWord = item.word;

  $('#fcBadge').textContent = item.badge;
  $('#fcFront').textContent = item.word;
  $('#fcFrontSub').textContent = item.frontSub;
  $('#fcWord').textContent = item.word;
  $('#fcMetaLine').textContent = item.metaLine;
  $('#fcMeaning').textContent = item.meaning;

  $('#fcColloc').textContent = item.colloc;
  $('#fcColloc').hidden = !item.colloc;
  $('#fcExample').textContent = item.example;
  $('#fcExample').hidden = !item.example;
  $('#fcTip').textContent = item.tip;
  $('#fcTip').hidden = !item.tip;

  const bnEl = $('#fcBn');
  bnEl.hidden = true;
  bnEl.innerHTML = '';

  const link = $('#fcFullLink');
  link.href = `../?q=${encodeURIComponent(item.word)}`;
  link.hidden = false;

  $('#fcMeta').textContent = `Card ${fcIndex + 1} of ${fcDeckList.length.toLocaleString()}`;
  $('#fcPrevBtn').disabled = fcIndex <= 0;
  $('#fcNextBtn').disabled = fcIndex >= fcDeckList.length - 1;

  updateFcSaveUI();
  updateFcStatusChips();
  animateFcWrap(dir);

  findDictEntry(tokenWord).then(entry => {
    if (!fcCurrentItem || fcCurrentItem.word !== tokenWord) return;
    const bn = formatBanglaShort(entry);
    if (bn) {
      bnEl.innerHTML = bn;
      bnEl.hidden = false;
    }
  });
}

function fcRandom() {
  if (!fcDeckList.length) return;
  rollIeltsDice();
  if (fcDeckList.length === 1) { renderFcCard('random'); return; }
  let next = Math.floor(Math.random() * fcDeckList.length);
  if (next === fcIndex) next = (next + 1) % fcDeckList.length;
  fcIndex = next;
  renderFcCard('random');
}

/* -------- Tab 4: Practice Quiz -------- */
function normAnswer(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[.!?,;:]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isQuizAnswerCorrect(userVal, q) {
  const u = normAnswer(userVal);
  if (!u) return false;
  const targets = [normAnswer(q.answer)];
  // Allow common UK/US spelling variants & slash alternatives
  if (q.num === 19 && (u === 'carry out' || u === 'conduct')) return true;
  for (const t of [...targets]) {
    for (const [uk, us] of Object.entries(UK_US_MAP)) {
      if (t.includes(uk)) targets.push(t.replaceAll(uk, us));
      if (t.includes(us)) targets.push(t.replaceAll(us, uk));
    }
  }
  // Support slash-delimited answers like "analysis / analyse"
  if (q.answer.includes(' / ')) {
    q.answer.split(' / ').forEach(p => targets.push(normAnswer(p)));
  }
  return targets.some(t => u === t);
}

function renderQuiz() {
  const body = $('#quizBody');
  const sections = [];
  for (const q of ieltsData.quiz) {
    let sec = sections.find(s => s.name === q.section);
    if (!sec) { sec = { name: q.section, items: [] }; sections.push(sec); }
    sec.items.push(q);
  }
  body.innerHTML = sections.map(sec => `
    <h3 class="quiz-section-title">${esc(sec.name)}</h3>
    ${sec.items.map(q => `
      <div class="quiz-card" data-qnum="${q.num}">
        <p class="quiz-prompt"><strong>${q.num}.</strong> ${esc(q.prompt)}</p>
        <div class="quiz-answer-row">
          <input class="quiz-input" type="text" data-qinput="${q.num}" value="${esc(quizDraft[String(q.num)] || '')}" placeholder="Type your answer…" autocomplete="off">
          <span class="quiz-badge" data-qbadge="${q.num}"></span>
        </div>
        <p class="quiz-exp" data-qexp="${q.num}" hidden><strong>Answer:</strong> ${esc(q.answer)} — ${esc(q.explanation)}</p>
      </div>
    `).join('')}
  `).join('');
}

function checkQuiz(revealAll = false) {
  let correct = 0;
  for (const q of ieltsData.quiz) {
    const inp = $(`[data-qinput="${q.num}"]`);
    const card = $(`[data-qnum="${q.num}"]`);
    const badge = $(`[data-qbadge="${q.num}"]`);
    const exp = $(`[data-qexp="${q.num}"]`);
    const ok = isQuizAnswerCorrect(inp ? inp.value : '', q);
    if (ok) correct++;
    card.classList.toggle('is-correct', ok);
    card.classList.toggle('is-wrong', !ok && (revealAll || (inp && inp.value.trim().length > 0)));
    badge.textContent = ok ? '✓ Correct' : (revealAll || (inp && inp.value.trim()) ? '✗ Check' : '');
    badge.className = `quiz-badge ${ok ? 'ok' : 'no'}`;
    if (revealAll || (inp && inp.value.trim().length > 0 && !ok)) {
      exp.hidden = false;
    }
  }
  const scoreEl = $('#quizScore');
  scoreEl.hidden = false;
  scoreEl.textContent = `Score: ${correct} / ${ieltsData.quiz.length} (${Math.round((correct / ieltsData.quiz.length) * 100)}%)`;
}

/* -------- Tab 5: Study Guide -------- */
function renderGuide() {
  $('#guideSkills').innerHTML = ieltsData.skills.map(s => `
    <div class="guide-tile">
      <h3>${esc(s.skill)}</h3>
      <p>${esc(s.role)}</p>
    </div>
  `).join('');

  $('#guideMistakes').innerHTML = ieltsData.mistakes.map(m => `
    <div class="guide-tile">
      <h3>${esc(m.title)}</h3>
      <p>${esc(m.detail)}</p>
    </div>
  `).join('');

  $('#guideOverview').innerHTML = ieltsData.overview.map(r => `
    <tr class="${r.sublist === 'Sublist 1' ? 'is-included' : ''}">
      <td>${esc(r.sublist)}</td>
      <td>${esc(r.word_families)}</td>
      <td>${esc(r.word_range)}</td>
      <td>${esc(r.relative_frequency)}</td>
      <td>${esc(r.pack_status)}</td>
    </tr>
  `).join('');

  renderPlan();
}

function renderPlan() {
  const rows = ieltsData.schedules[activePlan] || [];
  $('#guidePlan').innerHTML = rows.map(r => {
    const done = !!planChecks[r.id];
    return `
      <label class="plan-row ${done ? 'is-done' : ''}">
        <input type="checkbox" data-plan-id="${esc(r.id)}" ${done ? 'checked' : ''}>
        <span><strong>${esc(r.day)} (${esc(r.range)}):</strong> ${esc(r.focus)}</span>
      </label>
    `;
  }).join('');
}

function showError(msg) {
  const el = $('#ieltsError');
  el.textContent = msg;
  el.hidden = false;
}

/* -------- Event Wiring -------- */
function bindEvents() {
  // Tabs
  $$('.tab-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

  // AWL filters
  $('#awlSearch').addEventListener('input', () => renderAwl());
  $('#awlTheme').addEventListener('change', () => renderAwl());
  $('#awlStatus').addEventListener('change', () => renderAwl());
  $('#awlResetFilters').addEventListener('click', () => {
    $('#awlSearch').value = '';
    $('#awlTheme').value = 'all';
    $('#awlStatus').value = 'all';
    renderAwl();
  });

  // Lexicon filters & pager
  $('#lexSearch').addEventListener('input', () => renderLexicon(true));
  $('#lexLevel').addEventListener('change', () => { refreshLexTopics(); renderLexicon(true); });
  $('#lexTopic').addEventListener('change', () => renderLexicon(true));
  $('#lexStatus').addEventListener('change', () => renderLexicon(true));
  $('#lexResetFilters').addEventListener('click', () => {
    $('#lexSearch').value = '';
    $('#lexLevel').value = 'all';
    refreshLexTopics();
    $('#lexTopic').value = 'all';
    $('#lexStatus').value = 'all';
    renderLexicon(true);
  });
  $('#lexPrevBtn').addEventListener('click', () => {
    if (lexPage > 1) { lexPage--; renderLexicon(); window.scrollTo({ top: 180, behavior: 'smooth' }); }
  });
  $('#lexNextBtn').addEventListener('click', () => {
    lexPage++; renderLexicon(); window.scrollTo({ top: 180, behavior: 'smooth' });
  });

  // Delegated card actions (speak, save, cycle status)
  document.addEventListener('click', e => {
    const speakBtn = e.target.closest('[data-speak]');
    if (speakBtn) {
      pronounceWord(speakBtn.dataset.speak, [speakBtn]);
      return;
    }
    const saveBtn = e.target.closest('[data-save-word]');
    if (saveBtn) {
      toggleSaveWord(saveBtn.dataset.saveWord, saveBtn.dataset.saveMeaning || '', saveBtn.dataset.savePos || '');
      return;
    }
    const awlCycle = e.target.closest('[data-cycle-awl]');
    if (awlCycle) {
      const id = awlCycle.dataset.cycleAwl;
      const next = cycleStatus(getAwlStatus(id));
      setAwlStatus(id, next);
      awlCycle.className = `status-toggle is-${next}`;
      awlCycle.textContent = STATUS_LABEL[next];
      const card = awlCycle.closest('.awl-card');
      if (card) card.className = `awl-card status-${next}`;
      return;
    }
    const lexCycle = e.target.closest('[data-cycle-lex]');
    if (lexCycle) {
      const id = lexCycle.dataset.cycleLex;
      const next = cycleStatus(getLexStatus(id));
      setLexStatus(id, next);
      lexCycle.className = `status-toggle is-${next}`;
      lexCycle.textContent = STATUS_LABEL[next];
      const card = lexCycle.closest('.lex-card');
      if (card) card.className = `lex-card status-${next}`;
      return;
    }
  });

  // Flashcards
  $('#fcDeck').addEventListener('change', () => {
    const v = $('#fcDeck').value;
    if (v.startsWith('lex-') || v === 'favorites') ensureLexicon().then(() => buildDeck());
    else buildDeck();
  });
  $('#ieltsRandomBtn').addEventListener('click', fcRandom);
  $('#fcPrevBtn').addEventListener('click', () => {
    if (fcIndex > 0) { fcIndex--; renderFcCard('prev'); }
  });
  $('#fcNextBtn').addEventListener('click', () => {
    if (fcIndex < fcDeckList.length - 1) { fcIndex++; renderFcCard('next'); }
  });

  const fcCard = $('#fcCard');
  fcCard.addEventListener('click', e => {
    if (e.target.closest('a, .card-tools')) return;
    const sel = window.getSelection ? window.getSelection().toString() : '';
    if (sel && sel.trim().length > 0) return;
    fcCard.classList.toggle('flip');
    syncFcFaceA11y();
  });
  fcCard.addEventListener('keydown', e => {
    if (e.target !== fcCard) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fcCard.classList.toggle('flip');
      syncFcFaceA11y();
    }
  });

  $$('.fc-pronounce-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      if (fcCurrentItem) pronounceWord(fcCurrentItem.word, $$('.fc-pronounce-btn'));
    });
  });

  $$('.fc-save-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      if (fcCurrentItem) toggleSaveWord(fcCurrentItem.word, fcCurrentItem.meaning, fcCurrentItem.pos);
    });
  });

  $$('[data-set-status]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!fcCurrentItem) return;
      const st = btn.dataset.setStatus;
      if (fcCurrentItem.kind === 'awl') setAwlStatus(fcCurrentItem.id, st);
      else setLexStatus(fcCurrentItem.id, st);
      updateFcStatusChips();
    });
  });

  // Keyboard shortcuts when Flashcards tab is active
  document.addEventListener('keydown', e => {
    if (activeTab !== 'cards' || e.target.closest('input, textarea, select')) return;
    if (e.key === 'ArrowRight') {
      if (fcIndex < fcDeckList.length - 1) { fcIndex++; renderFcCard('next'); }
    } else if (e.key === 'ArrowLeft') {
      if (fcIndex > 0) { fcIndex--; renderFcCard('prev'); }
    } else if (e.key === 'p' || e.key === 'P') {
      if (fcCurrentItem) pronounceWord(fcCurrentItem.word, $$('.fc-pronounce-btn'));
    } else if (e.key === 's' || e.key === 'S') {
      if (fcCurrentItem) toggleSaveWord(fcCurrentItem.word, fcCurrentItem.meaning, fcCurrentItem.pos);
    } else if (e.key === 'r' || e.key === 'R') {
      fcRandom();
    } else if (e.key === ' ' && !e.target.closest('a, button, #fcCard')) {
      e.preventDefault();
      fcCard.classList.toggle('flip');
      syncFcFaceA11y();
    }
  });

  // Quiz
  $('#quizBody').addEventListener('input', e => {
    const qn = e.target.dataset.qinput;
    if (!qn) return;
    quizDraft[qn] = e.target.value;
    writeJSON(STORAGE_QUIZ, quizDraft);
  });
  $('#quizCheckBtn').addEventListener('click', () => checkQuiz(false));
  $('#quizRevealBtn').addEventListener('click', () => checkQuiz(true));
  $('#quizResetBtn').addEventListener('click', () => {
    quizDraft = {};
    writeJSON(STORAGE_QUIZ, quizDraft);
    $('#quizScore').hidden = true;
    renderQuiz();
  });

  // Guide plans
  $$('.plan-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activePlan = btn.dataset.plan;
      $$('.plan-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderPlan();
    });
  });
  $('#guidePlan').addEventListener('change', e => {
    const pid = e.target.dataset.planId;
    if (!pid) return;
    planChecks[pid] = e.target.checked;
    writeJSON(STORAGE_PLAN, planChecks);
    e.target.closest('.plan-row').classList.toggle('is-done', e.target.checked);
  });

  // Cross-tab sync
  window.addEventListener('storage', e => {
    if (e.key === STORAGE_SAVED) {
      saved = readJSON(STORAGE_SAVED, []);
      updateSavedCount();
      syncAllSaveButtons();
    } else if (e.key === 'bd-theme') {
      applyTheme(e.newValue === 'dark' ? 'dark' : 'light');
    }
  });
}

async function init() {
  initTheme();
  initHeaderScroll();
  initBookLogo();
  updateSavedCount();
  bindEvents();
  syncFcFaceA11y();

  try {
    const r = await fetch('ielts-data.json?v=15');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    ieltsData = await r.json();
    populateAwlThemes();
    renderAwl();
    renderQuiz();
    renderGuide();
    updateStats();
  } catch (err) {
    showError('Could not load IELTS data. Open this website through HTTP (e.g. GitHub Pages or a local server) rather than file://.');
    $('#awlCount').textContent = '';
  }
}

init();
