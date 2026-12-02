<!-- writing-profile: readme -->
# Getting Started, Developer Architecture, and Domain Migration Guide (`CMMNS v3.12.0` and `Articulate v0.19.1`)

**Protecting the shared civic commons.** CMMNS (`v3.12.0`, spoken "commons", `1,800/1,800` tests pass) gives readers, journalists, researchers, and developers local-first provenance, Daylight (`53,000+` indexed local-first captures), primary-record tracing, and clean-room multimodal study without platform gatekeeping or server telemetry. Paired with **Articulate** (`v0.19.1`, `17`-tool register-adaptive writing and STE engine, OSI-approved MIT License), it covers both halves of public evidence: verifying what arrives from the web and sharpening the prose you publish back to it.

---

## Part 1: Plain-Spoken User Walkthrough

### 1. Install the Browser Extension and CLI in One Command

The release installer downloads the latest build, checks `SHA256SUMS` fail-closed, unpacks the Manifest V3 browser extension, and places the `cmmns` CLI on your `PATH`.

```powershell
# Windows (PowerShell 5.1+)
irm https://raw.githubusercontent.com/HarperZ9/cmmns/main/install.ps1 | iex
```

```sh
# Linux and macOS
curl -fsSL https://raw.githubusercontent.com/HarperZ9/cmmns/main/install.sh | sh
```

Load the unpacked extension in Chrome, Edge, or Brave:
1. Open `chrome://extensions` (or `edge://extensions`) and toggle **Developer mode** on.
2. Click **Load unpacked** and select `%LOCALAPPDATA%\CMMNS\ext` (Windows) or `~/.cmmns/ext` (Linux and macOS).
3. On Firefox 128+, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and select `cmmns-firefox-<version>.xpi`.

### 2. Inspect Replies, Site Ownership, and Thread Skew in Your Browser

1. Open a thread on X, YouTube, Reddit, Bluesky, Facebook, Instagram, Threads, TikTok, or an enabled Mastodon server.
2. Rest your pointer on any reply (or focus it and press `Alt+R` on the keyboard).
3. Browse the evidence tabs: **Place**, **Account**, **Posting**, **Coordination**, **Language**, and **Sources**. Every indicator displays its measured precision from `project-docs/EVALUATION.md` (for example, `8/9` precision on held-out Pressure Lens marks, `8/8` placed passages on Quote Finder) or states `not measured yet`.
4. Click the side **CMMNS** panel heading to read the full **Thread report** with 95% confidence intervals; CMMNS marks a thread `skewed` only when intervals do not overlap.
5. Rest your pointer on any outbound news link (or choose **Site card for this page** in the toolbar menu) to inspect Wikidata ownership, founding year, state-report citations, and `19,000` ClaimReview fact-check entries from `319` organizations.

### 3. Capture Webpages, Media, and Investigation Cases Locally

- **One-click media & page saves:** Hover any image, GIF, or video for its **Download** or **Study** button, or choose **Save page as library** in the popup to archive an entire profile, thread, or article (`cmmns.page/1`, Schema.org, RSS/Atom, JSON data islands) into `daylight.sidecar/1` and `manifest-*.jsonl` records with SHA-256 hashes. Protected DRM or paywalled streams are never saved, and CMMNS states why.
- **Evidence chains & offline verification:** Right-click media and choose **Capture as evidence** to seal raw bytes, visible page state, and timestamps into your browser's hash chain, then verify any folder from the terminal:

```sh
cmmns capture verify ./saved-captures
cmmns sidecar check ./saved-library
```

- **Case workbench (`cmmns case`):** Keep a full investigation inside a self-contained Git repository and export newsroom, legal, technical W3C PROV, or Croissant research dossiers:

```sh
cmmns case init "Harbour sale"
cmmns case add https://example.org/council-minutes --case harbour-sale
cmmns case claim "The council voted 7-2 to sell" --source S01 --rung documented --case harbour-sale
cmmns case trace C01 --case harbour-sale
cmmns case export --profile newsroom --case harbour-sale
```

- **Study boards:** Turn any folder of captures into a printable plate book, grid, or chronological evidence timeline:

