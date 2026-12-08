// Nol bog'liqlikdagi testlar: `node --test tests/` (Node 20.11+).
// Bot va worker kodi vm sandboxda ishga tushiriladi, Deno va fetch soxtalashtiriladi.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const rel = (...p) => path.join(root, ...p);
const read = (f) => fs.readFileSync(rel(f), "utf8");
const plain = (x) => JSON.parse(JSON.stringify(x));
const json = (v, status = 200) => new Response(JSON.stringify(v), { status });

const BOT = "examples/telegram-bot";
const FAKE_TOKEN = "111111111:fake-token-for-tests";
const SECRET = "s".repeat(40);

function load(file, env = {}, fetchImpl = async () => { throw new Error("fetch not stubbed"); }, logs = []) {
  let handler;
  const ctx = vm.createContext({
    Deno: { env: { get: (k) => env[k] }, serve: (h) => { handler = h; } },
    fetch: (...a) => fetchImpl(...a),
    Response, Request, URL, URLSearchParams, AbortSignal,
    console: { error: (...a) => logs.push(a.map(String).join(" ")), log: (...a) => logs.push(a.map(String).join(" ")) },
  });
  vm.runInContext(read(file), ctx, { filename: file });
  return { ctx, handler };
}

// ---------------------------------------------------------------- index.ts (bot)
const botEnv = {
  TELEGRAM_BOT_TOKEN: FAKE_TOKEN, TELEGRAM_OWNER_ID: "123", TELEGRAM_WEBHOOK_SECRET: SECRET,
  SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "service-key-for-tests",
};
const post = (body, secret = SECRET) => new Request("https://f.test/", {
  method: "POST", headers: { "X-Telegram-Bot-Api-Secret-Token": secret }, body: JSON.stringify(body),
});
const msg = (text, over = {}) => ({ update_id: 1, message: { chat: { type: "private", id: 123 }, from: { id: 123 }, text, ...over } });

function botFetch(calls, { insertId = 7 } = {}) {
  return async (url, opts = {}) => {
    const method = opts.method || "GET";
    calls.push({ url: String(url), method, body: opts.body ? JSON.parse(opts.body) : undefined });
    if (String(url).startsWith("https://api.telegram.org/bot")) return json({ ok: true });
    if (String(url).includes("/rest/v1/ustoz_bot_items")) return json(method === "POST" ? [{ id: insertId }] : method === "PATCH" ? [] : []);
    throw new Error("unexpected " + url);
  };
}

test("bot parse(): buyruqlar to'g'ri tahlil qilinadi", () => {
  const { ctx } = load(`${BOT}/index.ts`, botEnv);
  const p = (t) => plain(ctx.parse(t));
  assert.deepEqual(p("Salom"), { action: "add", kind: "task", body: "Salom" });
  assert.deepEqual(p("/plan 08:30 7-A"), { action: "add", kind: "plan", body: "08:30 7-A" });
  assert.deepEqual(p("/task@MyBot qil"), { action: "add", kind: "task", body: "qil" });
  assert.deepEqual(p("/plan"), { action: "planhelp" });
  assert.deepEqual(p("/done 12"), { action: "done", id: "12" });
  assert.deepEqual(p("/done abc"), { action: "donehelp" });
  assert.deepEqual(p("/done 1234567890123456"), { action: "donehelp" }, "16 xonali ID rad etilishi kerak");
  assert.deepEqual(p("/tasks"), { action: "tasks" });
  assert.deepEqual(p("/nomalum"), { action: "help" });
  assert.deepEqual(p("   "), { action: "help" });
  assert.deepEqual(p("📋 Vazifalar tarixi"), { action: "tasks" });
  assert.deepEqual(p("📚 Ertangi darslarga tayyorgarlik"), { action: "prepare" });
});

