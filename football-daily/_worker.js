/**
 * Future Code MAIN ONLY login guard for Cloudflare Pages Advanced Mode.
 *
 * Cloudflare encrypted production secrets (never commit their values):
 *   FCD_MAIN_PASSWORD    - password for the owner login
 *   FCD_SESSION_SECRET  - independent random 32+ character secret
 *
 * The owner email is a login identifier, not a secret.
 * IMPORTANT: Do not deploy this file before both secrets are configured.
 * Only root HTML pages are gated. Brand pages and shared assets stay public.
 */
const MAIN_EMAIL = "futurecode064@gmail.com";
const COOKIE_NAME = "__Host-fc_main_session";
const CSRF_COOKIE_NAME = "__Host-fc_main_login_csrf";
const MAX_AGE_SECONDS = 8 * 60 * 60;
const MAIN_PATHS = new Set(["/", "/index", "/index/", "/index.html", "/odds", "/odds/", "/odds.html", "/maung-sheet", "/maung-sheet/", "/maung-sheet.html"]);
const LOGIN_PATHS = new Set(["/login", "/login/", "/login.html"]);
const LOGOUT_PATHS = new Set(["/logout", "/logout/"]);
const encoder = new TextEncoder();

/* GOAL ZONE analytics. Only the journal home, journal odds and APK page are tracked.
 * Cloudflare D1 binding (optional until enabled): GOALZONE_ANALYTICS_DB
 * Visitor IDs are random first-party cookies, never names, email or raw IP.
 */
const GZ_PREFIX = "/future-code-journal/android/";
const GZ_JOURNAL_PAGES = new Map([
  ["/future-code-journal/", "Goal Zone Journal"],
  ["/future-code-journal/index", "Goal Zone Journal"],
  ["/future-code-journal/index.html", "Goal Zone Journal"],
  ["/future-code-journal/odds", "Goal Zone Odds"],
  ["/future-code-journal/odds/", "Goal Zone Odds"],
  ["/future-code-journal/odds.html", "Goal Zone Odds"]
]);
const GZ_STATS_PATHS = new Set([GZ_PREFIX + "stats", GZ_PREFIX + "stats.html", GZ_PREFIX + "stats/"]);
const GZ_VISIT_PATH = GZ_PREFIX + "api/visit";
const GZ_REPORT_PATH = GZ_PREFIX + "api/stats";
const GZ_VISITOR_COOKIE = "__Host-gz_anon";
const GZ_APK = /^\/future-code-journal\/android\/([A-Za-z0-9_.-]+\.apk)$/;
const GZ_BOT = /bot|crawler|spider|headless|preview|facebookexternalhit|whatsapp/i;
const GZ_SCHEMA = "CREATE TABLE IF NOT EXISTS gz_analytics (id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL, event_type TEXT NOT NULL, app TEXT NOT NULL, visitor_hash TEXT NOT NULL, country TEXT NOT NULL, created_at INTEGER NOT NULL)";
function gzDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Yangon", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(date);
  const val = part => parts.find(p => p.type === part).value;
  return val("year") + "-" + val("month") + "-" + val("day");
}
function gzCookie(request) {
  const present = cookieValue(request, GZ_VISITOR_COOKIE);
  if (/^[a-f0-9]{32}$/.test(present)) return { token: present, fresh: false };
  return { token: [...crypto.getRandomValues(new Uint8Array(16))]
    .map(n => n.toString(16).padStart(2, "0")).join(""), fresh: true };
}
function gzCookieHeader(token) {
  return GZ_VISITOR_COOKIE + "=" + token +
    "; Max-Age=31536000; Path=/; HttpOnly; Secure; SameSite=Lax";
}
async function gzHash(token, env) {
  const secret = env.FCD_SESSION_SECRET;
  if (!secret || secret.length < 32) return null;
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode("goalzone-visitor:" + token)));
  return enc64(sig);
}
function gzDb(env) {
  return env.GOALZONE_ANALYTICS_DB?.prepare ? env.GOALZONE_ANALYTICS_DB : null;
}
function gzIsBot(request) {
  return GZ_BOT.test(request.headers.get("user-agent") || "");
}
async function gzStore(request, env, eventType, app) {
  const db = gzDb(env);
  if (!db || gzIsBot(request)) return null;
  const cookie = gzCookie(request);
  const hash = await gzHash(cookie.token, env);
  if (!hash) return null;
  const countryCode = String(request.cf?.country || "Unknown").toUpperCase();
  const country = /^[A-Z]{2}$/.test(countryCode) ? countryCode : "Unknown";
  await db.prepare(GZ_SCHEMA).run();
  await db.prepare("INSERT INTO gz_analytics (day, event_type, app, visitor_hash, country, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(gzDate(), eventType, app, hash, country, Math.floor(Date.now() / 1000)).run();
  return cookie.fresh ? gzCookieHeader(cookie.token) : null;
}
async function gzVisit(request, env) {
  if (request.method !== "POST") return respond("Method Not Allowed", 405, { Allow: "POST" });
  if (request.headers.get("Origin") !== new URL(request.url).origin ||
      request.headers.get("Sec-Fetch-Site") === "cross-site") return respond("Forbidden", 403);
  try {
    const cookie = await gzStore(request, env, "visit", "Goal Zone Android page");
    return respond(null, 204, cookie ? { "Set-Cookie": cookie } : {});
  } catch {
    return respond(null, 204);
  }
}
function gzJson(value, status = 200) {
  return respond(JSON.stringify(value), status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "none"
  });
}
async function gzStats(request, env) {
  if (request.method !== "GET") return respond("Method Not Allowed", 405, { Allow: "GET" });
  if (!ready(env) || !(await hasSession(request, env))) return gzJson({error:"Owner login required"}, 401);
  const db = gzDb(env);
  if (!db) return gzJson({error:"D1 binding GOALZONE_ANALYTICS_DB is not configured"}, 503);
  const range = Number(new URL(request.url).searchParams.get("days") || 7);
  const days = [1, 7, 30, 90].includes(range) ? range : 7;
  const since = gzDate(new Date(Date.now() - (days - 1) * 86400000));
  try {
    await db.prepare(GZ_SCHEMA).run();
    const [totals, daily, apps, countries, recent] = await Promise.all([
      db.prepare("SELECT COUNT(CASE WHEN event_type IN ('visit', 'website_visit') THEN 1 END) AS views, COUNT(DISTINCT CASE WHEN event_type IN ('visit', 'website_visit') THEN visitor_hash END) AS visitors, COUNT(CASE WHEN event_type='website_visit' THEN 1 END) AS websiteViews, COUNT(DISTINCT CASE WHEN event_type='website_visit' THEN visitor_hash END) AS websiteVisitors, COUNT(CASE WHEN event_type='visit' THEN 1 END) AS apkViews, COUNT(DISTINCT CASE WHEN event_type='visit' THEN visitor_hash END) AS apkVisitors, COUNT(CASE WHEN event_type='download' THEN 1 END) AS downloads FROM gz_analytics WHERE day >= ?").bind(since).first(),
      db.prepare("SELECT day, COUNT(CASE WHEN event_type IN ('visit', 'website_visit') THEN 1 END) AS views, COUNT(DISTINCT CASE WHEN event_type IN ('visit', 'website_visit') THEN visitor_hash END) AS visitors, COUNT(CASE WHEN event_type='website_visit' THEN 1 END) AS websiteViews, COUNT(DISTINCT CASE WHEN event_type='website_visit' THEN visitor_hash END) AS websiteVisitors, COUNT(CASE WHEN event_type='visit' THEN 1 END) AS apkViews, COUNT(DISTINCT CASE WHEN event_type='visit' THEN visitor_hash END) AS apkVisitors, COUNT(CASE WHEN event_type='download' THEN 1 END) AS downloads FROM gz_analytics WHERE day >= ? GROUP BY day ORDER BY day DESC").bind(since).all(),
      db.prepare("SELECT app, COUNT(*) AS downloads FROM gz_analytics WHERE day >= ? AND event_type='download' GROUP BY app ORDER BY downloads DESC").bind(since).all(),
      db.prepare("SELECT country, COUNT(DISTINCT visitor_hash) AS visitors, COUNT(*) AS views FROM gz_analytics WHERE day >= ? AND event_type IN ('visit', 'website_visit') GROUP BY country ORDER BY views DESC LIMIT 15").bind(since).all(),
      db.prepare("SELECT created_at, app, country FROM gz_analytics WHERE day >= ? AND event_type='download' ORDER BY id DESC LIMIT 20").bind(since).all()
    ]);
    return gzJson({
      asOf: new Date().toISOString(), timezone: "Asia/Yangon", days,
      totals: totals || {views:0, visitors:0, downloads:0},
      daily: daily.results || [], apps: apps.results || [],
      countries: countries.results || [], recent: recent.results || []
    });
  } catch {
    return gzJson({error:"Analytics database is unavailable. Verify the Cloudflare D1 binding."}, 503);
  }
}
async function gzJournalPage(request, env, label) {
  // Server-side count works even when JavaScript is disabled. Count only actual
  // successful HTML GET responses from the two Goal Zone journal routes.
  const asset = await env.ASSETS.fetch(request);
  if (request.method !== "GET" || !asset.ok || gzIsBot(request) ||
      !(asset.headers.get("Content-Type") || "").includes("text/html")) return asset;
  let cookie = null;
  try {
    cookie = await gzStore(request, env, "website_visit", label);
  } catch {
    // Site availability must never depend on the analytics database.
  }
  if (!cookie) return asset;
  const headers = new Headers(asset.headers);
  headers.set("Set-Cookie", cookie);
  headers.set("Cache-Control", "private, no-store");
  return new Response(asset.body, {status: asset.status, statusText: asset.statusText, headers});
}
async function gzDownload(request, env) {
  // Count only complete APK GET requests. HEAD and Range probes are excluded.
  const result = await env.ASSETS.fetch(request);
  if (request.method !== "GET" || request.headers.has("Range") || !result.ok || gzIsBot(request)) return result;
  let cookie = null;
  try {
    cookie = await gzStore(request, env, "download", decodeURIComponent(new URL(request.url).pathname.split("/").pop()));
  } catch {
    // Analytics must never prevent a customer from downloading the APK.
  }
  if (!cookie) return result;
  const headers = new Headers(result.headers);
  headers.set("Set-Cookie", cookie);
  headers.set("Cache-Control", "private, no-store");
  return new Response(result.body, {status: result.status, statusText: result.statusText, headers});
}


function ready(env) {
  return typeof env?.FCD_MAIN_PASSWORD === "string" &&
    env.FCD_MAIN_PASSWORD.length >= 1 &&
    typeof env?.FCD_SESSION_SECRET === "string" &&
    env.FCD_SESSION_SECRET.length >= 32;
}
function httpHeaders(extra = {}) {
  return {
    "Cache-Control": "private, no-store, max-age=0",
    "Pragma": "no-cache",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    ...extra
  };
}
function respond(body, status, headers = {}) {
  return new Response(body, { status, headers: httpHeaders(headers) });
}
function redirect(url, status = 303, cookie) {
  const h = httpHeaders({ Location: url });
  if (cookie) h["Set-Cookie"] = cookie;
  return new Response(null, { status, headers: h });
}
function nextPage(raw) {
  if (!raw || typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//") ||
      raw.includes("\\") || raw.includes("\r") || raw.includes("\n")) return "/";
  try {
    const parsed = new URL(raw, "https://future-code-login.invalid");
    if (parsed.origin !== "https://future-code-login.invalid" || !(MAIN_PATHS.has(parsed.pathname) || GZ_STATS_PATHS.has(parsed.pathname) || parsed.pathname === "/editor/" || parsed.pathname === "/editor/setup.html" || parsed.pathname === "/editor/engine.html" || parsed.pathname === "/editor/notifications.html")) return "/";
    return parsed.pathname + parsed.search;
  } catch { return "/"; }
}
function enc64(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/g, "");
}
function dec64(s) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(s)) return null;
  try {
    const binary = atob(s.replaceAll("-", "+").replaceAll("_", "/") + "=");
    return Uint8Array.from(binary, c => c.charCodeAt(0));
  } catch { return null; }
}
async function hmacKey(secret) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
function cookieValue(request, name = COOKIE_NAME) {
  const raw = request.headers.get("Cookie") || "";
  const segment = raw.split(";").map(v => v.trim()).find(v => v.startsWith(name + "="));
  return segment ? segment.slice(name.length + 1) : "";
}
function newCsrfToken() {
  return [...crypto.getRandomValues(new Uint8Array(24))]
    .map(b => b.toString(16).padStart(2, "0")).join("");
}
function csrfCookie(token) {
  return CSRF_COOKIE_NAME + "=" + token +
    "; Max-Age=1200; Path=/; HttpOnly; Secure; SameSite=Strict";
}
function validCsrf(request, input) {
  const cookie = cookieValue(request, CSRF_COOKIE_NAME);
  if (typeof input !== "string" || !/^[a-f0-9]{48}$/.test(input) ||
      !/^[a-f0-9]{48}$/.test(cookie)) return false;
  let diff = 0;
  for (let i = 0; i < 48; i++) diff |= input.charCodeAt(i) ^ cookie.charCodeAt(i);
  return diff === 0;
}
async function hasSession(request, env) {
  if (!ready(env)) return false;
  const value = cookieValue(request);
  if (value.length > 280) return false;
  const parts = value.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") return false;
  const expires = Number(parts[1]);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(expires) || expires <= now || expires > now + MAX_AGE_SECONDS) return false;
  if (!/^[a-f0-9]{32}$/.test(parts[2])) return false;
  const signature = dec64(parts[3]);
  if (!signature) return false;
  const signed = parts.slice(0, 3).join(".");
  try {
    return await crypto.subtle.verify("HMAC", await hmacKey(env.FCD_SESSION_SECRET), signature, encoder.encode(signed));
  } catch { return false; }
}
async function createCookie(env) {
  const until = Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS;
  const nonce = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
  const payload = "v1." + until + "." + nonce;
  const signature = enc64(new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(env.FCD_SESSION_SECRET), encoder.encode(payload))));
  return COOKIE_NAME + "=" + payload + "." + signature +
    "; Max-Age=" + MAX_AGE_SECONDS + "; Path=/; HttpOnly; Secure; SameSite=Lax";
}
async function samePassword(a, b) {
  const [x, y] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b))
  ]);
  const left = new Uint8Array(x), right = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}
