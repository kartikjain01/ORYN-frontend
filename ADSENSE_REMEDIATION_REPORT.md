# ORYN Engine: AdSense "Low Value Content" Remediation Report

- **Date:** 18 December 2026
- **Scope:** `ORYN-frontend`, plus read-only inspection of `ORYN-backend`, `auto-caption-system-main` and the live Hugging Face Space APIs
- **Status:** All changes are local and uncommitted. **Nothing has been deployed.**

> This work removes unsupported claims, contradictions and thin or duplicated content. It does **not** guarantee AdSense approval.

---

## 0. Critical findings (read first)

| # | Finding | Status |
|---|---|---|
| C1 | **Caption rendering fails in production for every style tested.** `POST /gradio_api/call/generate` on `kartikjain12345-oryn-caption-engine.hf.space` returns an error. CapCut and Minimal fail with `VideoExporter.export() got an unexpected keyword argument 'timeline_path'` at step `video_export`. Hormozi fails with `KeyError: 'script_color'` in `rendering/frame_renderer.py`. The deployed `/app/app.py` is not in any local repo, so I did not modify the backend. | **FAIL: REQUIRES OWNER INPUT** (fix the Space) |
| C2 | The voice clone demo's three sample voices and the TTS demo's voice previews pointed to `/audio/sample-*.mp3`. **These files never existed.** Production returns the HTML app shell (200, `text/html`), so sample-based cloning in the demo was broken. | **PASS** (fixed with real ORYN-generated audio; see §4) |
| C3 | TTS workspace **Speed and Pitch sliders do nothing.** `generate_tts` accepts only `text, voice, user_id, language`. The values are saved as metadata only. | **REQUIRES OWNER INPUT** (UI left unchanged; no public page advertises them) |
| C4 | The Voice Editor workspace toggle labelled **"Smart Trim: Auto-remove repeated takes"** is actually sent as the backend's `youtube_polish` flag (presence EQ, compression, loudness, limiter). No repeated-take removal exists. | **PASS** (relabelled "Final Polish"; behaviour unchanged) |
| C5 | Voice clone workspace sent `zh` for Chinese. The backend only accepts `zh-cn`, so Chinese would fail validation. | **PASS** (fixed; not tested end-to-end while signed in) |
| C6 | TTS demo sent `language: 'en'` even for the Hindi voices (Omega, Alpha). | **PASS** (fixed; browser-tested: sends `hi`, audio returned in 8 s) |
| C7 | The "MP3" download option in the TTS, clone and editor workspaces only renames the WAV file; no conversion happens. | **REQUIRES OWNER INPUT** (public copy now says WAV) |
| C8 | The voice clone workspace "Noise removal" toggle is not sent to the backend (metadata only). | **REQUIRES OWNER INPUT** |
| C9 | All four demo sign-up modals and `ProfilePanel` linked to `/login`, which is not a route (404 page). | **PASS** (now `/register`) |
| C10 | Generated outputs, including guest outputs, are stored at **public** Supabase Storage URLs (`…/storage/v1/object/public/outputs/...`). This is a privacy consideration for voice data. | **REQUIRES OWNER INPUT** |

---

## 1. Backend specifications verified

Sources:
- Live API schemas: `GET /gradio_api/info` on both Spaces.
- Frontend validation code.
- `src/lib/guestLimiter.js`.
- Local backend source in `ORYN-backend/voice_editor` and `auto-caption-system-main/backend`.

Everything is now centralised in **`src/config/productSpecs.js`** (new single source of truth).