test("bot day()/tomorrow(): YYYY-MM-DD va aynan 1 kun farq", () => {
  const { ctx } = load(`${BOT}/index.ts`, botEnv);
  const d = ctx.day(), t = ctx.tomorrow();
  assert.match(d, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Date(t + "T00:00:00Z") - new Date(d + "T00:00:00Z"), 86400000);
});

test("bot webhook: 405 / 503 / 403", async () => {
  const calls = [];
  let { handler } = load(`${BOT}/index.ts`, botEnv, botFetch(calls));
  assert.equal((await handler(new Request("https://f.test/", { method: "GET" }))).status, 405);
  assert.equal((await handler(post(msg("x"), "noto'g'ri"))).status, 403);
  assert.equal(calls.length, 0, "noto'g'ri secret bilan hech qanday tashqi chaqiruv bo'lmasligi kerak");
  ({ handler } = load(`${BOT}/index.ts`, { ...botEnv, TELEGRAM_WEBHOOK_SECRET: "qisqa" }, botFetch(calls)));
  assert.equal((await handler(post(msg("x"), "qisqa"))).status, 503, "qisqa secret rad etilishi kerak");
  ({ handler } = load(`${BOT}/index.ts`, { ...botEnv, TELEGRAM_OWNER_ID: "abc" }, botFetch(calls)));
  assert.equal((await handler(post(msg("x")))).status, 503);
});

test("bot webhook: begona foydalanuvchi va guruh e'tiborsiz qoldiriladi", async () => {
  const calls = [];
  const { handler } = load(`${BOT}/index.ts`, botEnv, botFetch(calls));
  assert.equal((await handler(post(msg("x", { from: { id: 999 } })))).status, 200);
  assert.equal((await handler(post(msg("x", { chat: { type: "group", id: 123 } })))).status, 200);
  assert.equal((await handler(post(msg("x", { chat: { type: "private", id: 999 } })))).status, 200);
  assert.equal(calls.length, 0);
});