function originAllowed(request) {
  const fetchSite = request.headers.get("Sec-Fetch-Site");
  if (fetchSite === "cross-site") return false;
  const origin = request.headers.get("Origin");
  // Referrer/privacy policies can make a legitimate same-origin form POST
  // carry Origin: null. Require browser Fetch Metadata in that case.
  if (origin === "null") return fetchSite === "same-origin";
  return !origin || origin === new URL(request.url).origin;
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
function loginPage(next, error = false, csrf = "") {
  const alert = error ? '<p class="error" role="alert">Email သို့မဟုတ် Password မမှန်ပါ။ ပြန်စမ်းကြည့်ပါ။</p>' : "";
  return '<!doctype html><html lang="my"><head><meta charset="UTF-8">' +
    '<meta name="viewport" content="width=1200">' +
    '<meta name="robots" content="noindex,nofollow">' +
    '<meta name="theme-color" content="#0d151a"><title>Login | Future Code Main</title>' +
    '<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 15% 0%,#20534d 0%,#101c21 50%,#0b1319 100%);display:grid;place-items:center;color:#f7f8f6;font-family:system-ui,"Noto Sans Myanmar",sans-serif;padding:20px}' +
    'main{width:min(100%,440px);background:#14252a;border:1px solid #355b56;border-radius:24px;padding:36px 30px;box-shadow:0 25px 60px #0007}' +
    '.brand{font-size:27px;font-weight:900;letter-spacing:.03em;color:#ffae72;margin:0 0 8px}.eyebrow{font-size:12px;letter-spacing:.17em;color:#aaccc5;margin:0 0 28px}' +
    'h1{font-size:23px;margin:0 0 10px}p{font-size:13px;line-height:1.9;color:#b9d0ca}label{display:block;margin:18px 0 7px;font-size:13px;font-weight:700}' +
    'input{width:100%;border-radius:11px;border:1px solid #4e6864;background:#0d1a1e;color:#fff;padding:14px;font-size:16px;outline-offset:2px}' +
    'button{width:100%;border:0;border-radius:11px;margin-top:23px;background:#f9a86c;color:#1a2926;font-weight:800;font-size:16px;padding:15px;cursor:pointer}' +
    '.error{color:#ffd8d4;background:#562a30;padding:10px 14px;border-radius:9px}footer{text-align:center;margin-top:24px;font-size:11px;color:#9bb0ac}</style></head>' +
    '<body><main><div class="brand">FC+ FUTURE CODE</div><div class="eyebrow">FOOTBALL MAIN CHANNEL</div>' +
    '<h1>အကောင့်ဖြင့် ဝင်ရောက်ရန်</h1><p>Future Code Main အတွက်သာ Login လိုအပ်ပါသည်။</p>' +
    alert + '<form method="POST" action="/login" autocomplete="on">' +
    '<input type="hidden" name="next" value="' + escapeHtml(next) + '">' +
    '<input type="hidden" name="csrf" value="' + escapeHtml(csrf) + '">' +
    '<label for="email">Email</label><input id="email" name="email" type="email" autocomplete="username" required maxlength="254">' +
    '<label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required maxlength="256">' +
    '<button type="submit">Login ဝင်ရန်</button></form><footer>Future Code AI Studio · Main Website Only</footer>' +
    '</main></body></html>';
}
function loginResponse(next, error = false, status = 200) {
  const csrf = newCsrfToken();
  return respond(loginPage(next, error, csrf), status, {
    "Content-Type": "text/html; charset=utf-8",
    "Set-Cookie": csrfCookie(csrf),
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
  });
}
function unavailable() {
  return respond("Future Code Main login setup is pending. Main site is not available until its Cloudflare secrets are configured.", 503, { "Content-Type": "text/plain; charset=utf-8" });
}
async function loginPost(request, env) {
  // Browsers can send Origin: null or omit Origin for privacy reasons.
  // The same-site CSRF cookie + hidden token is the login POST's primary
  // protection, instead of rejecting legitimate users based on Origin.
  if (request.headers.get("Sec-Fetch-Site") === "cross-site") return respond("Forbidden", 403);
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > 4096) return respond("Form too large", 413);
  let form;
  try { form = await request.formData(); } catch { return respond("Invalid form", 400); }
  const email = form.get("email"), password = form.get("password");
  const next = nextPage(form.get("next"));
  if (!validCsrf(request, form.get("csrf"))) return loginResponse(next, true, 403);
  if (typeof email !== "string" || typeof password !== "string" ||
      email.length > 254 || password.length > 256) return loginResponse(next, true, 401);
  if (email.trim().toLowerCase() !== MAIN_EMAIL ||
      !(await samePassword(password, env.FCD_MAIN_PASSWORD))) return loginResponse(next, true, 401);
  return redirect(next, 303, await createCookie(env));
}
const LOGOUT_MARKUP = '<form method="POST" action="/logout" style="position:fixed;right:12px;top:12px;z-index:999999;margin:0">' +
  '<button type="submit" style="cursor:pointer;background:#14292b;color:#fff;border:1px solid #f3ad70;border-radius:999px;padding:10px 15px;font-size:12px;font-weight:700;box-shadow:0 2px 12px #0006">Logout</button></form>';
async function serveMain(request, env) {
  const asset = await env.ASSETS.fetch(request);
  if (request.method === "HEAD" || !asset.ok || !(asset.headers.get("Content-Type") || "").includes("text/html")) return asset;
  const content = await asset.text();
  const headers = new Headers(asset.headers);
  headers.delete("Content-Length");
  headers.delete("Content-Encoding");
  headers.delete("ETag");
  headers.set("Cache-Control", "private, no-store, max-age=0");
  headers.set("Vary", "Cookie");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  return new Response(content.replace(/<\/body>/i, LOGOUT_MARKUP + "</body>"), { status: asset.status, headers });
}

// Bet City Family is a suspended tenant. This is a server-side response, not
// a cosmetic overlay: no legacy menu, odds, downloads or brand JS is delivered.
const BCF_SUSPENDED_HTML = "<!doctype html>\n<html lang=\"my\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">\n<meta name=\"robots\" content=\"noindex,nofollow\">\n<meta name=\"theme-color\" content=\"#101724\">\n<title>Bet City Family — ဝန်ဆောင်မှု ရပ်နားထားပါသည်</title>\n<style>\n*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#101724;color:#fff}\nbody{font-family:\"Noto Sans Myanmar\",\"Myanmar Text\",Padauk,system-ui,sans-serif;line-height:1.9}\n.screen{position:fixed;inset:0;z-index:2147483647;background:radial-gradient(ellipse at 50% 0%,#263a5a 0%,#101724 65%);display:flex;align-items:center;justify-content:center;padding:18px 14px;overflow-y:auto}\n.card{width:min(100%,530px);padding:clamp(18px,5vw,32px);margin:auto;text-align:center;border:1px solid #354660;border-radius:24px;background:#182235;box-shadow:0 22px 70px #0008}\n.lock{width:64px;height:64px;margin:0 auto 16px;border-radius:50%;background:#27334c;display:grid;place-items:center;color:#e4b75d;font-size:32px}\n.brand{font:800 clamp(24px,6vw,32px)/1.2 system-ui,sans-serif;letter-spacing:.025em;margin:0}\n.status{margin:8px 0 24px;color:#eac47f;font:700 12px/1.5 system-ui,sans-serif;letter-spacing:.16em}\n.message{background:#202d40;border:1px solid #435470;border-radius:16px;padding:24px 18px;margin-bottom:20px}\nh1{font-size:clamp(17px,4.3vw,22px);line-height:1.85;margin:0 0 16px;color:#fff}\np{font-size:clamp(13px,3.6vw,15px);color:#d9e2ef;margin:0 0 14px;line-height:2}\np:last-child{margin-bottom:0}\n.renew{display:block;width:100%;padding:14px 12px;background:#ddb35a;border:1px solid #f6d186;border-radius:12px;color:#17202c;text-decoration:none;font-size:clamp(13px,3.6vw,16px);font-weight:800;line-height:1.8;transition:background .2s}\n.renew:hover,.renew:focus-visible{background:#f0c977;outline:3px solid #fff;outline-offset:3px}\n.credit{font:500 11px/1.5 system-ui,sans-serif;color:#9daec7;margin:20px 0 0}\n@media(max-height:620px){.screen{align-items:flex-start}.card{padding:16px}.lock{margin-bottom:9px}.status{margin-bottom:12px}.message{padding:14px;margin-bottom:14px}.credit{margin-top:12px}}\n</style>\n</head>\n<body>\n<main class=\"screen\"><section class=\"card\" aria-labelledby=\"notice-heading\">\n<div class=\"lock\" aria-hidden=\"true\">&#128274;</div>\n<div class=\"brand\">BET CITY FAMILY</div>\n<div class=\"status\">SERVICE SUSPENDED</div>\n<div class=\"message\">\n<h1 id=\"notice-heading\">Bet City ဂျာနယ် နေ့စဉ် ဂျာနယ် ဝန်ဆောင်မှု ရပ်နားထားပါသည်</h1>\n<p>ဤ Website နှင့် APK ၏ ဝန်ဆောင်မှုကို လက်ရှိတွင် ရပ်ဆိုင်းလိုက်ပါသဖြင့်</p>\n<p>နေ့စဉ် ဂျာနယ်ကို ပြန်လည်အသုံးပြုလိုပါက Package များနှင့် ဈေးနှုန်းများကို ကြည့်ရှုပြီး ပြန်လည်ရယူနိုင်ပါသည်။</p>\n</div>\n<a class=\"renew\" href=\"https://future-code-football-creative.cheeky-elf-5504.chatgpt.site/mm/#packages\">ဝန်ဆောင်မှု ပြန်လည်ရယူရန် &#8594;</a>\n<div class=\"credit\">Powered by Future Code AI Studio</div>\n</section></main>\n</body>\n</html>";
function suspendedBetCity(request) {
  if (request.method !== "GET" && request.method !== "HEAD") return respond("Method Not Allowed", 405, {"Allow":"GET, HEAD"});
  return respond(request.method === "HEAD" ? null : BCF_SUSPENDED_HTML, 200, {
    "Content-Type":"text/html; charset=utf-8",
    "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    "X-Robots-Tag":"noindex, nofollow"
  });
}

export default {
  async fetch(request, env) {
    const response = await handleRequest(request, env);
    const headers = new Headers(response.headers);
    // A live positive/negative probe distinguishes Worker responses from static assets.
    headers.set("X-Football-Worker", "selective-routes-v1");
    return new Response(response.body, {status: response.status, statusText: response.statusText, headers});
  }
};
async function handleRequest(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/api/editor/notifications/send" || path === "/api/editor/notifications/status") return fcNotifyApi(request, env, path);
    if (path === "/api/maung-sheet") return maungSheetApi(request, env);
    if (path.startsWith("/api/team-crest/")) return serveTeamCrest(request,path);
     if (path === "/api/news-image") return serveNewsImage(request);
    if (path === "/bet-city-family" || path.startsWith("/bet-city-family/")) return suspendedBetCity(request);
    if (path === "/api/editor/sites" || path.startsWith("/api/editor/sites/")) return sbApi(request, env, path);
    if (path.startsWith("/api/editor/engine/")) return engineProxy(request, env, path);
    // Once the D1 publisher is enabled, never silently publish through the legacy GitHub path.
    if (env.FCD_ENGINE_ENABLED === 'true' && path.startsWith('/api/editor/')) {
      if (!ready(env) || !await hasSession(request, env)) return gzJson({error:'Owner login required'},401);
      return gzJson({error:'D1 publication is enabled. Use /editor/engine.html; legacy GitHub publication is disabled.'},409);
    }
    if (path === "/api/editor/news" || path.startsWith("/api/editor/news/")) return newsApi(request, env, path);
    if (path.startsWith("/api/editor/")) return editorApi(request, env, path);
    if (path === "/editor" || path.startsWith("/editor/")) {
      if (!ready(env)) return unavailable();
      if (!(await hasSession(request, env))) return redirect("/login?next=" + encodeURIComponent(path === "/editor/notifications.html" ? path : "/editor/"), 302);
      if (path === "/editor") return redirect("/editor/", 302);
      const asset = await env.ASSETS.fetch(request);
      const headers = new Headers(asset.headers);
      for (const [key, value] of Object.entries(httpHeaders())) headers.set(key, value);
      return new Response(asset.body, { status: asset.status, headers });
    }
    if (LOGIN_PATHS.has(path)) {
      if (!ready(env)) return unavailable();
      if (request.method === "GET" || request.method === "HEAD") {
        const next = nextPage(new URL(request.url).searchParams.get("next"));
        if (await hasSession(request, env)) return redirect(next);
        return loginResponse(next);
      }
      if (request.method === "POST") return loginPost(request, env);
      return respond("Method Not Allowed", 405, { Allow: "GET, HEAD, POST" });
    }
    if (LOGOUT_PATHS.has(path)) {
      if (request.method !== "POST") return respond("Method Not Allowed", 405, { Allow: "POST" });
      if (!originAllowed(request)) return respond("Forbidden", 403);
      return redirect("/login", 303, COOKIE_NAME + "=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax");
    }
    // Daily football pages are the public product. Keep owner authentication
    // for the editor and private analytics routes, but never gate the report.
    if (MAIN_PATHS.has(path)) return env.ASSETS.fetch(request);
    // Independent Goal Zone APK analytics routes; other brands keep existing behavior.
    if (path === GZ_VISIT_PATH) return gzVisit(request, env);
    if (path === GZ_REPORT_PATH) return gzStats(request, env);
    if (GZ_STATS_PATHS.has(path)) {
      if (!ready(env)) return unavailable();
      if (!(await hasSession(request, env))) return redirect("/login?next=" + encodeURIComponent(GZ_PREFIX + "stats.html"), 302);
      return serveMain(request, env);
    }
    if (GZ_APK.test(path)) return gzDownload(request, env);
    if (GZ_JOURNAL_PAGES.has(path)) return gzJournalPage(request, env, GZ_JOURNAL_PAGES.get(path));
    // Shared data, scripts, brand routes and assets are publicly accessible.
    return env.ASSETS.fetch(request);
}


