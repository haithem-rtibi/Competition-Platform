# CTF Infrastructure Hardening Checklist (Reference Blueprint)

> Generic security architecture blueprint for hosting isolated, adversarial Capture The Flag (CTF) challenges alongside Competition Platform (planned for the **v2.0 CTF Engine**).

---

## 1. Two-Tier Infrastructure Split

Never co-locate untrusted participant containers (RCE / Pwn / SQLi / SSH) on the same host as the scoreboard database, auth secrets, or flag master key.

| Tier | Role | Secrets Allowed |
|---|---|---|
| **Tier 1 — Clean Control Plane** | Web platform, database, Redis cache, reverse proxy / WAF | Master HMAC secret, DB credentials, auth keys |
| **Tier 2 — Dirty Challenge Zone** | Per-team ephemeral challenge containers (rented only for the event window) | **Zero platform secrets, zero DB access, zero user emails** |

Offload large static challenge archives (PCAPs, disk images, binaries) to object storage (e.g., Cloudflare R2 / S3) and serve them exclusively through short-lived (60-second) signed URLs.

---

## 2. Per-Team HMAC Flag Derivation & Cross-Team Detection

- Derive unique flags per team using `HMAC-SHA256(master_secret, challenge_subkey || team_id)` rather than sharing a single static flag for high-value challenges.
- Keep `master_secret` strictly on the Control Plane server; never embed it in Git, Docker images, or client queries.
- When Team B submits a flag matching Team A's derived flag:
  1. Reject the submission immediately.
  2. Increment Team B's attempt counter toward the cap.
  3. Record a `CRITICAL` `flag_sharing` alert in the organizer audit/anti-cheat queue.

---

## 3. Container Isolation & Network Hardening

1. **Disable Inter-Container Communication (ICC)** on every shared per-challenge bridge network so rival teams cannot reach each other laterally after RCE:
   ```yaml
   networks:
     challenge_net:
       driver: bridge
       driver_opts:
         com.docker.network.bridge.enable_icc: "false"
         com.docker.network.bridge.enable_ip_masquerade: "false"
       ipam:
         config:
           - subnet: 172.30.20.0/24
   ```
2. **Block Outbound Egress, Host Ports & Cloud Metadata (`169.254.169.254`)** via persistent `DOCKER-USER` and `INPUT` firewall rules on the challenge host:
   ```bash
   iptables -I DOCKER-USER 1 -s 172.30.0.0/16 -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
   iptables -I DOCKER-USER 2 -s 172.30.0.0/16 -j DROP
   iptables -I INPUT 1 -s 172.30.0.0/16 -m conntrack --ctstate NEW -j DROP
   ```
3. **Avoid `no-new-privileges` Contradictions**: If `no-new-privileges: true` and `cap_drop: [ALL]` are enabled, SUID/`sudo` binaries will not elevate. Design privilege-escalation tasks using unprivileged user pivots (writable helper/ACL/group script), or isolate strictly on the dedicated challenge host with minimal capabilities and user namespaces.
4. **Non-Sequential Routing & Read-Only Data**:
   - Web challenges: bind containers to `127.0.0.1` and route via HMAC-derived per-team subdomains.
   - TCP/SSH challenges: map pseudo-random non-sequential ports (`20000–60000`) shown only inside the authenticated team portal.
   - Mount SQLite databases read-only (`:ro`) so SQLi challenges cannot drop/alter tables or sabotage services.
5. **Harden Shared Services**: Run with production WSGI servers (never debug mode), generic error handlers (no stack traces), read-only filesystems, and strict per-IP rate limiting.

---

## 4. Wave & Prerequisite Download Guard

Before issuing any signed download URL for a challenge attachment:
1. Verify authenticated, confirmed team membership.
2. Verify the competition is active and not paused.
3. Verify the challenge is `published` and `visible_from <= NOW()`.
4. Verify **every** configured prerequisite challenge has been solved by the requesting team.
5. Validate challenge identifier against a strict allowlist regex (zero path traversal).

---

## 5. Pre-Event Dress Rehearsal Verification

- [ ] End-to-end official solve script passes under exact production Docker hardening.
- [ ] Lateral scan from Team 1 container to Team 2 container is 100% blocked.
- [ ] Outbound requests to `1.1.1.1`, `169.254.169.254`, and host SSH port are dropped.
- [ ] Challenge host environment contains zero platform secrets or DB credentials.
- [ ] Hidden/future-wave attachments return `403`/`404` with zero bytes leaked.
- [ ] Submitting a rival team's flag triggers rejection + cross-team alert log.
