# Changelog — Bangla Dictionary (v15)

## IELTS Study Hub, Flashcard Bleed-Through Fix & Animated Dice Button
- **New IELTS section (`ielts/`):** Added a complete IELTS Vocabulary Hub styled to match Bangla Dictionary's serene teal palette, dark/light theme (`bd-theme`), Favorites sync (`bd-saved`), animated 3D book logo, `Noto Sans Bengali`, and natural MP3-first pronunciation engine:
  - **AWL Sublist 1 (60 word families):** Searchable, filterable by theme/mastery/favorites, with live Bangla meanings from `data/*.json`, word families grouped by POS, academic collocations, examples, exam tips, full dictionary links, and 3-way mastery tracking (`Unseen` / `Learning` / `Mastered`).
  - **5,000 Words (A1–C2):** Lazy-loaded topic-organized IELTS lexicon across 5 CEFR levels and 141 topics, paginated for instant rendering with live Bangla lookup, audio pronunciation, mastery tracking, and Favorites saving.
  - **Interactive Flashcards:** Switch decks across AWL Sublist 1, Learning/Unseen, Mastered, 5,000 Words (all or by CEFR level), and IELTS Favorites, with Bangla meanings, collocations, examples, keyboard shortcuts (`Space`, `←`/`→`, `P`, `S`, `R`), and animated dice button.
  - **Practice Quiz (28 items):** Auto-graded exercises across Word Forms (10), Error Correction (8), and Collocations (10) with instant feedback, explanations, score breakdown, and saved progress.
  - **Study Guide:** AWL 570 structure table (Sublists 1–10), 4-skill exam roles, common IELTS mistakes, and checkable 7-day & 14-day study plans.
- **Fixed double-speaker & double-favorite flashcard bug:** Added explicit opposite 3D face planes (`rotateY(0deg) translateZ(1px)` / `rotateY(180deg) translateZ(1px)`), `overflow: hidden`, `isolation: isolate`, `transform-style: flat` on `.face`, symmetric flip easing (`cubic-bezier(0.45, 0.05, 0.55, 0.95)`), midpoint `visibility` switching at 90°, synchronous reflow reset on card switch, `aria-hidden` + `tabIndex` syncing on hidden faces, and pixel-centered inline SVG star icons matching the speaker icon.
- **Zero breathing animations on flashcards:** Removed `just-saved` star bloom from GRE and IELTS flashcards and enforced strictly static `.is-speaking` highlights with no halo or pulsing shadows.
- **Animated Dice button:** Replaced the text `"Random"` button on GRE and IELTS flashcards with a rounded-square teal die icon button featuring a smooth `diceRoll` animation and dynamic pip faces (`1–6`) on every click or `R` press.
- **Cross-site navigation & mobile polish:** Added the `IELTS` nav link across all pages, added `IELTS Hub` to `404.html`, tuned compact mobile header sizing down to 360px, updated `manifest.webmanifest`, and bumped asset cache-busting query strings to `?v=15`.
- Kept all `assets/` and `data/*.json` files completely intact and untouched.

---

# Changelog — Bangla Dictionary (v14)

## Visual Polish, Natural Audio, Favorites & Flashcard Fixes
- **Styled header bar & footer:** Added cohesive serene mist-teal / deep pine-teal header and footer surfaces (`--chrome-bg`, `--chrome-border`, `--footer-bg`, `--footer-text`) with soft translucent blur and subtle scroll elevation across light mode, dark mode, and `404.html`. Updated active navigation pills to solid brand teal for clear visual hierarchy.
- **Removed breathing animation:** Deleted `@keyframes audioBreath` and `@keyframes audioBreathDark` completely from `styles.css` and `gre/gre.css`. Active pronunciation buttons now show a clean, static teal highlight.
- **Search icon button:** Replaced the text `"Search"` submit button with an accessible magnifying-glass SVG icon button (`aria-label="Search"`).
- **Natural, clear pronunciation:**
  - Prioritizes real human dictionary MP3 recordings (`-us` > `-uk` > `-au` > other) from `api.dictionaryapi.dev` with sequential fallback across multiple URLs.
  - Lazily fetches human audio when clicking Pronounce inside **Favorites** or before async enrichment finishes, and strips parenthetical suffixes (e.g., `confidant(e)` → `confidant`).
  - Fixed distorted/robotic browser TTS fallback by removing `rate: 0.92` time-stretching (`rate: 1`, `pitch: 1`, `volume: 1`), penalizing robotic/novelty voices (eSpeak, Festival, macOS novelty voices, etc.), preferring Neural/Natural/Enhanced/Google English voices, resuming paused synthesis, adding a short cancel settle gap to eliminate clipped onsets, and using playback tokens to stop overlapping voices.
