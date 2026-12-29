export interface Env {
  DB: D1Database;
  VISITOR_SALT: string;
  ALLOWED_ORIGINS: string;
}

interface SiteStats {
  pv: number;
  uv: number;
}

interface HitResult {
  site: SiteStats;
  page: { pv: number };
}

const BOT_UA =
  /bot\b|crawl|spider|slurp|mediapartners|curl\b|wget|python|httpx|aiohttp|go-http-client|java\/|okhttp|node-fetch|undici|axios|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|statuscake/i;

function json(body: unknown, status: number, origin: string | null): Response {
  const headers = new Headers({
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  });
  if (origin) {
    headers.set('access-control-allow-origin', origin);
    headers.set('access-control-allow-methods', 'GET, HEAD, OPTIONS');
    headers.set('vary', 'Origin');
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function normalizePath(raw: string | null): string | null {
  if (!raw) return null;
  let path = raw.trim();
  if (!path || path.length > 200) return null;
  const cut = path.search(/[?#]/);
  if (cut >= 0) path = path.slice(0, cut);
  if (!path.startsWith('/')) path = `/${path}`;
  path = path.replace(/\/{2,}/g, '/');
  return path;
}

async function visitorHash(salt: string, ip: string, ua: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${salt}|${ip}|${ua}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function wantsSkip(request: Request, pathname: string): boolean {
  if (pathname === '/stats') return true;
  if (BOT_UA.test(request.headers.get('user-agent') ?? '')) return true;
  const purpose = (
    request.headers.get('sec-purpose') ??
    request.headers.get('purpose') ??
    request.headers.get('x-moz') ??
    ''
  ).toLowerCase();
  return purpose.includes('prefetch') || purpose.includes('prerender');
}

async function readStats(db: D1Database, path: string): Promise<HitResult> {
  const site = await db.prepare('SELECT pv, uv FROM site_stats WHERE id = 1').first<SiteStats>();
  const page = await db.prepare('SELECT pv FROM page_stats WHERE path = ?1').bind(path).first<{ pv: number }>();
  return {
    site: { pv: Number(site?.pv ?? 0), uv: Number(site?.uv ?? 0) },
    page: { pv: Number(page?.pv ?? 0) }
  };
}

async function recordHit(db: D1Database, path: string, hash: string): Promise<HitResult> {
  const visitor = await db.prepare('INSERT OR IGNORE INTO visitors (hash) VALUES (?1)').bind(hash).run();
  const isNew = (visitor.meta.changes ?? 0) > 0 ? 1 : 0;
  const [siteResult, pageResult] = await db.batch<SiteStats | { pv: number }>([
    db
      .prepare(
        'INSERT INTO site_stats (id, pv, uv) VALUES (1, 1, ?1) ON CONFLICT(id) DO UPDATE SET pv = pv + 1, uv = uv + ?1 RETURNING pv, uv'
      )
      .bind(isNew),
    db
      .prepare('INSERT INTO page_stats (path, pv) VALUES (?1, 1) ON CONFLICT(path) DO UPDATE SET pv = pv + 1 RETURNING pv')
      .bind(path)
  ]);
  const site = (siteResult.results?.[0] as SiteStats | undefined) ?? { pv: 0, uv: 0 };
  const page = (pageResult.results?.[0] as { pv: number } | undefined) ?? { pv: 0 };
  return {
    site: { pv: Number(site.pv), uv: Number(site.uv) },
    page: { pv: Number(page.pv) }
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('origin') ?? '';
    const allowed = (env.ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    const cors = allowed.includes(origin) ? origin : null;

    if (url.pathname === '/') {
      return json({ ok: true, service: 'hhxpoint-counter' }, 200, cors);
    }

    if (url.pathname !== '/hit' && url.pathname !== '/stats') {
      return json({ ok: false, error: 'not_found' }, 404, cors);
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: cors
          ? {
              'access-control-allow-origin': cors,
              'access-control-allow-methods': 'GET, HEAD, OPTIONS',
              'access-control-max-age': '86400',
              vary: 'Origin'
            }
          : {}
      });
    }

    if (request.method !== 'GET') {
      return json({ ok: false, error: 'method_not_allowed' }, 405, cors);
    }

    if (!cors) {
      return json({ ok: false, error: 'origin_not_allowed' }, 403, null);
    }

    const path = normalizePath(url.searchParams.get('path'));
    if (!path) {
      return json({ ok: false, error: 'bad_path' }, 400, cors);
    }

    try {
      if (wantsSkip(request, url.pathname)) {
        return json({ ok: true, ...(await readStats(env.DB, path)) }, 200, cors);
      }

      const ip = request.headers.get('cf-connecting-ip');
      if (!env.VISITOR_SALT) {
        return json({ ok: false, error: 'server_misconfigured' }, 500, cors);
      }
      if (!ip) {
        return json({ ok: true, ...(await readStats(env.DB, path)) }, 200, cors);
      }

      const hash = await visitorHash(env.VISITOR_SALT, ip, request.headers.get('user-agent') ?? '');
      const result = await recordHit(env.DB, path, hash);
      return json({ ok: true, ...result }, 200, cors);
    } catch {
      return json({ ok: false, error: 'internal_error' }, 500, cors);
    }
  }
} satisfies ExportedHandler<Env>;