| Spec | Verified value | Source |
|---|---|---|
| TTS voices (workspace UI) | **13**: 9 English (Bella, Sarah, Nova, Sky, Michael, Echo, Adam, Eric, Liam) and 4 Hindi (Omega, Psi, Alpha, Beta). Backend also accepts a 14th id, `nicole`, which the UI does not expose. | API schema, `get_voices`, `TextToSpeechPage.jsx` |
| TTS demo voices | 4: Michael, Bella, Omega, Alpha | `TextToSpeechLanding.jsx` |
| TTS languages | English, Hindi | API schema |
| TTS max input | Demo 300 chars; workspace 2,000 chars or a .txt file up to 500 KB | frontend validation |
| TTS output | WAV, 16-bit mono 24 kHz (measured) | test output |
| TTS controls actually applied | Language, Voice | API schema |
| Voice clone languages | Workspace: **17** (en, hi, es, fr, de, it, pt, pl, tr, ru, nl, cs, ar, zh-cn, ja, hu, ko). Demo: **English only** (hard-coded `en`). | API schema, landing code |
| Voice clone reference | MP3/WAV or in-browser recording, up to 2 min and 25 MB | frontend validation |
| Voice clone script | Demo 200 chars; workspace 500 chars | frontend validation |
| Voice editor modes | Basic and Advanced (demo and workspace); DeepFilter (workspace only) | API schema, `pipeline.py` |
| Voice editor limits | 50 MB; 5 min in the workspace (demo checks size only) | frontend validation |
| Voice editor output | WAV, 16-bit mono 44.1 kHz (measured); silence trim always runs | test output |
| Caption styles | **7**: CapCut, Hormozi, Minimal, Podcast, Cinematic (`cinematic_multilayer`), Glass, Reveal (`archive`). Demo: CapCut, Hormozi, Minimal. | API schema, `CaptionGenerationPage.jsx` |
| Caption languages | Auto-detect, English, Hindi, Hinglish | API schema |
| Caption limits | Demo 50 MB and 2 min (a duration check was added so the existing "max 2 min" label is true); workspace 200 MB and 2 min | frontend validation |
| Caption formats | Input MP4, WebM, MOV. Export (workspace): MP4 with burned-in captions, ASS subtitle file | frontend code |
| Transcription engine | faster-whisper 1.2.1 | `auto-caption-system-main/backend/requirements.txt` |
| Guest limits | Per browser per day: TTS 3, clone 2, editor 3, caption 2 (client-side only) | `guestLimiter.js` |
| Plans | Free only. Paid plans not launched (the Upgrade page says "being finalized"). | `UpgradePage.jsx` |
| Storyboard, Video Editor | Not built (`to: null`, no routes) | `products.js`, `App.jsx` |

**Not verifiable (REQUIRES OWNER INPUT):** the TTS and voice-cloning model names. The previous copy named "Kokoro ONNX" and "Coqui XTTS v2". The voice IDs and the 17-language list are consistent with those models, but the voice-gen Space source is private and not in the local repos. I removed the names from public copy. Re-add them only if you confirm them.

---

## 2. Original evidence produced (all real backend outputs, 18 Dec 2026)

All tests ran against the live Hugging Face Spaces from this machine. Times are end to end, including the Space queue. No real person's voice was used.

| # | Test | Result | Files | Status |
|---|---|---|---|---|
| E1 | Voice cloning by reference length | One run only. A 17.1 s synthetic reference (ORYN TTS "Michael") gave upload 3 s, build 5 s, generate 46 s. Different reference lengths were **not** compared. | `public/samples/clone-reference-michael.mp3`, `clone-output-from-michael-reference.wav` | **PARTIALLY COMPLETED** |
| E2 | English and Hindi TTS | Michael (en) 17.9 s, 5.2 s of audio. Omega (hi) 13.1 s, 5.7 s of audio. Seven extra clips (four voice previews, three clone references) took 9–28 s each. | `public/samples/tts-*.wav`, `public/audio/preview-*.mp3`, `public/audio/reference-*.mp3` | **PASS** |
| E3 | Before and after noise reduction | Source: ORYN TTS clip plus FFmpeg pink noise (amp 0.08) plus 50 Hz hum. Basic 25 s (cold queue), Advanced 3 s, DeepFilter 5 s. Outputs are about 0.8 s shorter (silence trim). No quality percentages published. | `public/samples/editor-*.wav` | **PASS** (owner should listen before publishing) |
| E4 | Hinglish transcription | One English sentence followed by one Hindi sentence, `/transcribe` auto mode. Output contained **only the English sentence** ("ORYN" spelled "Orin"). The Hindi sentence was dropped. Detected `hi`, confidence 0.74, 19.1 s. Published honestly on the caption page and in the blog. | none | **PASS** (test ran; result is a limitation) |
| E5 | Caption style comparison | Rendering failed for every style tried (see C1) | none | **FAIL** (blocked by C1) |
| E6 | Processing times | Recorded above. Single runs, not benchmarks; published only as "in our test". | none | **PARTIALLY COMPLETED** |
| E7 | Caption demo with transcript correction and final render | Not possible while rendering is broken; no licensed video provided | none | **NOT TESTED / REQUIRES OWNER INPUT** |
| E8 | Real screenshots for docs and blog | None added; no fabricated screenshots | none | **REQUIRES OWNER INPUT** |

