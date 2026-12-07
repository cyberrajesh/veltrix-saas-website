const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DEFAULT_PORT = Number(process.env.PORT) || 3005;
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const MAX_JSON_BYTES = 16 * 1024;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = Number(process.env.RATE_LIMIT_MAX) || 15;

// Explicit allowlist ensures server.js, data/, package.json, README.md, and dotfiles are never served.
const PUBLIC_FILES = Object.freeze({
  '/': { file: 'index.html', contentType: 'text/html; charset=utf-8', cache: 'no-cache' },
  '/index.html': { file: 'index.html', contentType: 'text/html; charset=utf-8', cache: 'no-cache' },
  '/styles.css': { file: 'styles.css', contentType: 'text/css; charset=utf-8', cache: 'public, max-age=300' },
  '/app.js': { file: 'app.js', contentType: 'application/javascript; charset=utf-8', cache: 'public, max-age=300' }
});

const ALLOWED_PLANS = new Set(['Starter', 'Growth', 'Enterprise']);
const ALLOWED_USE_CASES = new Set(['AI Website', 'Customer Portal', 'SaaS Software', 'All-in-One']);
const ALLOWED_LEAD_TYPES = new Set(['trial', 'demo']);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const SECURITY_HEADERS = Object.freeze({
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-DNS-Prefetch-Control': 'off',
  ...(process.env.HTTPS_ENABLED === 'true'
    ? { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' }
    : {})
});

// Sliding-window per-IP rate limiter for POST API routes.
const rateBuckets = new Map();
const writeQueues = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const windowStart = now - RATE_WINDOW_MS;
  const timestamps = (rateBuckets.get(ip) || []).filter((t) => t > windowStart);

  if (timestamps.length >= RATE_MAX_REQUESTS) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000));
    rateBuckets.set(ip, timestamps);
    return { limited: true, retryAfterSec };
  }

  timestamps.push(now);
  rateBuckets.set(ip, timestamps);

  if (rateBuckets.size > 5000) {
    for (const [key, list] of rateBuckets.entries()) {
      if (list.every((t) => t <= windowStart)) {
        rateBuckets.delete(key);
      }
    }
  }

  return { limited: false, retryAfterSec: 0 };
}

function sendPlain(res, statusCode, message, extraHeaders = {}) {
  res.writeHead(statusCode, {
    ...SECURITY_HEADERS,
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(message);
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(statusCode, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function isSameOrigin(req) {
  const secFetchSite = req.headers['sec-fetch-site'];
  if (secFetchSite === 'cross-site') {
    return false;
  }

  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin || !host) {
    return true;
  }

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const contentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    if (contentType !== 'application/json') {
      reject({ statusCode: 415, message: 'Content-Type must be application/json' });
      return;
    }

    let size = 0;
    const chunks = [];
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > MAX_JSON_BYTES) {
        settled = true;
        reject({ statusCode: 413, message: 'Request body too large' });
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        const parsed = raw ? JSON.parse(raw) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject({ statusCode: 400, message: 'Expected a JSON object' });
          return;
        }
        resolve(parsed);
      } catch {
        reject({ statusCode: 400, message: 'Invalid JSON payload' });
      }
    });

    req.on('error', () => {
      if (settled) return;
      settled = true;
      reject({ statusCode: 400, message: 'Invalid request stream' });
    });
  });
}

