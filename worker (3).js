// Fit 30 bot: /start, eslatmalar va bugungi kaloriya.
// Kerakli sozlamalar: BOT_TOKEN (secret), DB (D1 binding).

// Eslatma turlari. unit: bot ilovadagi nimani tekshiradi
const KINDS = {
  water: { name: "💧 Suv", text: "Suv ichish vaqti bo‘ldi. 1 stakan suv iching va ilovada belgilang." },
  sport: { name: "🏃 Mashq", text: "Mashq vaqti! Mashqni bajaring va ilovaga yozing." },
  food: { name: "🍽 Ovqat", text: "Ovqat vaqti. Yeganingizni ilovaga yozing." },
};
const WARN = "\n\n⚠️ Avval vazifani bajaring, keyin «Bajardim» ni bosing. Bugun 23:59 gacha bosilmasa, streak kuyadi. Ilovada bajarib, tugmani bosmasangiz ham kuyadi.";
const BUTTON = "Bugungi kaloriya";
const WATER = "Suv +1 stakan";
const WEIGHT = "Vaznim";
const WORKOUT = "Bugungi mashq";
const WEEK = "Haftalik hisobot";
const FOOD = "Ovqat qo‘shish";
const MENU = "Bo‘limlar";
const PROFILE = "Profil";
const KEYBOARD = { keyboard: [
  [{ text: MENU, style: "primary" }],
  [{ text: PROFILE, style: "success" }],
], resize_keyboard: true, is_persistent: true };
const btn = (text, callback_data) => ({ text, callback_data });
const BACK = [btn("‹ Bo‘limlar", "menu")];
const SECTIONS = { inline_keyboard: [
  [btn("Ovqat", "food"), btn("Sport", "sport")],
  [btn("Vazn", "weight"), btn("Suv", "water")],
  [btn("Hisobot", "week"), btn("Profil", "profile")],
  [btn("⏰ Eslatmalar", "rem")],
] };
// Har bir bo‘lim ichidagi tugmalar
const PROFILE_ROWS = [[btn("Profil", "me"), btn("Oilam", "family")], BACK];
const INSIDE = {
  profile: PROFILE_ROWS, me: PROFILE_ROWS, family: PROFILE_ROWS,
  food: [[btn("Ovqat qo‘shish", "add"), btn("Bugungi kaloriya", "kcal")], BACK],
  water: [[btn("+1 stakan", "drink")], BACK],
};
const CORS = { "Access-Control-Allow-Origin": "*" };
const enc = new TextEncoder();

function api(env, method, body) {
  return fetch("https://api.telegram.org/bot" + env.BOT_TOKEN + "/" + method, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function toHex(buf) {
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function hmac(key, text) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, enc.encode(text));
}

// Mini App yuborgan ma'lumot haqiqatan shu foydalanuvchidan ekanini tekshiradi
async function userId(env, initData) {
  const p = new URLSearchParams(initData);
  const hash = p.get("hash");
  p.delete("hash");
  const check = [...p].map(([k, v]) => k + "=" + v).sort().join("\n");
  const secret = await hmac(enc.encode("WebAppData"), env.BOT_TOKEN);
  if (toHex(await hmac(secret, check)) !== hash) return null;
  if (Date.now() / 1000 - Number(p.get("auth_date")) > 86400) return null;
  return JSON.parse(p.get("user") || "null")?.id;
}

async function secretOf(env) {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode("hook:" + env.BOT_TOKEN)));
}

// Toshkent vaqti (UTC+5)
const now = () => new Date(Date.now() + 5 * 3600000);
const day = (back = 0) => new Date(now().getTime() - back * 86400000).toISOString().slice(0, 10);

async function table(env) {
  await env.DB.batch([
    "CREATE TABLE IF NOT EXISTS stats (chat_id INTEGER PRIMARY KEY, date TEXT, eaten INTEGER, burned INTEGER, day_limit INTEGER)",
    "CREATE TABLE IF NOT EXISTS info (chat_id INTEGER PRIMARY KEY, data TEXT)",
    "CREATE TABLE IF NOT EXISTS inbox (id INTEGER PRIMARY KEY AUTOINCREMENT, chat_id INTEGER, date TEXT, type TEXT, name TEXT, kcal INTEGER, meal TEXT)",
    "CREATE TABLE IF NOT EXISTS waiting (chat_id INTEGER PRIMARY KEY)",
    "CREATE TABLE IF NOT EXISTS members (chat_id INTEGER PRIMARY KEY, family TEXT, name TEXT, avatar TEXT, date TEXT, streak INTEGER, ok INTEGER)",
    "CREATE TABLE IF NOT EXISTS results (chat_id INTEGER PRIMARY KEY, best INTEGER, logged INTEGER)",
    "CREATE TABLE IF NOT EXISTS users (chat_id INTEGER PRIMARY KEY)",
    "CREATE TABLE IF NOT EXISTS reminders (id INTEGER PRIMARY KEY AUTOINCREMENT, chat_id INTEGER, kind TEXT, time TEXT)",
    "CREATE TABLE IF NOT EXISTS remlog (rem_id INTEGER, date TEXT, chat_id INTEGER, kind TEXT, done INTEGER, PRIMARY KEY (rem_id, date))",
    "CREATE TABLE IF NOT EXISTS seeded (chat_id INTEGER PRIMARY KEY)",
    "CREATE TABLE IF NOT EXISTS asking (chat_id INTEGER PRIMARY KEY, action TEXT)",
    "CREATE TABLE IF NOT EXISTS cronlog (id INTEGER PRIMARY KEY, at TEXT, err TEXT)",
  ].map(q => env.DB.prepare(q)));
}

// Yangi foydalanuvchiga boshlang‘ich 3 ta eslatma (bir marta)
async function seed(env) {
  await env.DB.batch([["water", "08:00"], ["water", "14:00"], ["sport", "19:00"]].map(([k, t]) =>
    env.DB.prepare("INSERT INTO reminders (chat_id, kind, time) SELECT chat_id, ?, ? FROM users WHERE chat_id NOT IN (SELECT chat_id FROM seeded)").bind(k, t))
    .concat(env.DB.prepare("INSERT OR IGNORE INTO seeded SELECT chat_id FROM users")));
}

const stamp = () => now().toISOString().slice(0, 16).replace("T", " ");