The demo sample voices are now synthetic ORYN TTS voices, labelled "Synthetic reference made with ORYN TTS" (Michael, Bella, Omega). They replace the non-existent "James/Aria/Rohan" human recordings.

---

## 3. Changes by page

### `/` Homepage
**Files:** `src/data/products.js`, `HeroSection.jsx`, `ProductShowcase.jsx`, `WhyChooseUs.jsx`, `GlobeVisual.jsx`, `CtaBanner.jsx`, `TrustedBy.jsx`, `HomePage.jsx`, `index.html`

| Existing wording | Updated wording |
|---|---|
| "99% voice fidelity" | "Generate speech using the characteristics of your voice sample." |
| "…Every word, perfectly spoken." | "Generate speech from written text using AI-powered voice synthesis." |
| "Instant Results / Ready in seconds" | "Preview your generated audio when processing is complete." |
| "Ultra Fast / Results in seconds" | "Generate and preview your audio directly in your browser." |
| "Clone any voice with unmatched accuracy…" | Specified voice-cloning description; stat: "Review your generated voice and refine your input for better results." |
| "Crystal clear audio" | "Reduce unwanted background noise and improve speech clarity." |
| "Context-aware precision" | "Automatically transcribe speech and review the generated text." |
| "Built for Creators. Trusted Worldwide." / "unmatched quality, speed, and reliability" | "Built for Creators, Educators and Teams." / "Built for creators, educators and audio production teams. Access our browser-based AI voice tools… Processing time depends on your input and current server availability." |
| "Sub-second generation" / "Used by creators worldwide" / "Your data stays yours" | "Processing time depends on your input and current server availability." / "Access our browser-based AI voice tools." / "Signed-in projects are saved to your own project history." |
| Hero: "Clone voices… Everything creators need — in one powerful studio." | Specified introduction, including the public-demonstration sentence. Demos verified working for TTS, clone and editor; the caption demo is affected by C1. |
| "14 AI Voices", "14" globe stat, "Natural & expressive", "Precision tools for perfect sound" | Voice count from config (13); neutral descriptions |
| "Create Without Limits", "Join creators and teams using ORYN…" | "Create Narration and Captions. In Your Browser."; "Try the public demonstrations…" |
| "See Our Impact" button → `/dashboard` (redirects guests to `/register`) | "About ORYN Engine" → `/about` |
| Storyboard and Video Editor: active "Generate Storyboard" / "Start Editing" buttons, plus claims ("Prompt to board in seconds", "Auto color grading…") | Badge "· Planned", copy "Planned feature… not available", a **non-clickable** "Planned — not yet available" label, no capability claims. The design and animations are unchanged. |
| FAQ: "paid plans are available", "near-human accuracy", "Archive" style, "50 MB" caption limit only, XTTS/Whisper claims, "30-60 seconds on the free tier" | All 14 answers are regenerated from config. Added demo-limit and responsible-use answers. |

### `/voice-clone`
**Files:** `VoiceCloningLanding.jsx`, `VoiceCloningPage.jsx`
- "Full quality in 17 languages — no signup needed." → the specified demo/workspace sentence.
- Meta descriptions: "…speech in 17 languages" → accurate English-only demo wording.
- FAQ previously listed **Gujarati, Tamil, Telugu, Bengali, Marathi**, none of which the backend supports. It now lists the 17 real languages from config and states that the demo is English only.
- "Supported Languages: English or Hindi" (contradictory) → a dynamic "Supported Languages and Limits" section with demo and workspace columns.
- Added the specified sections: How voice cloning works, Recording recommendations, Limitations, Responsible use. Also added a real reference-and-output audio example with timings.
- Removed: "from as little as 10 seconds", "automatic language detection", "processed securely" and "Unlimited generations".
- **Consent checkbox added** in the demo (Upload and Record tabs) and the workspace. Cloning is blocked until it is ticked. Browser-tested: no upload request is sent without consent.

