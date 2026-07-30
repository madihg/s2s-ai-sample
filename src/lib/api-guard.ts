import { NextResponse } from 'next/server';

/**
 * Best-effort abuse guards for the public API routes.
 *
 * This app is deployed publicly with no user auth, so anyone who reads the repo
 * knows the request shape and can call /api/chat and /api/speech directly,
 * spending the deployer's OpenAI credits. These guards are a speed bump against
 * drive-by scripts, NOT a security boundary:
 *
 *   - An Origin/Referer header can be forged by a non-browser client.
 *   - The rate limiter is per-instance in-memory, so on serverless it is not
 *     shared between concurrent instances and resets on cold start.
 *
 * If this ever needs to hold up under real abuse, replace the limiter with a
 * shared store (Upstash/Redis) and put real auth in front of the routes.
 */

const WINDOW_MS = 60_000;

// Cap the number of distinct clients we track so a spray of unique IPs can't
// grow the map without bound.
const MAX_TRACKED_CLIENTS = 5_000;

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

function prune(now: number) {
  // forEach rather than for..of: the project targets a low ES level, and
  // deleting an entry that hasn't been visited yet is safe during forEach.
  buckets.forEach((bucket, key) => {
    if (bucket.resetAt <= now) buckets.delete(key);
  });
}

function clientKey(request: Request) {
  // Vercel puts the real client IP first in x-forwarded-for.
  const forwarded = request.headers.get('x-forwarded-for');
  return (
    forwarded?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

/**
 * Fixed-window per-IP rate limit. Returns a 429 response when the caller is over
 * budget, or null to continue.
 */
export function rateLimit(request: Request, name: string, limit: number) {
  const now = Date.now();
  if (buckets.size > MAX_TRACKED_CLIENTS) prune(now);

  const key = `${name}:${clientKey(request)}`;
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return null;
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return NextResponse.json(
      { error: 'Too many requests. Please slow down.' },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } }
    );
  }

  return null;
}

function allowedOrigins(request: Request) {
  const configured = process.env.ALLOWED_ORIGINS;
  if (configured) {
    return configured
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  }

  // Default to the host actually serving the request, so localhost and Vercel
  // preview deploys work without any extra configuration.
  const host = request.headers.get('host');
  if (!host) return [];
  const scheme = /^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? 'http' : 'https';
  return [`${scheme}://${host}`];
}

function requestOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (origin) return origin;

  // Browsers omit Origin on some same-origin requests, but send Referer.
  const referer = request.headers.get('referer');
  if (!referer) return null;
  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

/**
 * Reject requests that don't come from the app's own UI. Returns a 403 response
 * when the origin isn't allowed, or null to continue.
 */
export function sameOrigin(request: Request) {
  const origin = requestOrigin(request);

  // A request carrying neither Origin nor Referer is not a browser fetch from
  // this app (curl and most scripts send neither).
  if (!origin || !allowedOrigins(request).includes(origin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return null;
}
