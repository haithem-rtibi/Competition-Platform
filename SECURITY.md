# Security Policy

Thank you for helping keep **Competition Platform** safe for organizers, judges, and participants worldwide.

---

## Supported Versions

| Version | Supported |
|---|---|
| `1.x` | Yes (current public release) |
| `2.0.0-beta.x` | Active development (upcoming) |

---

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues, discussions, or pull requests.**

Instead, please report them privately using one of these methods:

1. **GitHub Private Vulnerability Reporting (Recommended):**
   Open the repository's **Security** tab and click **Report a vulnerability**.
2. **Direct Maintainer Contact:**
   If Private Vulnerability Reporting is unavailable, open a minimal issue asking for a private contact channel without sharing any exploit details, tokens, or reproduction payloads.

### What to Include
- Clear description of the vulnerability and potential impact.
- Affected route, server action, RPC function, migration, or package.
- Minimal step-by-step reproduction instructions (using a local or mock environment).
- Suggested remediation, if you have one.

---

## Security Design Overview

Competition Platform enforces defense-in-depth across every layer:
- **100% Row Level Security (RLS)** default-deny on all PostgreSQL tables.
- **Server-derived identity** via `auth.uid()` — client-supplied roles or IDs are never trusted.
- **Hardened `SECURITY DEFINER` RPCs** with explicit `SET search_path = public, pg_temp;`.
- **Atomic concurrency locks** (`FOR UPDATE` ordered deterministically) plus table-level triggers.
- **Immutable invariants** protecting permanent team leaders and critical `teams` columns.
- **Scoped storage policies** isolating admin uploads to `<competition_id>/...`.
- **Edge & HTTP hardening**: CSP, HSTS, `X-Frame-Options: DENY`, Turnstile CAPTCHA, sliding-window rate limits, and SVG sanitization.

See [docs/SECURITY.md](docs/SECURITY.md) for the full architecture and threat matrix.
