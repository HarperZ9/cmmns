<p align="center">
  <img src="docs/media/banner-cmmns.svg" alt="The Commons (CMMNS): Local-first archival, provenance capture, and direct multi-site .mp4/.flac/transcript study pipeline." width="100%">
</p>

# CMMNS (The Commons)

Local-first archival and provenance capture extension plus direct multi-site `.mp4`/`.flac`/transcript study pipeline (`v3.11.0`, `178K+` indexed corpus, `19K+` comments, `AGPL-3.0-only` code / `CC-BY-4.0` data and docs). On social platforms (X, YouTube, Reddit, Facebook, Instagram, Bluesky, Threads, TikTok, and Mastodon servers you turn it on for), hovering a reply opens an evidence panel beside it: where the platform places the account, signs of coordination, posting cadence, argument structure, and fact-checker matches. On any other webpage, the universal page adapter captures structured metadata (`cmmns.page/1`, Schema.org, RSS/Atom, JSON data islands) and media into collision-free `daylight.sidecar/1` and `manifest-*.jsonl` records with SHA-256 capture receipts, and the offline CLI verifies Web and AI provenance surfaces (`agent-card.json`, `llms.txt`, JSON-LD, prompt-injection scan, and `engine-receipt/1`). On a phone, tap the post's CMMNS button. CMMNS, spoken "commons", was formerly Daylight Commons, and Radar before that. Releases from 3.9.0 name their files `cmmns-*`; earlier ones keep `radar-*`.

