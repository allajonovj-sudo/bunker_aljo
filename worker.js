// BUNKER BOTI. Secretlar: BOT_TOKEN, SECRET, BOT_USERNAME (@ belgisiz), ADMIN_ID
import { DurableObject } from "cloudflare:workers";

const list = (s) => s.split("|");
// Kartalarni "|" bilan ajratib ko'paytiring
const C = {
  kasb: list("Jarroh|Fermer|Elektrik|Oshpaz|O'qituvchi|Quruvchi|Dasturchi|Santexnik|Veterinar|Haydovchi|Farmatsevt|Tikuvchi|Harbiy|Payvandchi|Psixolog|Agronom|Bloger|Muhandis|Hamshira|Duradgor"),
  fakt: list("Ot minishni biladi|3 ta tilda gapiradi|Qorong'idan qo'rqadi|Suv tozalashni biladi|Bir yil tog'da yashagan|Tez jahli chiqadi|Morze alifbosini biladi|Qo'ziqorinlarni yaxshi ajratadi|Uxlab yurib ketadi|Birinchi yordam kursini o'tgan|Radio yasay oladi|Qon ko'rsa hushidan ketadi|Suzishni bilmaydi|Juda yaxshi mergan|Sirni saqlay olmaydi|Asalari boqqan|Qulf ocha oladi|Xarita o'qiy oladi|Qattiq xurrak otadi|Sovun tayyorlay oladi"),
  soglik: list("Mutlaqo sog'lom|Qandli diabet|Astma|Ko'zi yaxshi ko'rmaydi|Allergiya (chang)|Oyog'i oqsaydi|Uyqusizlik|Yuqori qon bosimi|Kuchli immunitet|Bir qulog'i eshitmaydi|Migren|Sport ustasi"),
  xobbi: list("Baliq ovi|Bog'dorchilik|Shaxmat|Gitara chalish|Ovchilik|To'qish|Turizm|Pazandachilik|Rasm chizish|Kurash|Kitob o'qish|Radio havaskorligi"),
  bagaj: list("Dori qutisi|Urug'lar xaltasi|Asboblar to'plami|Chodir|Ov miltig'i|20 ta konserva|Quyosh paneli|Suv filtri|Gitara|Mushuk|Kitoblar sandig'i|Ratsiya"),
  maxsus: list("Bitta o'yinchi bilan bagaj almashing|Ovozingiz 2 ta hisoblanadi (1 marta)|Bitta ovozni bekor qiling|Birovning yopiq kartasini oching|Sog'lig'ingizni qayta torting|Bir raund chiqarilmaysiz|Birov bilan kasb almashing|Kasbingizni qayta torting|Bitta o'yinchini ovozdan mahrum qiling|Bagajingizni qayta torting"),
  bunker: list("6 oylik oziq-ovqat bor|Tibbiyot xonasi bor|Dizel generator bor|Suv qudug'i bor|Kichik issiqxona bor|Kutubxona bor|Aloqa uskunasi buzilgan|Kalamushlar bor|Qurol ombori bor|Ventilyatsiya nosoz"),
  fojia: list("Yadro urushi: tashqarida radiatsiya|Noma'lum virus tarqaldi|Ulkan toshqin shaharlarni yutdi|Asteroid urildi, osmonni chang qopladi|Yangi muzlik davri boshlandi|Vulqon kuli havoni zaharladi|Robotlar nazoratdan chiqdi|Kuchli qurg'oqchilik boshlandi|Zombi epidemiyasi|Quyosh chaqnashi elektrni o'chirdi"),
};
const NAMES = { kasb: "💼 Kasb", jy: "👤 Jins va yosh", fakt: "📌 Fakt", soglik: "❤️ Sog'liq", xobbi: "🎯 Xobbi", bagaj: "🎒 Bagaj", maxsus: "✨ Maxsus" };
const RPS = { t: "🪨 Tosh", q: "📄 Qog'oz", y: "✂️ Qaychi" };
const BEATS = { t: "y", q: "t", y: "q" };
const rnd = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const btn = (text, data) => [{ text, callback_data: data }];