test("bot webhook: egasi vazifa yozadi -> bazaga saqlanadi va Telegramga javob ketadi", async () => {
  const calls = [];
  const { handler } = load(`${BOT}/index.ts`, botEnv, botFetch(calls));
  const res = await handler(post(msg("Ertaga test tayyorla")));
  assert.equal(res.status, 200);
  const insert = calls.find((c) => c.method === "POST" && c.url.includes("ustoz_bot_items"));
  assert.ok(insert, "bazaga yozish chaqirilmadi");
  assert.equal(insert.body.owner_id, 123);
  assert.equal(insert.body.kind, "task");
  assert.equal(insert.body.source_update_id, 1);
  const tg = calls.find((c) => c.url.startsWith("https://api.telegram.org/bot" + FAKE_TOKEN + "/sendMessage"));
  assert.ok(tg, "Telegramga javob yuborilmadi");
  assert.equal(tg.body.chat_id, 123);
  assert.match(tg.body.text, /#7/);
});

test("bot webhook: 1000 belgidan uzun matn saqlanmaydi", async () => {
  const calls = [];
  const { handler } = load(`${BOT}/index.ts`, botEnv, botFetch(calls));
  await handler(post(msg("a".repeat(1001))));
  assert.equal(calls.some((c) => c.method === "POST" && c.url.includes("ustoz_bot_items")), false);
  assert.match(calls.at(-1).body.text, /1000 belgidan/);
});

test("bot webhook: ro'yxat so'rovlari faqat egasining owner_id si bilan filtrlanadi", async () => {
  const calls = [];
  const { handler } = load(`${BOT}/index.ts`, botEnv, botFetch(calls));
  await handler(post(msg("/tasks")));
  const get = calls.find((c) => c.method === "GET" && c.url.includes("ustoz_bot_items"));
  assert.match(get.url, /owner_id=eq\.123/);
  assert.match(get.url, /kind=eq\.task/);
});

test("bot webhook: /done faqat task va plan turlariga ta'sir qiladi", async () => {
  const calls = [];
  const { handler } = load(`${BOT}/index.ts`, botEnv, botFetch(calls));
  await handler(post(msg("/done 5")));
  const patch = calls.find((c) => c.method === "PATCH");
  assert.match(patch.url, /owner_id=eq\.123/);
  assert.match(patch.url, /id=eq\.5/);
  assert.match(patch.url, /kind=in\.\(task,plan\)/);
  assert.match(calls.at(-1).body.text, /topilmadi/);
});

test("bot webhook: update_id yaroqsiz bo'lsa 400", async () => {
  const calls = [];
  const { handler } = load(`${BOT}/index.ts`, botEnv, botFetch(calls));
  const res = await handler(post({ ...msg("x"), update_id: "1; drop" }));
  assert.equal(res.status, 400);
});

test("bot webhook: xatoda 500 qaytadi va token loglarga chiqmaydi", async () => {
  const logs = [];
  const boom = async () => { throw new Error("boom " + FAKE_TOKEN + " service-key-for-tests"); };
  const { handler } = load(`${BOT}/index.ts`, botEnv, boom, logs);
  const res = await handler(post(msg("x")));
  assert.equal(res.status, 500);
  assert.equal(await res.text(), "Retry");
  const all = logs.join("\n");
  assert.ok(!all.includes(FAKE_TOKEN) && !all.includes("service-key-for-tests"), "maxfiy qiymat logda: " + all);
});

// ---------------------------------------------------------------- lesson-worker.ts
const WORKER = `${BOT}/lesson-worker.ts`;
const workerEnv = {
  SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "service-key-for-tests",
  TELEGRAM_OWNER_ID: "123", TELEGRAM_BOT_TOKEN: FAKE_TOKEN, CRON_SECRET: "c".repeat(40),
  GEMINI_API_KEY: "gemini-key-for-tests", GEMINI_MODEL: "gemini-test-1", USTOZ_SITE_URL: "https://site.example",
};
const good = () => ({
  slides: Array.from({ length: 5 }, (_, i) => ({ title: "Slayd " + i, body: "Matn " + i })),
  tests: Array.from({ length: 10 }, (_, i) => ({ question: "Savol " + i, options: ["a", "b", "c", "d"], answer: i % 4, explanation: "Izoh" })),
  methods: [{ name: "Metod 1", instructions: "Qadam" }, { name: "Metod 2", instructions: "Qadam" }],
  lesson_plan: "Reja",
});
const workerReq = (secret = workerEnv.CRON_SECRET) => new Request("https://f.test/", { method: "POST", headers: { "x-cron-secret": secret } });

test("worker validate(): to'g'ri tuzilma o'tadi, buzilganlari rad etiladi", () => {
  const { ctx } = load(WORKER, workerEnv);
  const v = (m) => Boolean(ctx.validate(vm.runInContext("(" + JSON.stringify(m) + ")", ctx)));
  assert.equal(v(good()), true);
  const bad = [
    (m) => { m.slides.length = 4; },
    (m) => { m.slides = Array.from({ length: 13 }, () => ({ title: "t", body: "b" })); },
    (m) => { m.tests.length = 9; },
    (m) => { m.tests[0].options = ["a", "a", "c", "d"]; },
    (m) => { m.tests[0].options = ["a", "b", "c"]; },
    (m) => { m.tests[0].answer = 4; },
    (m) => { m.tests[0].answer = 1.5; },
    (m) => { m.tests[0].explanation = "  "; },
    (m) => { m.methods.length = 1; },
    (m) => { m.lesson_plan = ""; },
    (m) => { m.slides[0].body = "x".repeat(10001); },
  ];
  bad.forEach((mutate, i) => { const m = good(); mutate(m); assert.equal(v(m), false, `buzilgan holat #${i} o'tib ketdi`); });
  assert.equal(Boolean(ctx.validate(null)), false);
});

test("worker validSite(): faqat credentialsiz https", () => {
  const { ctx } = load(WORKER, workerEnv);
  assert.ok(ctx.validSite("https://site.example/"));
  assert.equal(ctx.validSite("http://site.example"), null);
  assert.equal(ctx.validSite("https://user:pw@site.example"), null);
  assert.equal(ctx.validSite("javascript:alert(1)"), null);
  assert.equal(ctx.validSite("sayt"), null);
  assert.equal(ctx.validSite(""), null);
});

test("worker lessonHTML(): foydalanuvchi/AI matni HTML sifatida bajarilmaydi (XSS)", () => {
  const { ctx } = load(WORKER, workerEnv);
  const evil = '<img src=x onerror=alert(1)><script>alert(2)</script>"\'&';
  const m = good();
  m.slides[0].title = evil; m.slides[0].body = evil; m.tests[0].question = evil; m.tests[0].options[0] = evil;
  m.tests[0].explanation = evil; m.methods[0].name = evil; m.methods[0].instructions = evil; m.lesson_plan = evil;
  const html = ctx.lessonHTML(
    { topic: evil, class_name: evil, subject: evil },
    vm.runInContext("(" + JSON.stringify(m) + ")", ctx),
    vm.runInContext("([{title:" + JSON.stringify(evil) + ",page_no:3}])", ctx),
  );
  assert.ok(html.startsWith("<!doctype html>"), "sayt startsWith('<!doctype html>') ga tayanadi");
  assert.equal((html.match(/<script/g) || []).length, 1, "faqat bitta (o'zimizning) <script> bo'lishi kerak");
  assert.ok(!html.includes("<img src=x"), "xom <img> qoldi");
  assert.ok(html.includes("&lt;img src=x onerror=alert(1)&gt;"));
  // o'zimizning inline skript sintaksisi to'g'ri
  const inline = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(() => new vm.Script(inline));
});

test("worker: 405 / 503 / 403", async () => {
  const fetched = [];
  const stub = async (u) => { fetched.push(u); return json([]); };
  let { handler } = load(WORKER, workerEnv, stub);
  assert.equal((await handler(new Request("https://f.test/", { method: "GET" }))).status, 405);
  assert.equal((await handler(workerReq("noto'g'ri"))).status, 403);
  assert.equal(fetched.length, 0);
  for (const bad of [{ CRON_SECRET: "qisqa" }, { GEMINI_MODEL: "gpt-4;rm" }, { GEMINI_MODEL: "" }, { TELEGRAM_OWNER_ID: "x" }, { GEMINI_API_KEY: "" }]) {
    ({ handler } = load(WORKER, { ...workerEnv, ...bad }, stub));
    assert.equal((await handler(workerReq(bad.CRON_SECRET || workerEnv.CRON_SECRET))).status, 503, JSON.stringify(bad));
  }
  assert.equal(fetched.length, 0);
});

const job = () => ({
  owner_id: 123, lesson_date: "2026-12-08", lesson_id: 5,
  input: { period: 1, class_name: "7-A", subject: "Informatika", topic: "Algoritm", source_excerpt: "", rules: [] },
});

function workerFetch({ gemini, sources }) {
  const state = { patches: [], telegram: [], geminiCalls: 0, reportUpsert: null, urls: [] };
  const j = job();
  state.fetch = async (url, opts = {}) => {
    const m = opts.method || "GET", u = String(url);
    state.urls.push(m + " " + u);
    if (u.startsWith("https://generativelanguage.googleapis.com/")) {
      state.geminiCalls++;
      assert.equal(opts.headers["x-goog-api-key"], workerEnv.GEMINI_API_KEY, "AI kaliti sarlavhada bo'lishi kerak");
      assert.ok(!u.includes(workerEnv.GEMINI_API_KEY), "AI kaliti URLda bo'lmasligi kerak");
      return json(gemini);
    }
    if (u.startsWith("https://api.telegram.org/")) { state.telegram.push(JSON.parse(opts.body)); return json({ ok: true }); }
    if (u.includes("rpc/ustoz_find_sources")) return json(sources);
    if (u.includes("/ustoz_lesson_jobs")) {
      if (m === "GET" && u.includes("status=eq.queued")) return json([j]);
      if (m === "PATCH" && u.includes("status=eq.queued")) return json([j]);
      if (m === "PATCH" && u.includes("status=eq.running")) { state.patches.push(JSON.parse(opts.body)); return json([j]); }
      if (m === "GET" && u.includes("select=status,input")) return json([{ status: state.patches.at(-1)?.status, input: j.input }]);
    }
    if (u.includes("/ustoz_lesson_days")) return json([{ confirmed: true, expected_count: 1 }]);
    if (u.includes("/ustoz_lesson_reports")) {
      if (m === "GET") return json([]);
      state.reportUpsert = JSON.parse(opts.body); return new Response(null, { status: 204 });
    }
    throw new Error("kutilmagan so'rov: " + m + " " + u);
  };
  return state;
}
const geminiOf = (obj) => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] });
const textbook = [{ title: "Informatika 7", kind: "textbook", page_no: 12, body: "Algoritm — buyruqlar ketma-ketligi." }];

