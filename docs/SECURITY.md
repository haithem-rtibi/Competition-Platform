# Security Architecture & Policies

> High-level overview of the security principles, layered defenses, and data protection mechanisms governing the Competition Platform.

---

## 1. Security Philosophy & Principles

The platform follows a **Security-First, Defense-in-Depth** and **Zero-Trust** architectural philosophy:

1. **Zero-Trust Client Invariant**: All client requests, inputs, and parameters are treated as untrusted. Authorization and identity are strictly derived server-side via cryptographically signed tokens.
2. **Defense-in-Depth**: Multiple overlapping security controls protect critical data paths (Edge rate limiting → Application middleware → Strict schema validation → Row Level Security → Database triggers).
3. **Data Integrity & Concurrency Guarantees**: Core business rules and invariants are enforced at the database layer to eliminate race conditions and parameter tampering.
4. **Least Privilege**: Components and database roles operate strictly with the minimum permissions required for their specific function.

---

## 2. Multi-Layer Security Architecture

```
┌────────────────────────────────────────────────────────┐
│  Edge & Perimeter Layer                                │
│  • Cloudflare Turnstile bot verification               │
│  • Sliding-window rate limiting & abuse prevention     │
│  • Strict HTTP Security Headers (CSP, HSTS, etc.)      │
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│  Application & Auth Layer                              │
│  • Supabase Auth (Cryptographic JWT sessions)          │
│  • Server-side identity resolution (auth.uid())        │
│  • Role-Based Access Control (RBAC)                    │
│  • Zod schema validation & multi-stage sanitization    │
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│  Database & Storage Layer                              │
│  • 100% Row Level Security (RLS) default-deny          │
│  • Immutable triggers guarding status & team structure │
│  • Atomic pessimistic concurrency locks (FOR UPDATE)   │
│  • Search-path hardened stored procedures              │
│  • Tamper-evident audit logging                        │
└────────────────────────────────────────────────────────┘
```

---

## 3. Core Defensive Controls

### 3.1 Perimeter & Abuse Prevention
- **Cryptographic CAPTCHA**: Invisible Cloudflare Turnstile challenges protect critical public endpoints (registration, authentication) from automated credential stuffing and bot spam.
- **Edge-Safe Distributed Rate Limiting**: Supports Upstash Redis REST API (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`) via atomic `INCR` + `PEXPIRE NX` pipelines for consistent enforcement across serverless isolates (with optional `RATE_LIMIT_FAIL_CLOSED=true`). Falls back to a timer-free, bounded memory store in local development/tests and emits a startup warning if Redis is unset in production.
- **Trusted Client IP Extraction**: Always validates IPv4/IPv6 syntax and trusts `cf-connecting-ip` behind Cloudflare. Spoofable `x-forwarded-for` / `x-real-ip` headers are ignored unless `TRUST_PROXY_HEADERS=true` is explicitly configured by the operator.
- **Modern HTTP Security Headers**: Edge headers enforce strict transport security (`HSTS`), clickjacking prevention (`X-Frame-Options: DENY`), MIME sniffing protection (`X-Content-Type-Options: nosniff`), and fine-grained `Content-Security-Policy` directives.

### 3.2 Authentication & Identity Derivation
- **Server-Derived Identity**: The platform strictly derives the acting user's identity from the authenticated session token (`auth.uid()`). Client-supplied user IDs, roles, or organization claims are ignored for authorization decisions.
- **Role-Based Access Control (RBAC)**: Privileges (Admins, Judges, Team Leaders) are verified against server-side authorization tables on every sensitive operation.
- **Credential Isolation**: Privileged service credentials (`SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`) reside exclusively in isolated server-side environments and are never bundled into client distributions.

### 3.3 Database Row Level Security (RLS) & Invariants
- **Default-Deny RLS**: 100% of database tables enforce Row Level Security. By default, unauthorized queries return empty result sets.
- **Immutable Team Leadership Invariant**: Every team is constrained to exactly one permanent leader. Database triggers and unique partial indices prohibit unauthorized leader reassignment, demotion, or removal.
- **Tamper-Proof Status Enforcements**: Critical domain statuses and assignments (e.g. team approval state, competition assignment) are protected by database triggers. Regular users cannot manipulate these fields via direct REST calls or proxy tools.
- **Atomic Concurrency Protection**: High-contention operations (such as member additions and roster changes) use pessimistic database locking (`FOR UPDATE`) in deterministic order to prevent race conditions and roster overflows.
- **Execution Path Hardening**: Privileged stored procedures strictly constrain their schema resolution path (`search_path = public, pg_temp`) to eliminate search-path hijacking risks.

### 3.4 Input Validation & Content Sanitization
- **Strict Schema Validation**: All incoming payloads are validated using declarative Zod schemas before processing.
- **Vector Graphics (SVG) Sanitization**: Uploaded SVG assets undergo XML External Entity (XXE) neutralization, script tag removal, dangerous element stripping, and inline event handler scrubbing.
- **Markdown & File Upload Auditing**: Document uploads are validated for file extension, MIME type, size limits, and filename integrity (null-byte rejection) and stored in access-controlled private storage.

### 3.5 Governance & Audit Logging
- **Tamper-Evident Audit Trails**: Administrative actions, roster modifications, score entries, and security events are logged into an audit trail with actor metadata and state snapshots.
- **Direct Client Restriction**: The audit trail cannot be modified or truncated by client-facing roles.

---

## 4. Threat Matrix Summary

| Threat Category | Mitigation Strategy |
|---|---|
| **Broken Access Control** | Default-deny RLS, server-side `auth.uid()` derivation, immutable triggers |
| **Cryptographic Failures** | Secure token handling, HTTPS-only transport, secrets isolation |
| **Injection & XXE** | Parameterized database queries, strict Zod validation, SVG sanitization |
| **Race Conditions** | Pessimistic database row locks (`FOR UPDATE`), database capacity triggers |
| **Automated Abuse / Bots** | Cloudflare Turnstile verification, sliding-window rate limiters |
| **Parameter Tampering** | Database-level immutability triggers on protected entity attributes |
| **Clickjacking & XSS** | Frame-ancestors deny, strict CSP, HTML sanitization |

---

## 5. Security Best Practices for Developers & Contributors

1. Never trust data coming from the browser or client payloads.
2. Ensure every new database table has Row Level Security enabled prior to deployment.
3. Keep elevated API keys restricted to server actions and route handlers.
4. Run full verification gates (`lint`, `typecheck`, `test`, `build`) before committing changes.

---

## 6. Vulnerability Reporting & Responsible Disclosure

We take the security of our platform and user data seriously. If you discover a potential security vulnerability, please report it responsibly:

- **Vulnerability Reports**: Please see the root [SECURITY.md](../SECURITY.md) policy and use GitHub Private Vulnerability Reporting instead of public issues.
- **Details**: Please include a clear description of the issue and steps to reproduce.
- **Coordination**: We request that you give our team reasonable time to remediate the vulnerability before public disclosure.