/* Main Maung Sheet: signed Main-site session writes.
 * Use D1 when bound. If D1 is absent or fails, persist in the existing owner
 * production GitHub branch; the guarded UI-only sync is not used.
 * No unauthenticated writes; never expose GitHub credentials to the browser.
 */
const MAUNG_GITHUB_DIR="football-daily/data/maung-sheets/";
const MAUNG_PRODUCTION_BRANCH="football-daily-render";
async function maungGithubRead(env,date){
 if(!env.FCD_EDITOR_GITHUB_TOKEN)return null;
 return editorFile(env,EDITOR_DELIVERY,MAUNG_GITHUB_DIR+date+".json",MAUNG_PRODUCTION_BRANCH,true);
}
async function maungGithubSave(env,date,sheet){
 if(!env.FCD_EDITOR_GITHUB_TOKEN)throw new Error("Cloudflare မှာ D1 Database သို့မဟုတ် GitHub Editor Token ချိတ်ထားရန် လိုအပ်ပါသည်");
 const headRef=await editorGithub(env,EDITOR_DELIVERY,"git/ref/heads/"+MAUNG_PRODUCTION_BRANCH);
 const head=await editorGithub(env,EDITOR_DELIVERY,"git/commits/"+headRef.object.sha);
 const tree=await editorGithub(env,EDITOR_DELIVERY,"git/trees","POST",{
  base_tree:head.tree.sha,
  tree:[{path:MAUNG_GITHUB_DIR+date+".json",mode:"100644",type:"blob",content:JSON.stringify(sheet,null,2)+"\n"}]
 });
 const commit=await editorGithub(env,EDITOR_DELIVERY,"git/commits","POST",{
  message:"Save Maung sheet "+date,tree:tree.sha,parents:[headRef.object.sha]
 });
 await editorGithub(env,EDITOR_DELIVERY,"git/refs/heads/"+MAUNG_PRODUCTION_BRANCH,"PATCH",{sha:commit.sha,force:false});
 return {commit:commit.sha};
}
async function maungSheetApi(request,env){
 const url=new URL(request.url),date=url.searchParams.get("date")||gzDate();
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date+"T00:00:00Z")))
  return gzJson({error:"ရက်စွဲ မမှန်ပါ"},400);
 if(!["GET","POST"].includes(request.method))
  return gzJson({error:"Method Not Allowed"},405);
 const authenticated=ready(env)&&await hasSession(request,env);
 if(request.method==="POST"){
  if(!authenticated)return gzJson({error:"Main Website Login Session မရှိပါ / သက်တမ်းကုန်ပါပြီ"},401);
  if(request.headers.get("Origin")!==url.origin||
     request.headers.get("X-Football-Editor")!=="1"||
     request.headers.get("Sec-Fetch-Site")==="cross-site")
   return gzJson({error:"မူရင်း Website Editor မှသာ သိမ်းနိုင်သည်"},403);
 }
 const db=env.GOALZONE_ANALYTICS_DB?.prepare?env.GOALZONE_ANALYTICS_DB:null;
 const maungSchema="CREATE TABLE IF NOT EXISTS fc_main_maung_sheets (sheet_date TEXT PRIMARY KEY, payload TEXT NOT NULL, updated_at TEXT NOT NULL)";
 if(request.method==="GET"){
  let warning="",d1Sheet=null,d1Time=null,githubSheet=null;
  if(db)try{
   await db.prepare(maungSchema).run();
   const saved=await db.prepare("SELECT payload, updated_at FROM fc_main_maung_sheets WHERE sheet_date=?").bind(date).first();
   if(saved){
    const value=JSON.parse(saved.payload);
    if(!value||!Array.isArray(value.rows))throw Error("Saved Maung sheet is invalid");
    d1Sheet=value;d1Time=saved.updated_at;
   }
  }catch{warning="Database ချိတ်ဆက်မှု/ဖတ်ရှုမှု မအောင်မြင်ပါ။";}
  // The authenticated owner may have saved to GitHub when the D1 write failed.
  // Pick the newer persisted revision instead of silently showing stale D1.
  if(env.FCD_EDITOR_GITHUB_TOKEN)try{
   const value=await maungGithubRead(env,date);
   if(value&&Array.isArray(value.rows))githubSheet=value;
  }catch(e){if(!d1Sheet)warning=e.message||"GitHub backup ဖတ်မရပါ";}
  if(githubSheet&&(!d1Sheet||String(githubSheet.updatedAt||"")>String(d1Time||"")))
   return gzJson({sheet:githubSheet,canEdit:authenticated,updatedAt:githubSheet.updatedAt||null,storage:"github"});
  if(d1Sheet)return gzJson({sheet:d1Sheet,canEdit:authenticated,updatedAt:d1Time,storage:"d1"});
  if(!db&&!env.FCD_EDITOR_GITHUB_TOKEN)
   return gzJson({sheet:null,canEdit:authenticated,warning:"Server တွင် D1 သို့မဟုတ် GitHub Save credential မချိတ်ရသေးပါ",storage:"unavailable"});
  return gzJson({sheet:null,canEdit:authenticated,warning,storage:db?"d1":"github"});
 }
 try{
  const body=await editorBody(request),rows=body?.rows;
  if(body?.date!==date||!Array.isArray(rows)||rows.length>150||
    rows.some(r=>!r||typeof r!=="object"||
      ["time","body","upper","lower","total","league","result"].some(k=>typeof r[k]!=="string"||r[k].length>180)||
      typeof r.upperIsAway!=="boolean"))
   return gzJson({error:"မောင်းစာရွက် Row Data မမှန်ပါ (အများဆုံး ၁၅၀ ပွဲ)"},422);
  const clean=rows.map(r=>Object.fromEntries(
   ["time","body","upper","lower","total","league","result","upperIsAway"].map(k=>[k,typeof r[k]==="string"?r[k].trim():r[k]])));
  let gridStyle=null;
  if(body?.gridStyle!==undefined){
   const g=body.gridStyle;
   const range=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
   const limits=[[38,90],[80,170],[80,190],[180,480],[65,150],[180,480],[85,200],[140,380]];
   if(!g||typeof g!=="object"||Array.isArray(g)||
      typeof g.color!=="string"||!/^#[a-fA-F0-9]{6}$/.test(g.color)||
      !range(g.border,1,6)||!range(g.rowHeight,52,100)||
      !Array.isArray(g.widths)||g.widths.length!==8||
      g.widths.some((v,i)=>!range(v,limits[i][0],limits[i][1])))
    return gzJson({error:"မောင်းစာရွက် ဒီဇိုင်း Setting မမှန်ပါ"},422);
   // Optional theme palette: old Maung sheets still save with the original defaults.
   const hex=v=>typeof v==="string"&&/^#[0-9a-fA-F]{6}$/.test(v);
   const defaultHeaderBg=["#062979","#e6171e","#062979","#062979","#e6171e","#062979","#e6171e","#062979"];
   const defaultHeaderFg=Array(8).fill("#ffffff");
   const defaultPalette={paper:"#ffffff",titleBackground:"#ffffff",titleText:"#101010",
    oddRow:"#ffffff",evenRow:"#f8f9fc",bodyText:"#111111",timeText:"#124d7b",
    oddsText:"#d41421",resultText:"#111111"};
   const validEight=arr=>Array.isArray(arr)&&arr.length===8&&arr.every(hex);
   if(g.headerBackgrounds!==undefined&&!validEight(g.headerBackgrounds))
    return gzJson({error:"ခေါင်းစည်း နောက်ခံအရောင် Setting မမှန်ပါ"},422);
   if(g.headerTextColors!==undefined&&!validEight(g.headerTextColors))
    return gzJson({error:"ခေါင်းစည်း စာလုံးအရောင် Setting မမှန်ပါ"},422);
   if(g.palette!==undefined&&(!g.palette||typeof g.palette!=="object"||Array.isArray(g.palette)||
      Object.keys(defaultPalette).some(key=>!hex(g.palette[key]))))
    return gzJson({error:"ဇယားအရောင် Setting မမှန်ပါ"},422);
   gridStyle={color:g.color,border:g.border,rowHeight:g.rowHeight,widths:g.widths,
    headerBackgrounds:g.headerBackgrounds||defaultHeaderBg,
    headerTextColors:g.headerTextColors||defaultHeaderFg,
    palette:g.palette||defaultPalette};
  }
  // Keep the canonical fixture identity when the owner edits display names or odds.
  // This links the next-morning results to the originally saved fixture, not the edited label.
  clean.forEach((row,i)=>{const id=rows[i].fixtureId;
   if(typeof id==="string"&&/^[A-Za-z0-9_.:-]{1,90}$/.test(id))row.fixtureId=id;
  });
  const updatedAt=new Date().toISOString(),sheet={date,rows:clean,updatedAt,...(gridStyle?{gridStyle}:{})};
  if(db){
   try{
    await db.prepare(maungSchema).run();
    await db.prepare("INSERT INTO fc_main_maung_sheets(sheet_date,payload,updated_at) VALUES(?,?,?) ON CONFLICT(sheet_date) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at")
      .bind(date,JSON.stringify(sheet),updatedAt).run();
    return gzJson({ok:true,updatedAt,rows:clean.length,storage:"d1"});
   }catch(e){
    // If this D1 binding is stale, continue to the authenticated GitHub fallback.
    if(!env.FCD_EDITOR_GITHUB_TOKEN)
     return gzJson({error:"Database သိမ်းမရပါ။ Cloudflare D1 Binding ကို ပြန်စစ်ရန် လိုပါသည်",detail:String(e?.message||"").slice(0,120)},503);
   }
  }
  if(!env.FCD_EDITOR_GITHUB_TOKEN)
   return gzJson({error:"Website Save အတွက် Cloudflare D1 Database သို့မဟုတ် GitHub Editor Token တစ်ခု လိုအပ်ပါသည်"},503);
  const saved=await maungGithubSave(env,date,sheet);
  return gzJson({ok:true,updatedAt,rows:clean.length,storage:"github",commit:saved.commit,
    message:"Production GitHub Branch တွင် သိမ်းပြီးပါပြီ။ Cloudflare Pages update ဆက်လက်လုပ်ဆောင်ပါမည်။"},202);
 }catch(e){
  return gzJson({error:e.status===409||e.status===422?"တစ်ချိန်တည်း ပြိုင်ပြင်နေပါသည်။ ပြန်စမ်းပါ။":"မောင်းစာရွက် Website Save မအောင်မြင်ပါ။ "+String(e?.message||"").slice(0,160)},e.status===409||e.status===422?409:503);
 }
}

// Same-origin licensed-image gateway for newspaper PNG canvas exports.
// No arbitrary URL proxying: Commons image hosts and image file types only.
async function serveNewsImage(request){
  if(request.method!=="GET")return new Response("Method Not Allowed",{status:405,headers:{"Allow":"GET"}});
  const raw=new URL(request.url).searchParams.get("src");
  if(!raw||raw.length>1800)return new Response("Invalid photo URL",{status:400});
  let url;
  try{url=new URL(raw);}catch{return new Response("Invalid photo URL",{status:400});}
  if(url.protocol!=="https:"||url.username||url.password||url.port||
    !["upload.wikimedia.org","thumb.wikimedia.org"].includes(url.hostname)||
    !url.pathname.startsWith("/wikipedia/commons/")||
    !/\.(jpe?g|png|webp)$/i.test(url.pathname)){
    return new Response("Photo source not permitted",{status:403});
  }
  try{
    const image=await fetch(url.href,{method:"GET",redirect:"error",headers:{"Accept":"image/jpeg,image/png,image/webp"}});
    if(!image.ok)return new Response("Image source unavailable: "+image.status,{status:502});
    const mime=(image.headers.get("content-type")||"").split(";")[0].toLowerCase();
    const size=Number(image.headers.get("content-length")||0);
    if(!["image/jpeg","image/png","image/webp"].includes(mime)||size>8*1024*1024){
      return new Response("Unsupported or oversized photo",{status:415});
    }
    const h=new Headers({"Content-Type":mime,"Cache-Control":"public, max-age=86400, s-maxage=604800",
      "X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"});
    return new Response(image.body,{status:200,headers:h});
  }catch{return new Response("Image source unavailable",{status:502});}
}