[Overview](https://harperz9.github.io/cmmns.html) ·
[Install guide](https://harperz9.github.io/cmmns/install.html) ·
[How it works](https://harperz9.github.io/cmmns/how-it-works.html) ·
[Transparency](https://harperz9.github.io/cmmns/transparency.html) ·
[Privacy](https://harperz9.github.io/cmmns/privacy.html) ·
[Store packaging checklist](docs/store/PACKAGING-CHECKLIST.md) ·
[llms.txt](llms.txt) ·
[CITATION.cff](CITATION.cff) ·
[funding.json](funding.json)

![CMMNS installed, a synthetic thread, a reply's window and its evidence, a lookup's receipts, and the saved chain checked offline](docs/demo/demo-install-to-verify.gif)

## Install

**One-command install (downloads the release archive, verifies `SHA256SUMS` fail-closed, unpacks the extension, and installs the `cmmns` CLI):**

Windows (PowerShell):
```powershell
irm https://raw.githubusercontent.com/HarperZ9/cmmns/main/install.ps1 | iex
```

Linux / macOS:
```sh
curl -fsSL https://raw.githubusercontent.com/HarperZ9/cmmns/main/install.sh | sh
```

Verify any site's AI and Web provenance surface offline (`agent-card.json`, `llms.txt`, Schema.org JSON-LD, hidden prompt-injection scan, and `engine-receipt/1` hashes):

```sh
node bin/radar.mjs provenance verify <site-dir> --origin https://harperz9.github.io/ --json
```

Then open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and select the printed `ext` folder (`%LOCALAPPDATA%\CMMNS\ext` on Windows, `~/.cmmns/ext` on Linux/macOS).

**Manual Chrome, Edge or Brave install**
1. Download `cmmns-chrome-<version>.zip` from the latest release and unzip it.
2. Open `chrome://extensions` (Edge: `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder.
4. Pick your sites on the first-run page and press **Start CMMNS**.

**Firefox (128 or later)**
1. Download `cmmns-firefox-<version>.xpi` from the latest release.
2. Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and pick the file.
   Firefox removes temporary add-ons on restart until a signed build is published.

To check a download, compare it with the signed `SHA256SUMS` from the same release, either on the
[install page](https://harperz9.github.io/cmmns/install.html) or offline with
`node scripts/verify-release.mjs <folder>`. Release key id `0e5e 1984 0565 840c 977e 0f03 6c9a c021`.

**Command line, no install step.** Unzip `cmmns-cli-<version>.zip` from a release and run it with
Node 22 or later on a saved thread or your own export:

```
node bin/radar.mjs analyze saved-thread.html
```

New here? [Quick start](docs/guide/QUICKSTART.md) has one short recipe per feature;
[Troubleshooting](docs/guide/TROUBLESHOOTING.md) and [questions and answers](docs/guide/FAQ.md)
cover the rest.

## What the window shows

- **Place:** where X labels the account as based, and a sign when a reply speaks as a local of
  somewhere else ("here in France" from an account labelled elsewhere). On Instagram and Facebook it
  uses what Meta shows when you open an account's "About this account" or a Page's "Page
  transparency". On Bluesky, which shows no location, it gives the join date and the labels
  Bluesky's moderation service applied.
- **Account:** age, renames, sign-up handles, follow patterns, Reddit karma for the account's age.
- **Posting:** a 24-hour posting clock, the last 14 days, the apps it posts from, reply speed.
- **Coordination:** the same text from several accounts, the same upload carried by many, wording
  that turns up in other threads you opened, replies that arrive in bursts.
- **Language:** slurs, calls for violence, dehumanising language, spam patterns and machine-writing
  signs, each with the words that matched. Rhetoric is read in English, French, Spanish, German,
  Portuguese, Italian, Arabic, Russian, Ukrainian, Chinese and Hindi (Devanagari and Latin spelling).
- **Sources:** who owns a linked outlet, and state links where a cited report or official document
  names the site or account.
- **Site cards:** rest the pointer on any link for the site's owner, owner type, founding year and
  country from Wikidata, any cited state link, and its fact-check record ("24 reviews by 13
  fact-checkers since 2017-03-03"). **Site card for this page** in the toolbar menu does the same for
  the site you are reading. Labels under Google, Bing and DuckDuckGo results can be turned on in the
  options.
- **Fact-checked claims:** when a post closely matches a claim a fact-checker has reviewed, the
  fact-checker's name, their rating in their own words and a link. About 19,000 reviews from 319
  fact-checkers ship inside the extension. A Community Note on a post is shown first.
- **Other coverage (off by default):** on a click, other outlets covering the same story, read from
  each outlet's own news feed. Pick outlets from a suggested list spanning 18 countries or add any
  RSS or Atom address.
- **Media:** media first uploaded long before the post that shows it, with reverse image search.
- **Launch campaigns (X, not measured yet):** on a launch post and its repost and quote lists, how
  the engagement compares with the account's own posts, shared bio templates and join-date waves,
  Paid partnership labels and unlabelled look-alike quotes, and accounts seen on other launches you
  opened.
- **Thread report:** whether the most extreme replies come mostly from flagged accounts, with 95%
  intervals. It says "skewed" only when the intervals do not overlap. A reply timeline shows when
  the replies arrived, with timing bursts marked, and **Save thread** keeps the loaded replies with
  their times and badges as one note or as JSON Lines on your computer.
- **History page:** the accounts and sites your threads keep leading back to.
- **Pressure lens (off by default):** urgency, shrinking the ask, a newcomer vouching, crediting both
  sides to close a dispute, "check it yourself" and "that's just noise", in messages from anyone.
  Held out, it was right on 8 of its 9 marks and found 8 of 47 moves, so silence is not a clean bill.

Each sign shows its measured precision from the evaluation in `project-docs/EVALUATION.md`, or "not
measured yet". The options page lists every sign with its figure. Every finding type is explained on
the [how it works page](https://harperz9.github.io/cmmns/how-it-works.html).

Keyboard: focus a post to open its window, <kbd>Alt</kbd>+<kbd>R</kbd> to move into it, arrow keys
between its tabs, <kbd>Esc</kbd> to close it.

## Quotes, counts, documents and corrections

Turn on **Discourse checks** in the options and the window adds five more, all on this device:
- **Where a quote comes from.** A quoted line is looked up in eleven public-domain works (Marcus
  Aurelius, Schopenhauer, Nietzsche, Plato, Dostoevsky, Epictetus) and in a sourced list of famous
  misquotes. It says found, close paraphrase, listed as misattributed, or not found, and not found
  proves nothing. A list of one-line sayings pinned on names is counted with its sources.
- **Accounts named after someone who died,** with the name in the handle or a word like "Quotes",
  from Wikidata. Names a living person shares are left out.
- **Counts with their sample size:** 45/50 gets its 95% interval, and two arms are compared.
- **The post's words against the pages it shows,** read from the images with "Read text in images"
  on: which of the post's terms are on which page, and which are on none.
- **Replies that bring a source or name an error,** ranked by the source, never by likes.

**Argument lens** (its own switch): the parts of an argument (premises, conclusions, turns) at the
words that join them, in five languages; the kind of claim each sentence makes; where a post goes
beyond what it states; and posts that rearrange their sources' facts. Details in
[project-docs/ARGUMENT-LENS.md](project-docs/ARGUMENT-LENS.md).

Each can be saved with its post as a study item. Held out, the quote finder named the right passage
for 8 of the 8 quotes it placed and found 8 of 11; details in
[project-docs/DISCOURSE.md](project-docs/DISCOURSE.md).

## Download, save, convert and keep media

Rest the pointer on any picture, GIF or video for a moment and a small **Download** button shows in its
corner, even where the site blocks right-click (Alt+Shift+D does the same from the keyboard). **Study**
keeps it in a study folder, and text posts and selections save as notes. Or right-click any picture, GIF
or video and choose **Download**: it lands in your Downloads folder in one
click, with its real type and a name from the page. X and Reddit posts get a quiet **Download** button
that saves every picture and video in the post, videos with their sound. **Download as GIF** makes a
real GIF from the MP4 that sites send in place of GIFs. **Copy** and **Copy link** sit beside it.
Other tools can use the same code: `import { assembleStream, encodeGif } from "cmmns/media"`
([project-docs/MEDIA-LIBRARY.md](project-docs/MEDIA-LIBRARY.md)).

To keep a file as evidence, right-click any image, GIF, video or audio and choose **Save to CMMNS**, or use **Save media from
this page** in the toolbar menu. A video the page streams is put together from its HLS or DASH
segments. Each file goes into an investigation case, with its SHA-256, address, page and time and an
optional Internet Archive copy, or into a moodboard with tags and notes. **Collections** shows them as
a grid. Protected media (DRM or encrypted streams) is never saved, and CMMNS says so.

**Capture as evidence** (right-click a picture, video or sound) saves the file and its note, a
picture of the visible page and a capture record: the file's SHA-256 before any words went in, what
the page showed, the time, and what the capture kept and lost, part by part. Each capture adds a
line to a hash chain in your browser; `cmmns capture verify <folder>` checks them all. Details:
[project-docs/EVIDENCE-CAPTURE.md](project-docs/EVIDENCE-CAPTURE.md).

**Save page as library** keeps a whole X profile, likes timeline, list or search, a Reddit user or
subreddit, or any webpage via the universal page adapter (`cmmns.page/1`, Schema.org, RSS/Atom, and
JSON data islands) as one folder: each item is saved with its files and `daylight.sidecar/1` note,
collision-free `manifest-*.jsonl` exports track bulk saves with configurable limits, and `index.jsonl`
lists every file's SHA-256. Come back later and it carries on where it stopped. In the unpacked build,
**Scroll to the end** fills it for you, up to a cap. `cmmns case add-library <folder>` adds every post
to a case with its hashes checked. When the subject is a person, the tools show measured and quoted
evidence with links and never label the person. Details:
[project-docs/LIBRARY-CAPTURE.md](project-docs/LIBRARY-CAPTURE.md) and
[project-docs/SIDECAR-FORMAT.md](project-docs/SIDECAR-FORMAT.md).

**Study boards** turn a moodboard or a folder of saves into numbered plates with their source,
author, time and link: a book with running heads and captions, a grid, or a timeline in posted order.
Print it, save it as one web page, or keep it as a folder with a SHA-256 manifest. On the command
line, `cmmns board make Downloads/CMMNS --title "Shore" --layout book --pdf` does the same, and
adds an evidence layout for a case. Details: [project-docs/STUDY-BOARDS.md](project-docs/STUDY-BOARDS.md).

**Convert or compress a file** changes pictures among PNG, JPEG, WebP and AVIF, turns a GIF into MP4
or WebM, makes video smaller as WebM or MP4, and turns sound into Opus. It runs in your browser with no
upload, shows the size before and after, and keeps a hash chain from every copy to the original. On
the command line, `cmmns media convert clip.gif --to mp4` and `cmmns media compress talk.mp4
--max-height 720` do the same with ffmpeg. Details: [project-docs/MEDIA-TOOLKIT.md](project-docs/MEDIA-TOOLKIT.md).

**Block ads and trackers**, off until you turn it on, uses EasyList and EasyPrivacy in your browser's
own blocking engine, with **Allow ads on this site** in the toolbar menu.

## What it sends and keeps

CMMNS reads what the site shows you and requests account details only from the site you
are on. Two features reach further, and only after you turn them on and click: Other coverage reads
the feeds of the outlets you chose, and evidence lookups send the repository names and domains a post
links to GitHub, RDAP and the Internet Archive. Account details stay in your browser for 14 days and
thread history for 60, both adjustable, and **Clear all CMMNS data** removes everything.
Details are in [PRIVACY.md](PRIVACY.md).

## Options

Open the toolbar popup and choose **Options**, or right-click the icon. You can switch it off per
site or pause it everywhere, hide areas of the window, stop automatic reading, set retention, clear
everything, reduce motion and enlarge text.

## One unified 5-flagship ecosystem

The Commons (`HarperZ9/cmmns`) is the local-first archival and study-intake flagship of one connected 5-flagship organism anchored at [harperz9.github.io](https://harperz9.github.io/):

<p align="center">
  <a href="https://harperz9.github.io/">
    <img src="docs/media/ecosystem-plate.svg" alt="Unified 5-Flagship Ecosystem Architecture: BuildLang 2.0.0, The Playground (Superframe), The Flywheel, The Commons (CMMNS), and harperz9.github.io" width="100%">
  </a>
</p>

- **Powered by [BuildLang (`HarperZ9/buildlang`, `buildc 2.0.0`)](https://github.com/HarperZ9/buildlang):** Self-hosted in BuildLang (with the entire tool ecosystem actively compiling into native BuildLang 2.0.0), `BuildDB`/`BuildQL` (`qdb`) indexes the `178K+` captured study corpus, `19K+` comments, `356K+` corpus pointers, and `4.44M+` turns, while compiled BuildLang WASM verification kernels run directly in browser and Node V8 with zero external dependencies.
- **Verified by [The Flywheel (`HarperZ9/flywheel`)](https://github.com/HarperZ9/flywheel):** Every capture bundle and `.mp4`/`.flac`/transcript study record seals into `engine-receipt/1` trails auditable alongside `durable_log_rag` (`N76`/`N82`, `100%` Recall-at-1) and `28/28` native audit.
- **Connected to [The Playground (`HarperZ9/superframe`)](https://github.com/HarperZ9/superframe) and [harperz9.github.io](https://harperz9.github.io/):** Shared provenance schemas, study boards, and the unified front-door map ([HarperZ9/workspace](https://github.com/HarperZ9/workspace)).

## Verified BuildLang Kernels, WASM Bridges, and RFC 6962 Provenance

- **40 Pure-OSI `MIT` BuildLang Verification Kernels (`kernels/`, `#134..#139`):** Live on `origin/main` covering quorum consensus, source audit, surge reallocation, accessibility, and civic governance with `0` third-party runtime dependencies (`buildc check kernels`, `0` errors).
- **Browser and Node V8 WebAssembly Verification Bridges (`#140`, `#141`, `c74939f`):** Zero-dependency pure-OSI `MIT` WebAssembly loaders (`kernels/wasm-bridge-v3/` with `12` modules in `69.46 KB`, and `kernels/wasm-bridge-v4/` with `16` modules in `111.73 KB <= 125 KB` adding Zero-C `0`-import BuildOS triad, compositor, input/audio, and `CS-024` rare-tail verifiers) with `0` Node imports, `0` network calls, WebCrypto SHA-256 verification before compile, and `1,772/1,772` passing repository tests (`tests/wasm-bridge-v3.test.js`, `tests/wasm-bridge-v4.test.js`).
- **Lawful Public-Record CIB RFC 6962 Merkle Provenance (`#133`) and `11/11` OSS Gold Standard:** Deterministic `O(N log N)` Merkle inclusion and consistency proofs (`28/28` proofs) paired with a fail-closed PII firewall, `REUSE.toml` SPDX coverage, DCO sign-off, `SECURITY.md`, `GOVERNANCE.md`, `CITATION.cff`, `codemeta.json`, and FLOSS/fund v1.0.0 `funding.json` (`#131`).

## Verified and Scope Limits

- **Live `origin/main` anchor (`c74939f`, `F1`, `G9`, `N49`, `N52`, `N53`, `I16`):** Verification runs locally in `O(N log N)` Merkle time on one CPU (`< 128 MB` RAM, `< 10 s` wall clock, zero server telemetry), passing `SIG-058` checks alongside `buildlang`, `superframe`, and `flywheel` in the unified 15-repo SBOM (`100%` of `9/9` governance lane signals covered vs `0%` unverified baselines). Planted failing tests and negative controls reject corrupted WASM magic, tampered SHA-256 digests, forged Merkle siblings, colluding minority quorums, and PII strings fail-closed.
- **Offline staging boundary:** No Git tag `v1.4.0` or browser store upload has been cut automatically.

Adapter and measurement limits:

- Platform location labels can be wrong. VPNs and travel move them, and users can broaden them to a
  region.
- Local-claim patterns cover English and some French. Other languages read as "no claim".
- It sees only the replies the site rendered, in the site's order.
- On Mastodon it runs on a server only after you open it, click the CMMNS button and
  allow it. Options lists the servers and takes access back.
- TikTok comments are not checked live yet. A site redesign can break any adapter until the next
  update.

## Command line and API

The same rules run on your own files:

```
node bin/radar.mjs analyze saved-thread.html        # a saved X or Reddit thread, thread JSON,
node bin/radar.mjs analyze tweets.js --json         # or your X, Reddit, Mastodon or Bluesky export
node bin/radar.mjs analyze thread.json --bundle out.json
node bin/radar.mjs analyze thread.json --bundle out.json --carrier-safe   # one-time key, day only
node bin/radar.mjs verify out.json                  # check a signed bundle offline
node bin/radar.mjs verify evidence-chain.json       # or an evidence chain saved in the extension
node bin/radar.mjs export evidence-chain.json --profile legal --out dossier --receipt
node bin/radar.mjs media convert photo.png --to webp   # with ffmpeg; writes photo.webp.lineage.json
```

`export` writes a saved evidence chain into a new folder in one of four layouts: `legal` (numbered
exhibits, a chain-of-custody log, cited definitions and verifier steps, as Markdown), `technical`
(W3C PROV and the raw observations), `journalistic` (a write-up with a sourcing note per line, plus
`--reply replies.json` and `--corrections corrections.json`) and `research` (JSON lines with fixed
train, dev and test splits, Croissant metadata and a datasheet). Passing `--receipt` also attaches
deterministic Web Crypto `commons-digest/1` and fail-closed `engine-receipt/1` capture receipts
verified offline by `verify`. Exports hold identifiers, hashes and extracted features, with private
accounts as pseudonyms. A chain that fails its check is refused.

In the extension, the toolbar popup's **Analyse a file** does the same. Code can import
`src/core/api.js`: `analyzeThread`, `analyzeText`, `checkMedia` and `siteInfo` return evidence that
fits `schema/evidence.v2.json`. The API, schema and bundle format are in
[project-docs/INTEGRATION.md](project-docs/INTEGRATION.md).

## Investigate: case folders

`cmmns case` keeps an investigation in one folder with its own git history: each source captured
with its hash, access time and Wayback copy; each claim on a rung (documented, inference, unproven,
contradicted) with its source; the chain from a retelling back to its origin with a word diff per
hop; a timeline with gaps and contradictions flagged; who quoted or replied to whom; ranked leads;
and deleted, edited, sealed and missing records. Exports verify offline.

```
node bin/radar.mjs case init "Harbour sale"     # a new folder, harbour-sale/, with its own git repo
node bin/radar.mjs case add https://example.org/council-minutes --case harbour-sale   # capture, hash, archive
node bin/radar.mjs case claim "The council voted 7-2 to sell" --source S01 --rung documented --case harbour-sale
node bin/radar.mjs case trace C01 --case harbour-sale            # origin, retellings, independent origins
node bin/radar.mjs case export --profile newsroom --case harbour-sale   # signed dossier in exports/
```

`case run <screenshots/ | urls.txt | URL | "a claim">` does all of it with nobody at the keyboard:
it transcribes screenshots, captures and archives every source, proposes claims with their spans,
looks for the primary record behind each one, traces drift, builds the timeline and network, ranks
leads, logs absences, runs the reading and writes the dossier in all three profiles. It resumes
after a crash. A model is optional; without one, rules propose and a person accepts or rejects each
item with `case review`. `case watch` re-checks captures and leads on a schedule you set. The
extension's popup has **Add to case**, which keeps the page's address in your browser for
`case add case-inbox.jsonl`.

Private accounts appear as pseudonyms in every export unless marked public figures, pages behind a
login are never captured, and only the fetches and archive requests you start leave your machine.
The format, pipeline and a test against a hand-built case are in
[project-docs/INVESTIGATE.md](project-docs/INVESTIGATE.md); a worked example is in
[examples/musk-ukraine-case](examples/musk-ukraine-case).

## Develop

```
npm test                 # every test
npm run build            # rebuild src/ext/core.bundle.js from src/core
npm run build:check      # verify double-build SHA-256 bundle reproducibility
npm run ci               # exactly what GitHub Actions runs
npm run package          # dist/cmmns-chrome-<v>.zip, the two Firefox xpis, dist/SHA256SUMS
npm run release          # a signed release folder with a git bundle (key kept outside the repo)
node scripts/serve.mjs   # the fixture thread at http://127.0.0.1:8742/tests/fixtures/thread.html
```

To run from source, load `src/ext` as an unpacked extension. Design notes are in
`project-docs/DESIGN.md`. Icons are drawn by `scripts/render-icons.py` from `assets/icons/`.

## Responsible use and legal

CMMNS distills: it takes material apart into its cleanest measurable parts, each part
sourced and measured, so you can build your own understanding and new work from them. These pages
say how to use it well and where the project stands. Each is a draft awaiting a lawyer's review:
none is in force or part of CMMNS' terms yet.

- [Acceptable use](ACCEPTABLE-USE.md): what it is for, the few uses the project does not support,
  and what happens on a misuse report.
- [Responsible use](RESPONSIBLE-USE.md): verification, reading a record, fair quotation, right of
  reply and source protection, for journalists, researchers and creators.
- [Creators and IP](CREATORS-AND-IP.md): how study and decomposition treat other people's work.
- [Platform capture](PLATFORM-CAPTURE.md): what it reads and saves on each site, and your part under
  each site's terms.
- [Data protection](DATA-PROTECTION.md): who the controller is, every network request in the code,
  and the exemptions for personal, journalistic and research use.
- [Requests from people named or shown](SUBJECT-REQUESTS.md): corrections, objections and removals.
- [Legal notice](LEGAL-NOTICE.md): warranty, liability, no advice, and the project's name.

## Licence

The extension and CLI code are under the [GNU Affero General Public License v3.0 only](LICENSE), and the standalone BuildLang verification kernels and WebAssembly bridges under `kernels/` (`#134..#141`) are licensed under the pure OSI-approved MIT License. The data tables, the
definition catalogue, the schemas and the documentation are under
[Creative Commons Attribution 4.0](LICENSES/CC-BY-4.0.txt). `REUSE.toml` maps every file to its
licence, and [THIRD-PARTY.md](THIRD-PARTY.md) lists the parts with their own terms. Contributions
come in under the [Developer Certificate of Origin](CONTRIBUTING.md). Governance is in
[GOVERNANCE.md](GOVERNANCE.md).

If you redistribute CMMNS, including through a browser store, ship `LICENSE.txt` (every
package from `npm run package` includes it), offer the complete source and build scripts for the
exact version, keep the copyright and licence notices, and mark your changes.

The outlet and state tables come from Wikidata (CC0) and the public documents listed in
`data/state-reports.README.md`. The fact-check table comes from the Data Commons ClaimReview feed
(CC BY 4.0), credited to each fact-checker in the window. Hanken Grotesk and JetBrains Mono are under
the SIL Open Font License 1.1.