// /holat: botning hamma qismini tekshiradi
async function status(env, id) {
  const lines = ["Bot holati — " + stamp(), ""];
  const add = (ok, text) => lines.push((ok ? "✅ " : "❌ ") + text);
  const check = async (name, fn) => {
    try { await fn(); } catch (e) { add(false, name + ": " + String(e?.message || e).slice(0, 150)); }
  };
  const tg = async method => (await api(env, method, {})).json();

  await check("Bot tokeni", async () => {
    const r = await tg("getMe");
    add(r.ok, r.ok ? "Bot tokeni ishlayapti: @" + r.result.username : "Bot tokeni: " + r.description);
  });
  await check("Webhook", async () => {
    const r = (await tg("getWebhookInfo")).result;
    add(!!r.url, r.url ? "Webhook ulangan, navbatda " + r.pending_update_count + " ta xabar" : "Webhook ulanmagan: worker manziliga /setup qo‘shib oching");
    if (r.last_error_message) {
      const t = new Date(r.last_error_date * 1000 + 5 * 3600000).toISOString().slice(0, 16).replace("T", " ");
      lines.push("⚠️ Webhook oxirgi xatosi (" + t + "): " + r.last_error_message);
    }
  });
  await check("Ma’lumotlar bazasi", async () => {
    await table(env);
    add(true, "Ma’lumotlar bazasi ishlayapti");
  });
  await check("Cron", async () => {
    const run = await env.DB.prepare("SELECT at, err FROM cronlog WHERE id = 1").first();
    const age = run ? (Date.parse(stamp().replace(" ", "T") + "Z") - Date.parse(run.at.replace(" ", "T") + "Z")) / 60000 : Infinity;
    add(age <= 3, !run ? "Cron hali ishlamagan: Cron Triggers ni tekshiring (* * * * *)"
      : age <= 3 ? "Cron ishlayapti, oxirgi marta: " + run.at : "Cron to‘xtab qolgan, oxirgi marta: " + run.at);
    if (run?.err) lines.push("⚠️ Eslatma yuborishdagi oxirgi xato: " + run.err);
  });
  await check("Eslatmalar", async () => {
    const on = await env.DB.prepare("SELECT 1 FROM users WHERE chat_id = ?").bind(id).first();
    const { results } = await env.DB.prepare("SELECT kind, time FROM reminders WHERE chat_id = ? ORDER BY time").bind(id).all();
    const c = await env.DB.prepare("SELECT COUNT(*) AS n, SUM(done) AS d FROM remlog WHERE chat_id = ? AND date = ?").bind(id, day()).first();
    add(!!on, on ? "Eslatmalaringiz yoqilgan" : "Eslatmalaringiz o‘chirilgan (/start bosing)");
    lines.push("Vaqtlar: " + (results.map(r => KINDS[r.kind].name + " " + r.time).join(", ") || "yo‘q"));
    lines.push("Bugun yuborildi: " + c.n + ", tasdiqlandi: " + (c.d || 0));
  });
  await check("Ilova", async () => {
    const s = await env.DB.prepare("SELECT date FROM stats WHERE chat_id = ?").bind(id).first();
    add(!!s, s ? "Ilova bilan bog‘lanish bor, oxirgi ma’lumot: " + s.date : "Ilovadan ma’lumot kelmagan: ilovani bir marta oching");
    const f = await env.DB.prepare("SELECT family FROM members WHERE chat_id = ?").bind(id).first();
    lines.push("Oila: " + (f ? "qo‘shilgan" : "qo‘shilmagan"));
  });
  await check("Xatolar jurnali", async () => {
    const e = await env.DB.prepare("SELECT at, err FROM cronlog WHERE id = 2").first();
    lines.push("", e ? "⚠️ Botdagi oxirgi xato (" + e.at + "): " + e.err : "Botda xato qayd etilmagan");
  });
  return lines.join("\n");
}

// Xatoni /holat ko‘rsatishi uchun saqlaydi
async function logError(env, where, e) {
  console.error(where, e);
  try {
    await table(env);
    await env.DB.prepare("INSERT OR REPLACE INTO cronlog VALUES (2, ?, ?)")
      .bind(stamp(), (where + ": " + String(e?.message || e)).slice(0, 250)).run();
  } catch (x) { console.error(x); }
}

async function remMenu(env, id) {
  await seed(env);
  const on = await env.DB.prepare("SELECT 1 FROM users WHERE chat_id = ?").bind(id).first();
  const { results } = await env.DB.prepare("SELECT * FROM reminders WHERE chat_id = ? ORDER BY time").bind(id).all();
  return {
    text: "Eslatmalar: " + (on ? "yoqilgan" : "o‘chirilgan") + "\nO‘zgartirish uchun eslatmani bosing. Vaqtlar Toshkent bo‘yicha.",
    markup: { inline_keyboard: [
      ...results.map(r => [btn(KINDS[r.kind].name + " — " + r.time, "r:" + r.id)]),
      [btn("➕ Qo‘shish", "radd"), btn(on ? "🔕 O‘chirish" : "🔔 Yoqish", on ? "roff" : "ron")],
      BACK,
    ] },
  };
}

const ASK_TIME = "Vaqtni yozing (05:00 dan 23:00 gacha). Masalan: 07:30";

async function remPress(env, id, key, send) {
  const run = (q, ...a) => env.DB.prepare(q).bind(...a).run();
  const menu = async () => { const m = await remMenu(env, id); return send(m.text, m.markup); };
  const [cmd, arg] = key.split(":");
  if (cmd === "ron") await run("INSERT OR IGNORE INTO users (chat_id) VALUES (?)", id);
  if (cmd === "roff") await run("DELETE FROM users WHERE chat_id = ?", id);
  if (cmd === "rdel") await run("DELETE FROM reminders WHERE id = ? AND chat_id = ?", +arg, id);
  if (cmd === "r") {
    return send("Nima qilamiz?", { inline_keyboard: [[btn("🕒 Vaqtni o‘zgartirish", "rtime:" + +arg), btn("🗑 O‘chirish", "rdel:" + +arg)], [btn("‹ Eslatmalar", "rem")]] });
  }
  if (cmd === "radd") {
    return send("Qaysi eslatma?", { inline_keyboard: [Object.keys(KINDS).map(k => btn(KINDS[k].name, "rnew:" + k)), [btn("‹ Eslatmalar", "rem")]] });
  }
  if (cmd === "rtime" || cmd === "rnew") {
    await run("INSERT OR REPLACE INTO asking VALUES (?, ?)", id, key);
    return send(ASK_TIME);
  }
  return menu();
}

// Vaqt kutilayotgan bo‘lsa, yozilgan matnni qabul qiladi
async function setTime(env, id, text) {
  const a = await env.DB.prepare("SELECT action FROM asking WHERE chat_id = ?").bind(id).first();
  if (!a) return false;
  const m = text.trim().match(/^(\d{1,2})[:.](\d{2})$/);
  const time = m && m[1].padStart(2, "0") + ":" + m[2];
  if (!time || +m[2] > 59 || time < "05:00" || time > "23:00") return ASK_TIME;
  const [cmd, arg] = a.action.split(":");
  await env.DB.prepare("DELETE FROM asking WHERE chat_id = ?").bind(id).run();
  if (cmd === "rtime") {
    await env.DB.prepare("UPDATE reminders SET time = ? WHERE id = ? AND chat_id = ?").bind(time, +arg, id).run();
  } else if (KINDS[arg]) {
    const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM reminders WHERE chat_id = ?").bind(id).first();
    if (c.n >= 6) return "Ko‘pi bilan 6 ta eslatma qo‘yish mumkin.";
    await env.DB.prepare("INSERT INTO reminders (chat_id, kind, time) VALUES (?, ?, ?)").bind(id, arg, time).run();
  }
  return "Saqlandi: " + time;
}

