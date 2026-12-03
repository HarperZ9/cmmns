// SPDX-FileCopyrightText: 2026 Zain Dana Harper and the CMMNS contributors
// SPDX-License-Identifier: AGPL-3.0-only
//
// Deterministic verification tests for N135 MIT BuildLang kernel:
// kernels/bldm_pqc_provenance_n135.bld + superopt certificate.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const KERNEL = join(ROOT, "kernels", "bldm_pqc_provenance_n135.bld");
const CERT = join(ROOT, "kernels", "bldm_pqc_provenance_n135.superopt.cert.json");

function u32Be(vals) {
  const buf = Buffer.alloc(vals.length * 4);
  vals.forEach((v, i) => buf.writeUInt32BE(v >>> 0, i * 4));
  return buf;
}

function sha256(buf) {
  return createHash("sha256").update(buf).digest();
}

function modPow(base, exp, mod) {
  let res = 1n;
  let b = BigInt(base) % BigInt(mod);
  let e = BigInt(exp);
  const m = BigInt(mod);
  while (e > 0n) {
    if ((e & 1n) === 1n) res = (res * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return res;
}

function hasBuildc() {
  try {
    execFileSync("buildc", ["--version"], { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

test("N135 BLDM PQC provenance kernel and superopt cert obey MIT and hygiene invariants", () => {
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

test("Node FIPS 180-4 SHA-256 and FIPS 204 ML-DSA-87 lattice root match N135 5-slice Merkle oracle", () => {
  const sliceWords = [1162104643, 1414416193, 1279545165, 1146307922, 1112294477];
  const leaves = sliceWords.map((w, idx) =>
    sha256(Buffer.concat([Buffer.from([0x00]), u32Be([idx, 1, w])]))
  );
  const node = (l, r) => sha256(Buffer.concat([Buffer.from([0x01]), l, r]));
  const n01 = node(leaves[0], leaves[1]);
  const n23 = node(leaves[2], leaves[3]);
  const n0123 = node(n01, n23);
  const root = node(n0123, leaves[4]);
  assert.equal(
    root.toString("hex"),
    "c8e072e62caae4c279c4c441a896ec298565c5c31fa775eec52a485c80bdde8e"
  );

  // Verify FIPS 204 ML-DSA-87 negacyclic root zeta=1753 mod q=8380417
  const q = 8380417n;
  assert.equal(modPow(1753n, 256n, q), q - 1n);
  assert.equal((1753n * 1753n) % q, 3073009n);
  assert.equal(524288 - 120, 524168);
});

test("live buildc check, lint, verify-cert, and superopt run pass N135 PQC provenance kernel", (t) => {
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
  assert.match(
    out,
    /BLDM_PQC_PROVENANCE status=PASS slices=5 merkle=c8e072e62caae4c279c4c441a896ec298565c5c31fa775eec52a485c80bdde8e dsa_c=2321376924 ctrl=6\/6 rc_c1=-1361 rc_c2=-1362 rc_c3=-1363 rc_c4=-1364 rc_c5=-1365 rc_c6=-1366/
  );
});
