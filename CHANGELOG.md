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
