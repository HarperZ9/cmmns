#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 Zain Dana Harper and the CMMNS contributors
// SPDX-License-Identifier: AGPL-3.0-only
//
// CMMNS / Gather direct multi-site and YouTube (.mp4 / .flac / .vtt / .txt) fetcher + Study hook.
// Pure Node stdlib ESM (zero npm dependencies). Orchestrates yt-dlp + ffmpeg when on PATH for
// openly accessible video platforms, or direct HTTP(S) download for .mp4/.flac/.wav/.mp3/.pdf/.png/
// .jpg/.webp/.zip/.json/.md/.html, seals SOURCE.txt + SHA256SUMS.txt, and pipes into
// pipeline/auto-study-hook.mjs (strictly read-only Layer-0 dissection, executed: false).
// Never circumvents DRM, paywalls, auth gates, or CAPTCHAs; never executes downloaded payloads.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  processBundle,
  sha256Hex,
  verifyBundleSeals,
} from "./auto-study-hook.mjs";

export const FETCH_PLAN_SCHEMA = "cmmns-media-fetch-plan/1";

export const DIRECT_ALLOWED_EXTS = Object.freeze([
  ".mp4", ".flac", ".wav", ".mp3", ".pdf", ".png", ".jpg", ".jpeg", ".webp",
  ".zip", ".json", ".md", ".html", ".txt", ".vtt", ".wasm", ".elf", ".exe", ".glb",
]);

const VIDEO_PLATFORM_HOSTS = [
  /(^|\.)youtube\.com$/i,
  /(^|\.)youtu\.be$/i,
  /(^|\.)vimeo\.com$/i,
  /(^|\.)dailymotion\.com$/i,
  /(^|\.)twitch\.tv$/i,
];

const DRM_OR_PAYWALL_RE = /(widevine|playready|fairplay|drm|netflix\.com|disneyplus\.com|hulu\.com|max\.com|primevideo\.com|spotify\.com\/track|patreon\.com\/posts\/.*locked|paywall|subscriber-only)/i;
const AUTH_GATED_RE = /(\/login\b|\/signin\b|\/auth\b|\/oauth\b|accounts\.google\.com|\/account\/|\/checkout\b)/i;
const CAPTCHA_RE = /(captcha|recaptcha|hcaptcha|turnstile|challenges\.cloudflare\.com|verify-human)/i;

const MIME_TO_EXT = {
  "video/mp4": ".mp4",
  "audio/flac": ".flac",
  "audio/x-flac": ".flac",
  "audio/wav": ".wav",
  "audio/mpeg": ".mp3",
  "application/pdf": ".pdf",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "application/zip": ".zip",
  "application/json": ".json",
  "text/markdown": ".md",
  "text/html": ".html",
  "text/plain": ".txt",
  "text/vtt": ".vtt",
  "application/wasm": ".wasm",
  "application/octet-stream": ".bin",
};

export function isVideoPlatformUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ""));
    return VIDEO_PLATFORM_HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

export function sanitizeOutputFilename(name) {
  const s = String(name || "").trim();
  if (!s || s.includes("\0") || s.includes("..") || s.includes("/") || s.includes("\\") || /^[A-Za-z]:/.test(s)) {
    return { ok: false, reason: "path_traversal_refused", detail: `Unsafe filename rejected: ${s}` };
  }
  const clean = s.replace(/[^A-Za-z0-9._-]/g, "_");
  if (!clean || clean === "." || clean === "..") {
    return { ok: false, reason: "path_traversal_refused", detail: "Empty sanitized filename" };
  }
  return { ok: true, filename: clean };
}

export function checkFetchPolicy(rawUrl, options = {}) {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    return { ok: false, reason: "invalid_url", detail: "URL is required" };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: "invalid_url", detail: "Malformed URL" };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, reason: "disallowed_scheme", detail: `Scheme ${parsed.protocol} is refused` };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: "credentials_refused", detail: "URLs with embedded credentials are refused fail-closed" };
  }
  if (options.drmProtected === true || DRM_OR_PAYWALL_RE.test(parsed.href)) {
    return { ok: false, reason: "drm_or_paywall_refused", detail: "DRM-protected or paywalled content is refused fail-closed" };
  }
  if (options.authGated === true || AUTH_GATED_RE.test(parsed.href)) {
    return { ok: false, reason: "auth_gated_refused", detail: "Auth-gated or login URL is refused fail-closed" };
  }
  if (options.hasCaptcha === true || CAPTCHA_RE.test(parsed.href)) {
    return { ok: false, reason: "captcha_refused", detail: "CAPTCHA-gated URL is refused fail-closed" };
  }
  return { ok: true, parsed };
}

