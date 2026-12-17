# OpenDKG Compliance, Relay & Telemetry Audit Log

**Audit Date:** 2026-12-17  
**Scope:** `opendkg.org` static website, `opendkg-relay` (`relay.opendkg.org`), and `threatbridge-thin-relay` (`threatbridge-thin-relay.opendkg.workers.dev`).

## 1. Hosted Relay & Telemetry Audit (Workstream 5)

| Surface | Checked Patterns | Finding |
|---|---|---|
| `opendkg-relay` (`DKG Sidekick/packages/relay-worker/src/index.ts`, commit `7548a82`, CF Version `e108e890`) | `console.log`, `console.info`, `cf-connecting-ip`, `x-forwarded-for`, D1 writes | **CLEAN:** Zero `console.log`/`console.info` calls. `cf-connecting-ip` is used solely for transient in-memory rate-limiting and is never persisted to D1 or logged. 60-second edge + memory cache active on `/v1/health` and `/v1/findings`. |
| `threatbridge-thin-relay` (`ThreatBridge-DKG/relay/worker.js`, commit `40976d8`, CF Version `3b70e943`) | `console.log`, `cf-connecting-ip`, KV writes, CORS, HTTP security headers | **CLEAN:** Zero raw IP storage or console logging; client IP/ASN used transiently for rate-limiting and anti-poisoning quorum hashing only. Legacy `x-ironshroud-node` removed from CORS allowlist; `HSTS`, `nosniff`, `DENY`, and `no-referrer` enforced on root HTML. |
| **Non-Custodial Verification** | Private key handling, `$TRAC` custody, fiat-to-crypto conversion | **VERIFIED:** Relays never receive, store, or sign with user private keys, never custody user funds, and perform zero fiat-to-crypto conversion. |
| **`opendkg.org` Frontend** | Third-party analytics scripts, advertising cookies, embedded payment iframes | **VERIFIED:** Zero third-party analytics/tracking scripts, zero cookies, zero embedded payment iframes. Stripe support links route externally with explicit user consent. |

## 2. Commercial Service De-Risking & Legal Pages (Workstreams 1, 2, 4, 6)

- Removed commercial penetration testing, offensive security, and red-team offerings from `/services/` and homepage (`index.html`), restricting commercial services to custom engineering builds, integrations, and non-intrusive static code/architecture advisory.
- Standardized funding links to **Support** (`/support/`), kept `301` redirects from `/donate` & `/donate/`, replaced remaining `Donate crypto` link on homepage, and added explicit non-refundable / non-tax-deductible / no-SLA disclosure on `/support/`.
- Published `/legal/terms/` (Terms of Service), `/legal/imprint/` (Legal Notice & Non-Affiliation), and `301` redirect `/legal/privacy/` -> `/privacy/`, linked in global footers alongside the Non-Affiliation disclaimer.