// «Bajardim»: har bir tasdiq uchun ilovada alohida yozuv bo‘lishi kerak
async function confirmDone(env, q) {
  const id = q.message.chat.id;
  const [, remId, date] = q.data.split(":");
  const alert = text => api(env, "answerCallbackQuery", { callback_query_id: q.id, text, show_alert: true });
  await table(env);
  const row = await env.DB.prepare("SELECT * FROM remlog WHERE rem_id = ? AND date = ? AND chat_id = ?").bind(+remId, date, id).first();
  if (!row) return alert("Eslatma topilmadi.");
  if (row.done) return alert("Allaqachon tasdiqlangan ✅");
  if (date !== day()) return alert("Muddati o‘tgan. Bu kun uchun streak kuygan.");
  const data = await load(env, id);
  const fresh = data.s?.date === day();
  const have = {
    water: totals(data, day()).w,
    sport: fresh ? data.info?.sport?.length || 0 : 0,
    food: (fresh ? data.info?.food?.length || 0 : 0) + data.inbox.filter(x => x.type === "food" && x.date === day()).length,
  }[row.kind];
  const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM remlog WHERE chat_id = ? AND date = ? AND kind = ? AND done = 1").bind(id, date, row.kind).first();
  if (have <= c.n) return alert("Siz eslatmani hali bajarmagansiz. Avval ilovada bajaring, keyin «Bajardim» ni bosing.");
  await env.DB.prepare("UPDATE remlog SET done = 1 WHERE rem_id = ? AND date = ?").bind(+remId, date).run();
  await api(env, "answerCallbackQuery", { callback_query_id: q.id, text: "Qabul qilindi ✅" });
  return api(env, "editMessageText", { chat_id: id, message_id: q.message.message_id, text: KINDS[row.kind].name + ": bajarildi ✅" });
}

async function load(env, id) {
  const s = await env.DB.prepare("SELECT * FROM stats WHERE chat_id = ?").bind(id).first();
  const i = await env.DB.prepare("SELECT data FROM info WHERE chat_id = ?").bind(id).first();
  const { results } = await env.DB.prepare("SELECT * FROM inbox WHERE chat_id = ?").bind(id).all();
  return { s, info: i ? JSON.parse(i.data) : null, inbox: results };
}

// Ilovadagi ma’lumot + botda yozilib, hali ilovaga o‘tmagani
function totals({ info, inbox }, date) {
  const row = info?.week?.find(r => r.d === date) || { e: 0, s: 0, w: 0 };
  const mine = inbox.filter(x => x.date === date);
  return {
    e: row.e + mine.reduce((t, x) => t + (x.type === "food" ? x.kcal : 0), 0),
    s: row.s,
    w: row.w + mine.filter(x => x.type === "water").length,
  };
}