async function tg(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  return r.json();
}
const send = (env, chat_id, text, keys) =>
  chat_id < 0 && chat_id > -100 ? null : tg(env, "sendMessage", { chat_id, text, parse_mode: "HTML", ...(keys && { reply_markup: { inline_keyboard: keys } }) });

export class Game extends DurableObject {
  queue = Promise.resolve();
  // Hodisalar navbat bilan bajariladi
  lock(fn) { const p = this.queue.then(fn); this.queue = p.catch(() => {}); return p; }
  handle(u) { return this.lock(() => this.onUpdate(u)); }
  alarm() { return this.lock(() => this.onTime()); }

  addStats(players, winners) {
    return this.lock(async () => {
      const s = (await this.ctx.storage.get("stats")) || { games: 0, p: {} };
      s.games++;
      for (const [id, name] of players) {
        const x = (s.p[id] ||= { name, g: 0, w: 0 });
        x.name = name; x.g++; if (winners.includes(id)) x.w++;
      }
      await this.ctx.storage.put("stats", s);
    });
  }
  getStats() { return this.ctx.storage.get("stats"); }

  save() { return this.ctx.storage.put("g", this.g); }
  alive() { return this.g.players.filter((p) => p.alive); }
  say(text, keys) { return send(this.env, this.g.chat, text, keys); }
  async phase(name, sec) {
    this.g.phase = name; this.g.acts = {};
    await this.save();
    await this.ctx.storage.setAlarm(Date.now() + sec * 1000);
    for (const p of this.alive().filter((x) => x.id < 0)) {
      const others = this.alive().filter((x) => x.id !== p.id);
      if (name === "vote") this.g.acts[p.id] = String(others[rnd(others.length)].id);
      if (name === "rps" && this.g.tied.includes(p.id)) this.g.acts[p.id] = "tqy"[rnd(3)];
      if (name === "open" && this.closed(p).length) {
        const k = this.closed(p)[rnd(this.closed(p).length)];
        this.g.acts[p.id] = k;
        await this.reveal(p, k);
      }
    }
    await this.save();
  }
  async end() { await this.ctx.storage.delete("g"); await this.ctx.storage.deleteAlarm(); }

  async onUpdate(u) {
    this.g = await this.ctx.storage.get("g");
    if (u.message) return this.command(u.message, u.gid);
    return this.button(u.callback_query);
  }

  async command(m, gid) {
    const [cmd] = m.text.split(/[\s@]/);
    const id = m.from.id, name = esc(m.from.first_name), g = this.g;
    const admin = String(id) === this.env.ADMIN_ID;
    if (m.chat.type === "private") {
      if (!g || g.phase !== "lobby") return send(this.env, id, "Hozir ro'yxat ochiq emas.");
      if (g.players.some((p) => p.id === id)) return send(this.env, id, "Siz ro'yxatdasiz.");
      if (g.players.length >= 16) return send(this.env, id, "Joy qolmadi (16/16).");
      g.players.push({ id, name, alive: true, open: [] });
      await this.save();
      await send(this.env, id, "✅ Qo'shildingiz!");
      return this.say(`${name} qo'shildi (${g.players.length}/16)`);
    }
    if (cmd === "/game") {
      if (g) return this.say("O'yin allaqachon ochiq. /stop");
      this.g = { chat: gid, host: id, phase: "lobby", players: [], round: 0 };
      await this.save();
      return this.say("☢️ <b>BUNKER</b>\n6–16 o'yinchi. Qo'shiling, keyin /boshla", [
        [{ text: "➕ Qo'shilish", url: `https://t.me/${this.env.BOT_USERNAME}?start=${gid}` }],
      ]);
    }
    if (cmd === "/test") {
      if (!admin) return send(this.env, gid, "Faqat admin uchun.");
      if (g && g.phase !== "lobby") return this.say("Avval /stop");
      this.g = g || { chat: gid, host: id, phase: "lobby", players: [], round: 0 };
      const ps = this.g.players;
      if (!ps.some((p) => p.id === id)) ps.push({ id, name, alive: true, open: [] });
      for (let i = 1; ps.length < 6; i++) ps.push({ id: -i, name: `Bot ${i}`, alive: true, open: [] });
      this.g.test = true;
      await this.save();
      return this.say("🧪 Test o'yini tayyor. /boshla, bosqichni o'tkazish: /keyingi");
    }
    if (!g) return;
    if (id !== g.host && !admin) return this.say("Buni faqat o'yinni ochgan odam qila oladi.");
    if (cmd === "/stop") { await this.end(); return this.say("O'yin to'xtatildi."); }
    if (cmd === "/boshla" && g.phase === "lobby") return this.start();
    if (cmd === "/keyingi" && admin) return this.onTime();
  }