- **Individual Bangla meaning selection:** Parsed comma/semicolon-separated and numbered Bangla meanings into individual clickable/selectable terms (using `<a class="term bn-term">` on dictionary entries and selectable spans on GRE flashcards). Part-of-speech markers (`N`, `V`, `Adj`, `Adv`, `Prep`, `Pro`, `Conj`, `Interj`, etc.) and commas are rendered via CSS `::before` with `user-select: none` so double-clicking, drag-selecting, copying, or clicking one Bangla meaning selects only that word without `(V)`, `(N)`, or adjacent words. Active text selection cancels link navigation so copying never hijacks your view.
- **Renamed "Saved Words" to "Favorites":** Updated navigation labels, page titles, aria labels, tooltips, filter placeholder, empty states, PDF header, CSV filename (`favorites-YYYY-MM-DD.csv`), meta tags, and `manifest.webmanifest` while keeping existing `bd-saved` storage and `?view=saved` links backwards compatible (plus `?view=favorites` alias).
- **Pinned flashcard controls:** Converted `#card` from `<button>` to an accessible `role="button"` container and pinned matching `.card-tools` (pronounce & favorite buttons) inside **both** `.face.front` and `.face.back` so they lift, flip, and glide as part of the flashcard itself instead of floating fixed.
- **Animated Day/Night toggle:** Replaced DOM icon swapping with persistent dual SVG Sun/Moon icons that smoothly cross-rotate and spring-scale on toggle, with a subtle one-shot ripple ring and smooth theme cross-fade.
- **Overall smoothness:** Added `scroll-behavior: smooth`, `scrollbar-gutter: stable`, font smoothing, `overscroll-behavior: contain` on suggestions and flashcard backs, responsive press states, non-destructive row patching during API enrichment (preserving active text selection), and glitch-free flashcard flip reset when switching cards.
- Bumped asset cache-busting query strings to `?v=14`.

---

# Changelog — Bangla Dictionary (v13)

## Matched Teal Book Logo & Peaceful Animations
- **Unified brand palette:** Recolored `assets/logo.png`, all 7 layered page-turn assets (`logo-covers.png`, `logo-page-left.png`, `logo-page-right.png`, `logo-leaf-front.png`, `logo-leaf-back.png`, `logo-shadow-right.png`, `logo-shadow-left.png`), `assets/favicon.png`, `assets/favicon-32x32.png`, and multi-size `assets/favicon.ico` (16/32/48/64px) from bright blue to the website's exact serene teal palette (`#33bcb3` / `#2fb3aa` → `#1b9890` → `#107c75`). Turning leaves now render in soft mist-mint harmonized with `--soft` (`#eaf7f5`) and cast deep pine-teal shadows.
- **Calmer book logo cadence:** Gently slowed the dual-leaf turn (`0.94s` per leaf, `0.22s` stagger, `1.16s` total) and softened the tilt (`rotateX(10deg)`) for an effortless, peaceful reading-room feel.
- **Peaceful site-wide micro-animations (GPU-composited `transform`/`opacity` only, full `prefers-reduced-motion` support):**
  - Smooth light/dark **theme cross-fade** (`html.theme-fading`, 340ms) plus a gentle sun/moon icon settle rotation on toggle.
  - **Calm paper-ink arrival** (`calmRise`) on Word of the day, search results (subtle 40ms stagger capped at the first 6 cards, zero flicker on async enrichment), error boxes, and opening Saved Words tiles.
  - **Dropdown unfold** on search suggestions and crisp **half-turn refresh icon** on the "Another word" button.
  - **Quiet save & audio feedback:** Soft bloom when starring a word, subtle count badge bump, tranquil breathing teal halo while pronunciation plays (auto-clears on end/error), and soft fade-shrink when removing a saved word.
  - **GRE flashcards:** Upgraded flip timing to a silkier `0.62s` cubic-bezier curve, subtle fine-pointer hover lift, and directional horizontal/vertical card glides on Previous, Next, and Random.
  - **404 page:** Added the same subtle entrance fade and smooth button transitions.
- Bumped asset cache-busting query strings to `?v=13`.

---

# Changelog — Bangla Dictionary (v12)

## Animated Book Logo
- Added a smooth 3D dual-page turning animation on hover (and keyboard focus-visible) for the open-book header logo on both the main dictionary page and the GRE page.
- Sliced `assets/logo.png` losslessly into exact pixel-aligned layers (`logo-covers.png`, `logo-page-left.png`, `logo-page-right.png`) so the resting state is 100% pixel-identical to the original logo, while keeping `assets/logo.png` intact for Open Graph and PWA metadata.
- Generated custom shaded turning leaf faces (`logo-leaf-front.png`, `logo-leaf-back.png`) with crisp cerulean edge rims and spine crease gradients plus dynamic cast shadows (`logo-shadow-right.png`, `logo-shadow-left.png`) so pages stay unmistakably vivid in both light and dark modes.
- Used physically accurate 3D Z-layering and GPU-composited `transform`/`opacity` keyframes only (no `filter` or `opacity` on `preserve-3d` parents) for artifact-free 60/120fps flips in Chrome, Firefox, and Safari.
- Added `initBookLogo()` in `app.js` and `gre/gre.js` so animations always complete smoothly without snapping back on quick pointer exit, ignore touch taps, avoid getting stuck on backgrounded tabs, and respect `prefers-reduced-motion`.
- Bumped asset cache-busting query strings to `?v=12`.