test("worker: navbatdagi dars -> material tayyor, HTML saqlanadi, hisobot yuboriladi", async () => {
  const st = workerFetch({ gemini: geminiOf(good()), sources: textbook });
  const { handler } = load(WORKER, workerEnv, st.fetch);
  const res = await handler(workerReq());
  assert.equal(res.status, 200);
  assert.equal(st.patches.length, 1);
  assert.equal(st.patches[0].status, "ready");
  const mat = st.patches[0].materials;
  assert.ok(mat.html.startsWith("<!doctype html>"));
  assert.equal(mat.slides.length, 5);
  assert.deepEqual(mat.sources, [{ title: "Informatika 7", kind: "textbook", page_no: 12 }]);
  assert.equal(st.telegram.length, 1, "bitta hisobot xabari ketishi kerak");
  assert.equal(st.telegram[0].chat_id, 123);
  assert.match(st.telegram[0].text, /Tayyor: 1\/1/);
  assert.match(st.telegram[0].text, /https:\/\/site\.example\/lessons\.html\?date=2026-12-08/);
  assert.equal(st.reportUpsert.owner_id, 123);
  assert.ok(st.reportUpsert.sent_at);
});

test("worker: AI noto'g'ri tuzilma qaytarsa dars 'error' bo'ladi", async () => {
  const st = workerFetch({ gemini: geminiOf({ slides: [] }), sources: textbook });
  const { handler } = load(WORKER, workerEnv, st.fetch);
  assert.equal((await handler(workerReq())).status, 200);
  assert.equal(st.patches[0].status, "error");
  assert.equal(st.patches[0].materials, undefined);
  assert.match(st.telegram[0].text, /Tayyor: 0\/1/);
});