// Oilaviy reyting: faqat bir xil oila kodidagilar bir-birini ko‘radi (ism, rasm, streak)
async function family(env, id, m) {
  const code = String(m?.family || "");
  if (!/^[A-Z0-9]{8}$/.test(code)) {
    await env.DB.prepare("DELETE FROM members WHERE chat_id = ?").bind(id).run();
    return [];
  }
  const avatar = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{1,40000}$/.test(m.avatar) || /^https:\/\/t\.me\/[\w\-.\/]{1,300}$/.test(m.avatar) ? m.avatar : "";
  await env.DB.prepare("INSERT OR REPLACE INTO members VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(id, code, String(m.name || "Ismsiz").slice(0, 24), avatar, day(), Math.max(0, Math.round(m.streak) || 0), Math.sign(m.ok) || 0).run();
  await env.DB.prepare("INSERT OR REPLACE INTO results VALUES (?, ?, ?)")
    .bind(id, Math.max(0, Math.round(m.best) || 0), Math.max(0, Math.round(m.logged) || 0)).run();
  await milestone(env, id, code, String(m.name || "Ismsiz").slice(0, 24), Math.round(m.streak) || 0);
  return ranking(env, id, code);
}

async function ranking(env, id, code) {
  const { results } = await env.DB.prepare(
    "SELECT m.*, r.best, r.logged FROM members m LEFT JOIN results r ON r.chat_id = m.chat_id WHERE m.family = ? LIMIT 30").bind(code).all();
  // streak ustuni: o‘sha kungacha bo‘lgan kunlar; ok: 1 bajarildi, -1 me’yordan oshdi
  const open = await env.DB.prepare("SELECT l.chat_id, l.date FROM remlog l JOIN members m ON m.chat_id = l.chat_id WHERE m.family = ? AND l.done = 0 AND l.date >= ?").bind(code, day(1)).all();
  const skipped = (chat, date) => open.results.some(x => x.chat_id === chat && x.date === date);
  const count = r => {
    if (r.date !== day() && r.date !== day(1)) return 0;
    const full = r.ok === 1 && !skipped(r.chat_id, r.date);
    if (r.date === day(1)) return full ? r.streak + 1 : 0;
    if (r.ok === -1) return 0;
    return (skipped(r.chat_id, day(1)) ? 0 : r.streak) + (full ? 1 : 0);
  };
  return results.map(r => ({
    me: r.chat_id === id, name: r.name, avatar: r.avatar, best: r.best || 0, logged: r.logged || 0,
    streak: count(r),
  })).sort((a, b) => b.streak - a.streak || b.best - a.best);
}

async function familyView(env, id) {
  const me = await env.DB.prepare("SELECT family FROM members WHERE chat_id = ?").bind(id).first();
  if (!me) return "Siz hali oilaga qo‘shilmagansiz.\n\nIlovani oching: Profil → Yangi oila yaratish (yoki oila kodini yozib, Qo‘shilish).";
  const list = await ranking(env, id, me.family);
  return "Oilam: reyting\n\n" + list.map((m, i) =>
    (["🥇", "🥈", "🥉"][i] || (i + 1) + ".") + " " + m.name + (m.me ? " (siz)" : "") +
    "\n🔥 Streak: " + m.streak + " kun\nEng uzun: " + m.best + " kun\nOvqat yozilgan: " + m.logged + " kun").join("\n\n") +
    "\n\nOila kodi: " + me.family;
}

const OPEN = "Ma’lumot hali kelmagan. Ilovani bir marta oching.";

async function report(env, id) {
  const data = await load(env, id);
  const { s } = data;
  if (!s) return OPEN;
  const fresh = s.date === day();
  const t = totals(data, day());
  const eaten = data.info ? t.e : (fresh ? s.eaten : 0);
  const burned = data.info ? t.s : (fresh ? s.burned : 0);
  const left = s.day_limit - eaten + burned;
  return "Bugun:\nYeyildi: " + eaten + " kkal\nSportda yoqildi: " + burned +
    " kkal\nKunlik me’yor: " + s.day_limit + " kkal\n" +
    (left >= 0 ? "Qoldi: " + left : "Me’yordan oshdi: " + (-left)) + " kkal\nSuv: " + t.w + " stakan";
}

async function weight(env, id) {
  const { info } = await load(env, id);
  if (!info?.weight) return OPEN;
  const diff = +(info.weight - info.start).toFixed(1);
  return "Hozirgi vazn: " + info.weight + " kg\nBoshlang‘ich: " + info.start + " kg\nO‘zgarish: " +
    (diff > 0 ? "+" : "") + diff + " kg" + (info.goal ? "\nMaqsad: " + info.goal + " kg" : "");
}

async function workout(env, id) {
  const { s, info } = await load(env, id);
  if (!info || s.date !== day()) return "Bugungi mashq hali kelmagan. Ilovani bir marta oching.";
  const done = info.sport.map(x => "- " + x.name + ": " + x.kcal + " kkal").join("\n") || "hali yozilmagan";
  const plan = info.tasks.map(x => (x.done ? "[x] " : "[ ] ") + x.name).join("\n") || "vazifa yo‘q";
  return "Bajarilgan sport:\n" + done + "\n\nBugungi reja:\n" + plan;
}

async function week(env, id) {
  const data = await load(env, id);
  if (!data.info) return OPEN;
  const rows = [6, 5, 4, 3, 2, 1, 0].map(n => ({ date: day(n), ...totals(data, day(n)) }));
  const used = rows.filter(r => r.e);
  return "Haftalik hisobot (yeyildi / sport / suv):\n" +
    rows.map(r => r.date.slice(8) + "." + r.date.slice(5, 7) + ": " + r.e + " / " + r.s + " kkal / " + r.w).join("\n") +
    "\n\nO‘rtacha yeyilgan: " + (used.length ? Math.round(used.reduce((t, r) => t + r.e, 0) / used.length) : 0) +
    " kkal\nHaftada sport: " + rows.reduce((t, r) => t + r.s, 0) + " kkal";
}

async function foodList(env, id) {
  const { info, inbox, s } = await load(env, id);
  const items = [...(info && s.date === day() ? info.food || [] : []), ...inbox.filter(x => x.type === "food" && x.date === day())];
  return "Bugun yeyilganlar:\n" + (items.map(x => "- " + (x.meal || "Tamaddi") + ": " + x.name + ", " + x.kcal + " kkal").join("\n") || "hali yozuv yo‘q");
}

async function water(env, id) {
  return "Bugun ichilgan suv: " + totals(await load(env, id), day()).w + " stakan";
}

async function profile(env, id) {
  const data = await load(env, id);
  const i = data.info;
  if (!i?.begin) return OPEN;
  const n = Math.round((Date.parse(day()) - Date.parse(i.begin)) / 86400000) + 1;
  return "Profil\n\nBoshlangan sana: " + i.begin.split("-").reverse().join(".") +
    "\nDavomiyligi: " + n + " kun\nOvqat yozilgan kunlar: " + i.logged +
    "\nBajarilgan vazifalar: " + i.done + "\n\n" + await weight(env, id);
}

const VIEWS = { food: foodList, sport: workout, weight, water, week, profile: () => "Profil bo‘limi:", me: profile, family: familyView, kcal: report };

async function press(env, q) {
  if (q.message?.chat?.type === "private" && q.data.startsWith("done:")) return confirmDone(env, q);
  await api(env, "answerCallbackQuery", { callback_query_id: q.id });
  if (q.message?.chat?.type !== "private") return;
  const id = q.message.chat.id;
  const key = q.data;
  const send = (text, markup) => api(env, "sendMessage", { chat_id: id, text, reply_markup: markup });
  await table(env);
  await env.DB.prepare("DELETE FROM asking WHERE chat_id = ?").bind(id).run();
  if (key === "menu") return send("Bo‘limni tanlang:", SECTIONS);
  if (key.startsWith("scan:")) {
    // O‘chirib olinadi, shunda ikki marta bosilsa ham bir marta qo‘shiladi
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS scans (id INTEGER PRIMARY KEY AUTOINCREMENT, chat_id INTEGER, items TEXT)").run();
    const row = await env.DB.prepare("DELETE FROM scans WHERE id = ? AND chat_id = ? RETURNING items").bind(+key.slice(5), id).first();
    if (!row) return send("Bu rasm allaqachon qo‘shilgan.");
    for (const x of JSON.parse(row.items)) await addItem(env, id, "food", x.name, x.kcal);
    return send("Kundalikka qo‘shildi.");
  }
  if (key.startsWith("cheer:")) return cheer(env, id, +key.slice(6), send);
  if (key === "add") return send(await reply(env, id, FOOD), KEYBOARD);
  await table(env);
  await env.DB.prepare("DELETE FROM waiting WHERE chat_id = ?").bind(id).run();
  if (/^(rem|radd|ron|roff|r:|rtime:|rnew:|rdel:)/.test(key)) return remPress(env, id, key, send);
  if (key === "drink") {
    return send(await reply(env, id, WATER), { inline_keyboard: INSIDE.water });
  }
  if (VIEWS[key]) return send(await VIEWS[key](env, id), { inline_keyboard: INSIDE[key] || [BACK] });
}

function addItem(env, id, type, name, kcal) {
  const h = now().getUTCHours();
  const meal = h >= 4 && h < 11 ? "Nonushta" : h >= 11 && h < 16 ? "Tushlik" : h >= 17 && h < 22 ? "Kechki ovqat" : "Tamaddi";
  return env.DB.prepare("INSERT INTO inbox (chat_id, date, type, name, kcal, meal) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(id, day(), type, name, kcal, meal).run();
}

async function reply(env, id, text) {
  await table(env);
  const wait = on => env.DB.prepare(on ? "INSERT OR IGNORE INTO waiting VALUES (?)" : "DELETE FROM waiting WHERE chat_id = ?").bind(id).run();
  if (text === FOOD) {
    await wait(true);
    return "Ovqat nomi va kaloriyasini yozing. Masalan: non 160";
  }
  const actions = { [BUTTON]: report, [WEIGHT]: weight, [WORKOUT]: workout, [WEEK]: week };
  if (actions[text]) {
    await wait(false);
    return actions[text](env, id);
  }
  if (text === WATER) {
    await wait(false);
    await addItem(env, id, "water", "", 0);
    return "Qo‘shildi. Bugun: " + totals(await load(env, id), day()).w + " stakan suv.";
  }
  if (!await env.DB.prepare("SELECT 1 FROM waiting WHERE chat_id = ?").bind(id).first()) return "Pastdagi tugmalardan birini tanlang.";
  const m = text.trim().match(/^(.{1,60}?)\s+(\d{1,4})\s*(kkal)?$/i);
  if (!m || !+m[2]) return "Tushunmadim. Nomi va kaloriyasini shunday yozing: non 160";
  await addItem(env, id, "food", m[1], +m[2]);
  await wait(false);
  return "Qo‘shildi: " + m[1] + ", " + m[2] + " kkal. Ilovani ochganingizda kundalikka tushadi.";
}

// Rasmdan kaloriya (Gemini). Har kishiga kuniga 5 ta.
async function photo(request, env) {
  const out = (data, status = 200) => Response.json(data, { status, headers: CORS });
  const d = await request.json();
  const id = await userId(env, d.initData);
  if (!id) return out({ error: "Ilovani Telegram ichida oching." }, 403);
  if (!env.GEMINI_KEY) return out({ error: "GEMINI_KEY sozlanmagan." }, 500);
  if (typeof d.image !== "string" || !d.image || d.image.length > 1500000) return out({ error: "Rasm yaroqsiz." }, 400);
  const r = await scan(env, id, d.image);
  return out(r, r.status || 200);
}

// Ilova va bot uchun umumiy hisoblash (kunlik limit ham umumiy)
async function scan(env, id, image) {
  if (!env.GEMINI_KEY) return { error: "GEMINI_KEY sozlanmagan.", status: 500 };
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS photos (chat_id INTEGER, date TEXT, n INTEGER, PRIMARY KEY (chat_id, date))").run();
  await ceoTables(env);
  const ceo = isCeo(env, id);
  if (await blocked(env, id)) return { error: "Siz bloklangansiz.", status: 403 };
  const limit = ceo ? 1000000 : await photoLimit(env);
  // Avval joy band qilinadi, shunda bir vaqtdagi so‘rovlar limitdan oshmaydi
  const used = await env.DB.prepare("INSERT INTO photos VALUES (?, ?, 1) ON CONFLICT(chat_id, date) DO UPDATE SET n = n + 1 WHERE n < ? RETURNING n").bind(id, day(), limit).first();
  if (!used) return { error: "Bugungi " + limit + " ta rasm tugadi. Ertaga yana urinib ko‘ring.", status: 429 };
  const refund = () => env.DB.prepare("UPDATE photos SET n = n - 1 WHERE chat_id = ? AND date = ?").bind(id, day()).run();
  try {
    // Birinchi model band bo‘lsa, zaxira model sinab ko‘riladi
    let res, fail = "";
    for (const [model, ms] of [[env.GEMINI_MODEL || "gemini-3.5-flash-lite", 10000], ["gemini-3.6-flash", 8000], ["gemini-3.8-flash", 6000]]) {
      try {
        res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
          signal: AbortSignal.timeout(ms),
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_KEY },
      body: JSON.stringify({
        contents: [{ parts: [
          { inline_data: { mime_type: "image/jpeg", data: image } },
          { text: 'Rasmdagi ovqatlarni aniqla (o‘zbek taomlari ham bo‘lishi mumkin). Faqat JSON qaytar: {"items":[{"name":"o‘zbekcha nom","grams":porsiya grammi,"kcal100":100 grammdagi kkal}]}. Ovqat bo‘lmasa items bo‘sh bo‘lsin.' },
        ] }],
        generationConfig: { responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "low" } },
      }),
        });
        if (res.ok) break;
        fail += model + ": " + res.status + " " + ((await res.json().catch(() => null))?.error?.message || "").slice(0, 80) + "; ";
      } catch (e) {
        res = null;
        fail += model + ": " + e.message.slice(0, 80) + "; ";
      }
    }
    if (!res?.ok) throw new Error(fail);
    const j = await res.json();
    const items = (JSON.parse(j.candidates[0].content.parts.map(p => p.text || "").join("")).items || []).slice(0, 8)
      .map(x => ({ name: String(x.name).slice(0, 40), grams: Math.round(x.grams) || 0, kcal100: Math.round(x.kcal100) || 0 }));
    return { items, left: ceo ? null : Math.max(0, limit - used.n) };
  } catch (e) {
    await refund();
    await logError(env, "/photo", e);
    return { error: "Rasmni hisoblab bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.\nSabab: " + String(e.message).slice(0, 300), status: 502 };
  }
}

