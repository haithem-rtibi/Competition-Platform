/**
 * Cloudflare Turnstile verification helper.
 * Validates Turnstile response tokens server-side via the Cloudflare siteverify API.
 * Fully compatible with Cloudflare official testing keys:
 * - Test Sitekeys: 1x00000000000000000000AA (Pass), 2x00000000000000000000AB (Block), 3x00000000000000000000FF (Challenge)
 * - Test Secrets: 1x0000000000000000000000000000000AA (Pass), 2x0000000000000000000000000000000AA (Fail), 3x0000000000000000000000000000000AA (Spent)
 */

export interface TurnstileVerificationResult {
  success: boolean;
  errorCodes?: string[];
  challengeTs?: string;
  hostname?: string;
}

interface CloudflareVerifyResponse {
  success: boolean;
  'error-codes'?: string[];
  challenge_ts?: string;
  hostname?: string;
}

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// Cloudflare dummy test keys
const CLOUDFLARE_DUMMY_PASS_SECRETS = new Set([
  '1x0000000000000000000000000000000AA',
]);

const CLOUDFLARE_DUMMY_FAIL_SECRETS = new Set([
  '2x0000000000000000000000000000000AA',
]);

const CLOUDFLARE_DUMMY_SPENT_SECRETS = new Set([
  '3x0000000000000000000000000000000AA',
]);

const DUMMY_PASS_TOKENS = new Set([
  'mock-turnstile-token',
  '1x00000000000000000000AA',
  '1x0000000000000000000000000000000AA',
]);

const DUMMY_FAIL_TOKENS = new Set([
  'mock-fail-token',
  '2x00000000000000000000AB',
  '2x0000000000000000000000000000000AA',
]);

/**
 * Checks if an IP is a local/private address that should not be forwarded to Cloudflare
 */
function isPrivateOrLocalIp(ip?: string): boolean {
  if (!ip) return true;
  const normalized = ip.trim().toLowerCase();
  return (
    normalized === '127.0.0.1' ||
    normalized === '::1' ||
    normalized === 'localhost' ||
    normalized.startsWith('192.168.') ||
    normalized.startsWith('10.') ||
    normalized.startsWith('172.16.') ||
    normalized.startsWith('172.17.') ||
    normalized.startsWith('172.18.') ||
    normalized.startsWith('172.19.') ||
    normalized.startsWith('172.20.') ||
    normalized.startsWith('172.21.') ||
    normalized.startsWith('172.22.') ||
    normalized.startsWith('172.23.') ||
    normalized.startsWith('172.24.') ||
    normalized.startsWith('172.25.') ||
    normalized.startsWith('172.26.') ||
    normalized.startsWith('172.27.') ||
    normalized.startsWith('172.28.') ||
    normalized.startsWith('172.29.') ||
    normalized.startsWith('172.30.') ||
    normalized.startsWith('172.31.')
  );
}

/**
 * Verifies a Cloudflare Turnstile token on the server.
 *
 * @param token The turnstile token string passed from the client
 * @param ip Optional client IP address
 */
export async function verifyTurnstileToken(
  token: string | undefined,
  ip?: string
): Promise<TurnstileVerificationResult> {
  // 1. Check for empty or missing token
  if (!token || !token.trim()) {
    return {
      success: false,
      errorCodes: ['missing-input-response'],
    };
  }

  const secretKey = process.env.TURNSTILE_SECRET_KEY;

  // Dummy tokens are a development/test convenience ONLY. In production they
  // must never short-circuit verification, otherwise any client can bypass CAPTCHA.
  const allowDummyTokens = process.env.NODE_ENV !== 'production';

  // 2. Check for explicit dummy fail tokens
  if (allowDummyTokens && DUMMY_FAIL_TOKENS.has(token)) {
    return {
      success: false,
      errorCodes: ['invalid-input-response'],
    };
  }

  // 3. Check for explicit dummy pass tokens
  if (allowDummyTokens && DUMMY_PASS_TOKENS.has(token)) {
    return {
      success: true,
      challengeTs: new Date().toISOString(),
      hostname: 'localhost',
    };
  }

  // 4. Handle Cloudflare's official dummy test secrets
  if (secretKey && CLOUDFLARE_DUMMY_FAIL_SECRETS.has(secretKey)) {
    return {
      success: false,
      errorCodes: ['invalid-input-response'],
    };
  }

  if (secretKey && CLOUDFLARE_DUMMY_SPENT_SECRETS.has(secretKey)) {
    return {
      success: false,
      errorCodes: ['timeout-or-duplicate'],
    };
  }

  if (secretKey && CLOUDFLARE_DUMMY_PASS_SECRETS.has(secretKey)) {
    // Official Cloudflare Always-Pass secret: Any token will pass validation
    return {
      success: true,
      challengeTs: new Date().toISOString(),
      hostname: 'localhost',
    };
  }

  // 5. If secret key is missing or unconfigured in development/test, allow bypass
  if (!secretKey || secretKey === 'your-turnstile-secret-key') {
    if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') {
      console.warn(
        '[Turnstile] TURNSTILE_SECRET_KEY is not defined or is placeholder. Bypassing Turnstile validation in development/test.'
      );
      return {
        success: true,
        challengeTs: new Date().toISOString(),
        hostname: 'localhost',
      };
    }

    console.error('[Turnstile] TURNSTILE_SECRET_KEY is missing in production.');
    return {
      success: false,
      errorCodes: ['missing-secret-key'],
    };
  }

  // 6. Production / Live verification via Cloudflare siteverify endpoint
  try {
    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', token);

    // Only forward public IP addresses; private/localhost IPs cause Cloudflare to reject
    if (ip && !isPrivateOrLocalIp(ip)) {
      formData.append('remoteip', ip);
    }

    const res = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      body: formData,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    if (!res.ok) {
      console.error(`[Turnstile] Cloudflare returned HTTP status ${res.status}`);
      return {
        success: false,
        errorCodes: [`http-status-${res.status}`],
      };
    }

    const data = (await res.json()) as CloudflareVerifyResponse;

    return {
      success: Boolean(data.success),
      errorCodes: data['error-codes'],
      challengeTs: data.challenge_ts,
      hostname: data.hostname,
    };
  } catch (err) {
    console.error('[Turnstile] Verification request failed:', err);
    return {
      success: false,
      errorCodes: ['internal-verification-error'],
    };
  }
}