export function vttToPlainText(vttContent) {
  const lines = String(vttContent || "").split(/\r?\n/);
  const out = [];
  let prev = "";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line === "WEBVTT" || /^NOTE\b/i.test(line) || /^\d+$/.test(line)) continue;
    if (/^\d{2}:\d{2}:\d{2}\.\d{3}\s*-->\s*\d{2}:\d{2}:\d{2}\.\d{3}/.test(line)) continue;
    if (/^\d{2}:\d{2}\.\d{3}\s*-->\s*\d{2}:\d{2}\.\d{3}/.test(line)) continue;
    const clean = line.replace(/<[^>]+>/g, "").trim();
    if (clean && clean !== prev) {
      out.push(clean);
      prev = clean;
    }
  }
  return `${out.join("\n")}${out.length ? "\n" : ""}`;
}

export function writeSha256SumsTxt(outDir) {
  const skip = new Set(["SHA256SUMS.txt", "SHA256SUMS", "SOURCE.txt", "study.md", "study.json", "routing_manifest.json", "mcp_dispatch_plan.json"]);
  const entries = [];
  function walk(dir) {
    for (const ent of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, ent.name);
      const rel = path.relative(outDir, full).split(path.sep).join("/");
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile() && !skip.has(rel)) {
        entries.push({ rel, sha256: sha256Hex(readFileSync(full)) });
      }
    }
  }
  walk(outDir);
  const text = `${entries.map((e) => `${e.sha256}  ${e.rel}`).join("\n")}${entries.length ? "\n" : ""}`;
  writeFileSync(path.join(outDir, "SHA256SUMS.txt"), text, "utf8");
  return { count: entries.length, sha256sums_txt_digest: sha256Hex(text), entries };
}

export function planMediaFetch(rawUrl, outDir, options = {}) {
  const policy = checkFetchPolicy(rawUrl, options);
  if (!policy.ok) return { ok: false, verdict: "REFUSE", reason: policy.reason, detail: policy.detail };
  const parsed = policy.parsed;
  const resolvedOut = path.resolve(String(outDir || "."));

  if (options.filename) {
    const safe = sanitizeOutputFilename(options.filename);
    if (!safe.ok) return { ok: false, verdict: "REFUSE", reason: safe.reason, detail: safe.detail };
  }

  if (isVideoPlatformUrl(parsed.href)) {
    const playlistFlag = options.playlist === true ? "--yes-playlist" : "--no-playlist";
    const baseName = options.filename ? sanitizeOutputFilename(options.filename).filename.replace(/\.[^.]+$/, "") : "video";
    const mp4Path = path.join(resolvedOut, `${baseName}.mp4`);
    const flacPath = path.join(resolvedOut, `${baseName}.flac`);
    const ytdlpArgs = [
      playlistFlag,
      "--no-exec",
      "-f", "bv*[vcodec^=avc1]+ba[ext=m4a]/b[ext=mp4]/b",
      "--merge-output-format", "mp4",
      "--write-subs",
      "--write-auto-subs",
      "--sub-format", "vtt",
      "--convert-subs", "vtt",
      "--write-thumbnail",
      "--convert-thumbnails", "jpg",
      "-o", path.join(resolvedOut, `${baseName}.%(ext)s`),
      parsed.href,
    ];
    const ffmpegArgs = ["-y", "-i", mp4Path, "-vn", "-c:a", "flac", flacPath];
    return {
      ok: true,
      schema: FETCH_PLAN_SCHEMA,
      route: "yt-dlp+ffmpeg",
      url: parsed.href,
      outDir: resolvedOut,
      execute_downloaded_payloads: false,
      playlist_enabled: options.playlist === true,
      commands: [
        { bin: "yt-dlp", args: ytdlpArgs },
        { bin: "ffmpeg", args: ffmpegArgs },
      ],
      expected_outputs: [
        `${baseName}.mp4`,
        `${baseName}.flac`,
        `${baseName}.vtt`,
        `${baseName}.txt`,
        `${baseName}.jpg`,
        "SOURCE.txt",
        "SHA256SUMS.txt",
      ],
    };
  }

  const rawBase = options.filename || path.basename(parsed.pathname) || "download.bin";
  const safe = sanitizeOutputFilename(rawBase);
  if (!safe.ok) return { ok: false, verdict: "REFUSE", reason: safe.reason, detail: safe.detail };

  return {
    ok: true,
    schema: FETCH_PLAN_SCHEMA,
    route: "direct-http",
    url: parsed.href,
    outDir: resolvedOut,
    filename: safe.filename,
    execute_downloaded_payloads: false,
    commands: [],
    expected_outputs: [safe.filename, "SOURCE.txt", "SHA256SUMS.txt"],
  };
}

