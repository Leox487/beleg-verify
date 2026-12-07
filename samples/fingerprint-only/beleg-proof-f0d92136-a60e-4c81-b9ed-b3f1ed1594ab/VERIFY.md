# Verify this proof

This folder is one captured change. The checks use these files, the OpenTimestamps network, and Bitcoin. They do not contact belegapp.com.

## How to verify.

Each fingerprint is a SHA-256 hash of the file, anchored to Bitcoin. The file's own bytes were not retained for this capture, so this proof confirms that a file with this fingerprint was anchored to Bitcoin at this time. It does not reproduce what the file said.

## What each check proves

Check 1 fails for this bundle. The file bytes were not retained, so the leaf cannot be recomputed from content.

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

record.json is not in this bundle. Check 1 fails. ots info timestamp.ots shows the digest the receipt commits to. That digest is a fingerprint, not the file.