### `/text-to-speech`
**File:** `TextToSpeechLanding.jsx`
- Replaced "trained to deliver realistic, human-like speech…", "automatic language detection" and "**Per-Sentence Prosody Control**: adjust speed, pitch and emphasis", which does not exist. The new copy uses the specified sentences ("Generate audio using supported AI speech synthesis models", "Generate narration that can be reviewed…", "Pronunciation quality may vary…", "Preview generated speech and adjust your script…").
- Added: Choosing a voice, Preparing your script, Generation limitations, and a dynamic **Supported languages and limits** table. The table covers voices, languages, max input, demo and registered limits, download format and the speech controls actually applied.
- Added real English and Hindi samples. The voice preview buttons now play real clips of each voice; previously Alpha (Hindi) played an English file.
- "export in multiple formats", "Longer text and batch generation" → accurate WAV and 2,000-character wording.

### `/voice-editor`
**Files:** `VoiceEditorLanding.jsx`, `VoiceEditorPage.jsx`
- "Salvage field recordings…" → the specified wording.
- "professional-level noise reduction", "most powerful… trained on thousands of hours", "Auto-remove repeated takes with smart trimming", "Smart repeat removal" → removed or replaced.
- Processing modes are generated from `EDITOR_MODES`, with descriptions based on the actual implementation:
  - **Basic:** 80 Hz high-pass plus spectral noise reduction.
  - **Advanced:** adds a 50/60 Hz notch and stronger reduction.
  - **DeepFilter:** DeepFilterNet.

  The fixed post-chain is also stated: silence trim, echo reduction, compression, EQ, de-essing and breath control.
- Added: How audio enhancement works, Choosing a processing mode, Limitations, and a genuine **Before-and-after demonstration** (four playable clips, test conditions stated, no improvement percentages).
- Workspace toggle: "Smart Trim / Auto-remove repeated takes" → "Final Polish / Extra presence, compression and loudness pass".

### `/caption-generation`
**File:** `CaptionGenerationLanding.jsx`
- The FAQ said "up to 2 minutes and 50 MB", but the workspace allows 200 MB. Now: "Public demonstration: videos up to 2 minutes and 50 MB. Registered workspace: videos up to 2 minutes and 200 MB."
- Hero → the specified promotional replacement.
- Added: Caption accuracy (with the real Hinglish test result), a Caption styles table (7 styles, showing demo and workspace availability), and Limits and supported output formats.
- Sign-up modal: "All 3 caption styles" → "All 7 caption styles".
- Added a **service notice** about rendering errors, controlled by `CAPTIONS.renderingNotice` in config and currently `true`. Set it to `false` after fixing C1. It does not disable the tool.

### `/about`
**File:** `AboutPage.jsx`
- Removed stats: "14 AI Voices", "99.9% Uptime" and "<2s Generation".
- Introduction, Mission and Development approach → the specified text.
- Removed "Our Vision" (generic promotion), "Kokoro ONNX", "Coqui XTTS v2", "studio-quality", "includes consent verification" (untrue at the time), "MP3 and WAV" export, "no licensing restrictions", "growing community of users" and "Indie Game Developers… thousands of variations".
- Added: What is available today (including planned tools), Responsible AI practices, Contact and support (`orynengine@gmail.com`), and technology limited to verified components (faster-whisper, DeepFilterNet, FFmpeg).
- Kept the owner-authored history: Jaipur team, side-project origin, RAIB pitch July 2026. **REQUIRES OWNER INPUT** to confirm it.

### Global: Navbar About / Suggestion Box panels (`Navbar.jsx`)
- Removed "50+ Voice Models", "99.9% Uptime", "<2s Generation", "14 AI voices", "studio-grade" and "studio-quality output". Replaced the unrealistic "Coming soon" list with "Storyboard tool (planned)", "Video editor (planned)" and "No release dates announced".
- **Duplicate content:** panel bodies now mount only on first open. Previously every public page's HTML contained the full About panel and the Suggestion Box. Shells, transitions, `inert` and keyboard behaviour are unchanged, so nothing is hidden from Google while being shown to users.

