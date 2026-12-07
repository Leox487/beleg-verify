# beleg-verify

Beleg watches public data files, hashes the raw download, and anchors that fingerprint with OpenTimestamps so a later change can be checked against Bitcoin. The site is [belegapp.com](https://www.belegapp.com). Notable changes are listed at [belegapp.com/changes](https://www.belegapp.com/changes) and in the public feeds [feed.json](https://www.belegapp.com/feed.json) and [feed.xml](https://www.belegapp.com/feed.xml).

This repository is only the public verification material. It is a new git history. It does not contain the Beleg application, its database, or its credentials.

## What is here

| Path | What it is |
| --- | --- |
| `verify-proof.mjs` | Standalone verifier. It does not call any Beleg host. |
| `PIPELINE.md` | How a civic file is hashed and anchored. |
| `data/labeled-findings.csv` | Findings that already have a human triage label. |
| `data/priority-watch.json` | The focused high-stakes dataset list. |
| `data/dataset-config.json` | The broader monitored-dataset catalog, as data. |
| `samples/content-backed/` | A Bitcoin-confirmed proof whose captured bytes were kept. |
| `samples/fingerprint-only/` | A Bitcoin-confirmed proof whose file bytes were not kept. |

Each sample folder has a `KIND.txt` that says which case it is. The zip next to the folder is the same bundle.

## Verify a proof

Install the OpenTimestamps library once:

```bash
npm install opentimestamps
```

From this directory:

```bash
node verify-proof.mjs samples/content-backed/beleg-proof-05755327-ef49-4585-934d-2c9bf7b8527f
node verify-proof.mjs samples/fingerprint-only/beleg-proof-f0d92136-a60e-4c81-b9ed-b3f1ed1594ab
```

The script prints PASS or FAIL for three checks, then an overall result.

1. SHA-256 of the retained file equals `leafHash`. This passes only when the bundle kept the bytes.
2. The leaf is the anchored root. Civic files are stamped directly, so the inclusion path is empty.
3. `timestamp.ots` commits to that root and, when the receipt is upgraded, carries a Bitcoin block attestation. A pending receipt is reported as pending, not as a pass.

A second check uses the OpenTimestamps client and does not use the Beleg script. In a content-backed folder, copy `record.json` to a file named `timestamp` (the client looks for that sibling name), then:

```bash
pip install opentimestamps-client
ots verify timestamp.ots
```

You can also verify the stamp against the digest directly:

```bash
ots verify -d <rootHash> timestamp.ots
```

`ots verify` talks to public calendars and Bitcoin. It does not contact Beleg.

## Method, short version

The hashed input is the raw downloaded file. There is no JSON canonicalization on this path. That SHA-256 is the leaf and the anchored root. OpenTimestamps commits the digest, and a later upgrade records the Bitcoin block height. Details, and the separate venture-ledger chain that these civic proofs do not use, are in `PIPELINE.md`.

## Limitations

Older captures often did not keep the file bytes. A fingerprint-only bundle can show that a fingerprint was anchored. It cannot show what the file said. `samples/fingerprint-only` is that case, and it is Bitcoin-confirmed.

`samples/content-backed` is also Bitcoin-confirmed, and the bytes were kept. Those bytes are four newline characters. That is the body that was hashed for that capture. Recomputing the hash checks those bytes. It is not a copy of the full Austin dataset.

The labels in `data/labeled-findings.csv` are a triage aid. They mark a finding as a replica flap, a routine amendment, a genuine revision, an artifact, and so on. They are not a proof of what a record said, and they are not a substitute for the Bitcoin check.

`data/priority-watch.json` is the small high-stakes list. `data/dataset-config.json` is the larger catalog the monitor was built from. Neither file is a claim that every listed dataset has a confirmed anchor.

## License

`verify-proof.mjs` is MIT. The data, the method note, and the sample bundles are CC-BY-4.0. See `LICENSE`.