// Botga yuborilgan rasm
async function botPhoto(env, id, sizes) {
  const send = (text, markup) => api(env, "sendMessage", { chat_id: id, text, reply_markup: markup });
  const size = sizes.filter(p => Math.max(p.width, p.height) <= 1280).pop() || sizes[0];
  const file = await (await api(env, "getFile", { file_id: size.file_id })).json();
  const res = await fetch("https://api.telegram.org/file/bot" + env.BOT_TOKEN + "/" + file.result.file_path);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const r = await scan(env, id, btoa(bin));
  if (r.error) return send(r.error);
  if (!r.items.length) return send("Rasmda ovqat topilmadi.");
  const items = r.items.map(x => ({ name: x.name + ", " + x.grams + " g", kcal: Math.round(x.grams * x.kcal100 / 100) }));
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS scans (id INTEGER PRIMARY KEY AUTOINCREMENT, chat_id INTEGER, items TEXT)").run();
  const row = await env.DB.prepare("INSERT INTO scans (chat_id, items) VALUES (?, ?) RETURNING id").bind(id, JSON.stringify(items)).first();
  await send("Taxminiy hisob:\n" + items.map(x => "- " + x.name + ": " + x.kcal + " kkal").join("\n") + (r.left === null ? "" : "\nBugun yana " + r.left + " ta rasm qoldi."),
    { inline_keyboard: [[btn("✅ Kundalikka qo‘shish", "scan:" + row.id)]] });
}

// Har kuni 21:00 da kechki xulosa
async function evening(env) {
  const t = now().toISOString().slice(11, 16);
  if (t < "21:00" || t >= "21:30") return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS summaries (chat_id INTEGER, date TEXT, PRIMARY KEY (chat_id, date))").run();
  const { results } = await env.DB.prepare("SELECT chat_id FROM users WHERE chat_id NOT IN (SELECT chat_id FROM summaries WHERE date = ?) LIMIT 10").bind(day()).all();
  for (const { chat_id } of results) {
    await env.DB.prepare("INSERT OR IGNORE INTO summaries VALUES (?, ?)").bind(chat_id, day()).run();
    const { info } = await load(env, chat_id);
    const streak = info?.streak?.date === day() ? "\nStreak (kechagacha): " + info.streak.prev + " kun" : "";
    await api(env, "sendMessage", { chat_id, text: "Kechki xulosa\n\n" + await report(env, chat_id) + streak });
  }
}