function cleanString(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidEmail(email) {
  return email.length > 4 && email.length <= 254 && EMAIL_REGEX.test(email);
}

function updateDataFile(filename, mutator) {
  const prev = writeQueues.get(filename) || Promise.resolve();
  const next = prev.then(async () => {
    await fs.promises.mkdir(DATA_DIR, { recursive: true });
    const targetPath = path.join(DATA_DIR, filename);
    let current = [];
    try {
      const existing = await fs.promises.readFile(targetPath, 'utf8');
      const parsed = JSON.parse(existing);
      if (Array.isArray(parsed)) current = parsed;
    } catch {
      current = [];
    }

    const result = mutator(current);
    const tmpPath = `${targetPath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    await fs.promises.writeFile(tmpPath, JSON.stringify(result.records, null, 2), 'utf8');
    await fs.promises.rename(tmpPath, targetPath);
    return result.outcome;
  });

  writeQueues.set(filename, next.catch(() => {}));
  return next;
}

async function handleApiRequest(req, res, pathname) {
  const method = (req.method || 'GET').toUpperCase();

  if (pathname === '/api/health') {
    if (method !== 'GET' && method !== 'HEAD') {
      sendJson(res, 405, { ok: false, error: 'Method Not Allowed' }, { Allow: 'GET, HEAD' });
      return;
    }
    if (method === 'HEAD') {
      res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8' });
      res.end();
      return;
    }
    sendJson(res, 200, { ok: true, service: 'veltrix-saas-api', timestamp: new Date().toISOString() });
    return;
  }

  const isLeadRoute = pathname === '/api/leads';
  const isNewsletterRoute = pathname === '/api/newsletter';
  const isMagicLinkRoute = pathname === '/api/auth/magic-link';

  if (!isLeadRoute && !isNewsletterRoute && !isMagicLinkRoute) {
    sendJson(res, 404, { ok: false, error: 'API endpoint not found' });
    return;
  }

  if (method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method Not Allowed' }, { Allow: 'POST' });
    return;
  }

  if (!isSameOrigin(req)) {
    sendJson(res, 403, { ok: false, error: 'Cross-origin POST requests are blocked' });
    return;
  }

  const clientIp = req.socket.remoteAddress || 'unknown';
  const rate = checkRateLimit(clientIp);
  if (rate.limited) {
    sendJson(
      res,
      429,
      { ok: false, error: 'Too many requests. Please try again shortly.' },
      { 'Retry-After': String(rate.retryAfterSec) }
    );
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, err.statusCode || 400, { ok: false, error: err.message || 'Bad Request' });
    return;
  }

  const email = cleanString(body.email, 254).toLowerCase();
  if (!isValidEmail(email)) {
    sendJson(res, 400, { ok: false, error: 'Please enter a valid work email address.' });
    return;
  }

  if (isLeadRoute) {
    const type = cleanString(body.type, 16) || 'trial';
    const name = cleanString(body.name, 100);
    const useCase = cleanString(body.useCase, 40);
    const plan = cleanString(body.plan, 24);

    if (!ALLOWED_LEAD_TYPES.has(type)) {
      sendJson(res, 400, { ok: false, error: 'Invalid request type.' });
      return;
    }
    if (name.length < 2) {
      sendJson(res, 400, { ok: false, error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!ALLOWED_USE_CASES.has(useCase)) {
      sendJson(res, 400, { ok: false, error: 'Please select a valid product use case.' });
      return;
    }
    if (!ALLOWED_PLANS.has(plan)) {
      sendJson(res, 400, { ok: false, error: 'Please select a valid plan.' });
      return;
    }

    const record = {
      id: crypto.randomUUID(),
      type,
      name,
      email,
      useCase,
      plan,
      createdAt: new Date().toISOString()
    };

    await updateDataFile('leads.json', (records) => ({
      records: [...records, record],
      outcome: record
    }));

    const message =
      type === 'demo'
        ? `Demo request confirmed for ${email} (${useCase})`
        : `Workspace ready for ${email} on the ${plan} plan!`;

    sendJson(res, 201, { ok: true, id: record.id, message });
    return;
  }

  if (isNewsletterRoute) {
    const outcome = await updateDataFile('newsletter.json', (records) => {
      const exists = records.some((entry) => entry.email === email);
      if (exists) {
        return { records, outcome: { duplicate: true } };
      }
      const record = {
        id: crypto.randomUUID(),
        email,
        createdAt: new Date().toISOString()
      };
      return { records: [...records, record], outcome: { duplicate: false, id: record.id } };
    });

    sendJson(res, outcome.duplicate ? 200 : 201, {
      ok: true,
      message: outcome.duplicate
        ? `${email} is already subscribed to Veltrix updates.`
        : `Subscribed ${email} to Veltrix product updates.`
    });
    return;
  }

  if (isMagicLinkRoute) {
    // Store only a SHA-256 digest of a one-time token rather than plaintext credentials.
    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await updateDataFile('signin_requests.json', (records) => ({
      records: [
        ...records,
        {
          id: crypto.randomUUID(),
          email,
          tokenHash,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          createdAt: new Date().toISOString()
        }
      ],
      outcome: true
    }));

    sendJson(res, 202, {
      ok: true,
      message: `If an account exists for ${email}, a sign-in link has been queued.`
    });
  }
}

const server = http.createServer((req, res) => {
  let rawPath;
  try {
    rawPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    sendPlain(res, 400, 'Bad Request');
    return;
  }

  if (rawPath.startsWith('/api/')) {
    handleApiRequest(req, res, rawPath).catch(() => {
      if (!res.headersSent) {
        sendJson(res, 500, { ok: false, error: 'Internal Server Error' });
      }
    });
    return;
  }

  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    sendPlain(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
    return;
  }

  const asset = Object.prototype.hasOwnProperty.call(PUBLIC_FILES, rawPath)
    ? PUBLIC_FILES[rawPath]
    : null;

  if (!asset) {
    sendPlain(res, 404, 'Not Found');
    return;
  }

  const resolvedPath = path.resolve(ROOT_DIR, asset.file);
  if (!resolvedPath.startsWith(ROOT_DIR + path.sep)) {
    sendPlain(res, 403, 'Forbidden');
    return;
  }

  fs.readFile(resolvedPath, (err, content) => {
    if (err) {
      sendPlain(res, 500, 'Internal Server Error');
      return;
    }

    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': asset.contentType,
      'Content-Length': content.length,
      'Cache-Control': asset.cache
    });

    if (method === 'HEAD') {
      res.end();
      return;
    }

    res.end(content);
  });
});

function startServer(port) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      startServer(port + 1);
      return;
    }
    throw err;
  });

  server.listen(port, '127.0.0.1', () => {
    console.log(`Veltrix SaaS website running at http://localhost:${port}`);
  });
}

startServer(DEFAULT_PORT);
