# Civic capture pipeline

This is the path a public-file change takes from download to Bitcoin. The proof bundle reuses these functions. It does not define a second hash.

## What is hashed

`hashUrl` in `lib/civic-scraper.ts` downloads the resource and feeds the raw response bytes to `createHash("sha256")`. There is no JSON canonicalization and no row-level hash on this path. The digest is hex.

That digest is stored as `civic_records.file_hash`. When the digest differs from the previous snapshot of the same URL, `civic_changes` stores it as `new_hash` and the previous digest as `old_hash`.

The file bytes themselves were not stored. `civic_records.content` was dropped. Samples in `content_diff` are not the hashed input. New captures gzip the raw bytes into `civic_records.captured_gzip` so a later bundle can decompress them back to the exact hashed input.

## What gets anchored

`insertRecord` calls `stampHashHex` in `lib/ots.ts` with `file_hash`. That builds an OpenTimestamps detached stamp via `DetachedTimestampFile.fromHash(OpSHA256, digest)` and submits it to the public calendars. The receipt is base64 in `civic_records.ots_proof`.

There is no Merkle tree and no hash chain between civic files. The anchored root is the file digest. `inclusion.json` therefore has rule `sha256-file-identity` and an empty step list: folding the leaf leaves it unchanged, and that value must equal the root.

`upgradeCivicAnchors` in `lib/civic-scraper.ts` (called from `app/api/anchor/upgrade`) calls `upgradeProofBase64`. When the receipt gains a `BitcoinBlockHeaderAttestation`, the row becomes `anchor_status = confirmed` and `bitcoin_block_height` is the attestation height. Block time is not stored.

Pending receipts stay `anchor_status = pending`. A pending bundle must not be described as Bitcoin-confirmed.

## Proof download

`GET /api/civic/proof/[id]` loads `civic_records.ots_proof` for a record id and returns `proofBase64ToBytes`. The bundle route uses a change id, joins the record whose `file_hash` is `civic_changes.new_hash`, and uses the same byte decoder plus `proofDigestHex` for the committed root.

## Not this path

Venture ledgers use a different chain. `lib/hash.ts` canonicalizes an entry as a JSON array and sets `chain_hash = SHA-256(prev_hash + content_hash)`. `app/api/anchor` stamps that chain tip. Civic changes do not use that chain, so a civic bundle does not invent those links.