// Oilaga streak xabari va dalda tugmasi
async function milestone(env, id, code, name, streak) {
  const level = [30, 14, 7, 3].find(n => streak >= n);
  if (!level) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS milestones (chat_id INTEGER, level INTEGER, PRIMARY KEY (chat_id, level))").run();
  const added = await env.DB.prepare("INSERT OR IGNORE INTO milestones VALUES (?, ?)").bind(id, level).run();
  if (!added.meta.changes) return;
  const { results } = await env.DB.prepare("SELECT m.chat_id FROM members m JOIN users u ON u.chat_id = m.chat_id WHERE m.family = ? AND m.chat_id != ? LIMIT 30").bind(code, id).all();
  for (const r of results) {
    await api(env, "sendMessage", { chat_id: r.chat_id, text: "🔥 " + name + " " + level + " kunlik streakka yetdi!",
      reply_markup: { inline_keyboard: [[btn("👏 Dalda berish", "cheer:" + id)]] } });
  }
}

async function cheer(env, from, to, send) {
  const same = await env.DB.prepare("SELECT a.name FROM members a JOIN members b ON a.family = b.family WHERE a.chat_id = ? AND b.chat_id = ?").bind(from, to).first();
  if (!same) return send("Bu foydalanuvchi oilangizda emas.");
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS cheers (sender INTEGER, target INTEGER, date TEXT, PRIMARY KEY (sender, target, date))").run();
  const added = await env.DB.prepare("INSERT OR IGNORE INTO cheers VALUES (?, ?, ?)").bind(from, to, day()).run();
  if (!added.meta.changes) return send("Bugun dalda yuborgansiz.");
  await api(env, "sendMessage", { chat_id: to, text: "👏 " + same.name + " sizga dalda yubordi. Davom eting!" });
  return send("Dalda yuborildi.");
}

// CEO paneli. CEO — Cloudflare'dagi ADMIN_ID egasi.
const isCeo = (env, id) => String(id) === String(env.ADMIN_ID || "").trim();
const DENY = "Kechirasiz, bu faqat admin uchun.";

async function ceoTables(env) {
  await env.DB.batch([
    "CREATE TABLE IF NOT EXISTS blocked (chat_id INTEGER PRIMARY KEY)",
    "CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)",
    "CREATE TABLE IF NOT EXISTS drafts (id INTEGER PRIMARY KEY, text TEXT)",
    "CREATE TABLE IF NOT EXISTS outbox (id INTEGER PRIMARY KEY AUTOINCREMENT, chat_id INTEGER, text TEXT)",
  ].map(q => env.DB.prepare(q)));
}
const blocked = async (env, id) => !isCeo(env, id) && !!await env.DB.prepare("SELECT 1 FROM blocked WHERE chat_id = ?").bind(id).first();
const photoLimit = async env => +(await env.DB.prepare("SELECT value FROM settings WHERE key = 'limit'").first())?.value || 5;
const EVERYONE = "(SELECT chat_id FROM users UNION SELECT chat_id FROM stats)";
const CEO_MENU = { inline_keyboard: [
  [btn("📊 Statistika", "ceo:stat"), btn("👥 Foydalanuvchilar", "ceo:list")],
  [btn("📣 E‘lon yuborish", "ceo:ask"), btn("📷 Rasm limiti", "ceo:limit")],
  [btn("🩺 Bot holati", "ceo:status")],
] };

async function ceoPress(env, id, key, send) {
  const [, act, arg] = key.split(":");
  const run = (q, ...a) => env.DB.prepare(q).bind(...a).run();
  const one = async q => (await env.DB.prepare(q).first()).n;
  if (act !== "send") await run("DELETE FROM drafts WHERE id = 1");
  if (act === "stat") {
    const all = await one("SELECT COUNT(*) AS n FROM " + EVERYONE);
    const today = (await env.DB.prepare("SELECT COUNT(*) AS n FROM stats WHERE date = ?").bind(day()).first()).n;
    const fam = await one("SELECT COUNT(DISTINCT family) AS n FROM members");
    const ban = await one("SELECT COUNT(*) AS n FROM blocked");
    return send("CEO statistikasi\n\nFoydalanuvchilar: " + all + "\nBugun ilovaga kirgan: " + today + "\nOilalar: " + fam + "\nBloklangan: " + ban, CEO_MENU);
  }
  if (act === "list") {
    const { results } = await env.DB.prepare("SELECT chat_id FROM " + EVERYONE + " ORDER BY chat_id DESC LIMIT 15").all();
    const rows = [];
    for (const r of results) {
      const c = (await (await api(env, "getChat", { chat_id: r.chat_id })).json()).result;
      rows.push([btn([c?.first_name, c?.username && "@" + c.username].filter(Boolean).join(" ") || String(r.chat_id), "ceo:user:" + r.chat_id)]);
    }
    return send("Foydalanuvchilar (15 tagacha):", { inline_keyboard: rows });
  }
  if (act === "user" || act === "ban" || act === "unban") {
    if (act === "ban" && !isCeo(env, arg)) await run("INSERT OR IGNORE INTO blocked VALUES (?)", +arg);
    if (act === "unban") await run("DELETE FROM blocked WHERE chat_id = ?", +arg);
    const ban = await blocked(env, +arg);
    return send("ID: " + arg + "\nHolati: " + (ban ? "bloklangan" : "faol"), { inline_keyboard: [[btn(ban ? "Blokdan chiqarish" : "Bloklash", "ceo:" + (ban ? "unban:" : "ban:") + arg)]] });
  }
  if (act === "limit") {
    if (arg) await run("INSERT OR REPLACE INTO settings VALUES ('limit', ?)", arg);
    return send("Kunlik rasm limiti: " + await photoLimit(env) + " ta (CEO uchun cheksiz).", { inline_keyboard: [["3", "5", "10", "20"].map(n => btn(n, "ceo:limit:" + n))] });
  }
  if (act === "ask") {
    await run("INSERT OR REPLACE INTO drafts VALUES (1, NULL)");
    return send("E‘lon matnini yozib yuboring.", { inline_keyboard: [[btn("Bekor qilish", "ceo:cancel")]] });
  }
  if (act === "send") {
    const d = await env.DB.prepare("DELETE FROM drafts WHERE id = 1 RETURNING text").first();
    if (!d?.text) return send("Yuboriladigan e‘lon yo‘q.", CEO_MENU);
    await run("INSERT INTO outbox (chat_id, text) SELECT chat_id, ? FROM " + EVERYONE + " WHERE chat_id NOT IN (SELECT chat_id FROM blocked)", d.text);
    return send("E‘lon navbatga qo‘yildi. Daqiqasiga 20 kishiga yuboriladi.", CEO_MENU);
  }
  if (act === "status") return send(await status(env, id), CEO_MENU);
  return send("CEO paneli", CEO_MENU);
}

