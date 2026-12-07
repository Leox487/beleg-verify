/**
 * Verify a Beleg proof bundle with no requests to any Beleg host.
 *
 *   node verify-proof.mjs ./beleg-proof-<id>
 *
 * Requires the `opentimestamps` package (npm install opentimestamps).
 * Check 3 contacts OpenTimestamps calendars and a public Bitcoin explorer.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const FINGERPRINT_ONLY_CLAIM =
  "Each fingerprint is a SHA-256 hash of the file, anchored to Bitcoin. The file's own bytes were not retained for this capture, so this proof confirms that a file with this fingerprint was anchored to Bitcoin at this time. It does not reproduce what the file said.";

const require = createRequire(import.meta.url);

const dir = process.argv[2] ?? ".";

function fail() {
  process.exitCode = 1;
}

function readJson(name) {
  return JSON.parse(readFileSync(join(dir, name), "utf8"));
}

function hexToBytes(hex) {
  const clean = hex.toLowerCase().replace(/^0x/, "");
  const bytes = [];
  for (let i = 0; i < clean.length; i += 2) {
    bytes.push(parseInt(clean.slice(i, i + 2), 16));
  }
  return bytes;
}

function bytesToHex(bytes) {
  return Buffer.from(bytes).toString("hex");
}

function checkLeaf(manifest) {
  if (manifest.hasBytes !== true || !manifest.contentRetained || !manifest.recordFile) {
    console.log("CHECK 1 FAIL");
    console.log(manifest.verification ?? manifest.limitation ?? FINGERPRINT_ONLY_CLAIM);
    return false;
  }
  const bytes = readFileSync(join(dir, manifest.recordFile));
  const digest = createHash("sha256").update(bytes).digest("hex");
  const expected = String(manifest.leafHash).toLowerCase();
  if (digest === expected) {
    console.log("CHECK 1 PASS");
    console.log(`leaf ${digest}`);
    return true;
  }
  console.log("CHECK 1 FAIL");
  console.log(`recomputed ${digest}`);
  console.log(`manifest   ${expected}`);
  return false;
}

function checkInclusion(manifest) {
  const inclusion = readJson("inclusion.json");
  if (inclusion.rule !== "sha256-file-identity" || !Array.isArray(inclusion.steps)) {
    console.log("CHECK 2 FAIL");
    console.log("inclusion.json does not use the sha256-file-identity rule");
    return false;
  }
  if (inclusion.steps.length !== 0) {
    console.log("CHECK 2 FAIL");
    console.log(
      "This pipeline stamps the file hash directly. A non-empty inclusion path is not a stored commitment.",
    );
    return false;
  }
  const leaf = String(manifest.leafHash).toLowerCase();
  const root = String(manifest.rootHash).toLowerCase();
  if (leaf === root) {
    console.log("CHECK 2 PASS");
    console.log(`root ${root}`);
    return true;
  }
  console.log("CHECK 2 FAIL");
  console.log(`leaf ${leaf}`);
  console.log(`root ${root}`);
  return false;
}

async function checkTimestamp(manifest) {
  let OTS;
  try {
    OTS = require("opentimestamps");
  } catch {
    console.log("CHECK 3 FAIL");
    console.log("Install opentimestamps first: npm install opentimestamps");
    return false;
  }

  const otsPath = join(dir, "timestamp.ots");
  if (!existsSync(otsPath)) {
    console.log("CHECK 3 FAIL");
    console.log("timestamp.ots is missing");
    return false;
  }

  const detached = OTS.DetachedTimestampFile.deserialize(
    Array.from(readFileSync(otsPath)),
  );
  const committed = bytesToHex(detached.fileDigest());
  const root = String(manifest.rootHash).toLowerCase();
  if (committed !== root) {
    console.log("CHECK 3 FAIL");
    console.log(`receipt commits to ${committed}`);
    console.log(`manifest root    ${root}`);
    return false;
  }

  const attestations = [...detached.timestamp.getAttestations()];
  const bitcoin = attestations.find(
    (att) => att instanceof OTS.Notary.BitcoinBlockHeaderAttestation,
  );
  if (manifest.anchorStatus === "pending" || !bitcoin) {
    console.log("CHECK 3 PENDING");
    console.log("timestamp pending, not yet final");
    return false;
  }

  const original = OTS.DetachedTimestampFile.fromHash(
    new OTS.Ops.OpSHA256(),
    hexToBytes(root),
  );
  try {
    const results = await OTS.verify(detached, original, {
      ignoreBitcoinNode: true,
      timeout: 20000,
    });
    const attested = results?.bitcoin;
    if (!attested) {
      console.log("CHECK 3 FAIL");
      console.log("OpenTimestamps did not return a Bitcoin attestation");
      return false;
    }
    if (
      manifest.bitcoinBlockHeight != null &&
      attested.height != null &&
      Number(attested.height) !== Number(manifest.bitcoinBlockHeight)
    ) {
      console.log("CHECK 3 FAIL");
      console.log(
        `Bitcoin height ${attested.height} does not match manifest height ${manifest.bitcoinBlockHeight}`,
      );
      return false;
    }
    const when =
      attested.timestamp == null
        ? "time not returned"
        : new Date(attested.timestamp * 1000).toISOString();
    console.log("CHECK 3 PASS");
    console.log(`bitcoin block ${attested.height ?? bitcoin.height} at ${when}`);
    return true;
  } catch (error) {
    console.log("CHECK 3 FAIL");
    console.log(error instanceof Error ? error.message : String(error));
    return false;
  }
}

const manifest = readJson("manifest.json");
const leafOk = checkLeaf(manifest);
const rootOk = checkInclusion(manifest);
const timeOk = await checkTimestamp(manifest);
if (leafOk && rootOk && timeOk) {
  console.log("OVERALL PASS");
} else {
  console.log("OVERALL FAIL");
  fail();
}