  async start() {
    const g = this.g, n = g.players.length;
    if (n < 6) return this.say(`Kamida 6 kishi kerak. Hozir: ${n}`);
    g.places = Math.floor(n / 2);
    const decks = {};
    for (const k of ["kasb", "fakt", "soglik", "xobbi", "bagaj", "maxsus"]) decks[k] = shuffle(C[k]);
    // Karta yetmasa takrorlanadi
    g.players.forEach((p, i) => {
      p.cards = { jy: `${["Erkak", "Ayol"][rnd(2)]}, ${18 + rnd(58)} yosh` };
      for (const k in decks) p.cards[k] = decks[k][i % decks[k].length];
    });
    g.phase = "starting";
    await this.save();
    await this.say(`🌋 <b>Fojia:</b> ${C.fojia[rnd(C.fojia.length)]}\n🏚 <b>Bunkerda:</b> ${shuffle(C.bunker).slice(0, 3).join("; ")}\n🚪 Joylar: ${g.places}`);
    for (const p of g.players)
      await send(this.env, p.id, "<b>Kartalaringiz:</b>\n" + Object.keys(NAMES).map((k) => `${NAMES[k]}: ${p.cards[k]}`).join("\n"));
    return this.round();
  }

  async reveal(p, k) {
    p.open.push(k);
    await this.save();
    return this.say(`<b>${p.name}</b>\n${NAMES[k]}: ${p.cards[k]}`);
  }
  closed(p) { return Object.keys(NAMES).filter((k) => !p.open.includes(k)); }

  async round() {
    const g = this.g;
    g.round++;
    await this.say(`🔔 <b>${g.round}-raund</b>`, [btn("🃏 Kartalarim", `k:${g.chat}:0:0`)]);
    if (g.round === 1) {
      for (const p of this.alive()) await this.reveal(p, "kasb");
      return this.talk();
    }
    if (!this.alive().some((p) => this.closed(p).length)) return this.talk();
    await this.phase("open", 60);
    for (const p of this.alive())
      if (this.closed(p).length)
        await send(this.env, p.id, "Qaysi kartani ochasiz? (60 soniya)", this.closed(p).map((k) => btn(NAMES[k], `o:${g.chat}:${g.round}:${k}`)));
  }

  async talk() {
    await this.phase("talk", 180);
    return this.say("🗣 Muhokama: 3 daqiqa.");
  }

  async vote() {
    const g = this.g;
    await this.phase("vote", 90);
    await this.say("🗳 Ovoz berish: botning shaxsiy chatiga kiring (90 soniya).");
    for (const p of this.alive())
      await send(this.env, p.id, "Kim chiqsin?", this.alive().filter((x) => x.id !== p.id).map((x) => btn(x.name, `v:${g.chat}:${g.round}:${x.id}`)));
  }

