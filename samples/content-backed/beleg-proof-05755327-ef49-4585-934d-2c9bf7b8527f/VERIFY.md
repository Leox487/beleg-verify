# Verify this proof

This folder is one captured change. The checks use these files, the OpenTimestamps network, and Bitcoin. They do not contact belegapp.com.

## How to verify.

Each fingerprint is a SHA-256 hash of the file, anchored to Bitcoin. The captured file is included in the proof, so anyone can recompute its fingerprint and confirm this dataset existed in exactly this state at this time, without trusting Beleg.

## What each check proves

Check 1 proves these bytes hash to the leaf in manifest.json. It does not prove a government agency published them.

Check 2 proves that leaf is the anchored root. Beleg submits the file SHA-256 itself. There is no extra chain. inclusion.json has an empty step list, and the root must equal the leaf.

Check 3 proves timestamp.ots commits to that root and that a Bitcoin block attests it. A pending receipt is not a pass. A pass does not prove the underlying event was true. It proves this fingerprint existed at or before the Bitcoin time.

## A) Bundled verifier

Install Node.js 20 or newer, then from this folder:

```
npm install opentimestamps
node verify-proof.mjs .
```

From the parent directory the same script is:

```
node verify-proof.mjs ./beleg-proof-<id>
```

## B) Official OpenTimestamps client

```
pip install opentimestamps-client
```

record.json is the captured file exactly as it was hashed. It may be CSV or another download, not a JSON rewrite.

When record.json is present, the client needs those bytes under the receipt name:

```
cp record.json timestamp
ots verify timestamp.ots
```

On Windows, copy record.json to a file named timestamp in this folder, then run the same ots command.

Then recompute the leaf yourself.

Linux or macOS:

```
sha256sum record.json
```

Windows PowerShell:

```
Get-FileHash -Algorithm SHA256 record.json
```

The digest should equal both manifest.leafHash and manifest.rootHash.