test("worker: darslik manbasi bo'lmasa AI chaqirilmaydi (uydirma yo'q)", async () => {
  const st = workerFetch({ gemini: geminiOf(good()), sources: [] });
  const { handler } = load(WORKER, workerEnv, st.fetch);
  await handler(workerReq());
  assert.equal(st.geminiCalls, 0);
  assert.equal(st.patches[0].status, "error");
});

test("worker: AI 'insufficient_source' desa, material saqlanmaydi", async () => {
  const st = workerFetch({ gemini: geminiOf({ insufficient_source: true }), sources: textbook });
  const { handler } = load(WORKER, workerEnv, st.fetch);
  await handler(workerReq());
  assert.equal(st.patches[0].status, "error");
});

test("worker: navbat bo'sh bo'lsa hech narsa generatsiya qilinmaydi", async () => {
  const urls = [];
  const stub = async (u, o = {}) => { urls.push((o.method || "GET") + " " + u); return json([]); };
  const { handler } = load(WORKER, workerEnv, stub);
  assert.equal((await handler(workerReq())).status, 200);
  assert.ok(urls.every((u) => !u.includes("generativelanguage") && !u.includes("telegram")));
});

// ---------------------------------------------------------------- sayt va sozlamalar
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.name === ".git" || e.name === "node_modules" ? [] : e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
const tracked = () => {
  try { return execFileSync("git", ["-C", root, "ls-files"], { encoding: "utf8" }).split("\n").filter(Boolean).map((f) => rel(f)); }
  catch { return walk(root); }
};