// Fikr va takliflar (anonim yoki ism bilan)
SECTIONS.inline_keyboard.push([btn("💬 Fikr yuborish", "fb:menu")]);
const FB_PICK = { inline_keyboard: [[btn("👤 Ismim bilan", "fb:name"), btn("🕶 Anonim", "fb:anon")], [btn("Bekor qilish", "fb:cancel")]] };
const fbTables = env => env.DB.batch([
  "CREATE TABLE IF NOT EXISTS fbstate (chat_id INTEGER PRIMARY KEY, anon INTEGER)",
  "CREATE TABLE IF NOT EXISTS fbcount (chat_id INTEGER, date TEXT, n INTEGER, PRIMARY KEY (chat_id, date))",
].map(q => env.DB.prepare(q)));
const fbClear = (env, id) => env.DB.prepare("DELETE FROM fbstate WHERE chat_id = ?").bind(id).run();

async function fbPress(env, id, key, send) {
  await fbClear(env, id);
  if (key === "fb:menu") return send("Fikringizni qanday yuborasiz? Anonim tanlasangiz, admin ismingizni ko‘rmaydi.", FB_PICK);
  if (key === "fb:cancel") return send("Bekor qilindi.");
  await env.DB.prepare("INSERT INTO fbstate VALUES (?, ?)").bind(id, key === "fb:anon" ? 1 : 0).run();
  return send("Fikringizni bitta xabar qilib yozing.", { inline_keyboard: [[btn("Bekor qilish", "fb:cancel")]] });
}

// true qaytsa, xabar fikr sifatida qabul qilingan
async function fbText(env, msg, send) {
  const id = msg.chat.id, text = msg.text;
  const state = await env.DB.prepare("SELECT anon FROM fbstate WHERE chat_id = ?").bind(id).first();
  if (!state) return false;
  await fbClear(env, id);
  if (text.startsWith("/") || [MENU, PROFILE].includes(text)) return false;
  const used = await env.DB.prepare("INSERT INTO fbcount VALUES (?, ?, 1) ON CONFLICT(chat_id, date) DO UPDATE SET n = n + 1 WHERE n < 3 RETURNING n").bind(id, day()).first();
  if (!used) { await send("Bugun 3 ta fikr yubordingiz. Ertaga yana yozishingiz mumkin."); return true; }
  const f = msg.from || {};
  const who = state.anon ? "Anonim" : [f.first_name, f.last_name, f.username && "@" + f.username, "(ID " + id + ")"].filter(Boolean).join(" ");
  const res = await api(env, "sendMessage", { chat_id: String(env.ADMIN_ID || "").trim(), text: "💬 Yangi fikr\nKimdan: " + who + "\n\n" + text.slice(0, 3500) });
  await send(res.ok ? "Rahmat! Fikringiz yuborildi." : "Yuborib bo‘lmadi. Keyinroq urinib ko‘ring.");
  return true;
}

// Webhook: CEO buyruqlari va bloklanganlar. true qaytsa, boshqa ishlov berilmaydi.
async function gate(env, update) {
  const q = update.callback_query, msg = q ? q.message : update.message;
  if (msg?.chat?.type !== "private") return false;
  const id = msg.chat.id;
  const send = (text, markup) => api(env, "sendMessage", { chat_id: id, text, reply_markup: markup });
  await table(env);
  await ceoTables(env);
  if (await blocked(env, id)) return true;
  await fbTables(env);
  if (q) {
    if (q.data.startsWith("fb:")) {
      await api(env, "answerCallbackQuery", { callback_query_id: q.id });
      await fbPress(env, id, q.data, send);
      return true;
    }
    await fbClear(env, id);
    if (!q.data.startsWith("ceo:")) return false;
    await api(env, "answerCallbackQuery", { callback_query_id: q.id });
    await (isCeo(env, id) ? ceoPress(env, id, q.data, send) : send(DENY));
    return true;
  }
  const text = msg.text || "";
  if (text === "/fikr") { await fbPress(env, id, "fb:menu", send); return true; }
  if (text && await fbText(env, msg, send)) return true;
  if (text === "/id") { await send("Sizning ID: " + id); return true; }
  if (text.startsWith("/ceo") || text.startsWith("/holat")) {
    if (!isCeo(env, id)) await send(DENY);
    else if (text.startsWith("/ceo")) await send("Assalomu alaykum, CEO!", CEO_MENU);
    else return false;
    return true;
  }
  if (!isCeo(env, id) || !text) return false;
  const draft = await env.DB.prepare("SELECT 1 FROM drafts WHERE id = 1").first();
  if (!draft) return false;
  if (text.startsWith("/") || [MENU, PROFILE].includes(text)) {
    await env.DB.prepare("DELETE FROM drafts WHERE id = 1").run();
    return false;
  }
  await env.DB.prepare("UPDATE drafts SET text = ? WHERE id = 1").bind(text).run();
  await send("E‘lon:\n\n" + text, { inline_keyboard: [[btn("Hammaga yuborish", "ceo:send"), btn("Bekor qilish", "ceo:cancel")]] });
  return true;
}

async function deliver(env) {
  await ceoTables(env);
  const { results } = await env.DB.prepare("SELECT * FROM outbox ORDER BY id LIMIT 20").all();
  for (const r of results) {
    await env.DB.prepare("DELETE FROM outbox WHERE id = ?").bind(r.id).run();
    await api(env, "sendMessage", { chat_id: r.chat_id, text: r.text });
  }
}

