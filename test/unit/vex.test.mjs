// SPDX-FileCopyrightText: 2026 ScriptKittyOS and the Kotiko contributors
// SPDX-License-Identifier: Apache-2.0

// vex/kotiko.openvex.json is Kotiko's VEX document (OpenSSF Baseline OSPS-VM-04.02): every
// vulnerability reported in a dependency that doesn't affect Kotiko is stated there. A
// finding accepted in osv-scanner.toml is exactly that, so each one needs a `not_affected`
// statement with a justification, and the document must stay valid OpenVEX. The release
// workflow attaches it to every release as kotiko-X.Y.Z.openvex.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const vex = JSON.parse(fs.readFileSync(path.join(ROOT, "vex/kotiko.openvex.json"), "utf8"));

// The ids of osv-scanner.toml's [[IgnoredVulns]] entries (comments skipped).
export function acceptedIds(toml) {
  const ids = [];
  let inEntry = false;
  for (const raw of toml.split("\n")) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) continue;
    if (line.startsWith("[")) inEntry = line === "[[IgnoredVulns]]";
    else if (inEntry) {
      const m = /^id\s*=\s*"([^"]+)"$/.exec(line);
      if (m) ids.push(m[1]);
    }
  }
  return ids;
}

const JUSTIFICATIONS = new Set([
  "component_not_present",
  "vulnerable_code_not_present",
  "vulnerable_code_not_in_execute_path",
  "vulnerable_code_cannot_be_controlled_by_adversary",
  "inline_mitigations_already_exist",
]);

test("the VEX document is OpenVEX 0.2.0 with the fields every document needs", () => {
  assert.equal(vex["@context"], "https://openvex.dev/ns/v0.2.0");
  for (const k of ["@id", "author", "timestamp"]) assert.ok(typeof vex[k] === "string" && vex[k], `${k} is set`);
  assert.ok(!Number.isNaN(Date.parse(vex.timestamp)), "timestamp is a date");
  assert.ok(Number.isInteger(vex.version) && vex.version >= 1, "version is a positive integer");
  assert.ok(Array.isArray(vex.statements), "statements is a list");
  for (const s of vex.statements) {
    assert.ok(s.vulnerability?.name, "each statement names its vulnerability");
    assert.ok(Array.isArray(s.products) && s.products.length, `${s.vulnerability?.name}: names the products`);
    assert.ok(["not_affected", "affected", "fixed", "under_investigation"].includes(s.status), `${s.vulnerability.name}: a known status`);
    if (s.status === "not_affected") {
      assert.ok(JUSTIFICATIONS.has(s.justification) || s.impact_statement, `${s.vulnerability.name}: not_affected needs a justification or impact statement`);
    }
  }
});

test("every finding accepted in osv-scanner.toml is stated not_affected in the VEX document", () => {
  const accepted = acceptedIds(fs.readFileSync(path.join(ROOT, "osv-scanner.toml"), "utf8"));
  const notAffected = new Set(
    vex.statements
      .filter((s) => s.status === "not_affected")
      .flatMap((s) => [s.vulnerability.name, ...(s.vulnerability.aliases ?? [])]),
  );
  for (const id of accepted) {
    assert.ok(notAffected.has(id), `${id} is accepted in osv-scanner.toml but has no not_affected statement in vex/kotiko.openvex.json`);
  }
});

test("acceptedIds reads only [[IgnoredVulns]] ids, not comments or other tables", () => {
  const toml = [
    "# [[IgnoredVulns]]",
    '# id = "GHSA-comm-ente-dout"',
    "[[IgnoredVulns]]",
    'id = "GHSA-aaaa-bbbb-cccc"  # high',
    "ignoreUntil = 2026-12-17",
    "[[PackageOverrides]]",
    'id = "not-a-vuln"',
    "[[IgnoredVulns]]",
    'id = "GO-2026-0001"',
  ].join("\n");
  assert.deepEqual(acceptedIds(toml), ["GHSA-aaaa-bbbb-cccc", "GO-2026-0001"]);
});