```sh
cmmns board make ./saved-library --title "Harbour Study" --layout book --pdf
```

### 4. Lint Your Own Writing Locally with Articulate

Install Articulate alongside CMMNS to check reports, dossiers, and READMEs locally with zero model calls or cloud uploads:

```sh
python -m pip install articulate-writing
articulate check README.md --profile readme --gate
```

---

## Part 2: Developer Architecture and Runtime Walkthrough

### 1. Repository Layout (`v3.12.0`, Zero Runtime npm Dependencies)

| Directory / Module | License | Technical Role |
| :-- | :-- | :-- |
| `src/core/` & `src/ext/` | `AGPL-3.0-only` | Browser MV3 extension, universal page adapter (`cmmns.page/1`), `api.js` (`analyzeThread`, `analyzeText`, `checkMedia`, `siteInfo`), `cib-merkle-provenance.js` (RFC 6962 Merkle + PII firewall), and Web Crypto `engine-receipt/1` sealing. |
| `bin/radar.mjs` & `bin/lib/` | `AGPL-3.0-only` | Pure Node 22+ stdlib CLI (`cmmns`, `daylight`, `radar`): `analyze`, `verify`, `capture verify`, `provenance verify`, `provenance cib-verify`, `media`, `board`, `export`, and `case`. |
| `kernels/` (`#134..#139`) | `MIT` | `40` standalone BuildLang verification kernels (`buildc check kernels`, `0` errors) covering quorum consensus, citation decay, source audit, surge reallocation, and civic governance. |
| `kernels/wasm-bridge-v3..v8/` (`#140..#146`) | `MIT` | `32` compiled BuildLang `.wasm` modules (`600.72 KB <= 625 KB` budget in Bridge V8) with `0` external deps, `0` network calls, and WebCrypto SHA-256 verification before `WebAssembly.compile`. |
| `pipeline/` (`#150`, `#152`) | `AGPL-3.0-only` | `media-fetch-and-study.mjs` (direct multi-site + YouTube `.mp4`/`.flac`/`.vtt` fetcher refusing DRM/paywalls/auth/CAPTCHAs) piped into `auto-study-hook.mjs` (`CMMNS -> Gather -> Distill -> Study`, read-only `executed: false`). |
| `extension/`, `relay/`, `mcp/` (`#148..#151`) | `AGPL-3.0-only` | Opt-in `127.0.0.1` explicit-approval workstation bridge (`#148`), live Chrome relay + `accountable-surface` handoff (`#149`), and Discord Bot slash commands + JSON-RPC 2.0 MCP server (`#151`). |

### 2. Programmatic JavaScript ESM API (`cmmns`)

Every core analyzer runs in Node 22+ or browsers with zero external dependencies:

```js
import { analyzeThread, analyzeText, siteInfo } from "./src/core/api.js";
import { verifyCibBundleFile } from "./bin/lib/cib-provenance-verify.mjs";

const note = analyzeText(" Official report at https://example.org/budget.pdf ", {
  id: "post-1",
  links: ["https://example.org/budget.pdf"],
});
console.log(note);
```

### 3. Verify Web/AI Surfaces and RFC 6962 CIB Merkle Bundles Offline

```sh
# Audit a static site or export directory for agent-card.json, llms.txt, JSON-LD,
# hidden prompt-injection spans, and engine-receipt/1 digests:
node bin/radar.mjs provenance verify ./site-export --origin https://harperz9.github.io/ --json

# Verify an RFC 6962 public-record Merkle bundle (inclusion proofs, consistency proofs,
# citation chain, engine-receipt/1, and fail-closed PII / private-targeting firewall):
node bin/radar.mjs provenance cib-verify ./bundle.cib.json --json
```

### 4. Run the 32-Module Browser/V8 WebAssembly Bridge V8 and Full CI Suite

```sh
# Verify all 32 pure-OSI MIT BuildLang WASM modules (WebCrypto SHA-256 pre-compile check)
node kernels/wasm-bridge-v8/cmmns_wasm_bridge_v8.test.mjs

# Run the direct multi-site .mp4/.flac/transcript fetcher + auto-study tests
node --test tests/media-fetch-and-study.test.js tests/auto-study-hook.test.js

# Run full build reproducibility and repository CI
npm run build:check
npm run ci
```

