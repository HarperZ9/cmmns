// SPDX-FileCopyrightText: 2026 Zain Dana Harper and the CMMNS contributors
// SPDX-License-Identifier: AGPL-3.0-only
//
// Offline tests for pipeline/media-fetch-and-study.mjs:
// YouTube command-plan generation (.mp4 + .flac + .vtt + SOURCE.txt + SHA256SUMS.txt),
// direct local HTTP download -> SHA256SUMS.txt -> auto-study-hook.mjs receipt,
// and planted fail-closed controls (DRM/paywall/auth/CAPTCHA refusal, never executing payloads, path traversal).
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  FETCH_PLAN_SCHEMA,
  fetchAndStudy,
  planMediaFetch,
  vttToPlainText,
} from "../pipeline/media-fetch-and-study.mjs";
import { verifyBundleSeals, verifyStudyReceipt } from "../pipeline/auto-study-hook.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(path.join(ROOT, "..", "pipeline", "media-fetch-and-study.mjs"), "utf8");

test("YouTube dry-run plan emits parseable .mp4, lossless .flac via ffmpeg, .vtt/.txt, SOURCE.txt, SHA256SUMS.txt", async () => {
  assert.match(SRC, /SPDX-License-Identifier:\s*AGPL-3\.0-only/);
  assert.doesNotMatch(SRC, /[\u2013\u2014]/);

  const res = await fetchAndStudy("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "./out-yt", { dryRun: true });
  assert.equal(res.ok, true);
  assert.equal(res.verdict, "PLAN_ONLY");
  assert.equal(res.plan.schema, FETCH_PLAN_SCHEMA);
  assert.equal(res.plan.route, "yt-dlp+ffmpeg");
  assert.equal(res.plan.execute_downloaded_payloads, false);
  assert.equal(res.plan.commands[0].bin, "yt-dlp");
  assert.ok(res.plan.commands[0].args.includes("--no-playlist"));
  assert.ok(res.plan.commands[0].args.includes("--no-exec"));
  assert.ok(res.plan.commands[0].args.includes("mp4"));
  assert.ok(res.plan.commands[0].args.includes("vtt"));
  assert.equal(res.plan.commands[1].bin, "ffmpeg");
  assert.ok(res.plan.commands[1].args.includes("flac"));
  assert.ok(res.plan.expected_outputs.includes("SOURCE.txt"));
  assert.ok(res.plan.expected_outputs.includes("SHA256SUMS.txt"));

  // Opt-in playlist flag switches --no-playlist -> --yes-playlist
  const pl = planMediaFetch("https://www.youtube.com/watch?v=abc123&list=PL1", "./out-yt", { playlist: true });
  assert.equal(pl.ok, true);
  assert.ok(pl.commands[0].args.includes("--yes-playlist"));

  // VTT subtitle -> plain transcript text
  const txt = vttToPlainText("WEBVTT\n\n00:00:01.000 --> 00:00:03.000\n<c>Hello world</c>\n\n00:00:03.000 --> 00:00:05.000\nHello world\n");
  assert.equal(txt, "Hello world\n");
});

test("direct local HTTP download -> SHA256SUMS.txt -> auto-study-hook.mjs seals receipt and dissects read-only", async () => {
  const png = Buffer.alloc(24);
  png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  png.writeUInt32BE(320, 16);
  png.writeUInt32BE(240, 20);
  const flac = Buffer.from("fLaC\x00\x00\x00\x22TESTFLACDATA", "binary");
  const fakeExe = Buffer.from("MZ\x90\x00\x03\x00\x00\x00UNTRUSTED_PAYLOAD", "binary");

  const fixtures = {
    "/audio.flac": { ct: "audio/flac", body: flac },
    "/diagram.png": { ct: "image/png", body: png },
    "/payload.exe": { ct: "application/octet-stream", body: fakeExe },
  };

  const server = http.createServer((req, res) => {
    const f = fixtures[req.url];
    if (!f) { res.writeHead(404); res.end("not found"); return; }
    res.writeHead(200, { "Content-Type": f.ct });
    res.end(f.body);
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const outDir = mkdtempSync(path.join(os.tmpdir(), "cmmns-media-fetch-"));

  try {
    const rFlac = await fetchAndStudy(`http://127.0.0.1:${port}/audio.flac`, outDir, { intakeIso: "2026-11-28T00:00:00Z" });
    assert.equal(rFlac.ok, true);
    assert.equal(rFlac.verdict, "FETCHED_AND_SEALED");
    assert.equal(rFlac.route, "direct-http");
    assert.equal(rFlac.execute_downloaded_payloads, false);

    const rPng = await fetchAndStudy(`http://127.0.0.1:${port}/diagram.png`, outDir, { intakeIso: "2026-11-28T00:00:00Z" });
    assert.equal(rPng.ok, true);

    // Untrusted executable downloaded as read-only data: NEVER executed, dissected at Layer-0
    const rExe = await fetchAndStudy(`http://127.0.0.1:${port}/payload.exe`, outDir, { intakeIso: "2026-11-28T00:00:00Z" });
    assert.equal(rExe.ok, true);
    assert.equal(rExe.execute_downloaded_payloads, false);

    assert.equal(existsSync(path.join(outDir, "SOURCE.txt")), true);
    assert.equal(existsSync(path.join(outDir, "SHA256SUMS.txt")), true);
    assert.equal(existsSync(path.join(outDir, "study.md")), true);
    assert.equal(existsSync(path.join(outDir, "study.json")), true);
    assert.equal(existsSync(path.join(outDir, "mcp_dispatch_plan.json")), true);
    assert.equal(verifyBundleSeals(outDir).ok, true);
    assert.equal(verifyStudyReceipt(rExe.study).ok, true);

    const byRel = Object.fromEntries(rExe.study.media_inventory.map((m) => [m.rel, m]));
    assert.equal(byRel["audio.flac"].layer0.format, "flac");
    assert.equal(byRel["audio.flac"].layer0.executed, false);
    assert.equal(byRel["diagram.png"].layer0.format, "png");
    assert.equal(byRel["diagram.png"].layer0.header.width, 320);
    assert.equal(byRel["payload.exe"].layer0.format, "pe_mz");
    assert.equal(byRel["payload.exe"].layer0.executed, false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    rmSync(outDir, { recursive: true, force: true });
  }
});

test("planted fail-closed controls refuse DRM/paywall, auth-gated, CAPTCHA, credentials, and path traversal", async () => {
  const cases = [
    ["https://www.netflix.com/watch/12345", {}, "drm_or_paywall_refused"],
    ["https://example.org/stream/widevine/manifest.mpd", {}, "drm_or_paywall_refused"],
    ["https://accounts.google.com/o/oauth2/auth", {}, "auth_gated_refused"],
    ["https://example.org/login", {}, "auth_gated_refused"],
    ["https://challenges.cloudflare.com/turnstile", {}, "captcha_refused"],
    ["https://user:pass@example.org/video.mp4", {}, "credentials_refused"],
    ["file:///etc/passwd", {}, "disallowed_scheme"],
    ["https://example.org/video.mp4", { filename: "../../evil.mp4" }, "path_traversal_refused"],
  ];
  for (const [url, opts, expectedReason] of cases) {
    const r = await fetchAndStudy(url, "./out-refused", { dryRun: true, ...opts });
    assert.equal(r.ok, false, `Expected refusal for ${url}`);
    assert.equal(r.verdict, "REFUSE");
    assert.equal(r.reason, expectedReason);
  }
});