  async button(q) {
    const g = this.g, [type, , round, val] = q.data.split(":");
    const answer = (text) => tg(this.env, "answerCallbackQuery", { callback_query_id: q.id, text });
    if (type === "k") {
      const me = g?.players.find((x) => x.id === q.from.id);
      if (!me?.cards) return answer("Siz o'yinda emassiz.");
      await send(this.env, me.id, "<b>Kartalaringiz:</b>\n" + Object.keys(NAMES).map((k) => `${NAMES[k]}: ${me.cards[k]}${me.open.includes(k) ? " 👁" : ""}`).join("\n"));
      return answer("Shaxsiy chatga yubordim.");
    }
    const p = g?.players.find((x) => x.id === q.from.id && x.alive);
    const need = { o: "open", p: "poll", v: "vote", r: "rps" }[type];
    if (!p || g.phase !== need || Number(round) !== g.round) return answer("Bu tugma hozir ishlamaydi.");
    if (type === "r" && !g.tied.includes(p.id)) return answer("Siz qatnashmaysiz.");
    if (g.acts[p.id]) return answer("Siz tanlab bo'lgansiz.");
    g.acts[p.id] = val;
    await this.save();
    await answer("Qabul qilindi ✅");
    const done = Object.keys(g.acts).length;
    if (type === "o") {
      await this.reveal(p, val);
      if (done >= this.alive().filter((x) => this.closed(x).length || g.acts[x.id]).length) return this.talk();
    } else if (type === "p") {
      const half = this.alive().length / 2;
      const count = Object.values(g.acts).filter((x) => x === val).length;
      if (count > half) return val === "go" ? this.talk() : this.vote();
      if (done === this.alive().length) return this.vote();
    } else if (type === "v") {
      if (done === this.alive().length) return this.tally();
    } else if (done === g.tied.length) return this.duel();
  }

  async onTime() {
    this.g = await this.ctx.storage.get("g");
    const g = this.g;
    if (!g) return;
    if (g.phase === "open") {
      for (const p of this.alive()) {
        const c = this.closed(p);
        if (!g.acts[p.id] && c.length) await this.reveal(p, c[rnd(c.length)]);
      }
      return this.talk();
    }
    if (g.phase === "talk") {
      await this.phase("poll", 60);
      return this.say("Nima qilamiz?", [btn("🗣 Muhokamani davom ettirish", `p:${g.chat}:${g.round}:go`), btn("🗳 Ovoz berish", `p:${g.chat}:${g.round}:vote`)]);
    }
    if (g.phase === "poll") {
      const v = Object.values(g.acts), go = v.filter((x) => x === "go").length;
      return go > v.length - go ? this.talk() : this.vote();
    }
    if (g.phase === "vote") return this.tally();
    if (g.phase === "rps") return this.duel();
  }

  async tally() {
    const g = this.g, count = {}, lines = [];
    const name = (id) => g.players.find((p) => p.id === Number(id)).name;
    for (const [from, to] of Object.entries(g.acts)) {
      count[to] = (count[to] || 0) + 1;
      lines.push(`${name(from)} → ${name(to)}`);
    }
    await this.say("📊 <b>Ovozlar:</b>\n" + (lines.join("\n") || "Hech kim ovoz bermadi."));
    const max = Math.max(0, ...Object.values(count));
    const top = Object.keys(count).filter((id) => count[id] === max).map(Number);
    if (top.length === 1) return this.kick(top[0]);
    if (!top.length) return this.round();
    g.tied = top;
    await this.phase("rps", 45);
    await this.say(`⚖️ Teng ovoz: ${top.map(name).join(", ")}. Tosh, qog'oz, qaychi!`);
    for (const id of top)
      await send(this.env, id, "Tanlang (45 soniya):", Object.entries(RPS).map(([k, t]) => btn(t, `r:${g.chat}:${g.round}:${k}`)));
  }