### Other public surfaces
- `index.html` noscript and JSON-LD: removed "14 AI voices" and "Clone any voice… in English and Hindi". Changed the noscript `<h1>`/`<h2>` to paragraphs; they created a second H1 on every page. Added `<meta name="google-adsense-account">`.
- `SEO.jsx` default description and homepage meta updated.
- `ContactSupportSection.jsx`: "all features are free and unlimited", "30–90 seconds" and the commercial-use claim → accurate wording.
- Terms of Use (`TermsOfUse.jsx`, `LegalModal.jsx`): "We strive to maintain 99.9% uptime" → "We aim to keep the Service available".
- `scripts/prerender.mjs`: drops the duplicate static `<title>`. Every prerendered page previously had two titles.

### Blog (all 10 articles plus the index)
Changes were made in a parallel pass; values come from `productSpecs.js`.

**`/blog/ai-captions-video`**
- The 85% Facebook, 40% Reels and 80% retention claims, and "rank higher", are replaced with the four specified sentences.
- The invented style names (Clean Minimal, Bold Pop, Neon Glow, Typewriter, Karaoke, Boxed, Handwritten) are replaced with the 7 real styles.
- Meta "Boost engagement by 80%" removed. Added real limits, export formats, a caption accuracy section and the Hinglish result.
- **No screenshots or rendered videos were added (REQUIRES OWNER INPUT, blocked by C1).**

**`/blog/best-free-tts-tools-2026`**
- Title is now "Free Text-to-Speech Tools in 2026: An Overview". The slug is unchanged.
- Removed or replaced with the specified sentences: the "We tested… head-to-head" claim, "ORYN Engine wins", "Best for Hindi/Indian English", "the only free tool that combines all three" and "Kokoro ONNX".
- Added the visible note "Competitor details… last reviewed: REQUIRES OWNER VERIFICATION", plus real English and Hindi samples with measured timing.
- **Competitor claims removed or softened that need checking against official docs:**
  - Google Cloud TTS: free-tier character counts, "40+ languages".
  - Amazon Polly: "5M chars/month for 12 months", "~30 voices".
  - Azure: "500,000 chars/month free", "requires credit card", "most natural-sounding in the industry".
  - Edge TTS: "legal gray area" → "not an official, documented Microsoft API".
  - Coqui: "active community", "setup 30–60 minutes".
  - Bark: "10-second clip can take over a minute".

**Other articles** (AI voice cloning guide, TTS for creators, voice editor guide, audio enhancement, how cloning works, podcast, ethics, AI tools for YouTubers) — removed:
- "indistinguishable from real recordings", "broadcast-quality in seconds", "studio-quality", "Kokoro ONNX".
- Speed, pitch and emotion editing; "regenerates just that segment"; filler-word removal.
- "45 minutes → 5 minutes", "$100–$500+ per minute".
- "studies consistently show…", the invented 7-step pipeline with "-16/-14 LUFS", fabricated before/after scenarios.
- "clips with captions perform 3–4x better", "500 hours uploaded every minute", "Boost Engagement by 80%", "second-largest search engine", "16 supported languages".
- "ORYN requires consent verification". The ethics article now accurately describes the new self-declaration checkbox and says it is not identity verification.

**Legal content:** DPDP "penalties up to INR 250 crore" → "significant financial penalties", with a "not legal advice" note added. **REQUIRES OWNER INPUT:** a legal review of the ethics article.

`BlogIndex.jsx`: the ad moved from after the 1st card to after the 3rd. `BlogPost.jsx`: the ad sits after the article; no change needed.

---

## 4. Files modified

- **New:**
  - `src/config/productSpecs.js`
  - `public/audio/` (7 real ORYN-generated MP3s)
  - `public/samples/` (8 real backend outputs)
  - `ADSENSE_REMEDIATION_REPORT.md`
- **Modified (37):**
  - Root and scripts: `index.html`, `public/sitemap.xml`, `scripts/prerender.mjs`
  - `src/components/`: `LegalModal.jsx`, `SEO.jsx`
  - `src/components/home/`: `ContactSupportSection.jsx`, `CtaBanner.jsx`, `GlobeVisual.jsx`, `HeroSection.jsx`, `ProductShowcase.jsx`, `TrustedBy.jsx`, `WhyChooseUs.jsx`
  - `src/components/layout/`: `Navbar.jsx`, `ProfilePanel.jsx`
  - `src/data/products.js`
  - `src/pages/`: `AboutPage.jsx`, `HomePage.jsx`, `TermsOfUse.jsx`, `TextToSpeechPage.jsx`, `VoiceCloningPage.jsx`, `VoiceEditorPage.jsx`
  - `src/pages/blog/`: all 11 files except `BlogPost.jsx`
  - `src/pages/landing/`: the four tool landing pages