// Owner content editor. GitHub credentials stay in encrypted Cloudflare secrets.
const EDITOR_SOURCE = 'futurecode064-cyber/future-code-football-daily';
const EDITOR_DELIVERY = 'futurecode064-cyber/AI-Recap-GitHub';
const EDITOR_WORKFLOW = 'football-standalone-sync.yml';
const EDITOR_LEAGUE_SIZES = {'Premier League':20,Championship:24,'League One':24,'La Liga':20,'La Liga 2':22,'Serie A':20,'Serie B':20,Bundesliga:18,'2. Bundesliga':18,'Ligue 1':18,'Ligue 2':18};
function editorDay(offset=0){return gzDate(new Date(Date.now()+offset*86400000));}
function editorDate(value){return typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;}
function editorUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}
function editorErrors(bundle){
 const errors=[], report=bundle?.report, sheet=bundle?.odds;
 if(!report||!sheet||!Array.isArray(report.matches)||!Array.isArray(sheet.matches))return ['ပွဲနှင့် ပေါက်ကြေးဖိုင် ပုံစံမမှန်ပါ'];
 if(report.reportDate!==editorDay()||sheet.reportDate!==report.reportDate)errors.push('ယနေ့ မြန်မာရက်စွဲနှင့် report/odds ရက်စွဲတို့ ကိုက်ညီရမည်');
 if(report.published!==true||report.matchDateTimezone!=='Asia/Yangon')errors.push('Published နှင့် Asia/Yangon သတ်မှတ်ချက်လိုအပ်သည်');
 if(!report.matches.length||report.matches.length>120)errors.push('ပွဲအရေအတွက် ၁ မှ ၁၂၀ အတွင်း ဖြစ်ရမည်');
 if(!Array.isArray(report.noFixturesLeagues))errors.push('noFixturesLeagues စာရင်းလိုအပ်သည်');
 if(sheet.matches.length!==report.matches.length)errors.push('ပွဲနှင့် ကြေး အရေအတွက် မတူပါ');
 const seen=new Set(),ranks=new Set();
 report.matches.forEach((m,i)=>{
  const prefix='ပွဲ '+(i+1)+' · ',e=text=>errors.push(prefix+text);
  if(!m||typeof m!=='object'){e('ပုံစံမမှန်ပါ');return;}
  for(const k of ['home','away','homeDisplay','awayDisplay','league','kickoffYangon'])if(typeof m[k]!=='string'||!m[k].trim()||m[k].length>200)e(k+' ဖြည့်ပါ');
  if(m.home===m.away)e('အိမ်ရှင်နှင့် ဧည့်သည် တူနေသည်');
  const identity=[m.league,m.home,m.away].join('|');if(seen.has(identity))e('ပွဲထပ်နေသည်');seen.add(identity);
  if(!editorDate(m.kickoffCalendarDate)||![report.reportDate,editorDay(1)].includes(m.kickoffCalendarDate)||m.nightEditorialDate!==report.reportDate)e('ကန်မည့်ရက် / ညစာရင်းရက် စစ်ပါ');
  const preview=m.dailyPreviewText;
  if(typeof preview!=='string'||preview.trim().length<300||preview.length>20000||/\n/.test(preview)||!preview.endsWith('။**'))e('ပွဲကြိုစာမူ စာလုံး ၃၀၀ အထက်၊ စာပိုဒ်တစ်ခုနှင့် bold ရွေးချယ်စာသားအဆုံးသတ် လိုအပ်သည်');
  if(/ခန့်မှန်း\s*ဂိုးရလဒ်/.test(preview||''))e('ပုံမှန်ပွဲကြိုတွင် ခန့်မှန်းဂိုး မထည့်ပါနှင့်');
  if(m.previewJournalist?.status!=='owner_approved_published')e('ပိုင်ရှင်အတည်ပြုစာမူ metadata လိုအပ်သည်');
  if(!editorUrl(m.fixtureSourceUrl||m.previewV2?.fixtureSourceUrl||m.researchSources?.[0]))e('ပွဲအချက်အလက်ရင်းမြစ် HTTPS URL ဖြည့်ပါ');
  for(const side of ['home','away']){
   if(m[side+'CrestUrl']&&!editorUrl(m[side+'CrestUrl']))e(side+' Logo HTTPS URL မမှန်ပါ');
   const form=m[side+'LastFive'];
   if(!Array.isArray(form)||form.length!==5||form.some(x=>!x||(!/^[WDL]$/.test(x.result||'')&&!(Number.isInteger(x.teamGoals)&&x.teamGoals>=0&&Number.isInteger(x.opponentGoals)&&x.opponentGoals>=0))||!editorUrl(x.sourceUrl)))e(side+' နောက်ဆုံး ၅ ပွဲနှင့် ရင်းမြစ် စစ်ပါ');
   if(EDITOR_LEAGUE_SIZES[m.league]){
    const r=m[side+'Standing'];if(!r||['played','wins','draws','losses','points','position'].some(k=>!Number.isInteger(r[k])||r[k]<0)||r.played!==r.wins+r.draws+r.losses||r.position<1||r.position>EDITOR_LEAGUE_SIZES[m.league])e(side+' standings (ကစားပြီး = နိုင်+သရေ+ရှုံး၊ အဆင့်၊ ရမှတ်) စစ်ပါ');
   }
  }
  if(EDITOR_LEAGUE_SIZES[m.league]&&!editorUrl(m.standingsSourceUrl))e('Standings ရင်းမြစ် HTTPS URL ဖြည့်ပါ');
  const prices=[m.homeOdds,m.drawOdds,m.awayOdds];if(prices.some(x=>x!==null&&x!==undefined&&x!=='')){
   if(prices.some(x=>!Number.isFinite(Number(x))||Number(x)<=1)||!m.oddsProvider||!editorUrl(m.oddsSourceUrl))e('1X2 သုံးခုလုံး ၁ ထက်ကြီးသောကြေးနှင့် bookmaker/source ဖြည့်ပါ');
  }
  if(m.specialChoice===true){if(!Number.isInteger(m.specialChoiceRank)||m.specialChoiceRank<1||ranks.has(m.specialChoiceRank))e('Special နံပါတ် မထပ်စေရ');ranks.add(m.specialChoiceRank);
   const p=m.specialAnalysisParagraphs;if(!Array.isArray(p)||!p.length||p.some(x=>typeof x!=='string'||x.length>20000)||!/^.*\*\*[^*]+\s*ကို ရွေးချယ်ပါတယ်။\*\*$/.test(p[p.length-1]||''))e('Special စာမူကို bold ရွေးချယ်စာသားဖြင့် အဆုံးသတ်ပါ');
  }
  const o=sheet.matches[i];if(!o||o.league!==m.league||o.canonicalHome!==m.home||o.canonicalAway!==m.away||o.home!==m.homeDisplay||o.away!==m.awayDisplay){e('ပွဲနှင့် ကြေး အသင်းအစဉ်မကိုက်ပါ');return;}
  for(const k of ['bodyOdds','goalTotalOdds'])if(typeof o[k]!=='string'||!o[k].trim()||o[k].length>40)e('မူလ '+k+' ဖြည့်ပါ');
  for(const k of ['currentBodyOdds','currentGoalTotalOdds','pdfLastColumn'])if(o[k]!==undefined&&(typeof o[k]!=='string'||o[k].length>40))e(k+' ပုံစံမမှန်ပါ');
  for(const k of ['currentBodyOdds','currentGoalTotalOdds'])if(o[k]&&!/^(?:-\d+|\d+[+-]\d+|\d+=)$/.test(o[k]))e(k+' ကို -70၊ 1-30၊ 3+95၊ 1= ပုံစံဖြည့်ပါ');
  if(![m.homeDisplay,m.awayDisplay].includes(o.upperTeam))e('ကြေးပေးအသင်းသည် ပွဲထဲကအသင်း ဖြစ်ရမည်');
  if(!m.myanmarOdds||['upperTeam','bodyOdds','goalTotalOdds'].some(k=>m.myanmarOdds[k]!==o[k]))e('ကတ်နှင့် table မြန်မာကြေးမကိုက်ပါ');
 });
 if(bundle.results){const r=bundle.results;if(r.reportDate!==editorDay(-1)||!Array.isArray(r.matches)||r.matches.length>200)errors.push('မနေ့ကရလဒ် report မမှန်ပါ');else r.matches.forEach((m,i)=>{if(m.status==='finished'&&(!/^\d{1,2}-\d{1,2}$/.test(m.finalScore||'')||!editorUrl(m.resultSourceUrl)||!editorDate(m.resultVerifiedDate)))errors.push('မနေ့က ပွဲ '+(i+1)+' · FT ဂိုးနှင့် ရင်းမြစ် စစ်ပါ');});}
 return errors.slice(0,150);
}
async function editorGithub(env,repo,path,method='GET',body){
 const headers={'Accept':'application/vnd.github+json','User-Agent':'FutureCode-Owner-Editor','X-GitHub-Api-Version':'2022-11-28'};
 if(env.FCD_EDITOR_GITHUB_TOKEN)headers.Authorization='Bearer '+env.FCD_EDITOR_GITHUB_TOKEN;
 if(body!==undefined)headers['Content-Type']='application/json';
 const r=await fetch('https://api.github.com/repos/'+repo+'/'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!r.ok){const error=new Error(r.status===404?'GitHub ဖိုင်/ခွင့်ပြုချက် မတွေ့ပါ':r.status===401||r.status===403?'GitHub credential သက်တမ်း/permission စစ်ပါ':r.status===409||r.status===422?'GitHub ပြိုင်ပြင်ထားနိုင်သည်။ Server data အသစ်ပြန်ယူပြီး ပြောင်းလဲမှုနှိုင်းယှဉ်ပါ':'GitHub ဝန်ဆောင်မှု အမှား '+r.status);error.status=r.status;throw error;}
 return r.status===204?null:await r.json();
}
function editorDecode(content){const bytes=Uint8Array.from(atob(content.replace(/\s/g,'')),c=>c.charCodeAt(0));return JSON.parse(new TextDecoder().decode(bytes));}
async function editorFile(env,repo,path,ref,optional=false){try{const d=await editorGithub(env,repo,'contents/'+path+'?ref='+encodeURIComponent(ref));return editorDecode(d.content);}catch(e){if(optional&&e.status===404)return null;throw e;}}
async function editorBody(request){
 if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')throw new Error('JSON request လိုအပ်သည်');
 const reader=request.body?.getReader();if(!reader)throw new Error('Data မပါပါ');let n=0;const chunks=[];
 while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>1500000){await reader.cancel();throw new Error('Data 1.5 MB ထက်ကြီးနေသည်');}chunks.push(value);}
 const all=new Uint8Array(n);let pos=0;for(const c of chunks){all.set(c,pos);pos+=c.length;}return JSON.parse(new TextDecoder().decode(all));
}
async function editorDispatch(env){await editorGithub(env,EDITOR_DELIVERY,'actions/workflows/'+EDITOR_WORKFLOW+'/dispatches','POST',{ref:'main'});}
async function editorApi(request,env,path){
 if(!ready(env)||!await hasSession(request,env))return gzJson({error:'Owner login လိုအပ်သည်'},401);
 const url=new URL(request.url);
 if(request.method==='POST'&&(request.headers.get('Origin')!==url.origin||request.headers.get('X-Football-Editor')!=='1'||request.headers.get('Sec-Fetch-Site')==='cross-site'))return gzJson({error:'ဤ website editor မှသာ တင်နိုင်ပါသည်'},403);
 try{
  if(path==='/api/editor/state'&&request.method==='GET'){
   const date=url.searchParams.get('date')||editorDay();if(!editorDate(date)||date>editorDay(1))return gzJson({error:'ရက်စွဲမမှန်ပါ'},400);
   const ref=await editorGithub(env,EDITOR_SOURCE,'git/ref/heads/main'),head=ref.object.sha,previous=new Date(Date.parse(date+'T12:00:00Z')-86400000).toISOString().slice(0,10);
   const [current,dated,odds,results,evening]=await Promise.all([editorFile(env,EDITOR_SOURCE,'football-daily/data/today.json',head),editorFile(env,EDITOR_SOURCE,'football-daily/data/archive/'+date+'.json',head,true),editorFile(env,EDITOR_SOURCE,'football-daily/data/odds/'+date+'.json',head,true),editorFile(env,EDITOR_SOURCE,'football-daily/data/archive/'+previous+'.json',head,true),editorFile(env,EDITOR_SOURCE,'football-daily/data/odds/evening/'+date+'.json',head,true)]);
   if(odds&&evening?.reportDate===date)for(const [i,m] of odds.matches.entries()){const x=evening.matches?.find(x=>Number(x.row)===Number(m.pdfRow||m.number||i+1));if(x&&['league','home','away','upperTeam','kickoffDisplay'].every(k=>String(x[k]??'')===String(m[k]??''))&&x.morningBodyOdds===m.bodyOdds&&x.morningGoalTotalOdds===m.goalTotalOdds){m.currentBodyOdds=x.eveningBodyOdds||'';m.currentGoalTotalOdds=x.eveningGoalTotalOdds||'';}}
   return gzJson({head,configured:Boolean(env.FCD_EDITOR_GITHUB_TOKEN),report:current.reportDate===date?current:dated||{reportDate:date,matches:[],noFixturesLeagues:[]},odds:odds||{reportDate:date,matches:[]},results:results||(current.reportDate===previous?current:null)});
  }
  if(path==='/api/editor/status'&&request.method==='GET'){
   const sha=url.searchParams.get('commit');if(!/^[a-f0-9]{40}$/.test(sha||''))return gzJson({error:'Commit မမှန်ပါ'},400);
   const expected=await editorFile(env,EDITOR_SOURCE,'football-daily/data/editor-publication.json',sha);
   const canonical=await editorFile(env,EDITOR_SOURCE,'football-daily/data/editor-publication.json','main',true);
   const workflowUrl='https://github.com/'+EDITOR_DELIVERY+'/actions/workflows/'+EDITOR_WORKFLOW;
   if(canonical?.id!==expected.id)return gzJson({phase:'superseded',message:'နောက်ထပ် report အသစ်တင်ထားပါသည်။ နောက်ဆုံး data ကို ပြန်ဖွင့်ပါ။',workflowUrl});
   const live=await env.ASSETS.fetch(new Request(url.origin+'/data/editor-publication.json?editor-check='+Date.now()));
   if(live.ok){try{if((await live.json()).id===expected.id)return gzJson({phase:'live',message:'✓ ဤထုတ်ဝေမှု၏ marker ကို live deployment တွင် တွေ့ရှိပါပြီ။ Brand စာမျက်နှာနှင့် PNG ကို ဖွင့်စစ်ပါ။',workflowUrl});}catch{}}
   const marker=await editorFile(env,EDITOR_DELIVERY,'football-daily/data/editor-publication.json','football-daily-render',true);
   const runs=await editorGithub(env,EDITOR_DELIVERY,'actions/workflows/'+EDITOR_WORKFLOW+'/runs?per_page=5');
   const run=runs.workflow_runs?.find(r=>Date.parse(r.created_at)>=Date.parse(expected.createdAt)-5000);
   const mirrored=marker?.id===expected.id,failed=!mirrored&&run?.conclusion==='failure';
   return gzJson({phase:failed?'failed':mirrored?'deploying':'queued',message:failed?'Production sync မအောင်မြင်ပါ။ GitHub error ကိုကြည့်ပါ။ Data ကို GitHub တွင် သိမ်းထားပြီးဖြစ်သည်။':mirrored?'GitHub production ဆီ ပို့ပြီးပါပြီ။ Cloudflare live deployment ကို စောင့်နေသည်။':'GitHub တွင် သိမ်းထားပြီး production sync ကို စောင့်နေသည်။',workflowUrl:run?.html_url||workflowUrl});
  }
  if(!['/api/editor/validate','/api/editor/publish','/api/editor/deliver'].includes(path)||request.method!=='POST')return gzJson({error:'Method/endpoint မမှန်ပါ'},405);
  const body=await editorBody(request);
  if(path==='/api/editor/deliver'){
   if(!env.FCD_EDITOR_GITHUB_TOKEN)return gzJson({error:'Publish credential မချိတ်ရသေးပါ'},503);
   if(!/^[a-f0-9]{40}$/.test(body.commit||''))return gzJson({error:'Commit မမှန်ပါ'},400);
   const head=await editorGithub(env,EDITOR_SOURCE,'git/ref/heads/main');if(head.object.sha!==body.commit)return gzJson({error:'Report အသစ်ရှိနေသည်။ Server data ပြန်ဖွင့်ပါ။'},409);
   await editorFile(env,EDITOR_SOURCE,'football-daily/data/editor-publication.json',body.commit);await editorDispatch(env);return gzJson({message:'သိမ်းပြီးသား report ကို production sync ပြန်ခေါ်ပြီးပါပြီ'});
  }
  const errors=editorErrors(body);if(errors.length)return gzJson({error:'အချက်အလက် ပြန်ပြင်ရန်လိုသည်',errors},422);
  if(path==='/api/editor/validate')return gzJson({message:'✓ Data format စစ်ဆေးမှုအောင်မြင်သည်။ ဘောလုံးအချက်အလက်အမှန်ကို ပိုင်ရှင်က အတည်ပြုရန်လိုသည်။'});
  if(!env.FCD_EDITOR_GITHUB_TOKEN)return gzJson({error:'FCD_EDITOR_GITHUB_TOKEN ကို Cloudflare Secret တွင် တစ်ကြိမ်ချိတ်ရန်လိုသည်'},503);
  if(body.confirmed!==true)return gzJson({error:'ပိုင်ရှင် အတည်ပြုရန်လိုသည်'},400);
  const ref=await editorGithub(env,EDITOR_SOURCE,'git/ref/heads/main'),head=ref.object.sha;
  if(head!==body.expectedHead)return gzJson({error:'GitHub data ပြောင်းထားပါသည်။ Draft ဖိုင်သိမ်းပြီး Server data အသစ်နှင့် နှိုင်းယှဉ်ပါ။'},409);
  const commit=await editorGithub(env,EDITOR_SOURCE,'git/commits/'+head),day=body.report.reportDate;
  const old=await editorFile(env,EDITOR_SOURCE,'football-daily/data/today.json',head);
  if(old.reportDate>day)return gzJson({error:'Report အသစ်ကို အဟောင်းဖြင့် အစားမထိုးနိုင်ပါ'},409);
  const writes=new Map(),put=(p,d)=>writes.set('football-daily/'+p,JSON.stringify(d,null,2)+'\n');
  if(old.reportDate<day&&editorDate(old.reportDate)){
   const existing=await editorFile(env,EDITOR_SOURCE,'football-daily/data/archive/'+old.reportDate+'.json',head,true);
   if(!existing)put('data/archive/'+old.reportDate+'.json',old);
  }
  if(body.results){
   const date=body.results.reportDate,original=await editorFile(env,EDITOR_SOURCE,'football-daily/data/archive/'+date+'.json',head,true)||(old.reportDate===date?old:null);
   if(!original||original.matches.length!==body.results.matches.length)return gzJson({error:'မနေ့ကပွဲစာရင်း ပြောင်းထားသည်။ ပြန်ဖွင့်ပါ။'},409);
   const resultFields=['status','finalScore','resultSourceUrl','resultVerifiedDate'];
   for(let i=0;i<original.matches.length;i++){
    const before=original.matches[i],after=body.results.matches[i];if(before.home!==after.home||before.away!==after.away||before.league!==after.league)return gzJson({error:'မနေ့ကပွဲ အသင်းအစဉ်မကိုက်ပါ'},422);
    for(const k of resultFields){if(after[k]===undefined)delete before[k];else before[k]=after[k];}
   }
   delete original.resultReview;put('data/archive/'+date+'.json',original);
  }
  put('data/today.json',body.report);put('data/archive/'+day+'.json',body.report);put('data/odds/'+day+'.json',body.odds);
  put('data/odds/evening/'+day+'.json',{reportDate:day,title:day+' owner editor ယခုကြေး',matches:body.odds.matches.map((m,i)=>({row:Number(m.pdfRow||m.number||i+1),league:m.league,home:m.home,away:m.away,upperTeam:m.upperTeam,kickoffDisplay:m.kickoffDisplay,homeCrestUrl:m.homeCrestUrl,awayCrestUrl:m.awayCrestUrl,morningBodyOdds:m.bodyOdds,morningGoalTotalOdds:m.goalTotalOdds,eveningBodyOdds:m.currentBodyOdds||'',eveningGoalTotalOdds:m.currentGoalTotalOdds||''}))});
  const publication={id:crypto.randomUUID(),createdAt:new Date().toISOString(),reportDate:day,source:'owner-content-editor'};put('data/editor-publication.json',publication);
  const tree=await editorGithub(env,EDITOR_SOURCE,'git/trees','POST',{base_tree:commit.tree.sha,tree:[...writes].map(([path,content])=>({path,mode:'100644',type:'blob',content}))});
  const saved=await editorGithub(env,EDITOR_SOURCE,'git/commits','POST',{message:'Publish owner football report '+day,tree:tree.sha,parents:[head]});
  // Non-force fast-forward refuses concurrent writers. No partial data commits.
  await editorGithub(env,EDITOR_SOURCE,'git/refs/heads/main','PATCH',{sha:saved.sha,force:false});
  let dispatched=true;try{await editorDispatch(env);}catch{dispatched=false;}
  return gzJson({commit:saved.sha,dispatched,message:dispatched?'Data ကို GitHub တွင် သိမ်းပြီး production sync ခေါ်ထားပါပြီ။ Live deployment ကို စောင့်ပါ။':'Data ကို GitHub တွင် သိမ်းပြီးပါပြီ။ Production ခေါ်မှု မအောင်မြင်သေးပါ။ အောက်က ပြန်ပို့ရန်ကို နှိပ်ပါ။'},202);
 }catch(e){return gzJson({error:e instanceof SyntaxError?'JSON data မမှန်ပါ':e.message||'Editor ဝန်ဆောင်မှုအမှား'},e.status===409||e.status===422?409:502);}
}