export async function fetchAndStudy(rawUrl, outDir, options = {}) {
  const plan = planMediaFetch(rawUrl, outDir, options);
  if (!plan.ok) return plan;
  if (options.dryRun === true || options.planOnly === true) {
    return { ok: true, verdict: "PLAN_ONLY", plan };
  }

  mkdirSync(plan.outDir, { recursive: true });
  const intakeIso = options.intakeIso || new Date().toISOString();

  if (plan.route === "yt-dlp+ffmpeg") {
    const execFn = options.execFileSyncImpl || execFileSync;
    const [ytCmd, ffCmd] = plan.commands;
    execFn(ytCmd.bin, ytCmd.args, { stdio: "pipe" });
    const mp4Target = ffCmd.args[2];
    if (existsSync(mp4Target)) {
      execFn(ffCmd.bin, ffCmd.args, { stdio: "pipe" });
    }
    for (const f of readdirSync(plan.outDir)) {
      if (f.toLowerCase().endsWith(".vtt")) {
        const txt = vttToPlainText(readFileSync(path.join(plan.outDir, f), "utf8"));
        writeFileSync(path.join(plan.outDir, f.replace(/\.vtt$/i, ".txt")), txt, "utf8");
      }
    }
  } else {
    const fetchImpl = options.fetchImpl || globalThis.fetch;
    const res = await fetchImpl(plan.url, { redirect: "follow" });
    if (!res.ok) {
      return { ok: false, verdict: "REFUSE", reason: `http_${res.status}`, detail: `Download returned HTTP ${res.status}` };
    }
    const buf = Buffer.from(await res.arrayBuffer());
    let finalName = plan.filename;
    if (!path.extname(finalName)) {
      const ct = String(res.headers?.get?.("content-type") || "").split(";")[0].trim().toLowerCase();
      if (MIME_TO_EXT[ct]) finalName = `${finalName}${MIME_TO_EXT[ct]}`;
    }
    writeFileSync(path.join(plan.outDir, finalName), buf);
  }

  const sumsTxt = writeSha256SumsTxt(plan.outDir);
  const studyRes = processBundle(plan.outDir, {
    title: options.title || `Media Intake ${path.basename(plan.outDir)}`,
    sourceUrl: `${plan.url} (route=${plan.route})`,
    license: options.license || "public-research",
    intakeIso,
  });
  if (!studyRes.ok) return studyRes;

  // Re-append route metadata cleanly to SOURCE.txt and ensure SHA256SUMS seal matches
  const sealCheck = verifyBundleSeals(plan.outDir);
  return {
    ok: sealCheck.ok && studyRes.ok,
    verdict: "FETCHED_AND_SEALED",
    route: plan.route,
    execute_downloaded_payloads: false,
    plan,
    sha256sums_txt: sumsTxt,
    study: studyRes.study,
    routing: studyRes.routing,
    mcp_dispatch: studyRes.mcpDispatch,
  };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const args = process.argv.slice(2);
  const url = args.find((a) => !a.startsWith("--"));
  const outIdx = args.indexOf("--out");
  const outDir = outIdx >= 0 && args[outIdx + 1] ? args[outIdx + 1] : "./cmmns-intake-out";
  const dryRun = args.includes("--dry-run") || args.includes("--plan-only");
  const playlist = args.includes("--yes-playlist");
  if (!url) {
    console.error("Usage: node pipeline/media-fetch-and-study.mjs <url> --out <dir> [--dry-run] [--yes-playlist]");
    process.exit(2);
  }
  fetchAndStudy(url, outDir, { dryRun, playlist }).then((res) => {
    console.log(JSON.stringify(res, null, 2));
    if (!res.ok) process.exit(1);
  }).catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