Not touched:
- Authentication, Supabase, payments and dashboard logic.
- AI request flows. The only changes there are the language-code fixes (C5, C6), the consent gate, and the caption demo duration check.

---

## 5. Tests performed

| Test | Result | Status |
|---|---|---|
| Frontend build (`vite build` plus prerender, using placeholder Supabase env vars and local Chrome) | Exit 0; 20/20 routes prerendered | **PASS** |
| Lint (`eslint .`) | 105 errors and 6 warnings, **identical to HEAD**. All pre-existing (`react-hooks/*`, unused vars); none introduced. | **PASS** (no regressions; pre-existing errors remain) |
| Automated tests | The project has no test script or test files | **NOT TESTED** (none exist) |
| Backend availability | Voice-gen Space up (all endpoints respond). Caption Space up, but `/generate` fails (C1); `/transcribe` works. | **PARTIALLY COMPLETED** |
| Public route testing (built site, headless Chrome) | All 10 tested routes render with 1 H1, page-specific title and no console errors. Unknown route shows the 404 page with `noindex`. | **PASS** |
| Demo functionality | TTS demo with Hindi voice: sends `hi`, audio in 8 s. Clone flow (upload, build, generate) via API: works. Editor (3 modes) via API: works. Caption demo: fails at rendering (C1). | **PARTIALLY COMPLETED** |
| Consent gate | Checkbox shown; cloning blocked with message; 0 uploads before consent | **PASS** |
| File validation | Code review only (25 MB/2 min clone, 50 MB editor, 50 MB/2 min caption demo, 200 MB/2 min workspace). No oversized files uploaded. | **NOT TESTED** (manual) |
| Voice and language consistency | Built HTML on all 20 pages: only "13" appears as a voice count; only "17" as the clone output-language count (always stated as workspace-only) | **PASS** |
| Caption style consistency | Only the 7 config names are rendered; "Archive" and the invented names are gone | **PASS** |
| Broken internal links (78 unique URLs in built HTML) | 0 broken | **PASS** |
| Mobile layout (390×844) | 0 px horizontal overflow on 10 routes; screenshots checked | **PASS** |
| SEO metadata | 20/20 pages: 1 `<title>` (unique), 1 meta description (unique), correct canonical, no unintended `noindex` | **PASS** |
| Sitemap | 20 URLs, all prerendered and public, `lastmod` 2026-12-18. No planned or auth routes. | **PASS** |
| robots.txt | Allows all public content; disallows auth and app routes only | **PASS** (unchanged) |
| Phrase re-scan (`src`, `index.html`, built HTML) | No banned phrase in any public page. Remaining hits: auth-only `UpgradePage`/`SettingsPage` ("Unlimited…") and contextual blog mentions (e.g. "Coqui's XTTS family" as third-party technology). | **PASS** (auth-only items listed in §6) |
| AdSense placement review | Ads appear only on `/`, `/blog` and blog posts, after consent. None on login, register, dashboard, settings, tool, error, loading or empty screens. None overlap tool controls. | **PASS** |
| Production HTTP status of unknown URLs | Returns 200 (Vercel SPA rewrite), mitigated by the `noindex` 404 page | **PARTIALLY COMPLETED** |

---

## 6. Remaining issues and owner input needed