/* Football news publisher. Reuses the main owner session and editor-only GitHub
 * secret; publishes ONE shared feed consumed by Main and Goal Zone.
 * Media uploads are saved to the source repository, but are not delivered until
 * the news feed itself is published. No GitHub token goes to the browser.
 */
const NEWS_FILE = 'football-daily/data/news/latest.json';
const NEWS_CATEGORIES = Object.freeze({
  international:'နိုင်ငံတကာ ဘောလုံးသတင်း',
  'team-player':'အသင်းနှင့် ကစားသမားသတင်း',
  transfer:'အပြောင်းအရွှေ့ သတင်း',
  match:'ဘောလုံးပွဲ သတင်းနှင့် ရလဒ်',
  other:'အခြား ဘောလုံးသတင်း'
});
function newsValidate(raw){
  const errors=[], entries=[], seen=new Set();
  if(!Array.isArray(raw)||raw.length>60)return {errors:['သတင်းအရေအတွက် ၆၀ ပုဒ်အောက်သာ ထည့်ပါ'],items:[]};
  for(const [i,story] of raw.entries()){
    const tag='သတင်း '+(i+1)+' · ';
    if(!story||typeof story!=='object'){errors.push(tag+'ဖိုင်ပုံစံမမှန်ပါ');continue;}
    const title=String(story.title||'').trim(),id=String(story.id||'').trim();
    const category=String(story.category||'other'),image=String(story.image||'').trim();
    const imageAlt=String(story.imageAlt||'').trim(),sourceName=String(story.sourceName||'').trim();
    const sourceUrl=String(story.sourceUrl||'').trim(),date=String(story.sourceDateISO||'');
    const paragraphs=Array.isArray(story.paragraphs)?story.paragraphs.map(p=>String(p).trim()).filter(Boolean):[];
    if(!/^[a-z0-9-]{6,100}$/.test(id)||seen.has(id))errors.push(tag+'ID မှားနေသည် / ထပ်နေသည်');
    seen.add(id);
    if(title.length<4||title.length>220)errors.push(tag+'ခေါင်းစဉ် စာလုံး ၄–၂၂၀ အတွင်း ဖြည့်ပါ');
    if(!(category in NEWS_CATEGORIES))errors.push(tag+'သတင်းအမျိုးအစားမှားနေသည်');
    if(paragraphs.length<1||paragraphs.length>25||paragraphs.some(p=>p.length>10000)||paragraphs.join('').length>30000)errors.push(tag+'သတင်းစာသား/စာပိုဒ် ပြန်စစ်ပါ');
    if(image.length>1200||(image&&!((image.startsWith('/data/news/images/')&&/^\/data\/news\/images\/[a-zA-Z0-9/_\-.]+$/.test(image)&&!image.includes('..'))||editorUrl(image))))errors.push(tag+'ပုံလင့်ခ် မမှန်ပါ');
    if(imageAlt.length>250||sourceName.length>150)errors.push(tag+'ပုံနှင့် ရင်းမြစ်စာသားရှည်လွန်းသည်');
    if(sourceUrl&&!editorUrl(sourceUrl))errors.push(tag+'ရင်းမြစ် HTTPS လင့်ခ်မမှန်ပါ');
    if(!editorDate(date))errors.push(tag+'သတင်းရက်စွဲ မမှန်ပါ');
    entries.push({
      id,category,categoryLabel:NEWS_CATEGORIES[category],title,paragraphs,image,
      imageAlt:imageAlt||title,sourceName:sourceName||'Future Code',
      sourceUrl,sourceDateISO:date,
      sourceDateLabel:editorDate(date)?new Intl.DateTimeFormat('my-MM',{year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Yangon'}).format(new Date(date+'T12:00:00Z')):'',
      publishedAt:typeof story.publishedAt==='string'&&story.publishedAt.length<40?story.publishedAt:new Date().toISOString()
    });
  }
  return {errors:errors.slice(0,60),items:entries};
}
async function newsApi(request,env,path){
  if(!ready(env)||!(await hasSession(request,env)))return gzJson({error:'Owner login လိုအပ်သည်'},401);
  const url=new URL(request.url);
  if(request.method==='POST'&&(request.headers.get('Origin')!==url.origin||
    request.headers.get('X-Football-Editor')!=='1'||request.headers.get('Sec-Fetch-Site')==='cross-site'))
    return gzJson({error:'Website အတွင်းမှသာ သတင်းတင်နိုင်ပါသည်'},403);
  try{
    if(path==='/api/editor/news'&&request.method==='GET'){
      const file=await editorGithub(env,EDITOR_SOURCE,'contents/'+NEWS_FILE+'?ref=main');
      return gzJson({feed:editorDecode(file.content),sha:file.sha,configured:Boolean(env.FCD_EDITOR_GITHUB_TOKEN)});
    }
    if(path==='/api/editor/news/status'&&request.method==='GET'){
      const revision=url.searchParams.get('revision');
      if(!/^[a-f0-9-]{36}$/.test(revision||''))return gzJson({error:'ထုတ်ဝေမှု ID မမှန်ပါ'},400);
      const current=await editorFile(env,EDITOR_SOURCE,NEWS_FILE,'main');
      if(current.revision!==revision)return gzJson({phase:'superseded',message:'နောက်ထပ် သတင်းအသစ်တင်ထားပြီးဖြစ်သည်။'});
      const live=await env.ASSETS.fetch(new Request(url.origin+'/data/news/latest.json?news-check='+Date.now(),{cache:'no-store'}));
      if(live.ok){try{if((await live.json()).revision===revision)return gzJson({phase:'live',message:'✓ Main နှင့် ဂိုးဇုံအတွက် Live feed ပြောင်းလဲပြီးပါပြီ။'});}catch{}}
      return gzJson({phase:'queued',message:'GitHub တွင် သိမ်းပြီးဖြစ်သည်။ Production Sync / Cloudflare Deployment ပြီးစီးရန် စောင့်နေသည်။'});
    }
    if(request.method!=='POST'||!['/api/editor/news/image','/api/editor/news/publish','/api/editor/news/deliver'].includes(path))
      return gzJson({error:'Method/endpoint မမှန်ပါ'},405);
    if(!env.FCD_EDITOR_GITHUB_TOKEN)return gzJson({error:'Cloudflare Secret FCD_EDITOR_GITHUB_TOKEN မချိတ်ဆက်ရသေးပါ။ /editor/setup.html တွင် ကြည့်ပါ။'},503);
    const body=await editorBody(request);
    if(path==='/api/editor/news/image'){
      const match=typeof body.dataUrl==='string'&&/^data:image\/(webp|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(body.dataUrl);
      if(!match)return gzJson({error:'JPEG / WebP ပုံသာ Upload လုပ်နိုင်ပါသည်'},422);
      const bytes=atob(match[2]);
      const webp=match[1]==='webp';
      if(bytes.length<100||bytes.length>900000||
        (webp?bytes.slice(0,4)!=='RIFF'||bytes.slice(8,12)!=='WEBP':
          bytes.charCodeAt(0)!==255||bytes.charCodeAt(1)!==216||bytes.charCodeAt(2)!==255))
        return gzJson({error:'ပုံအမျိုးအစား သို့မဟုတ် ပုံအရွယ်အစား မမှန်ပါ'},422);
      const file='football-daily/data/news/images/uploads/'+editorDay()+'/'+crypto.randomUUID()+(webp?'.webp':'.jpg');
      const blob=await editorGithub(env,EDITOR_SOURCE,'git/blobs','POST',{content:match[2],encoding:'base64'});
      const ref=await editorGithub(env,EDITOR_SOURCE,'git/ref/heads/main');
      const commit=await editorGithub(env,EDITOR_SOURCE,'git/commits/'+ref.object.sha);
      const tree=await editorGithub(env,EDITOR_SOURCE,'git/trees','POST',{
        base_tree:commit.tree.sha,tree:[{path:file,mode:'100644',type:'blob',sha:blob.sha}]
      });
      const saved=await editorGithub(env,EDITOR_SOURCE,'git/commits','POST',{
        message:'Upload owner football news image',tree:tree.sha,parents:[ref.object.sha]
      });
      await editorGithub(env,EDITOR_SOURCE,'git/refs/heads/main','PATCH',{sha:saved.sha,force:false});
      return gzJson({image:'/'+file.replace(/^football-daily\//,'')},201);
    }
    if(path==='/api/editor/news/deliver'){
      const revision=String(body.revision||'');
      if(!/^[a-f0-9-]{36}$/.test(revision))return gzJson({error:'ID မမှန်ပါ'},422);
      const feed=await editorFile(env,EDITOR_SOURCE,NEWS_FILE,'main');
      if(feed.revision!==revision)return gzJson({error:'သတင်းအသစ်ရှိနေသည်။ အသစ်ပြန်ဖွင့်ပါ'},409);
      await editorDispatch(env);
      return gzJson({message:'Production Sync ပြန်ခေါ်ပြီးပါပြီ'});
    }
    const checked=newsValidate(body.items);
    if(checked.errors.length)return gzJson({error:'သတင်းအချက်အလက် ပြင်ဆင်ရန်လိုသည်',errors:checked.errors},422);
    if(!/^[a-f0-9]{40}$/.test(body.expectedSha||''))return gzJson({error:'News feed ကို အရင်ဖွင့်ပါ'},409);
    const ref=await editorGithub(env,EDITOR_SOURCE,'git/ref/heads/main');
    const current=await editorGithub(env,EDITOR_SOURCE,'contents/'+NEWS_FILE+'?ref='+ref.object.sha);
    if(current.sha!==body.expectedSha)return gzJson({error:'အခြားတစ်နေရာမှ သတင်းပြင်ထားသည်။ မိမိ Draft ကိုသိမ်းပြီး Data အသစ်ပြန်ဖွင့်ပါ။'},409);
    const feed={
      date:editorDay(),timezone:'Asia/Yangon',
      windowLabel:'နောက်ဆုံး ထုတ်ဝေထားသော ဘောလုံးသတင်းများ · မြန်မာစံတော်ချိန်',
      revision:crypto.randomUUID(),updatedAt:new Date().toISOString(),
      items:checked.items
    };
    const head=await editorGithub(env,EDITOR_SOURCE,'git/commits/'+ref.object.sha);
    const tree=await editorGithub(env,EDITOR_SOURCE,'git/trees','POST',{
      base_tree:head.tree.sha,tree:[{path:NEWS_FILE,mode:'100644',type:'blob',content:JSON.stringify(feed,null,2)+'\n'}]
    });
    const saved=await editorGithub(env,EDITOR_SOURCE,'git/commits','POST',{
      message:'Publish owner football news ('+feed.items.length+' articles)',tree:tree.sha,parents:[ref.object.sha]
    });
    await editorGithub(env,EDITOR_SOURCE,'git/refs/heads/main','PATCH',{sha:saved.sha,force:false});
    let dispatched=true;try{await editorDispatch(env);}catch{dispatched=false;}
    return gzJson({
      sha:(await editorGithub(env,EDITOR_SOURCE,'contents/'+NEWS_FILE+'?ref='+saved.sha)).sha,
      commit:saved.sha,revision:feed.revision,dispatched,
      message:dispatched?'သတင်းများကို GitHub တွင် သိမ်းပြီး Production Sync အလိုအလျောက်ခေါ်ထားပါပြီ။':'သတင်းများကို GitHub တွင် သိမ်းပြီးပါပြီ။ Production Sync ခေါ်မရသေးပါ။ ပြန်ပို့ရန် နှိပ်ပါ။'
    },202);
  }catch(e){
    return gzJson({error:e instanceof SyntaxError?'JSON data မမှန်ပါ':e.message||'News editor အမှား'},e.status===409||e.status===422?409:502);
  }
}

// Staged D1 engine: disabled unless the explicit flag, service binding and secret exist.
async function engineProxy(request, env, path) {
 if (!ready(env) || !await hasSession(request, env)) return gzJson({error:'Owner login required'},401);
 if (env.FCD_ENGINE_ENABLED !== 'true' || !env.FOOTBALL_ENGINE?.fetch || !env.FCD_ENGINE_TOKEN)
  return gzJson({error:'D1 engine is not enabled; existing editor remains available'},503);
 const url = new URL(request.url), name = path.slice('/api/editor/engine/'.length);
 const get = ['state','draft','export','resource','history','usage'], post = ['import','validate','publish','rollback','update-odds'];
 if (!(request.method === 'GET' && get.includes(name)) && !(request.method === 'POST' && post.includes(name)))
  return gzJson({error:'Unsupported engine operation'},405);
 if (request.method === 'POST' && (request.headers.get('Origin') !== url.origin || request.headers.get('X-Football-Editor') !== '1' || request.headers.get('Sec-Fetch-Site') === 'cross-site'))
  return gzJson({error:'Same-origin owner editor required'},403);
 const target = new URL('https://football-engine.internal/api/admin/'+name);target.search=url.search;
 const headers = new Headers({'Authorization':'Bearer '+env.FCD_ENGINE_TOKEN});
 for (const key of ['Content-Type','Idempotency-Key','CF-Connecting-IP']) if(request.headers.has(key))headers.set(key,request.headers.get(key));
 try {
  const response = await env.FOOTBALL_ENGINE.fetch(new Request(target,{method:request.method,headers,body:request.method==='POST'?request.body:undefined,duplex:'half'}));
  const safe = new Headers({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  const version = response.headers.get('X-Football-Version');
  if (version) safe.set('X-Football-Version', version);
  return new Response(response.body,{status:response.status,headers:safe});
 } catch {return gzJson({error:'D1 engine unavailable; no GitHub publication was attempted'},503);}
}


/* Owner Website Builder API. Self-service branded sites share football-daily/data/.
 * Never stores GitHub credentials or uploads client-side. Sites are committed atomically.
 */
const SB_ROOT="football-daily/",SB_REGISTRY="football-daily/site-builder/sites.json";
const SB_ALLOWED=new Set(["topBanner","hero","dashboard","tabs","matches","custom","social","bottomBanner"]);
const SB_RESERVED=new Set(["editor","api","login","logout","data","assets","index","odds","scripts","vendor","myanmar-football","ykz-family","bw-sport","ko-thet-family","future-code-journal","kmm-sport-hub","site-builder"]);
function sbFail(message,status=422){const error=new Error(message);error.status=status;throw error}
function sbSlug(slug){return typeof slug==="string"&&/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(slug)&&!SB_RESERVED.has(slug)}
function sbText(value,max,name){if(value!=null&&typeof value!=="string")sbFail(name+" format မမှန်ပါ");const s=(value||"").trim();if(s.length>max)sbFail(name+" စာလုံးများလွန်းပါသည်");return s}
function sbLink(value){const s=sbText(value,350,"URL");if(!s)return "";try{const u=new URL(s);if(u.protocol!=="https:"||u.username||u.password)sbFail("https:// URL သာသုံးပါ");return u.href}catch{sbFail("URL မမှန်ပါ")}}
function sbValidate(raw,existing){
 if(!raw||typeof raw!=="object"||!sbSlug(raw.slug))sbFail("Website URL Slug မမှန်ပါ / ယခင် Website အမည်နဲ့ ထပ်နေပါသည်");
 const c={slug:raw.slug,name:sbText(raw.name,120,"နာမည်"),slogan:sbText(raw.slogan,150,"ဆောင်ပုဒ်"),title:sbText(raw.title,160,"Title"),description:sbText(raw.description,500,"Description"),footerText:sbText(raw.footerText,200,"Footer"),customTitle:sbText(raw.customTitle,100,"Custom Title"),customText:sbText(raw.customText,800,"Custom Text"),fontSize:raw.fontSize,heroStyle:raw.heroStyle,preset:sbText(raw.preset,20,"Preset"),colors:{},sections:[],social:{},assets:{...(existing?.assets||{})},topLink:sbLink(raw.topLink),bottomLink:sbLink(raw.bottomLink)};
 if(c.name.length<3)sbFail("Website အမည် အနည်းဆုံး ၃ လုံး ဖြည့်ပါ");
 if(!["normal","large","extra"].includes(c.fontSize)||!["gradient","image","solid"].includes(c.heroStyle))sbFail("Theme setting မမှန်ပါ");
 for(const key of ["primary","accent","headerColor","background","panel","text"]){const v=raw.colors?.[key];if(typeof v!=="string"||!/^#[a-fA-F0-9]{6}$/.test(v))sbFail("Color "+key+" မမှန်ပါ");c.colors[key]=v.toLowerCase()}
 if(!Array.isArray(raw.sections)||raw.sections.length!==SB_ALLOWED.size)sbFail("Section အားလုံး သတ်မှတ်ပါ");
 const seen=new Set();for(const e of raw.sections){if(!e||!SB_ALLOWED.has(e.id)||seen.has(e.id)||typeof e.enabled!=="boolean")sbFail("Section အစီအစဉ် မမှန်ပါ");seen.add(e.id);c.sections.push({id:e.id,enabled:e.enabled})}
 for(const key of ["facebook","tiktok","telegram"])c.social[key]=sbLink(raw.social?.[key]);
 c.uploads={};for(const key of ["logo","wallpaper","topBanner","bottomBanner"]){
  const data=raw.uploads?.[key];if(data==null)continue;
  if(typeof data!=="string")sbFail("Image format မမှန်ပါ");
  const m=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(data);
  if(!m)sbFail(key+" ဖိုင်ကို PNG / JPG / WebP အသုံးပြုပါ");
  const max=key==="wallpaper"?700000:500000;
  if(m[2].length>Math.ceil(max/3)*4+8)sbFail(key+" ပုံအရွယ်အစားကြီးနေပါသည်");
  c.uploads[key]={base64:m[2],ext:m[1]==="jpeg"?"jpg":m[1]};
 }
 return c;
}
async function sbJsonBody(request){
 if(request.headers.get("Content-Type")?.split(";")[0]!=="application/json")sbFail("JSON request လိုအပ်ပါသည်",415);
 const reader=request.body?.getReader();if(!reader)sbFail("Body မပါပါ");
 let n=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>3800000){await reader.cancel();sbFail("Upload 3.8MB ကျော်နေပါသည်",413)}chunks.push(value)}
 const all=new Uint8Array(n);let i=0;for(const chunk of chunks){all.set(chunk,i);i+=chunk.byteLength}
 try{return JSON.parse(new TextDecoder().decode(all))}catch{sbFail("JSON data မမှန်ပါ")}
}
function sbDecodeFile(payload){
 return new TextDecoder().decode(Uint8Array.from(atob(payload.content.replace(/\s/g,"")),c=>c.charCodeAt(0)));
}
function sbBrandJs(c){
 const publicData={...c};delete publicData.uploads;
 const serialized=JSON.stringify(publicData).replace(/</g,"\\u003c");
 return '"use strict";(function(){const c='+serialized+';const logo=new URL(c.assets.logo||"./assets/default-logo.svg",document.baseURI).href;'+
 'document.documentElement.classList.add("sb-brand-theme");document.documentElement.dataset.footballBrandName=c.name;document.documentElement.dataset.footballBrandSlogan=c.slogan;document.documentElement.dataset.footballBrandLogoUrl=logo;window.FutureCodeSiteBuilder=c;'+
 'window.FutureCodeBrandConfig=Object.freeze({id:c.slug,name:c.name,slogan:c.slogan,logoUrl:logo,dataRoot:new URL("../data/",document.baseURI).href,colors:{primary:c.colors.primary,background:c.colors.background,panel:c.colors.panel,text:c.colors.text,gold:c.colors.accent,border:c.colors.accent,black:c.colors.background}});})();\n';
}
function sbBrandCss(c){
 const x=c.colors;const bg=c.heroStyle==="image"&&c.assets.wallpaper?'linear-gradient(#070d14aa,#070d14cc),url("'+c.assets.wallpaper+'")':c.heroStyle==="solid"?x.primary:"linear-gradient(115deg,"+x.headerColor+","+x.primary+")";
 return ':root{--sb-main:'+x.primary+';--sb-accent:'+x.accent+';--sb-text:'+x.text+';--sb-font-multiplier:1}'+
 'html,body{background:'+x.background+'!important;color:'+x.text+'!important;font-size:calc(100% * var(--sb-font-multiplier))}'+
 '.site-header{background:'+x.headerColor+'!important;border-bottom:2px solid '+x.accent+'!important}'+
 '.hero,.odds-hero{background:'+bg+'!important;background-size:cover!important;background-position:center!important}'+
 '.hero h1 span,.hero-date,.eyebrow,.slim-label,.odds-hero h1 span,.odds-kicker{color:'+x.accent+'!important}'+
 '.dashboard-bar,.odds-group,.odds-overview,.sb-custom,.sb-social,.sb-dashboard,.sb-tabs,.sb-matches{background:'+x.panel+';color:'+x.text+'}'+
 '.match-topline,.odds-group h2{background:'+x.headerColor+'!important;color:'+x.accent+'!important}'+
 '.date-tabs button.active,.filters button.selected,.odds-nav a.active,.odds-export-actions button,.results-png-btn{background:'+x.primary+'!important;color:'+x.text+'!important;border-color:'+x.accent+'!important}'+
 '.site-header .logo-lines b,.top-edition,footer strong{color:'+x.text+'!important}'+
 '.sb-banner{padding:14px 0}.sb-banner img{width:100%;max-height:290px;object-fit:contain;border-radius:11px;display:block}'+
 '.sb-banner a{display:block}.sb-social{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;padding:22px;border-radius:13px}.sb-social a{padding:10px 17px;border:1px solid '+x.accent+';color:'+x.accent+';border-radius:99px}'+
 '.sb-custom{border:1px solid '+x.accent+';border-radius:13px;padding:25px;white-space:pre-line}.sb-custom h2{color:'+x.accent+'}'+
 '.sb-matches{padding:20px 0 30px}.sb-tabs,.sb-dashboard{padding:14px 0}[hidden]{display:none!important}@media(max-width:700px){.sb-banner{width:calc(100% - 22px)}}\n';
}
function sbBrandHtml(source,c){
 let h=source.replaceAll("YKZ FAMILY GROUP",escapeHtml(c.name)).replaceAll("အတူရှေ့ဆက် YKZ",escapeHtml(c.slogan)).replaceAll("./assets/logo.webp",c.assets.logo||"./assets/default-logo.svg").replaceAll("#d50000",c.colors.primary);
 h=h.replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+escapeHtml(c.name+" — "+c.description)+'">');
 h=h.replace(/<link rel="stylesheet" href="\.\/brand\.css\?v=[^"]+">/g,"");
 h=h.replace(/<script defer src="\.\/brand\.js\?v=[^"]+"><\/script>/g,'<script defer src="./brand.js?v='+c.revision+'"></script>');
 // On the odds page the original brand.js is loaded, but brand.css was inline on YKZ.
 return h.replace("</head>",'<link rel="stylesheet" href="./brand.css?v='+c.revision+'"><script defer src="../site-layout.js?v=20261027"></script></head>');
}
async function sbDispatch(env){return editorGithub(env,EDITOR_DELIVERY,"actions/workflows/football-site-builder-deploy.yml/dispatches","POST",{ref:"main"});}
async function sbApi(request,env,path){
 if(!ready(env)||!(await hasSession(request,env)))return gzJson({error:"Owner Login လိုအပ်ပါသည်"},401);
 const url=new URL(request.url);
 if(request.method==="POST"&&(request.headers.get("Origin")!==url.origin||request.headers.get("X-Football-Editor")!=="1"||request.headers.get("Sec-Fetch-Site")==="cross-site"))return gzJson({error:"Admin Website Builder မှသာ Save လုပ်နိုင်သည်"},403);
 try{
  if(path==="/api/editor/sites"&&request.method==="GET"){
   const data=await editorFile(env,EDITOR_SOURCE,SB_REGISTRY,"main",true);
   return gzJson({sites:Object.values(data?.sites||{}).sort((a,b)=>(b.updatedAt||"").localeCompare(a.updatedAt||"")),configured:!!env.FCD_EDITOR_GITHUB_TOKEN});
  }
  if(path==="/api/editor/sites/status"&&request.method==="GET"){
   const slug=url.searchParams.get("slug");if(!sbSlug(slug))sbFail("Slug မမှန်ပါ",400);
   const registry=await editorFile(env,EDITOR_SOURCE,SB_REGISTRY,"main",true);
   const site=registry?.sites?.[slug];if(!site)sbFail("Website မရှိပါ",404);
   const live=await env.ASSETS.fetch(new Request(url.origin+"/"+slug+"/config.json?sb="+Date.now(),{cache:"no-store"}));
   let ok=false;if(live.ok){try{const x=await live.json();ok=x.revision===site.revision}catch{}}
   return gzJson({phase:ok?"live":"queued",message:ok?"✓ Website အသစ် Live ပေါ် နောက်ဆုံး Revision ရောက်ရှိပါပြီ။":"Website ဖိုင်များ Source GitHub တွင် ရှိနေပြီ။ Production Mirror / Cloudflare Deploy ကို မအတည်ပြုရသေးပါ။",url:url.origin+"/"+slug+"/"});
  }
  if(request.method!=="POST"||!["/api/editor/sites/save","/api/editor/sites/deliver"].includes(path))return gzJson({error:"Method မမှန်ပါ"},405);
  if(!env.FCD_EDITOR_GITHUB_TOKEN)sbFail("FCD_EDITOR_GITHUB_TOKEN Cloudflare Secret မချိတ်ထားပါ",503);
  const body=await sbJsonBody(request);
  if(path==="/api/editor/sites/deliver"){
   if(!sbSlug(body.slug))sbFail("Slug မမှန်ပါ");
   const data=await editorFile(env,EDITOR_SOURCE,SB_REGISTRY,"main",true);
   if(!data?.sites?.[body.slug])sbFail("Website မရှိပါ",404);
   await sbDispatch(env);return gzJson({message:"Production Mirror Workflow ကို ခေါ်ပြီးပါပြီ။ Live Status ပြန်စစ်ပါ။"});
  }
  const ref=await editorGithub(env,EDITOR_SOURCE,"git/ref/heads/main"),head=ref.object.sha;
  const registry=await editorFile(env,EDITOR_SOURCE,SB_REGISTRY,head,true)||{version:1,sites:{}};
  const old=registry.sites?.[body.slug],c=sbValidate(body,old);
  if(old&&old.revision!==body.expectedRevision)sbFail("Website ကို အခြားနေရာက ပြင်ပြီးပါပြီ။ Website စာရင်း ပြန်ဖွင့်ပါ",409);
  if(!old){
   const exists=await editorGithub(env,EDITOR_SOURCE,"contents/"+SB_ROOT+c.slug+"?ref="+head).then(()=>true,e=>{if(e.status===404)return false;throw e});
   if(exists)sbFail("ဒီ Slug ကို Website တစ်ခုက သုံးနေပါပြီ",409);
  }
  const headCommit=await editorGithub(env,EDITOR_SOURCE,"git/commits/"+head);
  const treeItems=[];
  for(const kind of ["logo","wallpaper","topBanner","bottomBanner"]){
   const item=c.uploads[kind];if(!item)continue;
   const blob=await editorGithub(env,EDITOR_SOURCE,"git/blobs","POST",{content:item.base64,encoding:"base64"});
   c.assets[kind]="./assets/"+kind+"."+item.ext;
   treeItems.push({path:SB_ROOT+c.slug+"/assets/"+kind+"."+item.ext,mode:"100644",type:"blob",sha:blob.sha});
  }
  c.revision=crypto.randomUUID();c.updatedAt=new Date().toISOString();delete c.uploads;
  const [home,odds]=await Promise.all(["ykz-family/index.html","ykz-family/odds.html"].map(p=>editorGithub(env,EDITOR_SOURCE,"contents/"+SB_ROOT+p+"?ref="+head).then(sbDecodeFile)));
  const pairs=[
   [SB_REGISTRY,JSON.stringify({...registry,sites:{...(registry.sites||{}),[c.slug]:c}},null,2)+"\n"],
   [SB_ROOT+c.slug+"/config.json",JSON.stringify(c,null,2)+"\n"],
   [SB_ROOT+c.slug+"/index.html",sbBrandHtml(home,c)],
   [SB_ROOT+c.slug+"/odds.html",sbBrandHtml(odds,c)],
   [SB_ROOT+c.slug+"/brand.js",sbBrandJs(c)],
   [SB_ROOT+c.slug+"/brand.css",sbBrandCss(c)]
  ];
  if(!old)pairs.push([SB_ROOT+c.slug+"/assets/default-logo.svg",'<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" rx="20" fill="'+c.colors.primary+'"/><text x="80" y="94" text-anchor="middle" fill="'+c.colors.text+'" font-family="sans-serif" font-size="44" font-weight="bold">FC+</text></svg>']);
  for(const [path,text] of pairs)treeItems.push({path,mode:"100644",type:"blob",content:text});
  const tree=await editorGithub(env,EDITOR_SOURCE,"git/trees","POST",{base_tree:headCommit.tree.sha,tree:treeItems});
  const commit=await editorGithub(env,EDITOR_SOURCE,"git/commits","POST",{message:(old?"Update ":"Create ")+"site-builder website "+c.slug,tree:tree.sha,parents:[head]});
  await editorGithub(env,EDITOR_SOURCE,"git/refs/heads/main","PATCH",{sha:commit.sha,force:false});
  let dispatched=true;try{await sbDispatch(env)}catch{dispatched=false}
  return gzJson({slug:c.slug,url:url.origin+"/"+c.slug+"/",revision:c.revision,assets:c.assets,commit:commit.sha,dispatched},202);
 }catch(e){return gzJson({error:e.message||"Site Builder Error"},e.status||502)}
}


/* Direct owner-only Firebase Cloud Messaging sender.
 * Cloudflare encrypted FCD_FCM_SERVICE_ACCOUNT_JSON is stored only on the server.
 * Never expose the service account, OAuth token, or credential in an error response.
 */
const FC_NOTI_PROJECT="future-code-football";
const FC_NOTI_ROUTES=Object.freeze({
  goal:["fc_goal","future-code-journal"],
  ykz:["fc_ykz","ykz-family"],
  bw:["fc_bw","bw-sport"],
  kothet:["fc_kothet","ko-thet-family"],
  kmm:["fc_kmm","kmm-sport-hub"]
});
let fcFcmAuthCache={token:"",expires:0};
function fcFcmB64(value){
  const bytes=value instanceof Uint8Array?value:new Uint8Array(value);
  let text="";for(const byte of bytes)text+=String.fromCharCode(byte);
  return btoa(text).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
async function fcFcmToken(env){
  const now=Math.floor(Date.now()/1000);
  if(fcFcmAuthCache.token&&fcFcmAuthCache.expires>now+90)return fcFcmAuthCache.token;
  if(!env.FCD_FCM_SERVICE_ACCOUNT_JSON)throw new Error("Firebase ချိတ်ဆက်မှု မပြည့်စုံပါ");
  let account;
  try{account=JSON.parse(env.FCD_FCM_SERVICE_ACCOUNT_JSON)}catch{throw new Error("Firebase ချိတ်ဆက်မှု မမှန်ပါ")}
  if(account.project_id!==FC_NOTI_PROJECT||typeof account.client_email!=="string"||
     !account.client_email.endsWith(".gserviceaccount.com")||
     typeof account.private_key!=="string"||!account.private_key.includes("BEGIN PRIVATE KEY"))
    throw new Error("Firebase Project မကိုက်ညီပါ");
  const rawKey=account.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,"");
  const DER=Uint8Array.from(atob(rawKey),c=>c.charCodeAt(0));
  const key=await crypto.subtle.importKey("pkcs8",DER,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const encode=text=>fcFcmB64(new TextEncoder().encode(text));
  const jwtHead=encode(JSON.stringify({alg:"RS256",typ:"JWT"}));
  const jwtBody=encode(JSON.stringify({iss:account.client_email,scope:"https://www.googleapis.com/auth/firebase.messaging",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600}));
  const toSign=jwtHead+"."+jwtBody;
  const signed=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(toSign));
  const assertion=toSign+"."+fcFcmB64(signed);
  const response=await fetch("https://oauth2.googleapis.com/token",{
    method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},
    body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion}).toString()
  });
  if(!response.ok)throw new Error("Firebase Login မအောင်မြင်ပါ ("+response.status+")");
  const payload=await response.json();
  if(typeof payload.access_token!=="string"||payload.access_token.length<30)
    throw new Error("Firebase Token မရရှိပါ");
  fcFcmAuthCache={token:payload.access_token,expires:now+Math.min(Number(payload.expires_in)||3500,3500)};
  return payload.access_token;
}
async function fcFcmSend(token,message,validateOnly){
  const response=await fetch("https://fcm.googleapis.com/v1/projects/"+FC_NOTI_PROJECT+"/messages:send",{
    method:"POST",
    headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify({message,validate_only:validateOnly})
  });
  if(!response.ok)throw new Error("Firebase ပို့ခြင်း မအောင်မြင်ပါ (HTTP "+response.status+")");
  const data=await response.json();
  if(typeof data.name!=="string"||!data.name.includes("/messages/"))
    throw new Error("Firebase က Message ကို အတည်မပြုပါ");
  return true;
}
function fcFcmMessage(key,title,body,route,id,date){
  return {
    topic:FC_NOTI_ROUTES[key][0],
    notification:{title,body},
    data:{slot:"manual",date,id,title,body,route},
    android:{priority:"high"}
  };
}
async function fcNotifyApi(request,env,path){
  if(!ready(env)||!(await hasSession(request,env)))
    return gzJson({error:"Owner Login လိုအပ်ပါသည်"},401);
  const url=new URL(request.url);
  if(path==="/api/editor/notifications/status"){
    if(request.method!=="GET")return gzJson({error:"GET only"},405);
    try{
      const token=await fcFcmToken(env);
      const message=fcFcmMessage("goal","Future Code FCM test","validate_only only",
        url.origin+"/future-code-journal/",crypto.randomUUID(),gzDate());
      await fcFcmSend(token,message,true);
      return gzJson({phase:"ready",message:"Firebase ချိတ်ဆက်မှု အောင်မြင်ပါပြီ။ Notification ပို့နိုင်ပါပြီ။"});
    }catch(error){return gzJson({phase:"failed",error:error.message||"Firebase ချိတ်ဆက်မှု စစ်ဆေးမရပါ"},503)}
  }
  if(request.method!=="POST")return gzJson({error:"POST only"},405);
  if(request.headers.get("Origin")!==url.origin||
     request.headers.get("X-Football-Editor")!=="1"||
     request.headers.get("Sec-Fetch-Site")==="cross-site")
    return gzJson({error:"Admin Panel မှသာ ပို့နိုင်ပါသည်"},403);
  try{
    if(Number(request.headers.get("Content-Length")||0)>5500)
      return gzJson({error:"Message အရွယ်အစားကြီးလွန်းသည်"},413);
    const data=await editorBody(request);
    if(!data||typeof data!=="object"||Array.isArray(data))
      return gzJson({error:"Invalid data"},400);
    const targets=data.targets;
    if(!Array.isArray(targets)||targets.length<1||targets.length>5||
       new Set(targets).size!==targets.length||
       targets.some(t=>typeof t!=="string"||!Object.hasOwn(FC_NOTI_ROUTES,t)))
      return gzJson({error:"APK ၁ ခုမှ ၅ ခုအထိ ရွေးချယ်ပါ"},422);
    if(typeof data.title!=="string"||typeof data.body!=="string"||
       typeof data.link!=="string")
      return gzJson({error:"ခေါင်းစဉ်၊ စာသားနှင့် Link ကို စစ်ပါ"},422);
    const title=data.title.trim(),body=data.body.trim(),link=data.link.trim();
    if(title.length<2||title.length>100||body.length<2||body.length>350)
      return gzJson({error:"ခေါင်းစဉ် (၂–၁၀၀)၊ စာသား (၂–၃၅၀) ထည့်ပါ"},422);
    if(link.length>350||/[\r\n\\]/.test(link))return gzJson({error:"Link မမှန်ပါ"},422);
    let targetLink="";
    if(link){
      if(targets.length>1)return gzJson({error:"APK များစွာ ရွေးထားလျှင် Link အလွတ်ထားပါ"},422);
      let page;try{page=new URL(link,url.origin)}catch{return gzJson({error:"Link မမှန်ပါ"},422)}
      const prefix="/"+FC_NOTI_ROUTES[targets[0]][1]+"/";
      if(page.protocol!=="https:"||page.origin!==url.origin||!page.pathname.startsWith(prefix)||
         page.username||page.password||page.hash)
        return gzJson({error:"ရွေးထားသော APK Website Link သာ အသုံးပြုပါ"},422);
      targetLink=page.href;
    }
    if(data.confirmed!==true)return gzJson({error:"Send အတည်ပြုချက် ရွေးပါ"},400);
    const token=await fcFcmToken(env);
    const id=crypto.randomUUID(),date=gzDate();
    const messages=targets.map(key=>({
      key,message:fcFcmMessage(key,title,body,targetLink||url.origin+"/"+FC_NOTI_ROUTES[key][1]+"/",id,date)
    }));
    // Validate ALL topics before any real push (never transmit a test message to phones).
    await Promise.all(messages.map(m=>fcFcmSend(token,m.message,true)));
    const results=await Promise.allSettled(messages.map(m=>fcFcmSend(token,m.message,false)));
    const sent=messages.filter((m,i)=>results[i].status==="fulfilled").map(m=>m.key);
    const failed=messages.filter((m,i)=>results[i].status!=="fulfilled").map(m=>m.key);
    if(!sent.length)
      return gzJson({phase:"failed",sent,failed,error:"Firebase Notification ပို့ခြင်း မအောင်မြင်ပါ။ ထပ်စစ်ရန် လိုအပ်သည်။"},502);
    if(failed.length)
      return gzJson({phase:"partial",sent,failed,requestId:id,message:
        "Firebase လက်ခံမှု "+sent.length+"/"+targets.length+" ခု အောင်မြင်ပြီး "+failed.length+
        " ခု မအောင်မြင်ပါ။ အောင်မြင်ခဲ့သော APK များကို ထပ်မံမပို့ခင် စစ်ဆေးပါ။"});
    return gzJson({phase:"acknowledged",sent,failed,requestId:id,message:
      "Firebase က APK "+sent.length+" ခုအတွက် Notification ကို လက်ခံပြီးပါပြီ။ ဖုန်းတွင် ရောက်ရှိမှုကို သီးခြား စမ်းသပ်ပါ။"});
  }catch(error){
    return gzJson({phase:"failed",error:error.message||"Notification ပို့ခြင်း မအောင်မြင်ပါ"},502);
  }
}


// Fixed team crest relay: only the listed ESPN team IDs, no caller-controlled host or path.
async function serveTeamCrest(request, path){
 // Fixed-source December 15 PNG relay: no user-supplied upstream URLs.
 const dec15Crests={
  "/api/team-crest/dec17-fleetwood-town.png": ["https://tuploads.s3.eu-west-1.amazonaws.com/production/uploads/branding/header_logo_image/45541/Full_Colour_Logo.png"],
  "/api/team-crest/dec17-crewe-alexandra.png": ["https://a.espncdn.com/i/teamlogos/soccer/500/396.png"],
  "/api/team-crest/dec17-salford-city.png": ["https://zeeon-main.s3.amazonaws.com/103a74d5-6896-4027-b792-0abe530fce86.png"],
  "/api/team-crest/dec17-kongsvinger.png": ["https://cdn.prod.website-files.com/68f550992570ca0322737dc2/6a5a1b791c3047c4edc28582_kongsvinger-logo-footylogos.png"],
  "/api/team-crest/dec17-hamkam.png": ["https://a.espncdn.com/i/teamlogos/soccer/500/21380.png"],
  "/api/team-crest/dec17-mardin-1969.png": ["https://images.seeklogo.com/logo-png/42/1/mardin-1969-spor-logo-png_seeklogo-423864.png"],
  "/api/team-crest/dec17-sariyer.png": ["https://cdn.prod.website-files.com/68f550992570ca0322737dc2/6a5a1c6243ec10633fd47d01_sariyer-logo-footylogos.png"],
  "/api/team-crest/dec16-league-greece.png": ["https://upload.wikimedia.org/wikipedia/commons/6/63/Stoiximan_Super_League_Official_New_Logo.png"],
  "/api/team-crest/dec16-league-intercontinental.png": ["https://assets.footylogos.com/logos/fifa-intercontinental-cup/fifa-intercontinental-cup-logo-footylogos.png","https://www.footylogos.com/logos/fifa-intercontinental-cup?download=png"],
  "/api/team-crest/dec16-gvvv-veenendaal.png": ["https://upload.wikimedia.org/wikipedia/commons/8/86/GVVV-logo.png"],
  "/api/team-crest/dec16-hoek.png": ["https://www.footylogos.com/dls/logo/rgba-v1/hsv-hoek.png"],
  "/api/team-crest/dec16-mamelodi-sundowns.png": ["https://www.footylogos.com/dls/logo/rgba-v1/mamelodi-sundowns.png"],
  "/api/team-crest/dec16-pogon-szczecin.png": ["https://www.footylogos.com/dls/logo/rgba-v1/pogon-szczecin.png"],
  "/api/team-crest/dec16-al-fateh.png": ["https://www.footylogos.com/dls/logo/rgba-v1/al-fateh.png"],
  "/api/team-crest/dec16-neom-sc.png": ["https://www.footylogos.com/dls/logo/rgba-v1/neom-sc.png"],
  "/api/team-crest/dec16-al-fayha.png": ["https://www.footylogos.com/dls/logo/rgba-v1/al-fayha.png","https://www.footylogos.com/dls/logo/al-fayha.png"],
  "/api/team-crest/dec16-al-nassr.png": ["https://www.footylogos.com/dls/logo/rgba-v1/al-nassr.png"],
  "/api/team-crest/dec16-vianense.png": ["https://www.footylogos.com/dls/logo/rgba-v1/sc-vianense.png"],
  "/api/team-crest/dec16-mafra.png": ["https://www.footylogos.com/dls/logo/rgba-v1/cd-mafra.png"],
  "/api/team-crest/dec16-lusitania-lourosa.png": ["https://www.footylogos.com/dls/logo/rgba-v1/lusitania-de-lourosa.png"],
  "/api/team-crest/dec16-atletico-cp.png": ["https://www.footylogos.com/dls/logo/rgba-v1/atletico-clube-de-portugal.png"],
  "/api/team-crest/dec16-atromitos.png": ["https://www.footylogos.com/dls/logo/rgba-v1/atromitos.png"],
  "/api/team-crest/dec15-league-scottish-championship.png": [
    "https://spfl.co.uk/cms-content/images/shares/leagues/WH-SPFL-Championship-274.png"
  ],
  "/api/team-crest/dec15-ceramica-cleopatra.png": [
    "https://assets.footylogos.com/logos/ceramica-cleopatra-fc/ceramica-cleopatra-fc-logo-footylogos.png",
    "https://www.footylogos.com/dls/logo/rgba-v1/ceramica-cleopatra-fc.png"
  ],
  "/api/team-crest/dec15-ittihad-alexandria.png": [
    "https://assets.footylogos.com/logos/ittihad-alexandria/ittihad-alexandria-logo-footylogos.png",
    "https://www.footylogos.com/dls/logo/rgba-v1/ittihad-alexandria.png"
  ],
  "/api/team-crest/dec15-egy-16957.png": [
    "https://dsg-images.com/clubs/200x200/16957.png",
    "https://assets.footylogos.com/logos/el-gouna-fc/el-gouna-fc-logo-footylogos.png"
  ],
  "/api/team-crest/dec15-egy-16940.png": [
    "https://dsg-images.com/clubs/200x200/16940.png"
  ],
  "/api/team-crest/dec15-egy-12055.png": [
    "https://dsg-images.com/clubs/200x200/12055.png"
  ],
  "/api/team-crest/dec15-egy-16956.png": [
    "https://dsg-images.com/clubs/200x200/16956.png",
    "https://assets.footylogos.com/logos/wadi-degla-sc/wadi-degla-sc-logo-footylogos.png"
  ],
  "/api/team-crest/dec15-league-eng4.png": [
    "https://a.espncdn.com/i/leaguelogos/soccer/500/26.png"
  ],
  "/api/team-crest/dec15-espn-8346.png": [
    "https://a.espncdn.com/i/teamlogos/soccer/500/8346.png"
  ],
  "/api/team-crest/dec15-espn-339.png": [
    "https://a.espncdn.com/i/teamlogos/soccer/500/339.png"
  ],
  "/api/team-crest/dec15-espn-348.png": [
    "https://a.espncdn.com/i/teamlogos/soccer/500/348.png"
  ],
  "/api/team-crest/dec15-espn-265.png": [
    "https://a.espncdn.com/i/teamlogos/soccer/500/265.png"
  ],
  "/api/team-crest/dec15-espn-411.png": [
    "https://a.espncdn.com/i/teamlogos/soccer/500/411.png"
  ]
};
 if(Object.prototype.hasOwnProperty.call(dec15Crests,path)){
  if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method Not Allowed",{status:405,headers:{"Allow":"GET, HEAD"}});
  for(const source of dec15Crests[path]){
   try{
    const res=await fetch(source,{redirect:"follow",headers:{"Accept":"image/png","User-Agent":"FutureCodeFootball/1.0 (club crest display)"},cf:{cacheEverything:true,cacheTtlByStatus:{"200-299":86400,"400-599":0}}});
    if(!res.ok)continue;
    const bytes=await res.arrayBuffer(),b=new Uint8Array(bytes);
    if(b.length<24||b.length>1048576||![137,80,78,71,13,10,26,10].every((n,i)=>b[i]===n))continue;
    const dimensions=new DataView(bytes);if(dimensions.getUint32(16)<20||dimensions.getUint32(20)<20)continue;
    return new Response(request.method==="HEAD"?null:bytes,{headers:{"Content-Type":"image/png","Cache-Control":"public,max-age=86400","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"}});
   }catch{}
  }
  return new Response("Crest unavailable",{status:502,headers:{"Cache-Control":"no-store"}});
 }

 const polishCrests={
  "/api/team-crest/wisla-plock.jpg":"https://media.cms.ekstraklasa.org/teams/WP%C5%81/efed6802-8252-44a1-9d1b-943d224c4b50/crest.jpg",
  "/api/team-crest/rakow.jpg":"https://media.cms.ekstraklasa.org/teams/RCZ/efed6802-8252-44a1-9d1b-943d224c4b50/crest.jpg"
 };
 if(Object.prototype.hasOwnProperty.call(polishCrests,path)){
  if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method Not Allowed",{status:405,headers:{"Allow":"GET, HEAD"}});
  try{
   const r=await fetch(polishCrests[path],{redirect:"error",cf:{cacheEverything:true,cacheTtl:86400}});
   if(!r.ok||!(r.headers.get("content-type")||"").toLowerCase().startsWith("image/jpeg"))return new Response("Crest unavailable",{status:502});
   const bytes=await r.arrayBuffer(),b=new Uint8Array(bytes);
   if(b.length<4||b.length>1048576||b[0]!==255||b[1]!==216||b[2]!==255)return new Response("Invalid crest",{status:502});
   return new Response(request.method==="HEAD"?null:bytes,{headers:{"Content-Type":"image/jpeg","Cache-Control":"public,max-age=86400,s-maxage=604800","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"}});
  }catch{return new Response("Crest unavailable",{status:502});}
 }
 // Fürth: the first relay returned HTTP 502 in live ZIP exports.
 // Fixed, identity-checked PNG sources; no user-controlled URLs.
 if(path==="/api/team-crest/3070.png"){
  if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method Not Allowed",{status:405,headers:{"Allow":"GET, HEAD"}});
  const sources=[
   "https://assets.football-logos.cc/logos/germany/256x256/spvgg-greuther-furth.a2c53e85.png",
   "https://www.footylogos.com/dls/logo/rgba-v1/spvgg-greuther-furth.png",
   "https://a.espncdn.com/i/teamlogos/soccer/500/3070.png"
  ];
  for(const url of sources){
   try{
    const response=await fetch(url,{redirect:"follow",headers:{"Accept":"image/png,image/*;q=0.9"},cf:{cacheEverything:true,cacheTtlByStatus:{"200-299":86400,"400-599":0}}});
    if(!response.ok)continue;
    const bytes=await response.arrayBuffer(),b=new Uint8Array(bytes);
    if(b.length<24||b.length>1048576||![137,80,78,71,13,10,26,10].every((n,i)=>b[i]===n))continue;
    return new Response(request.method==="HEAD"?null:bytes,{headers:{"Content-Type":"image/png","Cache-Control":"public,max-age=86400,s-maxage=604800","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin","X-Crest-Source":new URL(url).hostname}});
   }catch{}
  }
  return new Response("Crest unavailable",{status:502,headers:{"Cache-Control":"no-store"}});
 }
 const league=path==="/api/team-crest/league-45.png";
 const match=/^\/api\/team-crest\/(\d+)\.png$/.exec(path);
 if(!league&&(!match||!["258","261","257","263","21607","15784","938","3266","132334","132335","3070"].includes(match[1])))return new Response("Not found",{status:404});
 if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method Not Allowed",{status:405,headers:{"Allow":"GET, HEAD"}});
 try{
  const r=await fetch(league?"https://a.espncdn.com/i/leaguelogos/soccer/500/45.png":"https://a.espncdn.com/i/teamlogos/soccer/500/"+match[1]+".png",{redirect:"error",headers:{"Accept":"image/png"},cf:{cacheEverything:true,cacheTtl:86400}});
  if(!r.ok||!(r.headers.get("content-type")||"").toLowerCase().startsWith("image/png"))return new Response("Crest unavailable",{status:502});
  const bytes=await r.arrayBuffer();
  if(bytes.byteLength>1048576||bytes.byteLength<8)return new Response("Invalid crest",{status:502});
  const b=new Uint8Array(bytes);
  if(![137,80,78,71,13,10,26,10].every((n,i)=>b[i]===n))return new Response("Invalid crest",{status:502});
  return new Response(request.method==="HEAD"?null:bytes,{headers:{"Content-Type":"image/png","Cache-Control":"public,max-age=86400,s-maxage=604800","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"}});
 }catch{return new Response("Crest unavailable",{status:502});}
}