---

## Part 3: Domain Migration Playbooks

### 1. From Opaque Platform Moderation & Engagement Feeds to Local `CMMNS` Evidence

**Legacy bottleneck:** Social platforms rank replies by engagement velocity, hide moderation heuristics behind proprietary servers, and provide no exportable record when posts change or disappear.

**CMMNS migration:**
1. Keep reading on the open web with the MV3 extension active locally; zero browsing history leaves your device.
2. Replace opaque "trust scores" with transparent, cited observations (`schema/evidence.v2.json`): every signal names the exact words, timestamps, or Wikidata/ClaimReview records that triggered it alongside its held-out precision.
3. Use `cmmns analyze saved-thread.html --bundle out.json --carrier-safe` to sign an anonymized, day-stamped evidence bundle with a one-time key when source protection matters.

---

### 2. From Cloud C2PA Signing Silos to Offline RFC 6962 `cib-verify` & `provenance verify`

**Legacy bottleneck:** Cloud provenance services require vendor API keys, strip social-thread context on re-encode, do not scan for accidentally bundled PII, and leave AI-facing web surfaces (`llms.txt`, `agent-card.json`, hidden DOM text) unchecked.

**CMMNS migration:**
1. Seal public-record observations with `src/core/cib-merkle-provenance.js` (`cmmns.cib-merkle-provenance/1`), which builds deterministic RFC 6962 `0x00`-leaf / `0x01`-interior SHA-256 Merkle trees in `O(N log N)` time (`28/28` inclusion and consistency proofs).
2. Let the built-in privacy firewall reject residential addresses, emails, phone numbers, SSNs, private IPs, secret tokens, and private-individual targeting keys (`stalk_target`, `dox_target`, `private_dm`) fail-closed before any bundle exports.
3. Run `cmmns provenance verify <site-dir>` in CI to verify `agent-card.json`, `llms.txt`, Schema.org JSON-LD, hidden prompt-injection resistance, and `engine-receipt/1` hashes offline.

---

### 3. From Manual Archiving & Ad-Hoc `yt-dlp` Scripts to the `CMMNS -> Gather -> Distill -> Study` Pipeline (`N101`)

**Legacy bottleneck:** Manual screenshot folders and raw media download scripts lose source URLs, skip SHA-256 hashing before metadata extraction, and leave thousands of files unsearchable.

**CMMNS + BuildLang migration:**
1. Use `cmmns media fetch <url> --full` or `pipeline/media-fetch-and-study.mjs` (`#152`) on openly accessible pages and video platforms; DRM, paywalls, login walls, and CAPTCHAs fail closed by design.
2. Pipe captures automatically through `pipeline/auto-study-hook.mjs` (`#150`, strictly read-only Layer-0 dissection with `executed: false`), sealing `SOURCE.txt` and `SHA256SUMS.txt` into `engine-receipt/1` trails.
3. Index large archives through BuildLang `N101` typed `bld_code` descriptors and `BuildDB`/`BuildQL` (`qdb`, `15.44x` faster than SQLite), proven at `465,147` multimodal records (`168,862` photos, `5,301` videos, `3,135` audio tracks, and `287,849` documents).

---

### 4. From Cloud Grammar Extensions & AI Detectors to Local `Articulate` (`v0.19.1`)

**Legacy bottleneck:** Browser grammar plugins stream private drafts to vendor servers, while black-box "AI detectors" misclassify human authors (in Articulate's published evaluation across `183` known-origin texts, structural tell counts flagged `57` of `75` human texts alongside `84` of `84` AI texts).

**Articulate migration:**
1. Install locally (`pip install articulate-writing`, Python stdlib only, OSI `MIT`).
2. Enforce register-matched profiles (`readme`, `procedure`, `research`, `legal`, `personal_email`) in pre-commit hooks or CI (`articulate check <file> --profile readme --gate`) to catch em dashes, marketing adjectives, stacked hedges, and nominalizations by exact line number.
3. Improve prose craft directly while relying on cryptographic provenance (`engine-receipt/1`, RFC 6962 `cib-verify`) rather than stylometry to establish authorship and origin.