1. **C1: fix the caption Space** (`video_exporter.export` signature; `script_color` key for Hormozi), then set `CAPTIONS.renderingNotice = false`.
2. Decide on the **non-functional controls**: TTS Speed/Pitch sliders (C3), the clone "Noise removal" toggle (C8) and the fake MP3 download (C7). Either implement them or remove them from the UI.
3. **Confirm the TTS and cloning model names** (Kokoro? XTTS v2?) if you want them stated publicly.
4. **Confirm the About page history** (Jaipur team, RAIB July 2026). Optionally add the founder or team names; none were invented.
5. **Verify the competitor facts** in `/blog/best-free-tts-tools-2026` against official pricing pages. Add source links and a verification date, then replace "REQUIRES OWNER VERIFICATION".
6. **Real screenshots and a licensed short video** for the caption article and product docs, once C1 is fixed. The before/after editor clips should be listened to and approved.
7. **Legal review** of `/blog/voice-cloning-ethics-legal-guide`.
8. **Public storage of outputs** (C10): consider private buckets and signed URLs for voice data.
9. Auth-only pages still contain unlaunched claims: `UpgradePage.jsx` (hypothetical "Pro/Enterprise" plans, "Unlimited voice clones", "API access") and `SettingsPage.jsx` ("Unlimited access during early access"). They are not crawlable, but should be made consistent.
10. **Section 10 product documentation:** the tool pages now carry most of the required documentation (inputs, formats, limits, modes, outputs, limitations, responsible use). Dedicated per-tool guides covering common errors and troubleshooting, with real screenshots, were **not** written. **PARTIALLY COMPLETED.**
11. **Dead code:** `components/home/VoiceCards.jsx`, `components/panels/FeatureConsole.jsx`, `ContactConsole.jsx` and `ConsoleOverlay.jsx` are never imported. They still contain old claims ("Six tools…"). Delete them or keep them unused.
12. **Guest limits** are client-side only and can be bypassed by clearing storage. This doesn't affect content accuracy.
13. The workspace tool pages share URLs with the public landing pages (`/voice-clone` etc.) and differ only by session. That was not changed.

---

## 7. Recommended deployment steps

1. Review the diff: `git diff`, plus `git status` for the new `src/config/`, `public/audio/` and `public/samples/`.
2. Listen to every file in `public/audio/` and `public/samples/`.
3. Fix the caption Space (C1), or keep `renderingNotice: true`.
4. Commit on a branch; let Vercel build a **preview deployment** (real env vars).
5. On the preview, test:
   - Each demo: TTS (English and Hindi), clone with a sample voice and with upload plus consent, editor (Basic and Advanced), caption.
   - Sign-in, then each workspace tool.
6. Merge to production only after the preview checks pass.

## 8. Post-deployment verification checklist

- [ ] `curl -s https://www.orynengine.com/audio/preview-michael.mp3 -o /dev/null -w "%{content_type}"` returns `audio/mpeg`, not `text/html`. Repeat for `/samples/*.wav`.
- [ ] View source of `/`, `/about`, `/voice-clone`, `/caption-generation`: one `<title>`, one `<h1>`, no "About Our Platform" or "Suggestion Box" text.
- [ ] Search the live HTML for "99", "uptime", "14 AI", "unlimited", "17 languages — no signup". There should be no matches.
- [ ] Google Search Console: URL Inspection on the homepage, the 4 tool pages and 2 blog posts (check the rendered HTML); resubmit `sitemap.xml`.
- [ ] Demo smoke test on mobile and desktop; consent checkbox blocks uploads.
- [ ] Caption notice visible (until C1 is fixed); then hidden after setting the flag to `false`.
- [ ] Ads load only after cookie consent, only on the homepage and blog, and don't cover controls.
- [ ] Request an AdSense review only after the above and after the owner items in §6 (especially 1, 5 and 6) are resolved.

---

# Final AdSense readiness pass — 19 December 2026

Local and uncommitted. **Nothing deployed.**