---

# Changelog — Bangla Dictionary (v11)

## Bug Fixes & Stability
- Fixed asset cache-busting mismatch (`gre/index.html` used `?v=9` while `index.html` used `?v=10`). All pages and assets now use `?v=11`.
- Replaced duplicated relative-path `404.html` with a self-contained styled 404 page that auto-detects the site root (custom domains and GitHub Pages subpaths) and offers a quick word-search link.
- Added safe `localStorage` and `sessionStorage` JSON helpers in `app.js` and `gre/gre.js` so corrupted storage or restricted private browsing never crashes the app.
- Added request race-condition protection (`S.reqId`, `S.sugReqId`) across searches, suggestions, pagination, and Word of the Day.
- Fixed unhandled fetch rejections in `gre/gre.js` (`local(w)`) that could leave flashcards stuck on "Loading details…".
- Added parenthetical lookup fallback in `gre/gre.js` so entries like `confidant(e)` resolve to `confidant`.
- Fixed hardcoded `.suggestions { top: 54px }` alignment bug using `top: calc(100% + 1px)` with scrolling (`max-height: 360px`).
- Added concurrency limiting (max 6 parallel requests) to PDF and CSV export to prevent API rate-limiting on large saved word lists.
- Avoided permanently caching transient API failures (`429`/`5xx`); only `200` and `404` responses are cached in `sessionStorage`, and `app.js` and `gre/gre.js` now share the same cache format.
- Stored slim entries in `bd-saved` (`localStorage`) without bulky `variants`/`sources` metadata arrays to avoid quota exhaustion.
- Added URL validation for external pronunciation audio URLs (`safeHttpUrl`).
- Fixed `app.js` `toggleSave` to keep `aria-label`, `aria-pressed`, and `title` synced across buttons.
- Fixed `gre/gre.js` keyboard shortcuts to ignore modifier keys (`Ctrl`/`Cmd`/`Alt`) and allow selecting text or clicking links on the back face without accidentally flipping the card.

## Search, Performance & Data Display
- **Instant local rendering + progressive API enrichment:** Dictionary search results and Word of the Day now render immediately from local shards and progressively update once external API details return.
- **Batched Bangla search with progress:** Non-ASCII Bengali searches scan shards in batches of 4 with live progress (`Searching Bangla meanings (4/26)…`) instead of downloading all 26 shards simultaneously, and stop immediately if superseded by a new search.
- **Enabled `other.json` lookup:** Queries starting with numbers, apostrophes, or punctuation now search `data/other.json`.
- **Human-readable Part of Speech badges:** Mapped raw Penn Treebank tags (`NN`, `VV`, `JJ`, `DT`, etc.) to clear labels (`noun`, `verb`, `adjective`, `determiner`), filtered out numeric/punctuation artifacts, and rendered them as non-clickable badges.
- **Offline English IPA fallback:** Extracts English IPA entries from local `pronunciation` arrays (filtering out romanized Bengali) when external API data is unavailable or offline. Rendered pronunciations as non-clickable text.
- **Deduplicated synonyms, antonyms, and examples** case-insensitively in both `app.js` and `gre/gre.js` (and merged local synonyms onto GRE flashcards).
- **History navigation:** Switched to `history.pushState` + `popstate` so browser Back/Forward buttons navigate cleanly between searches, Saved Words, and home.

## UX, Accessibility & Deployment
- Added working **dark/light theme toggle** persisted in `bd-theme` (`localStorage`) and synced across tabs via the `storage` event, with a pre-paint `<head>` script to prevent flash of unstyled theme.
- Added **Google Fonts `Noto Sans Bengali`** (`display=swap`) on main and GRE pages for consistent Bangla rendering across platforms.
- Added **keyboard navigation & ARIA combobox roles** to search autocomplete (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`, outside-click close).
- Added **Saved Words enhancements:** nav count badge, inline filter input (when > 5 words), **Export CSV** (UTF-8 BOM with spreadsheet formula neutralization), print header with word count and date on **Export PDF**, and two-click **Clear all** confirmation.
- Added **Another word** button for Word of the Day, dynamic `document.title` updates per word/view, page indicator (`Page X of Y`), skip link, `:focus-visible` outlines, and `prefers-reduced-motion` support.
- Added **GRE enhancements:** card progress counter, keyboard shortcut hints (`Space`, `←`/`→`, `P`, `S`, `R`), **Full entry →** link on card back face, Safari/iOS `-webkit-backface-visibility` prefixes, and overflow protection for long words on narrow screens.
- Added `manifest.webmanifest` (PWA home-screen metadata using existing icons) and `.nojekyll` for GitHub Pages.
- Kept all `assets/` and `data/*.json` files completely intact and untouched.