  async duel() {
    const g = this.g;
    const picks = g.tied.map((id) => [id, g.acts[id] || "tqy"[rnd(3)]]);
    await this.say(picks.map(([id, c]) => `${g.players.find((p) => p.id === id).name}: ${RPS[c]}`).join("\n"));
    const kinds = [...new Set(picks.map((x) => x[1]))];
    let losers = [];
    if (kinds.length === 2) {
      const lose = BEATS[kinds[0]] === kinds[1] ? kinds[1] : kinds[0];
      losers = picks.filter((x) => x[1] === lose);
    }
    if (losers.length === 1) return this.kick(losers[0][0]);
    await this.say("🤝 Hech kim chiqmadi.");
    return this.round();
  }

  async kick(id) {
    const g = this.g, p = g.players.find((x) => x.id === id);
    p.alive = false;
    g.phase = "next";
    await this.save();
    await this.say(`❌ <b>${p.name}</b> bunkerdan tashqarida qoldi.`);
    if (this.alive().length > g.places) return this.round();
    const win = this.alive();
    if (!g.test) await this.env.GAME.get(this.env.GAME.idFromName("stats"))
      .addStats(g.players.map((x) => [x.id, x.name]), win.map((x) => x.id));
    await this.say("🏆 <b>Bunkerga kirganlar:</b>\n" + win.map((x) => `${x.name} (${x.cards.kasb})`).join("\n"));
    await this.say(this.story(win));
    return this.end();
  }

  story(win) {
    const has = (k, list) => win.some((p) => list.includes(p.cards[k]));
    const checks = [
      [has("kasb", ["Jarroh", "Hamshira", "Farmatsevt", "Veterinar"]), "kasalliklarni davolaydigan odam"],
      [has("kasb", ["Fermer", "Agronom", "Oshpaz"]), "oziq-ovqatni biladigan odam"],
      [has("kasb", ["Elektrik", "Muhandis", "Santexnik", "Quruvchi", "Payvandchi"]), "bunkerni ta'mirlaydigan odam"],
    ];
    const ok = checks.filter((c) => c[0]).length;
    const end = ["Guruh bir oyga ham chidamadi. ☠️", "Ko'pchilik halok bo'ldi. 😔", "Qiyinchilik bilan omon qolishdi. 😓", "Yangi hayot boshlandi! 🌱"][ok];
    const lack = checks.filter((c) => !c[0]).map((c) => c[1]);
    return `📖 <b>Bir yildan so'ng:</b> ${end}` + (lack.length ? `\nYetishmadi: ${lack.join(", ")}.` : "");
  }
}

export default {
  async fetch(request, env) {
    if (!env.SECRET || request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.SECRET) return new Response("OK");
    try {
      const u = await request.json();
      const m = u.message, q = u.callback_query;
      let gid;
      if (q) gid = q.data.split(":")[1];
      else if (m?.text) {
        const [cmd, arg] = m.text.split(" ");
        const c = cmd.split("@")[0];
        if (c === "/id") {
          await send(env, m.chat.id, `Sizning ID: ${m.from.id}`);
        } else if (c === "/stat") {
          const s = await env.GAME.get(env.GAME.idFromName("stats")).getStats();
          const top = Object.values(s?.p || {}).sort((a, b) => b.w - a.w).slice(0, 10);
          await send(env, m.chat.id, `📈 O'yinlar: ${s?.games || 0}\n` + top.map((x, i) => `${i + 1}. ${x.name}: ${x.w} g'alaba / ${x.g} o'yin`).join("\n"));
        } else if (m.chat.type === "private") {
          if (c === "/start" && arg) gid = arg;
          else await send(env, m.chat.id, "Meni guruhga qo'shing va /game yozing.");
        } else if (["/game", "/boshla", "/stop", "/test", "/keyingi"].includes(c)) gid = String(m.chat.id);
      }
      if (gid) await env.GAME.get(env.GAME.idFromName(gid)).handle({ ...u, gid: Number(gid) });
    } catch (e) {
      console.error(e);
    }
    return new Response("OK");
  },
};
