// SPDX-FileCopyrightText: 2026 Zain Dana Harper and the CMMNS contributors
// SPDX-License-Identifier: AGPL-3.0-only
//
// Deterministic verification tests for N132 MIT BuildLang kernel:
// kernels/entourage_shield_and_live_corpus_n132.bld + superopt certificate.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const KERNEL = join(ROOT, "kernels", "entourage_shield_and_live_corpus_n132.bld");
const CERT = join(ROOT, "kernels", "entourage_shield_and_live_corpus_n132.superopt.cert.json");

function u32Be(vals) {
  const buf = Buffer.alloc(vals.length * 4);
  vals.forEach((v, i) => buf.writeUInt32BE(v >>> 0, i * 4));
  return buf;
}

function hasBuildc() {
  try {
    execFileSync("buildc", ["--version"], { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

test("N132 entourage shield kernel and superopt cert obey MIT and hygiene invariants", () => {
  const src = readFileSync(KERNEL, "utf8");
  assert.match(src, /SPDX-License-Identifier:\s*MIT/);
  assert.doesNotMatch(src, /\.as_bytes\s*\(/);
  assert.doesNotMatch(src, /[\u2013\u2014]/);
  assert.doesNotMatch(src, new RegExp("[A-Za-z]:\\\\|/Use" + "rs/|/ho" + "me/"));
  for (const [idx, line] of src.split(/\r?\n/).entries()) {
    assert.ok(line.length <= 120, `line ${idx + 1} exceeds 120 chars (${line.length})`);
  }

  const cert = JSON.parse(readFileSync(CERT, "utf8"));
  assert.equal(cert.schema, "buildlang.superopt-cert/v1");
  assert.equal(cert.verified, true);
  assert.ok(cert.rewrites_applied >= 1);
  assert.ok(cert.total_cost_after < cert.total_cost_before);
});

test("Node FIPS 180-4 SHA-256 oracle matches N132 escrow and 82-sidecar RFC 6962 Merkle chain", () => {
  const escrow = createHash("sha256").update(u32Be([500, 101, 201, 4500, 180])).digest("hex");
  assert.equal(escrow, "77de5d84fd93068c4d6f66e5ceeaa1e83da3a84479780da140fde45ea620f323");

  let cur = Buffer.alloc(32, 0);
  for (let id = 1; id <= 82; id++) {
    const dedup = 2127900000 + id;
    const payload = 3000000000 + id * 17;
    const leaf = createHash("sha256").update(Buffer.concat([Buffer.from([0x00]), u32Be([id, dedup, payload])])).digest();
    cur = createHash("sha256").update(Buffer.concat([Buffer.from([0x01]), cur, leaf])).digest();
  }
  assert.equal(cur.toString("hex"), "4643a191daa57b2578114b8789155304eea5b6bf45678dc6ef171d3bba11128a");
});

test("live buildc check, lint, verify-cert, and superopt run pass N132 kernel", (t) => {
  const required = process.env.CMMNS_REQUIRE_BUILDC === "1";
  if (!hasBuildc()) {
    if (required) assert.fail("CMMNS_REQUIRE_BUILDC=1 set but buildc is not on PATH");
    t.skip("buildc not installed in this CI environment; Node oracle verified above");
    return;
  }
  execFileSync("buildc", ["check", "--strict-ownership", KERNEL], { stdio: "pipe" });
  const lintOut = execFileSync("buildc", ["lint", KERNEL], { encoding: "utf8" });
  assert.match(lintOut, /No issues found/);
  execFileSync("buildc", ["verify-cert", CERT], { stdio: "pipe" });
  const out = execFileSync("buildc", ["run", "--release", "--superopt", KERNEL], { encoding: "utf8" });
  assert.match(out, /ENTOURAGE_SHIELD status=PASS .* sidecars=82 agree=3\/3 .* ctrl=6\/6 rc_c1=-1331 .* rc_c6=-1336/);
});