## Verified completed
| Task | What changed | Evidence |
|---|---|---|
| Homepage enhancement illustration | `ProductVisuals.jsx`: "72%" → "Processing"; the four % rings now show real pipeline steps (Noise Reduction: Basic & Advanced; Hum Filtering: Advanced mode; Compression and De-essing: every mode). Ring visuals and animations unchanged. Added note "Illustration only: … not measured results" linking to the real before/after clips. | Built `/` HTML: no `%` metric text |
| Caption demonstration | New `CaptionDemonstration.jsx` on `/caption-generation` and `/blog/ai-captions-video`, using real data in `EVIDENCE_SAMPLES.captionDemo`. It shows: an original 6 s source video (`public/samples/caption-demo-source.mp4`, made from an ORYN TTS clip and an FFmpeg gradient); verbatim live `/transcribe` output for English (conf. 0.98, 2.46 s) and Hindi (conf. 0.99, 19.26 s); hand-correction tables (1 English and 5 Hindi errors); the style list; and the rendering failure (no mock-up). The placeholder "will be added" sentence is removed. The service notice is reworded, because the site never calls `/transcribe`, so "Transcription is not affected" overstated what users get. | Live API runs, 19 Dec |
| Blog authorship and dates | `src/data/blogEditorial.js`. Visible byline ("ORYN Engine Editorial Team" → /about), Published and Last updated dates, an "About this article" box (contact, not-legal-advice note, revision history), and `dateModified` in the JSON-LD. **Displayed publish dates (28 Aug – 15 Oct) were earlier than each file's first git commit (22/26 Oct) and were replaced with the git dates.** | git log |
| References | A Sources list on all 10 articles (51 citations, mostly primary sources). Every URL was fetched; I re-checked 14 myself (all HTTP 200). Corrected statements: AWS Polly free tier; Coqui licence and maintenance; Bark VRAM; Puttaswamy wording; IT Act s.66D fine; FCC 2024 ruling and FTC rule; Spotify, Meta and TikTok policy lines; zero-shot sample length, embedding size and fine-tuning duration; 3 overgeneralisations softened. Removed the visible "REQUIRES OWNER VERIFICATION" placeholder. | — |
| Ad placement | AdSense script now loads only from `<AdUnit>` (`src/lib/adsense.js`), so only on `/`, `/blog`, `/blog/*`, after consent. Previously it loaded globally on every route after consent. | Headless test: 11 routes × 3 consent states. The script is absent on /register, /dashboard, /settings, /forgot-password, 404 and tool pages even with consent. Banner Accept shows the ads without a reload. |
| Bug in pending diff | `AboutPage.jsx` had lost the `{VOICE_CLONE.languagesRegistered.length}` value ("offers  output languages"). Restored. | Built HTML: "offers 17 output" |
| Sitemap | Same 20 URLs. `lastmod` set to 2026-12-19 for changed pages only. No URLs renamed or removed. | — |

## Tests
- `npm run build`: pass. Prerender (local Chrome via `PUPPETEER_EXECUTABLE_PATH`): 20/20. Without that variable, prerender skips locally.
- `eslint .`: 103 problems, against 111 at HEAD. Per-file comparison: **0 new**.
- No automated test suite exists.
- SEO, using a Vercel-like server: all 21 routes have 1 H1, correct canonical and 0 horizontal overflow. 404 is `noindex`. 10/10 posts show byline and sources.
- Live: ads.txt (www and apex), robots.txt and sitemap.xml return 200 with the correct types.
- Demos, driven through the real UI against the live backends:
  - TTS: **PASS** (WAV, 14 s).
  - Clone with sample Michael: **PASS** (upload → build → generate, WAV, 62 s).
  - Editor Basic: **PASS** (WAV, 26 s).
  - Caption: **FAIL** (backend `timeline_path` error).
  - These tests created 3 guest output files in the public Supabase bucket.

## Unresolved / owner action
1. **Caption renderer (C1) still broken for all 7 styles.** Six fail at video export (`timeline_path`); Hormozi fails with `KeyError: 'script_font'` (on 18 Dec it was `script_color`). Fix the Space, then render the demo video, add it, and set `renderingNotice` and `captionDemo.renderResult.ok`.
2. **No Google-certified CMP in the code.** Consent is a custom Accept/Decline banner, so EEA/UK/CH ad serving requires a certified TCF CMP. It can't be checked from outside (Funding Choices returns the same loader for any publisher ID). Enable AdSense → Privacy & messaging → European regulations (and US states) message. The custom banner must then stop gating `adsbygoogle.js`, or EEA visitors who decline will never see Google's message; that needs a small follow-up code change.
3. **Auto ads appears enabled** (AdSense injects a slot-less overlay `<ins>`). Pages with ad slots are now the only ones that load the script, but after SPA navigation from the blog to /register the script stays loaded. Disable Auto ads or add URL exclusions for app routes.
4. Named authors: none were invented. Add real names to `EDITORIAL_TEAM` if you want individual bylines.
5. Pre-existing: after hydration, every page has 2 identical `<title>` tags (also on production). Server HTML has 1.
6. The workspace re-render sends 11 parameters to `/generate`, which takes 12 (no `font_name`). Untested because rendering is broken.
7. Not verifiable by the agent, so left uncited: TikTok policy, the DPDP Rules 2025 timeline, and the two-line caption guideline. Legal review of the ethics article is still advised.
