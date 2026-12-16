# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 5

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Path & Dev-Middleware Exposure | `server.ts` | 150 | Direct path checks only matched unnormalized `/data` and `.env`, leaving encoded/traversal variants, dotfiles, and project config files exposed in dev middleware. | High | Fixed | Added early URL decoding, dot-segment blocking, explicit config/source blocklist, non-GET/POST method rejection, and Vite `server.fs.deny` rules. |
| Production Source Exposure | `vite.config.ts` | 31 | Production builds did not explicitly disable source maps. | Medium | Fixed | Configured `build.sourcemap: false` so TypeScript source maps are never exposed in browser DevTools. |
| Cross-Origin Request & Silent Fallback | `server.ts` | 247 | `POST /api/checkout/prepare` did not verify same-origin headers, `Content-Type`, array payloads, or strict currency/language validation, and lacked rate limiting and sanitized JSON error handling. | Medium | Fixed | Enforced same-origin (`Origin`/`Sec-Fetch-Site`) checks, `application/json` validation, strict payload shape validation, sliding-window rate limiting, and stack-free JSON error responses. |
| External URL Allowlist Bypass | `src/utils/storeLogic.ts` | 34 | External `wa.me` prefix checks did not parse URLs or reject embedded userinfo (`@`) / non-HTTPS schemes in external links. | Medium | Fixed | Replaced prefix checks with strict `URL` parsing (`sanitizeAllowedExternalUrl`) enforcing `https:`, empty credentials, and exact allowlisted hosts (`wa.me`, `instagram.com`, `www.instagram.com`). |
| Missing CSP & Runtime Immutability | `server.ts` / `src/App.tsx` | 200 / 98 | Missing strict Content Security Policy, security headers, and runtime object freezing on fetched storefront data. | Medium | Fixed | Added iframe-safe Content Security Policy, `Permissions-Policy`, `CORP`, `COOP`, HSTS (over HTTPS), and recursive `deepFreeze` on storefront state. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Server-Authoritative Pricing & Stock | `server.ts`, `src/utils/storeLogic.ts` | Cart totals and stock availability are calculated strictly on the backend from `data/store.json`; client price/stock tampering in DevTools cannot alter checkout validation. |
| Read-Only Public Surface | `server.ts` | Only `GET /api/storefront` and `POST /api/checkout/prepare` exist; `/api/products*`, unknown `/api/*`, and `PUT`/`PATCH`/`DELETE` requests are rejected (`404`/`405`). |
| Dependency Security | `package.json`, `bun.lock` | `bun audit` checked all 261 installed packages with 0 known vulnerabilities. |
| Safe Rendering | `src/components/*.tsx` | React JSX text bindings are used everywhere with zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `window.open` calls. |

## PoC Verification

### Path Normalization & Sensitive File Access Blocked
#### Summary
| Field | Value |
|---|---|
| Issue Type | Sensitive File / Config Exposure |
| Impact | High |
| Affected File | `server.ts:150` |
| Test Scenario | `GET /%64ata/store.json`, `GET /package.json`, `GET /.env`, `GET /server.ts` |

#### How It Was Fixed
Added `isBlockedNormalizedPath` before all Express routes and Vite dev middleware to URL-decode paths, reject null bytes and `..` segments, block any hidden dot-segment, and block project configuration and server source paths.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request for `/%64ata/store.json` or `/package.json` arrives at the early Express security middleware. | Enters guard before routes/Vite |
| 2 | `isBlockedNormalizedPath` decodes `%64` to `d`, normalizes to `/data/store.json`, and matches `BLOCKED_PREFIXES` / `BLOCKED_EXACT_PATHS`. | Blocked immediately |
| 3 | Middleware responds with `403` and terminates without invoking Vite or static file handlers. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Neither encoded URLs nor direct file paths can read `data/store.json`, `.env`, or server/build source files.

### Cross-Site Forged POST & Invalid Checkout Payload Rejected
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Origin Verification & Permissive Input Handling |
| Impact | Medium |
| Affected File | `server.ts:247` |
| Test Scenario | Cross-origin `POST /api/checkout/prepare` or payload `[{"productId":"__proto__","quantity":1}]` with invalid currency |

#### How It Was Fixed
Added `hasAllowedSameOrigin`, `req.is('application/json')`, strict plain-object checks, `isSafeProductId` prototype-key rejection, strict currency/language rejection, and a sliding-window rate limiter.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at `POST /api/checkout/prepare` and passes rate limiting. | Enters route guard |
| 2 | `hasAllowedSameOrigin` rejects mismatched `Origin` (`403`), array or invalid currency rejects with `400`, and `isSafeProductId` rejects `__proto__`. | Rejected cleanly |
| 3 | Malformed JSON bodies hit the centralized Express error handler and return `{ ok: false, message: 'INVALID_REQUEST' }` without stack traces. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Third-party origins, malformed payloads, and client-side price manipulation are rejected before reaching order generation.