test("netlify.toml: publish papkasi mavjud va CSP/xavfsizlik sarlavhalari bor", () => {
  const toml = read("netlify.toml");
  const publish = toml.match(/publish\s*=\s*"([^"]+)"/)[1];
  assert.ok(fs.existsSync(rel(publish, "index.html")), "publish papkasida index.html yo'q");
  const csp = toml.match(/Content-Security-Policy\s*=\s*"([^"]+)"/)?.[1];
  assert.ok(csp, "CSP yo'q");
  for (const d of ["default-src 'none'", "frame-ancestors 'none'", "object-src 'none'", "base-uri 'none'", "form-action 'self'"]) assert.ok(csp.includes(d), d + " yetishmaydi");
  assert.ok(!csp.includes("unsafe-eval"), "unsafe-eval bo'lmasligi kerak");
  assert.ok(!/(^|[\s;])\*([\s;]|$)/.test(csp), "yalang'och * manba bo'lmasligi kerak");
  assert.match(csp, /connect-src[^;]*https:\/\/\*\.supabase\.co/);
  // sayt faqat esm.sh dan skript yuklaydi — CSP shuni ruxsat etishi kerak
  const hosts = new Set();
  for (const f of walk(rel(publish)).filter((f) => f.endsWith(".html"))) for (const m of fs.readFileSync(f, "utf8").matchAll(/(?:from\s+|src=)["'](https?:\/\/[^"'/]+)/g)) hosts.add(m[1]);
  for (const h of hosts) assert.ok(csp.includes(h), `CSP ${h} ga ruxsat bermaydi, sayt buziladi`);
  for (const h of ["X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Strict-Transport-Security", "Permissions-Policy"]) assert.ok(toml.includes(h), h + " yo'q");
});

test("HTML fayllar: inline skriptlar sintaksis jihatdan to'g'ri, xavfli API yo'q", () => {
  const files = tracked().filter((f) => f.endsWith(".html"));
  assert.ok(files.length >= 3);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ustoz-js-"));
  try {
    files.forEach((f, i) => {
      const html = fs.readFileSync(f, "utf8");
      for (const bad of [/\.innerHTML\s*=/, /\.outerHTML\s*=/, /insertAdjacentHTML/, /document\.write\(/, /\beval\(/, /new Function\(/]) assert.ok(!bad.test(html), `${path.basename(f)}: ${bad}`);
      assert.ok(!/sb_secret_/.test(html), `${path.basename(f)} ichida server kaliti bor`);
      [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].forEach((m, k) => {
        // Izohlar (masalan "service_role ishlatma" ogohlantirishi) hisobga olinmaydi, kod esa tekshiriladi.
        const code = m[1].split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
        assert.ok(!/service_role/.test(code), `${path.basename(f)} skriptida service_role ishlatilgan`);
        const out = path.join(tmp, `s${i}_${k}.mjs`);
        fs.writeFileSync(out, m[1]);
        execFileSync(process.execPath, ["--check", out], { stdio: "pipe" });
      });
    });
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("lessons.html: sozlanmagan holatda placeholder qiymatlar turadi (haqiqiy kalit commit qilinmagan)", () => {
  const html = read(`${BOT}/web/lessons.html`);
  assert.match(html, /URL_VALUE="YOUR_SUPABASE_PROJECT_URL"/);
  assert.match(html, /PUBLISHABLE_KEY="YOUR_SUPABASE_PUBLISHABLE_KEY"/);
});

test("repo bo'ylab maxfiy kalitlar skaneri", () => {
  const patterns = {
    "Supabase secret key": /sb_secret_[A-Za-z0-9_-]{10,}/,
    "Google API key": /AIza[0-9A-Za-z_-]{35}/,
    "Telegram bot token": /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/,
    "JWT": /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/,
    "Private key": /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
    "GitHub token": /\bgh[pousr]_[A-Za-z0-9]{36,}\b/,
  };
  const binary = /\.(png|jpg|jpeg|gif|ico|apk|jar|keystore|jks|pdf|zip)$/i;
  const hits = [];
  for (const f of tracked()) {
    if (binary.test(f) || !fs.existsSync(f)) continue;
    const text = fs.readFileSync(f, "utf8");
    for (const [name, re] of Object.entries(patterns)) if (re.test(text)) hits.push(`${name}: ${path.relative(root, f)}`);
  }
  assert.deepEqual(hits, []);
  const ignore = read(".gitignore");
  for (const g of [".env", "*.keystore", "*.jks"]) assert.ok(ignore.includes(g), g + " .gitignore da yo'q");
});

test("SQL: har bir jadvalda RLS yoqilgan, anon/public ga grant berilmagan", () => {
  const sql = tracked().filter((f) => f.endsWith(".sql")).map((f) => fs.readFileSync(f, "utf8")).join("\n");
  const tables = [...sql.matchAll(/create table(?: if not exists)?\s+public\.(\w+)/gi)].map((m) => m[1]);
  assert.ok(tables.length >= 7, "jadvallar topilmadi: " + tables);
  for (const t of tables) assert.match(sql, new RegExp(`alter table public\\.${t}\\s+enable row level security`, "i"), `${t}: RLS yoqilmagan`);
  assert.ok(!/grant[^;]*\bto\b[^;]*\b(anon|public)\b/i.test(sql), "anon/public ga grant bor");
  assert.ok(!/grant[^;]*insert[^;]*\bto\b[^;]*authenticated/i.test(sql), "authenticated ga yozish huquqi berilgan");
  // har bir policy faqat authenticated uchun
  for (const m of sql.matchAll(/create policy\s+\w+\s+on\s+[\w.]+(?:\s+as\s+\w+)?\s+for\s+\w+\s+to\s+(\w+)/gi)) assert.equal(m[1].toLowerCase(), "authenticated");
});

test("Python skriptlari sintaksis jihatdan to'g'ri", (t) => {
  let py;
  try { execFileSync("python3", ["--version"], { stdio: "pipe" }); py = "python3"; } catch { return t.skip("python3 yo'q"); }
  for (const f of tracked().filter((f) => f.endsWith(".py"))) {
    execFileSync(py, ["-I", "-c", "import ast,sys;ast.parse(open(sys.argv[1],encoding='utf-8').read())", f], { stdio: "pipe" });
  }
});

test("GitHub workflow fayllari: permissions bor, xavfli triggerlar yo'q", () => {
  const wfs = tracked().filter((f) => /\.github\/workflows\/.+\.ya?ml$/.test(f));
  assert.ok(wfs.length >= 1);
  for (const f of wfs) {
    const y = fs.readFileSync(f, "utf8");
    assert.match(y, /^permissions:/m, path.basename(f) + ": permissions yo'q");
    assert.ok(!/pull_request_target/.test(y), path.basename(f) + ": pull_request_target xavfli");
    assert.ok(!/\$\{\{\s*github\.event\.(issue|pull_request|comment)\./.test(y), path.basename(f) + ": inyeksiya xavfi");
  }
});

test("Android manifest: cleartext trafik va ortiqcha ruxsatlar yo'q", () => {
  const f = tracked().find((f) => f.endsWith("AndroidManifest.xml"));
  const x = fs.readFileSync(f, "utf8");
  assert.ok(!/usesCleartextTraffic\s*=\s*"true"/.test(x));
  const perms = [...x.matchAll(/uses-permission[^>]*android:name="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(perms.filter((p) => p !== "android.permission.INTERNET"), [], "INTERNET dan boshqa ruxsatlar: " + perms);
});