const app = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/setup") {
      const res = await api(env, "setWebhook", {
        url: url.origin + "/webhook",
        secret_token: await secretOf(env),
      });
      return new Response(await res.text());
    }

    if (url.pathname === "/photo" && request.method === "POST") return photo(request, env);

    if (url.pathname === "/sync" && request.method === "POST") {
      const d = await request.json();
      const id = await userId(env, d.initData);
      if (!id) return new Response("forbidden", { status: 403, headers: CORS });
      await table(env);
      await ceoTables(env);
      if (await blocked(env, id)) return new Response("blocked", { status: 403, headers: CORS });
      await env.DB.prepare("INSERT OR REPLACE INTO stats VALUES (?, ?, ?, ?, ?)")
        .bind(id, String(d.date), Math.round(d.eaten) || 0, Math.round(d.burned) || 0, Math.round(d.limit) || 0).run();
      if (d.info) {
        await env.DB.prepare("INSERT OR REPLACE INTO info VALUES (?, ?)").bind(id, JSON.stringify(d.info)).run();
      }
      for (const n of d.ack || []) {
        await env.DB.prepare("DELETE FROM inbox WHERE id = ? AND chat_id = ?").bind(n, id).run();
      }
      const { results } = await env.DB.prepare("SELECT id, date, type, name, kcal, meal FROM inbox WHERE chat_id = ?").bind(id).all();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS invites (chat_id INTEGER PRIMARY KEY, family TEXT)").run();
      // Taklif faqat profili bor ilovaga bir marta beriladi
      const invite = d.member ? await env.DB.prepare("DELETE FROM invites WHERE chat_id = ? RETURNING family").bind(id).first() : null;
      // member yubormagan eski ilova oiladan chiqarib yubormasin
      const board = d.member ? await family(env, id, d.member) : undefined;
      const since = day(60);
      const missed = await env.DB.prepare("SELECT DISTINCT date FROM remlog WHERE chat_id = ? AND done = 0 AND date < ? AND date >= ?").bind(id, day(), since).all();
      const pend = await env.DB.prepare("SELECT COUNT(*) AS n FROM remlog WHERE chat_id = ? AND done = 0 AND date = ?").bind(id, day()).first();
      return Response.json({ join: invite?.family, inbox: results, board, missed: missed.results.map(r => r.date), pend: { date: day(), n: pend.n } }, { headers: CORS });
    }

    if (url.pathname === "/webhook" && request.method === "POST") {
      const given = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
      if (given !== await secretOf(env)) return new Response("forbidden", { status: 403 });

      const update = await request.json();
      if (await gate(env, update)) return new Response("ok");
      if (update.callback_query) {
        await press(env, update.callback_query);
        return new Response("ok");
      }
      const msg = update.message;
      if (msg?.chat?.type === "private" && msg.photo) {
        await table(env);
        ctx.waitUntil((async () => {
        const say = text => api(env, "sendMessage", { chat_id: msg.chat.id, text });
        await say("Rasm qabul qilindi, hisoblanmoqda…");
        try {
          await botPhoto(env, msg.chat.id, msg.photo);
        } catch (e) {
          await logError(env, "bot-photo", e);
          await say("Xato: " + String(e.message || e).replaceAll(env.BOT_TOKEN, "***").slice(0, 200));
        }
        })());
        return new Response("ok");
      }
      if (msg?.chat?.type === "private" && msg.text) {
        const id = msg.chat.id;
        const send = text => api(env, "sendMessage", { chat_id: id, text, reply_markup: KEYBOARD });
        await table(env);
        const known = msg.text.startsWith("/") || [MENU, PROFILE].includes(msg.text);
        if (known) await env.DB.prepare("DELETE FROM asking WHERE chat_id = ?").bind(id).run();
        const timed = !known && await setTime(env, id, msg.text);
        if (timed) {
          await send(timed);
          if (timed !== ASK_TIME) {
            const m = await remMenu(env, id);
            await api(env, "sendMessage", { chat_id: id, text: m.text, reply_markup: m.markup });
          }
        } else if (msg.text.startsWith("/holat")) {
          await send(await status(env, id));
        } else if (/^\/start join_[A-Z0-9]{8}$/.test(msg.text)) {
          await env.DB.prepare("INSERT OR IGNORE INTO users (chat_id) VALUES (?)").bind(id).run();
          await env.DB.prepare("CREATE TABLE IF NOT EXISTS invites (chat_id INTEGER PRIMARY KEY, family TEXT)").run();
          await env.DB.prepare("INSERT OR REPLACE INTO invites VALUES (?, ?)").bind(id, msg.text.slice(-8)).run();
          await send("Siz oilaga taklif qilindingiz. Qo‘shilish uchun ilovani menyu tugmasidan oching. Oiladagilar ismingiz, rasmingiz va streakingizni ko‘radi.");
        } else if (msg.text.startsWith("/start")) {
          await env.DB.prepare("INSERT OR IGNORE INTO users (chat_id) VALUES (?)").bind(id).run();
          await send("Fit 30 ga xush kelibsiz! Eslatmalarni to‘xtatish uchun /stop yozing.");
        } else if (msg.text.startsWith("/stop")) {
          await env.DB.prepare("DELETE FROM users WHERE chat_id = ?").bind(id).run();
          await send("Eslatmalar to‘xtatildi.");
        } else if (msg.text === PROFILE) {
          await table(env);
          await env.DB.prepare("DELETE FROM waiting WHERE chat_id = ?").bind(id).run();
          await api(env, "sendMessage", { chat_id: id, text: "Profil bo‘limi:", reply_markup: { inline_keyboard: PROFILE_ROWS } });
        } else if (msg.text === MENU) {
          await api(env, "sendMessage", { chat_id: id, text: "Bo‘limni tanlang:", reply_markup: SECTIONS });
        } else {
          await send(await reply(env, id, msg.text));
        }
      }
      return new Response("ok");
    }

    return new Response("Fit 30 bot ishlayapti");
  },

  // Cron: * * * * * (har daqiqada)
  async scheduled(event, env) {
    await table(env);
    await env.DB.prepare("INSERT INTO cronlog VALUES (1, ?, '') ON CONFLICT(id) DO UPDATE SET at = excluded.at").bind(stamp()).run();
    await seed(env);
    await deliver(env);
    await evening(env);
    const hm = t => new Date(t).toISOString().slice(11, 16);
    const to = hm(now());
    const from = hm(now().getTime() - 5 * 60000);
    if (from > to) return;
    const { results } = await env.DB.prepare(
      "SELECT r.id, r.chat_id, r.kind FROM reminders r JOIN users u ON u.chat_id = r.chat_id " +
      "WHERE r.time > ? AND r.time <= ? AND NOT EXISTS (SELECT 1 FROM remlog l WHERE l.rem_id = r.id AND l.date = ?) LIMIT 40")
      .bind(from, to, day()).all();
    for (const r of results) {
      const added = await env.DB.prepare("INSERT OR IGNORE INTO remlog VALUES (?, ?, ?, ?, 0)")
        .bind(r.id, day(), r.chat_id, r.kind).run();
      if (!added.meta.changes) continue;
      const res = await api(env, "sendMessage", {
        chat_id: r.chat_id, text: KINDS[r.kind].text + WARN,
        reply_markup: { inline_keyboard: [[btn("✅ Bajardim", "done:" + r.id + ":" + day())]] },
      });
      if (!res.ok) {
        await env.DB.prepare("UPDATE cronlog SET err = ? WHERE id = 1").bind(stamp() + " " + (await res.text()).slice(0, 200)).run();
        // Yetib bormagan eslatma streakni kuydirmasin
        await env.DB.prepare("DELETE FROM remlog WHERE rem_id = ? AND date = ?").bind(r.id, day()).run();
        if (res.status === 403) await env.DB.prepare("DELETE FROM users WHERE chat_id = ?").bind(r.chat_id).run();
      }
    }
  },
};

export default {
  async fetch(request, env, ctx) {
    try {
      return await app.fetch(request, env, ctx);
    } catch (e) {
      const path = new URL(request.url).pathname;
      await logError(env, path, e);
      // Telegram bir xil xabarni qayta-qayta yubormasligi uchun webhookga "ok"
      return new Response(path === "/webhook" ? "ok" : "error", { status: path === "/webhook" ? 200 : 500, headers: CORS });
    }
  },
  async scheduled(event, env) {
    try {
      await app.scheduled(event, env);
    } catch (e) {
      await logError(env, "cron", e);
    }
  },
};
