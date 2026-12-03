// SPDX-FileCopyrightText: 2026 Zain Dana Harper and the CMMNS contributors
// SPDX-License-Identifier: AGPL-3.0-only
//
// Deterministic verification tests for N139 BuildAegis CMMNS Shield kernel:
// kernels/buildaegis_cmmns_shield_n139.bld + superopt certificate.
// Cross-checks FIPS 180-4 SHA-256 RFC 6962 Merkle root, ML-DSA-87 NTT primitive root,
// Phantom Shannon entropy, and live buildc check/lint/verify-cert/run --release --superopt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const KERNEL = join(ROOT, "kernels", "buildaegis_cmmns_shield_n139.bld");
const CERT = join(ROOT, "kernels", "buildaegis_cmmns_shield_n139.superopt.cert.json");

function u32be(v) {
  const b = Buffer.allocUnsafe(4);
  b.writeUInt32BE(v >>> 0, 0);
  return b;
}

function sha256(buf) {
  return createHash("sha256").update(buf).digest();
}

function merkleLeaf(capId, actKind, targetW, verdict) {
  return sha256(Buffer.concat([Buffer.from([0]), u32be(capId), u32be(actKind), u32be(targetW), u32be(verdict)]));
}

function merkleNode(left, right) {
  return sha256(Buffer.concat([Buffer.from([1]), left, right]));
}

function modPow(base, exp, mod) {
  let res = 1n;
  let b = BigInt(base) % BigInt(mod);
  let e = BigInt(exp);
  const q = BigInt(mod);
  while (e > 0n) {
    if (e & 1n) res = (res * b) % q;
    b = (b * b) % q;
    e >>= 1n;
  }
  return Number(res);
}

function hasBuildc() {
  try {
    execFileSync("buildc", ["--version"], { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

test("buildaegis_cmmns_shield_n139 satisfies MIT SPDX, hygiene, and superopt certificate invariants", () => {
  const src = readFileSync(KERNEL, "utf8");
  assert.match(src, /SPDX-License-Identifier:\s*MIT/);
  assert.doesNotMatch(src, /\.as_bytes\(/);
  assert.doesNotMatch(src, /\u2013|\u2014/);
  assert.doesNotMatch(src, /C:\\|\/Users\/|\/home\//);
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i++) {
    assert.ok(lines[i].length <= 120, `Line ${i + 1} exceeds 120 chars (${lines[i].length})`);
  }

  const cert = JSON.parse(readFileSync(CERT, "utf8"));
  assert.equal(cert.schema, "buildlang.superopt-cert/v1");
  assert.equal(cert.target, "c");
  assert.equal(cert.verified, true);
  assert.ok(cert.rewrites_applied > 0, "expected superopt rewrites");
  assert.ok(cert.total_cost_after <= cert.total_cost_before, "expected superopt cost reduction");
});

test("Node crypto RFC 6962 SHA-256 Merkle root, ML-DSA-87 root, and Phantom Shannon budget match N139 oracle", () => {
  const l0 = merkleLeaf(101, 1, 0x11223344, 1);
  const l1 = merkleLeaf(102, 2, 0x55667788, 1);
  const l2 = merkleLeaf(103, 3, 0x99aabbcc, 1);
  const l3 = merkleLeaf(104, 4, 0xddeeff00, 1);
  const rootHex = merkleNode(merkleNode(l0, l1), merkleNode(l2, l3)).toString("hex");
  assert.equal(rootHex, "d9c02140c6b1b7df2171ed3232ca390584635b893310a5ebc7a1e930328f194d");

  const tampered = merkleNode(merkleNode(merkleLeaf(100, 1, 0x11223344, 1), l1), merkleNode(l2, l3)).toString("hex");
  assert.notEqual(tampered, rootHex);

  assert.equal(modPow(1753, 256, 8380417), 8380416);
  const hHardX1000 = Math.round((Math.log2(8) + Math.log2(4) + Math.log2(4) + Math.log2(4) + Math.log2(4) + Math.log2(2)) * 1000);
  assert.equal(hHardX1000, 12000);
});

test("live buildc check, lint, verify-cert, and superopt execution pass for buildaegis_cmmns_shield_n139", (t) => {
  const requireBuildc = process.env.CMMNS_REQUIRE_BUILDC === "1";
  if (!hasBuildc()) {
    if (requireBuildc) assert.fail("buildc required via CMMNS_REQUIRE_BUILDC=1");
    t.skip("buildc binary not installed on PATH");
    return;
  }

  execFileSync("buildc", ["check", "--strict-ownership", KERNEL], { stdio: "pipe" });
  execFileSync("buildc", ["lint", KERNEL], { stdio: "pipe" });
  execFileSync("buildc", ["verify-cert", CERT], { stdio: "pipe" });
  const out = execFileSync("buildc", ["run", "--release", "--superopt", KERNEL], {
    encoding: "utf8",
    timeout: 60000,
  });
  assert.match(out, /BUILDAEGIS_CMMNS_SHIELD status=PASS tools=11 h_hard=12000/);
  assert.match(out, /merkle=d9c02140c6b1b7df2171ed3232ca390584635b893310a5ebc7a1e930328f194d qim=0 ctrl=10\/10/);
  assert.match(out, /CONTROLS_N139 c1=-1391 c2=-1392 c3=-1393 c4=-1394 c5=-1395 c6=-1396 c7=-1397 c8=-1398 c9=-1399 c10=-1400/);
});
