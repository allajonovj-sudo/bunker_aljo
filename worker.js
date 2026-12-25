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
  bunker: list("6 oylik oziq-ovqat bor|Tibbiyot xonasi bor|Dizel generator bor|Suv qudug'i bor|Kichik issiqxona bor|Kutubxona bor|Aloqa uskunasi buzilgan|Kalamushlar bor|Qurol ombori bor|Ventilyatsiya nosoz"),
  fojia: list("Yadro urushi: tashqarida radiatsiya|Noma'lum virus tarqaldi|Ulkan toshqin shaharlarni yutdi|Asteroid urildi, osmonni chang qopladi|Yangi muzlik davri boshlandi|Vulqon kuli havoni zaharladi|Robotlar nazoratdan chiqdi|Kuchli qurg'oqchilik boshlandi|Zombi epidemiyasi|Quyosh chaqnashi elektrni o'chirdi"),
};
// Kanal havolasini shu yerga yozing, masalan https://t.me/kanalim
const CHANNEL = "https://t.me/bunkerbot_uzb";
C.fobiya = list("Qorong'ilik|Tor joy|Balandlik|Suv|O'rgimchak|Ilon|Qon|Yolg'izlik|Olomon|Mikroblar|It|Momaqaldiroq|Olov|Fobiyasi yo'q");
C.kasb.push(..."Kimyogar|O't o'chiruvchi|Biolog|Novvoy|Mexanik|Stomatolog|Geolog|Sartarosh".split("|"));
C.fakt.push(..."Olov yoqishni biladi|Ilgari qamoqda o'tirgan|Uzoq ochlikka chidaydi|Yaxshi yolg'on gapiradi|Ipdan tuzoq yasaydi|Kechasi yaxshi ko'radi".split("|"));
C.soglik.push(..."Tish og'rig'i|Belida churra|Juda chidamli|Homilador|Gripp|Past qon bosimi".split("|"));
C.xobbi.push(..."Asalarichilik|Suzish|Alpinizm|Elektronika|Kulolchilik|Yoga".split("|"));
C.bagaj.push(..."Kompas|Gugurt qutisi|Shaxmat|Bolta|Generator|Birinchi yordam sumkasi".split("|"));
// Hodisa: [matn, qutqaradigan kartalar]. Hech kimda bo'lmasa, joy 1 taga kamayadi
const EVENTS = {
  bunker: [["💧 Suv ifloslandi", "Suv filtri|Suv tozalashni biladi|Kimyogar|Santexnik"], ["⚡️ Chiroq o'chdi", "Elektrik|Quyosh paneli|Generator|Elektronika"], ["🤒 Epidemiya boshlandi", "Jarroh|Hamshira|Farmatsevt|Dori qutisi|Birinchi yordam sumkasi"]],
  zombi: [["🧟 Zombilar devorni buzdi", "Quruvchi|Payvandchi|Duradgor|Bolta|Bolg'a va mixlar"], ["🩸 Kimdir yaralandi", "Jarroh|Hamshira|Veterinar|Birinchi yordam to'plami|Dori qutisi"], ["🔦 Tunda hujum bo'ldi", "Harbiy|Fonar|Arbalet|Juda yaxshi mergan|Kechasi yaxshi ko'radi|It"]],
  kosmos: [["☄️ Korpus teshildi", "Payvandchi|Muhandis|Payvandlash apparati|Ehtiyot qismlar|Mexanik"], ["💨 Kislorod filtri buzildi", "Muhandis|Kimyogar|Elektrik|Ehtiyot qismlar|Kislorod balloni"], ["🌱 Ozuqa tugayapti", "Agronom|Fermer|Biolog|Urug' kapsulasi|Ozuqa tyubiklari"]],
  orol: [["⛈ Bo'ron boshpanani uchirdi", "Quruvchi|Duradgor|Arqon|Brezent"], ["🍽 Ovqat tugadi", "Baliq ovi|Ovchilik|Baliq to'ri|Fermer|Ipdan tuzoq yasaydi"], ["🔥 Olov o'chib qoldi", "Gugurt qutisi|Olov yoqishni biladi|Turizm"]],
};
// Yakun: [kartalar, natija, ball]
const STORY = [["Suv filtri|Suv tozalashni biladi|Kimyogar", "toza suv topib berdi", 1], ["Urug'lar xaltasi|Bog'dorchilik|Asalari boqqan|Asalarichilik|Urug' kapsulasi", "ozuqa yetishtirdi", 1], ["Dori qutisi|Birinchi yordam kursini o'tgan|Birinchi yordam sumkasi", "yaradorni qutqardi", 1], ["Radio yasay oladi|Ratsiya|Morze alifbosini biladi", "tashqi dunyo bilan aloqa o'rnatdi", 1], ["Gitara|Gitara chalish|Shaxmat|Psixolog", "guruh ruhini ko'tardi", 1], ["Tez jahli chiqadi|Sirni saqlay olmaydi|Yaxshi yolg'on gapiradi", "tufayli katta janjal chiqdi", -1], ["Gripp|Uxlab yurib ketadi|Qattiq xurrak otadi", "hammaning tinchini buzdi", -1]];
const DAILY = [["1 ta o'yin o'ynang", "g", 1, 3], ["3 ta o'yin o'ynang", "g", 3, 7], ["1 marta g'alaba qozoning", "w", 1, 5]];
const today = () => new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10);
const weekId = () => Math.floor((Math.floor((Date.now() + 5 * 3600000) / 86400000) - 4) / 7);
const TOPS = { week: ["📅 Haftalik", (x) => (x.week?.id === weekId() ? points(x.week) : -1), " ball"], live: ["🏆 Omon qolish", (x) => (x.g >= 3 ? Math.round((x.w / x.g) * 100) : -1), "%"], win: ["🔥 G'alabalar", (x) => x.w, ""], game: ["🎮 O'yinlar soni", (x) => x.g, ""] };
// O'yin rejimlari (/rejim bilan almashtiriladi)
const MODES = {
  bunker: { name: "☢️ Bunker", place: "🏚 Bunkerda", fojia: C.fojia, items: C.bunker },
  zombi: { name: "🧟 Zombi", place: "🏬 Panohda", fojia: list("Zombilar shaharni egalladi|Kasalxonadan zombi virusi tarqaldi|Zombilar to'dasi panoh tomon kelyapti"), items: list("Baland temir devor bor|Qurol ombori bor|Ozuqa 3 oyga yetadi|Dorixona bor|Darvoza qulfi buzilgan|Tomda kuzatuv minorasi bor|Generator shovqini zombilarni tortadi|Suv zaxirasi kam") },
  kosmos: { name: "🚀 Kosmik kema", place: "🛸 Kemada", fojia: list("Yerga ulkan asteroid yaqinlashmoqda|Quyosh so'nyapti, yangi sayyora topish kerak|Yer havosi nafas olishga yaroqsiz bo'ldi"), items: list("Kislorod 1 yilga yetadi|Kosmik issiqxona bor|Tibbiy kapsula bor|Aloqa antennasi shikastlangan|Zaxira dvigatel bor|Muzlatilgan urug'lar bor|Korpusda yoriq bor|Ta'mirlash roboti bor") },
  orol: { name: "🏝 Orol", place: "⛺️ Orolda", fojia: list("Kema cho'kdi, odamsiz orolga chiqdingiz|Samolyot okeandagi orolga qulab tushdi|Bo'ron sizni noma'lum orolga uloqtirdi"), items: list("Chuchuk suvli buloq bor|Mevali daraxtlar bor|Eski qayiq bor, teshilgan|Zaharli ilonlar bor|G'or bor|Signal mushaklari bor|Tez-tez bo'ron bo'ladi|Baliq ko'p") },
};
// Rejimlarning o'z muhiti (Bunker o'zgarmaydi). places: joylar soniga qo'shiladi, talk: muhokama (soniya)
Object.assign(MODES.zombi, { img: 11, talk: 120, rule: "⚠️ Muhokama atigi 2 daqiqa. ✅ Teng ovozda hech kim chiqmaydi (shovqin zombilarni tortadi).",
  bagaj: list("Bolta|Arbalet|Fonar|Dori qutisi|Konserva sumkasi|Ratsiya|Zanjir|Beysbol tayog'i|Birinchi yordam to'plami|Bolg'a va mixlar|Durbin|It"),
  events: list("⚠️ Darvoza yonida zombilar g'ingshimoqda|✅ Qo'shni do'kondan ozuqa topildi|⚠️ Kimdir eshikni ochiq qoldiribdi|✅ Radioda qutqaruvchilar signali eshitildi"),
  need: [[list("Harbiy|Haydovchi"), "himoya qiladigan odam"], [list("Jarroh|Hamshira|Farmatsevt|Veterinar"), "davolaydigan odam"], [list("Quruvchi|Duradgor|Payvandchi"), "devorni mustahkamlaydigan odam"]] });
Object.assign(MODES.kosmos, { img: 12, talk: 240, places: -1, rule: "⚠️ Kislorod tejaladi: joylar 1 taga kam. ✅ Muhokama 4 daqiqa.",
  bagaj: list("Skafandr|Kislorod balloni|Payvandlash apparati|Urug' kapsulasi|Planshet|Tibbiy skaner|Ehtiyot qismlar|Ozuqa tyubiklari|Teleskop|Batareya bloki|Asboblar kamari|Mushuk"),
  events: list("⚠️ Meteor yomg'iri korpusni silkitdi|✅ Quyosh panellari to'liq quvvat oldi|⚠️ Kislorod filtri tiqilib qoldi|✅ Issiqxonada birinchi hosil pishdi"),
  need: [[list("Muhandis|Elektrik|Dasturchi|Payvandchi"), "kemani ta'mirlaydigan odam"], [list("Jarroh|Hamshira|Psixolog|Farmatsevt"), "ekipaj sog'lig'iga qaraydigan odam"], [list("Agronom|Fermer|Oshpaz"), "ozuqa yetishtiradigan odam"]] });
Object.assign(MODES.orol, { img: 13, talk: 180, places: 1, rule: "✅ Orol keng: joylar 1 taga ko'p. ⚠️ Har raundda tabiat sinovi.",
  bagaj: list("Pichoq|Baliq to'ri|Gugurt qutisi|Arqon|Brezent|Qozon|Urug'lar xaltasi|Bolta|Kompas|Dori qutisi|Durbin|Suv filtri"),
  events: list("⚠️ Kuchli bo'ron chodirlarni uchirdi|✅ Qirg'oqqa yuk sandig'i chiqib qoldi|⚠️ Chuchuk suv loyqalandi|✅ To'rga ko'p baliq tushdi"),
  need: [[list("Quruvchi|Duradgor"), "boshpana quradigan odam"], [list("Fermer|Agronom|Oshpaz"), "ovqat topadigan odam"], [list("Jarroh|Hamshira|Farmatsevt|Veterinar"), "davolaydigan odam"]] });
const IMGS = ["Raundlar: Bunker", ...C.fojia, "Raundlar: Zombi", "Raundlar: Kosmik kema", "Raundlar: Orol"];
const TITLES = [[300, "👑 Afsona"], [150, "🛡 Bunker qo'riqchisi"], [60, "🔦 Tajribali"], [20, "🧭 Omon qoluvchi"], [0, "🐣 Yangi kelgan"]];
const points = (x) => (x?.w || 0) * 10 + (x?.g || 0) * 2;
const title = (x) => TITLES.find((t) => points(x) >= t[0])[1];
const HELP = `❓ <b>Qanday o'ynaladi?</b>
1. Kartalaringizni o'qing (🃏 Kartalarim).
2. Har raundda bitta kartani oching: bot tugma yuboradi.
3. Guruhda nega kerakli ekaningizni isbotlang.
4. Ovoz bering. Eng ko'p ovoz olgan chiqib ketadi.

Buyruq yozish shart emas, tugmalarni bosing.`;
const setCommands = (env) => tg(env, "setMyCommands", { scope: { type: "all_group_chats" }, commands: [["game", "O'yin ochish"], ["boshla", "Boshlash"], ["rejim", "Rejimni almashtirish"], ["imposter", "Imposter yoqish/o'chirish"], ["stop", "To'xtatish"], ["sozla", "Sozlash"], ["tez", "Tez rejim"], ["karta", "Guruh kartasi qo'shish"]].map(([command, description]) => ({ command, description })) });
const RULES = `📜 <b>BUNKER QOIDALARI</b>

🎯 <b>Maqsad</b>
Bunkerga kirib qolish. 6–16 o'yinchi, joylar soni taxminan yarmi.

🃏 <b>Kartalar</b>
Kasb, jins va yosh, fakt, sog'liq, fobiya, xobbi, bagaj va maxsus karta (o'yinda 1 marta).

🔁 <b>Raund</b>
1. Karta ochish: 60 soniya (1-raundda kasb o'zi ochiladi)
2. Muhokama: 3 daqiqa
3. Davom etish yoki ovoz: 60 soniya
4. Ovoz berish: 60 soniya
Teng ovozda: tosh, qog'oz, qaychi.

⚡️ <b>Tez rejim</b>
Muhokama 90 soniya. Yarmidan ko'pi "Tayyorman" bossa, darhol ovoz boshlanadi.

🎮 <b>Rejimlar</b>
• ☢️ Bunker: asosiy qoidalar
• 🧟 Zombi: muhokama 2 daqiqa, teng ovozda hech kim chiqmaydi
• 🚀 Kosmik kema: joy 1 ta kam, muhokama 4 daqiqa
• 🏝 Orol: joy 1 ta ko'p

⚠️ <b>Hodisalar</b>
Har 2-raundda muammo chiqadi. Tiriklarda uni hal qiladigan karta bo'lmasa, joy 1 taga kamayishi mumkin (o'yinda 1 marta).

👻 <b>Arvohlar (chiqqanlar)</b>
• Kim kirishini taxmin qiladi
• Juft raundlarda yordam yoki balo yuboradi
• 2 arvoh kelishsa, +1 ovoz qo'shadi
• Vasiyat qoldiradi

🦠 <b>Imposter rejimi</b>
• 6–12 o'yinchida 1 ta, 13 dan boshlab 2 ta.
• Har raundda 1 ta kuch. Soxta karta va yuqtirish 1-raunddan, soxta ovoz va sabotaj 2-raunddan.
• Virus 3-raunddan, har 3 raundda 1 kishi.
• Imposter bunkerga kirsa, imposterlar yutadi.

🥫 <b>Mukofot</b>
Qatnashish 2, g'alaba +10, yashirin vazifa +5, imposter g'alabasi +5, arvoh taxmini +5, eng ishonarli o'yinchi +5. Kunlik vazifalar ham bor.

🛒 Do'kondan bir o'yinda 1 ta ustunlik ishlaydi.

⚙️ <b>Guruh</b>
/game o'yin ochish, /sozla sozlash, /karta kasb Kosmonavt guruh kartasi qo'shish (admin).`;
// Admin username'i (@ belgisiz)
const SUPPORT = "allajonov";
// [kod, matn, nishon kerakmi]
const MX = [["sb","Bitta o'yinchi bilan bagaj almashing",1],["x2","Bu raundda ovozingiz 2 ta hisoblanadi",0],["bl","Bitta o'yinchining ovozini bekor qiling",1],["op","Birovning yopiq kartasini oching",1],["rh","Sog'lig'ingizni qayta torting",0],["im","Bu raund sizga qarshi ovozlar hisoblanmaydi",0],["sk","Birov bilan kasb almashing",1],["rk","Kasbingizni qayta torting",0],["rb","Bagajingizni qayta torting",0],["sh","Birov bilan sog'liq almashing",1]];
C.maxsus = MX.map((x) => x[1]);
const MENU = ["👤 Profilim", "🃏 Kartalarim", "✨ Maxsus karta", "📜 Qoidalar", "🛒 Do'kon", "⚙️ Sozlash", "🏆 Reyting", "❓ Yordam"];
const menu = (env, id, text) => tg(env, "sendMessage", { chat_id: id, text, reply_markup: { keyboard: [MENU.slice(0, 2), MENU.slice(2, 4), MENU.slice(4, 6), MENU.slice(6)], resize_keyboard: true } });
// kod: [nom, narx, nishon kerakmi]
const SHOP = { rv: ["🔁 Qaytish (avtomatik)", 40], im: ["🛡 Himoya", 25], x2: ["✌️ Qo'sh ovoz", 15], rd: ["🎴 Qayta tortish", 20], sp: ["🔍 Josuslik", 20, 1], vt: ["🧪 Virus testi", 60, 1], mk: ["🙈 Niqob (avtomatik)", 30], mu: ["🔇 Jim qilish", 30, 1] };
const IMP = { fk: ["🎭 Soxta karta"], in: ["🦠 Yuqtirish", 0, 1], fv: ["🗳 Soxta ovoz", 0, 1], sb: ["🧨 Sabotaj"] };
// Imposter kuchi qaysi raunddan ochiladi. Bir raundda faqat bittasi ishlaydi (virus ham)
const FROM = { fk: 1, in: 1, fv: 2, sb: 2, kl: 3 };
const NAMES = { kasb: "💼 Kasb", jy: "👤 Jins va yosh", fakt: "📌 Fakt", soglik: "❤️ Sog'liq", fobiya: "😨 Fobiya", xobbi: "🎯 Xobbi", bagaj: "🎒 Bagaj", maxsus: "✨ Maxsus" };
const RPS = { t: "🪨 Tosh", q: "📄 Qog'oz", y: "✂️ Qaychi" };
const BEATS = { t: "y", q: "t", y: "q" };
const rnd = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Tugma va ogohlantirishlar HTML emas, shuning uchun belgilarni qaytaramiz
const plain = (s) => s.replace(/&lt;/g, "<").replace(/&amp;/g, "&");
const btn = (text, data) => [{ text: plain(text), callback_data: data }];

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
  alarm() { return this.lock(async () => { if (!(await this.broadcastStep())) await this.onTime(); }); }

  // Har bir o'yinchi alohida "p:ID" kalitida saqlanadi
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(() => this.migrate());
  }
  // Eski "stats" yozuvini bir marta ko'chiradi (eskisi zaxira sifatida qoladi)
  async migrate() {
    const st = this.ctx.storage;
    if (await st.get("migrated")) return;
    const old = await st.get("stats");
    if (!old) return;
    const list = Object.entries(old.p);
    for (let i = 0; i < list.length; i += 128)
      await st.put(Object.fromEntries(list.slice(i, i + 128).map(([id, x]) => ["p:" + id, x])));
    await st.put({ games: old.games, migrated: true });
  }
  // Xotiradagi nusxa: har safar bazani to'liq o'qimaslik uchun
  getStats() {
    return (this.cache ||= (async () => {
      const rows = await this.ctx.storage.list({ prefix: "p:" });
      const p = {};
      for (const [k, v] of rows) p[k.slice(2)] = v;
      return { games: (await this.ctx.storage.get("games")) || 0, p };
    })().catch((e) => { this.cache = null; throw e; }));
  }
  async getPlayer(id) { return (await this.getStats()).p[id]; }
  async savePlayer(id, x) {
    await this.ctx.storage.put("p:" + id, x);
    (await this.getStats()).p[id] = x;
  }

  // Xabarni 40 tadan bo'lib yuboradi (bepul tarifda bir chaqiruvda 50 ta so'rov)
  async broadcastStep() {
    const job = await this.ctx.storage.get("bc");
    if (!job) return false;
    const part = job.ids.slice(job.i, job.i + 40);
    job.i += part.length;
    const done = job.i >= job.ids.length;
    if (done) await this.ctx.storage.delete("bc");
    else {
      await this.ctx.storage.put("bc", job);
      await this.ctx.storage.setAlarm(Date.now() + 2000);
    }
    for (const id of part) {
      try { await send(this.env, id, job.text); } catch (e) { console.error(e); }
    }
    return true;
  }

  addStats(rows) {
    return this.lock(async () => {
      const s = await this.getStats();
      s.games++;
      await this.ctx.storage.put("games", s.games);
      for (const [id, name, won, coins] of rows) {
        const x = s.p[id] || { name, g: 0, w: 0 };
        x.name = name; x.g++; x.w += won; x.c = (x.c || 0) + coins;
        if (x.day?.d !== today()) x.day = { d: today(), g: 0, w: 0 };
        const old = { ...x.day };
        x.day.g++; x.day.w += won;
        if (x.week?.id !== weekId()) x.week = { id: weekId(), g: 0, w: 0 };
        x.week.g++; x.week.w += won;
        for (const [, k, need, prize] of DAILY) if (old[k] < need && x.day[k] >= need) x.c += prize;
        await this.savePlayer(id, x);
      }
    });
  }
  // delta: +1 sotib olish, -1 ishlatish
  item(id, name, code, delta) {
    return this.lock(async () => {
      const x = (await this.getPlayer(id)) || { name, g: 0, w: 0 };
      x.inv ||= {};
      const cost = (await this.cfg()).prices[code] ?? SHOP[code]?.[1];
      if (delta > 0) {
        const price = String(id) === this.env.ADMIN_ID ? 0 : cost;
        if ((x.c || 0) < price) return false;
        x.c = (x.c || 0) - price;
      } else if (!x.inv[code]) return false;
      x.inv[code] = (x.inv[code] || 0) + delta;
      await this.savePlayer(id, x);
      return true;
    });
  }
  async groups() { return (await this.ctx.storage.get("groups")) || {}; }
  async getSet(gid) { return (await this.ctx.storage.get("set:" + gid)) || { mode: "bunker", imp: false }; }
  async putSet(gid, part) { await this.ctx.storage.put("set:" + gid, { ...(await this.getSet(gid)), ...part }); }
  saveGroup(gid, title) {
    return this.lock(async () => {
      const all = await this.groups();
      if (title === null) delete all[gid]; else all[gid] = title;
      await this.ctx.storage.put("groups", all);
    });
  }
  async isAdmin(gid, uid) {
    const r = await tg(this.env, "getChatMember", { chat_id: Number(gid), user_id: uid });
    return ["creator", "administrator"].includes(r.result?.status);
  }

  async groupCards(gid) { return (await this.ctx.storage.get("gc:" + gid)) || {}; }
  addCard(gid, k, text) {
    return this.lock(async () => {
      const all = await this.groupCards(gid);
      if ((all[k] ||= []).length >= 30) return false;
      all[k].push(text);
      await this.ctx.storage.put("gc:" + gid, all);
      return true;
    });
  }
  openStar(gid, players) { return this.ctx.storage.put("star:" + gid, { players, votes: {} }); }
  star(q, gid, target) {
    return this.lock(async () => {
      const v = await this.ctx.storage.get("star:" + gid), id = q.from.id;
      const answer = (text) => tg(this.env, "answerCallbackQuery", { callback_query_id: q.id, text });
      if (!v?.players[id] || !v.players[target]) return answer("Ovoz berish yopilgan yoki siz o'ynamagansiz.");
      if (String(id) === target) return answer("O'zingizga ovoz berib bo'lmaydi.");
      v.votes[id] = target;
      await answer("Qabul qilindi ✅");
      const n = Object.values(v.votes).filter((x) => x === target).length;
      if (n <= Object.keys(v.players).length / 2) return this.ctx.storage.put("star:" + gid, v);
      await this.ctx.storage.delete("star:" + gid);
      const p = await this.getPlayer(target);
      if (p) { p.c = (p.c || 0) + 5; await this.savePlayer(target, p); }
      await send(this.env, Number(gid), `⭐️ Eng ishonarli o'yinchi: <b>${v.players[target]}</b> (+5 🥫)`);
    });
  }

  async ui(from, page) {
    const id = from.id, st = (await this.getStats()) || { games: 0, p: {} }, x = st.p[id] || { g: 0, w: 0 };
    const say = (text, keys) => send(this.env, id, text, keys);
    const b = (t, p) => ({ text: t, callback_data: `u:0:${p}` });
    const back = [b("⬅️ Profil", "prof")];
    if (page === "home") {
      await menu(this.env, id, "🎒 Menyu pastda.");
      return say(`🎒 <b>Xush kelibsiz, ${esc(from.first_name)}!</b>\nMen Bunker o'yinining boshlovchisiman. Meni guruhingizga qo'shing!`, [
        [{ text: "➕ Guruhga qo'shish", url: `https://t.me/${this.env.BOT_USERNAME}?startgroup=true` }],
        [b("❓ Qoidalar", "rules"), ...(CHANNEL ? [{ text: "📣 Yangiliklar", url: CHANNEL }] : [])],
        [b("👤 Profil", "prof")]]);
    }
    if (page === "rules") return say(RULES);
    if (page === "prof") {
      const i = TITLES.findIndex((t) => points(x) >= t[0]), next = TITLES[i - 1];
      const prog = next ? Math.floor(((points(x) - TITLES[i][0]) / (next[0] - TITLES[i][0])) * 100) : 100;
      return say(`👤 <b>O'yinchi: ${esc(from.first_name)}</b>\n\n💰 Balans: ${x.c || 0} 🥫\n\n🏆 <b>Umumiy statistika</b>\n• G'alaba: ${x.w}\n• Mag'lubiyat: ${x.g - x.w}\n• Jami o'yin: ${x.g}\n• Omon qolish: ${x.g ? Math.round((x.w / x.g) * 100) : 0}%\n\n🎖 <b>Unvon:</b> ${title(x)}\n📈 ${next ? `Keyingi: ${next[1]} (${prog}%)` : "Eng yuqori unvon!"}`,
        [[b("🛒 Do'kon", "shop"), b("📊 Top o'yinchilar", "top")], [b("🔮 Baflarim", "buff"), b("🎯 Vazifalarim", "task")]]);
    }
    if (page === "shop") {
      const pr = (await this.cfg()).prices;
      return say(`🛒 Do'kon. Sizda ${x.c || 0} 🥫`, [...Object.entries(SHOP).map(([k, v]) => btn(`${v[0]}: ${pr[k] ?? v[1]} 🥫`, `b:0:${k}`)), back]);
    }
    if (page === "buff") return say("🔮 <b>Baflarim</b>\n" + (Object.keys(SHOP).filter((k) => x.inv?.[k]).map((k) => `${SHOP[k][0]} × ${x.inv[k]}`).join("\n") || "Hozircha yo'q. Do'kondan oling."), [back]);
    if (page === "task") {
      const d = x.day?.d === today() ? x.day : { g: 0, w: 0 };
      return say("🎯 <b>Bugungi vazifalar</b>\n" + DAILY.map(([t, k, need, prize]) => `${d[k] >= need ? "✅" : "▫️"} ${t}: ${Math.min(d[k], need)}/${need} (+${prize} 🥫)`).join("\n") + "\n\nMukofot o'zi qo'shiladi.", [back]);
    }
    if (page === "top") return say("📊 Qaysi reyting?", [...Object.entries(TOPS).map(([k, v]) => [b(v[0], k)]), back]);
    const [name, val, unit] = TOPS[page];
    const rows = Object.values(st.p).filter((p) => p.g && val(p) >= 0).sort((a, c) => val(c) - val(a)).slice(0, 10);
    return say(`<b>${name}</b>\n` + (rows.map((p, i) => `${i + 1}. ${p.name}: ${val(p)}${unit}`).join("\n") || "Hali natija yo'q.") + (page === "live" ? "\n\nKamida 3 ta o'yin kerak." : ""), [[b("⬅️ Reytinglar", "top")]]);
  }

  async setup(u) {
    const q = u.callback_query, id = (q || u.message).from.id;
    const add = [{ text: "➕ Guruhga qo'shish", url: `https://t.me/${this.env.BOT_USERNAME}?startgroup=true` }];
    const groups = await this.groups();
    const [, , a, gid] = q ? q.data.split(":") : [];
    if (q) await tg(this.env, "answerCallbackQuery", { callback_query_id: q.id });
    if (!gid) {
      const mine = [];
      for (const [g, title] of Object.entries(groups).slice(-40)) if (await this.isAdmin(g, id)) mine.push(btn(`👥 ${title}`, `s:0:open:${g}`));
      return send(this.env, id, mine.length ? "⚙️ Qaysi guruhni sozlaysiz?" : "Siz admin bo'lgan guruh topilmadi. Botni guruhga qo'shing. Allaqachon qo'shilgan bo'lsa, guruhda /sozla deb yozing.", [...mine, add]);
    }
    if (!(await this.isAdmin(gid, id))) return send(this.env, id, "⛔ Faqat guruh egasi yoki admini sozlay oladi.");
    let set = await this.getSet(gid);
    if (a !== "open") {
      await this.putSet(gid, a === "imp" ? { imp: !set.imp } : { mode: a });
      set = await this.getSet(gid);
      await this.env.GAME.get(this.env.GAME.idFromName(String(gid))).handle({ apply: set });
    }
    const keys = Object.entries(MODES).map(([k, v]) => btn(`${set.mode === k ? "✅ " : ""}${v.name}`, `s:0:${k}:${gid}`));
    keys.push(btn(`🦠 Imposter: ${set.imp ? "yoqilgan ✅" : "o'chirilgan ❌"}`, `s:0:imp:${gid}`), btn("⬅️ Guruhlar", "s:0:list:"));
    const text = `⚙️ <b>${esc(groups[gid] || "Guruh")}</b>\nRejim va imposterni tanlang. O'yin boshlangan bo'lsa, o'zgarish keyingi o'yindan ishlaydi.`;
    if (q?.message) return tg(this.env, "editMessageText", { chat_id: id, message_id: q.message.message_id, text, parse_mode: "HTML", reply_markup: { inline_keyboard: keys } });
    return send(this.env, id, text, keys);
  }

  async cfg() { return (await this.ctx.storage.get("cfg")) || { admins: [], banned: [], prices: {}, cards: {} }; }

  // CEO paneli. true qaytsa, xabar shu yerda tugadi
  async panel(u) {
    const q = u.callback_query, m = u.message, from = (q || m).from, id = from.id, chat = id;
    const ceo = String(id) === this.env.ADMIN_ID, cfg = await this.cfg();
    const st = this.ctx.storage, key = "wait:" + id;
    const say = (text, keys) => send(this.env, chat, text, keys);
    const allowed = (a) => ceo || (cfg.admins.includes(id) && ["img", "coin", "stop"].includes(a));
    if (!ceo && !cfg.admins.includes(id)) return false;
    const b = (t, a, x = "") => btn(t, `c:0:${a}:${x}`);
    if (m?.text === "/ceo") {
      await st.delete(key);
      const all = [["🖼 Rasmlar", "img"], ["🥫 Konserva", "coin"], ["🛑 O'yinni to'xtatish", "stop"], ["👮 Adminlar", "adm"], ["📢 Xabar", "msg"], ["📊 Statistika", "stat"], ["🛒 Narxlar", "price"], ["🃏 Karta qo'shish", "card"], ["⛔ Bloklash", "ban"]];
      await say(`Assalomu alaykum, ${ceo ? "CEO" : "admin"}!`, all.filter((x) => allowed(x[1])).map((x) => b(x[0], x[1])));
      return true;
    }
    if (q) {
      const [, , a, x] = q.data.split(":");
      await tg(this.env, "answerCallbackQuery", { callback_query_id: q.id });
      if (!allowed(a)) return true;
      const ask = async (text) => { await st.put(key, { a, x }); await say(text); };
      if (a === "img") x ? await ask("Rasmni yuboring.") : await say("Qaysi rasm?", IMGS.map((t, i) => b(t, a, i)));
      if (a === "coin") await ask("ID va miqdorni yozing: 123456789 50 (olish uchun -50)");
      if (a === "msg") await ask("Tarqatiladigan matnni yozing.");
      if (a === "stop") await say("To'xtatish uchun o'sha guruhda /stop yozing.");
      if (a === "ban") await ask("Xabarini forward qiling yoki ID yozing. Qayta yuborsangiz blokdan chiqadi.");
      if (a === "adm") {
        if (x) { cfg.admins = cfg.admins.filter((i) => i !== Number(x)); await st.put("cfg", cfg); await say("O'chirildi ✅"); }
        else { await ask("Yangi adminning xabarini forward qiling yoki ID yozing."); if (cfg.admins.length) await say("O'chirish:", cfg.admins.map((i) => b(`❌ ${i}`, a, i))); }
      }
      if (a === "price") x ? await ask("Yangi narxni yozing.") : await say("Qaysi narsa?", Object.entries(SHOP).map(([k, v]) => b(`${v[0]}: ${cfg.prices[k] ?? v[1]}`, a, k)));
      if (a === "card") x ? await ask("Yangi karta matnini yozing.") : await say("Qaysi tur?", ["kasb", "fakt", "soglik", "fobiya", "xobbi", "bagaj", "bunker"].map((k) => b(NAMES[k] || "🏚 Bunker", a, k)));
      if (a === "stat") {
        const d = (await this.getStats()) || { games: 0, p: {} };
        const top = Object.entries(d.p).sort((p, n) => n[1].w - p[1].w).slice(0, 10);
        await say(`📊 O'yinlar: ${d.games}\nO'yinchilar: ${top.length ? Object.keys(d.p).length : 0}\n` + top.map(([i, p]) => `${p.name} (${i}): ${p.w}/${p.g}, ${p.c || 0} 🥫`).join("\n"));
      }
      return true;
    }
    const w = await st.get(key);
    if (!w || !allowed(w.a) || m.text?.startsWith("/") || MENU.includes(m.text)) { await st.delete(key); return false; }
    const target = m.forward_origin ? m.forward_origin.sender_user?.id : Number(m.text);
    if (w.a === "img") {
      if (!m.photo) { await say("Rasm yuboring."); return true; }
      await this.setImg(Number(w.x), m.photo.at(-1).file_id);
    } else if (w.a === "adm" || w.a === "ban") {
      if (!target) { await say("ID aniqlanmadi. U /id yozsin va raqamini yuboring."); return true; }
      const list = w.a === "adm" ? "admins" : "banned";
      cfg[list] = w.a === "ban" && cfg.banned.includes(target) ? cfg.banned.filter((i) => i !== target) : [...new Set([...cfg[list], target])];
      await st.put("cfg", cfg);
    } else if (w.a === "coin") {
      const [who, n] = (m.text || "").split(/\s+/).map(Number);
      const ok = await this.lock(async () => {
        const p = await this.getPlayer(who);
        if (!p || !Number.isInteger(n)) return false;
        p.c = Math.max(0, (p.c || 0) + n);
        await this.savePlayer(who, p);
        return true;
      });
      if (!ok) { await say("Topilmadi. U kamida bitta o'yin o'ynagan bo'lishi kerak."); return true; }
    } else if (w.a === "price") {
      const n = Number(m.text);
      if (!Number.isInteger(n) || n < 0) { await say("Butun son yozing."); return true; }
      cfg.prices[w.x] = n;
      await st.put("cfg", cfg);
    } else if (m.text) {
      if (w.a === "card") { (cfg.cards[w.x] ||= []).push(esc(m.text.slice(0, 100))); await st.put("cfg", cfg); }
      if (w.a === "msg") {
        if (await st.get("bc")) { await say("Oldingi xabar hali yuborilyapti, biroz kuting."); return true; }
        const ids = Object.keys((await this.getStats()).p).map(Number).filter((i) => i > 0);
        if (ids.length) {
          await st.put("bc", { text: esc(m.text), ids, i: 0 });
          await st.setAlarm(Date.now() + 1000);
        }
      }
    }
    await st.delete(key);
    await say("Tayyor ✅");
    return true;
  }

  setUser(id, gid) { return this.ctx.storage.put("u:" + id, gid); }
  getUser(id) { return this.ctx.storage.get("u:" + id); }
  setImg(n, f) { return this.ctx.storage.put("img:" + n, f); }
  getImg(n) { return this.ctx.storage.get("img:" + n); }
  store() { return this.env.GAME.get(this.env.GAME.idFromName("stats")); }

  async menu(m) {
    const t = m.text, id = m.from.id, p = this.g?.players.find((x) => x.id === id);
    const say = (text, keys) => send(this.env, id, text, keys);
    if (t === MENU[0]) return this.store().ui(m.from, "prof");
    if (t === MENU[6]) return this.store().ui(m.from, "top");
    if (t === MENU[3]) return say(RULES);
    if (t === MENU[7]) {
      const url = SUPPORT ? `https://t.me/${SUPPORT}` : `tg://user?id=${this.env.ADMIN_ID}`;
      const res = await say(HELP, [[{ text: "✍️ Adminga yozish", url }]]);
      // Maxfiylik sozlamasi ID havolasini taqiqlasa, tugmasiz yuboriladi
      if (!res?.ok) return say(HELP);
      return;
    }
    if (t === MENU[4]) {
      const x = await this.store().getPlayer(id);
      const pr = (await this.store().cfg()).prices;
      await say(`🛒 Do'kon. Sizda ${x?.c || 0} 🥫`, Object.entries(SHOP).map(([k, v]) => btn(`${v[0]}: ${pr[k] ?? v[1]} 🥫`, `b:0:${k}`)));
      const bag = Object.keys(SHOP).filter((k) => x?.inv?.[k]).map((k) => `${SHOP[k][0]} × ${x.inv[k]}`);
      await say("🎒 Sizdagi narsalar:\n" + (bag.join("\n") || "Hozircha yo'q."));
      if (!p?.cards || p.perk) return;
      const own = Object.keys(SHOP).filter((k) => !["rv", "mk"].includes(k) && x?.inv?.[k]);
      for (const k of own) await say(SHOP[k][0], this.targets(p, k, SHOP[k][2]));
      return;
    }
    if (!p?.cards) return say("Hozir faol o'yiningiz yo'q.");
    if (t === MENU[1]) {
      await say(Object.keys(NAMES).map((k) => `${NAMES[k]}: ${p.cards[k]}${p.open.includes(k) ? " 👁" : ""}`).join("\n"));
      if (!p.alive) return say("Siz o'yindan chiqqansiz, endi ovoz bera olmaysiz.");
      return this.ask(p);
    }
    if (p.imp && p.alive) {
      const round = this.g.round;
      if (p.turn === round) await say("🦠 Bu raundda kuch ishlatdingiz. Keyingi raundda yana bittasini tanlaysiz.");
      else {
        await say("🦠 Bu raundda faqat BITTA kuch ishlatishingiz mumkin.");
        if (this.canKill(p)) await say("☣️ Virus yuqtirib o'ldirish (xohlamasangiz, bosmang)", this.targets(p, "kl", 1).filter((r) => !this.g.players.find((o) => r[0].callback_data.endsWith(":" + o.id))?.imp));
        else await say(`☣️ Virus ${Math.max(FROM.kl, (p.killed || 0) + 3)}-raunddan boshlab ishlaydi.`);
        for (const [k, v] of Object.entries(IMP)) {
          if (p.did?.[k]) continue;
          if (round < FROM[k]) await say(`🔒 ${v[0]}: ${FROM[k]}-raunddan ochiladi.`);
          else await say(v[0], this.targets(p, k, v[2]));
        }
      }
    }
    if (p.used) return say("Maxsus kartangiz ishlatilgan.");
    const x = MX.find((c) => c[1] === p.cards.maxsus);
    const keys = x[2] ? this.alive().filter((o) => o.id !== id).map((o) => btn(o.name, `m:${this.g.chat}:0:${o.id}`)) : [btn("✅ Ishlatish", `m:${this.g.chat}:0:0`)];
    return say(`✨ ${x[1]}`, keys);
  }

  targets(p, code, need) {
    const d = (t) => `a:${this.g.chat}:${code}:${t}`;
    return need ? this.alive().filter((o) => o.id !== p.id).map((o) => btn(o.name, d(o.id))) : [btn("✅ Ishlatish", d(0))];
  }
  async has(p, code) {
    return (p.id > 0 && this.store().item(p.id, p.name, code, -1));
  }

  // Har 3 raundda bir marta: 3-raunddan boshlab
  canKill(p) { return this.g.round >= 3 && (!p.killed || this.g.round - p.killed >= 3); }

  // Asosiy va CEO qo'shgan kartalar
  async pool(k) { return [...((k === "bagaj" && MODES[this.g?.mode]?.bagaj) || C[k]), ...((await this.store().cfg()).cards[k] || []), ...((await this.store().groupCards(this.g.chat))[k] || [])]; }

  async virus(q, target) {
    const g = this.g, answer = (text) => tg(this.env, "answerCallbackQuery", { callback_query_id: q.id, text, show_alert: true });
    const p = g?.players.find((x) => x.id === q.from.id && x.alive);
    if (!p?.imp || !["open", "talk", "poll", "vote"].includes(g.phase)) return answer("Hozir ishlatib bo'lmaydi.");
    if (!this.canKill(p)) return answer("Virus hali tayyor emas.");
    if (p.turn === g.round) return answer("Bu raundda kuch ishlatib bo'ldingiz.");
    const o = this.alive().find((x) => x.id === Number(target) && !x.imp);
    if (!o) return answer("O'yinchini tanlang.");
    p.killed = g.round;
    p.turn = g.round;
    (g.sick ||= []).push({ id: o.id, by: p.id });
    await this.save();
    return answer(plain(`${o.name} keyingi raund boshida virusdan o'ladi.`));
  }

  async ability(q, code, target) {
    if (code === "kl") return this.virus(q, target);
    const g = this.g, answer = (text) => tg(this.env, "answerCallbackQuery", { callback_query_id: q.id, text, show_alert: true });
    const p = g?.players.find((x) => x.id === q.from.id && x.alive);
    if (!p?.cards || !["open", "talk", "poll"].includes(g.phase)) return answer("Hozir ishlatib bo'lmaydi.");
    const info = IMP[code] || SHOP[code], o = this.alive().find((x) => x.id === Number(target) && x.id !== p.id);
    if (info[2] && !o) return answer("O'yinchini tanlang.");
    const closed = this.closed(p), hidden = o ? this.closed(o) : [];
    if ((code === "rd" || code === "fk") && !closed.length) return answer("Yopiq karta qolmadi.");
    if (code === "sp" && !hidden.length) return answer("Unda yopiq karta yo'q.");
    if (code === "vt" && g.round < 3) return answer("3-raunddan keyin ishlaydi.");
    if (IMP[code]) {
      if (!p.imp || p.did?.[code]) return answer("Mumkin emas.");
      if (g.round < FROM[code]) return answer(`Bu kuch ${FROM[code]}-raunddan ochiladi.`);
      if (p.turn === g.round) return answer("Bu raundda kuch ishlatib bo'ldingiz.");
      (p.did ||= {})[code] = true;
      p.turn = g.round;
    } else {
      if (p.perk || !(await this.has(p, code))) return answer("Bir o'yinda bitta ustunlik.");
      p.perk = true;
    }
    let note = "Ishlatildi ✅", pub = "";
    const k = closed[rnd(closed.length)];
    if (code === "rd" || code === "fk") { p.cards[k] = k === "jy" ? `${p.cards.jy.split(",")[0]}, ${18 + rnd(58)} yosh` : shuffle(await this.pool(k))[0]; note = `${NAMES[k]}: ${p.cards[k]}`; }
    if (code === "sp") { const h = hidden[rnd(hidden.length)]; note = `${NAMES[h]}: ${o.cards[h]}`; }
    if (code === "vt") {
      const masked = o.imp && (await this.has(o, "mk"));
      note = o.imp && !masked ? "🦠 U IMPOSTER!" : "✅ Toza";
    }
    if (code === "im") { p.immune = g.round; pub = `🛡 ${p.name} himoyalandi.`; }
    if (code === "x2") { p.x2 = g.round; pub = `✌️ ${p.name}: qo'sh ovoz.`; }
    if (code === "mu") { o.block = g.round; pub = `🔇 ${o.name} bu raundda ovoz bermaydi.`; }
    if (code === "in") { o.cards.soglik = "Isitma va yo'tal"; pub = `🤒 ${o.name} isitmalab qoldi: ${o.cards.soglik}`; }
    if (code === "fv") (g.extra ||= []).push(o.id);
    if (code === "sb") pub = `🧨 Sabotaj! Ishdan chiqdi: ${g.bunker.splice(rnd(g.bunker.length), 1)[0] || "chiroq"}`;
    await this.save();
    await answer(note);
    await send(this.env, p.id, note);
    if (pub) return this.say(pub);
  }

  async special(q, target) {
    const g = this.g, answer = (text) => tg(this.env, "answerCallbackQuery", { callback_query_id: q.id, text, show_alert: true });
    const p = g?.players.find((x) => x.id === q.from.id && x.alive);
    if (!p?.cards || p.used || !["open", "talk", "poll"].includes(g.phase)) return answer("Hozir ishlatib bo'lmaydi.");
    const [code, text, need] = MX.find((c) => c[1] === p.cards.maxsus);
    const o = need ? this.alive().find((x) => x.id === Number(target) && x.id !== p.id) : null;
    if (need && !o) return answer("O'yinchini tanlang.");
    const key = { sb: "bagaj", sk: "kasb", sh: "soglik", rh: "soglik", rk: "kasb", rb: "bagaj" }[code];
    if (["sb", "sk", "sh"].includes(code)) [p.cards[key], o.cards[key]] = [o.cards[key], p.cards[key]];
    if (["rh", "rk", "rb"].includes(code)) p.cards[key] = shuffle(await this.pool(key)).find((c) => c !== p.cards[key]);
    if (code === "x2") p.x2 = g.round;
    if (code === "im") p.immune = g.round;
    if (code === "bl") o.block = g.round;
    p.used = true;
    await this.save();
    await answer("Ishlatildi ✅");
    await this.say(`✨ <b>${p.name}</b>: ${text}${o ? ` (${o.name})` : ""}`);
    if (code === "op" && this.closed(o).length) await this.reveal(o, this.closed(o)[rnd(this.closed(o).length)]);
    if (key) for (const x of [p, o]) if (x) {
      await send(this.env, x.id, `Yangi ${NAMES[key]}: ${x.cards[key]}`);
      if (x.open.includes(key)) await this.say(`${x.name}, yangi ${NAMES[key]}: ${x.cards[key]}`);
    }
  }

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
    if (u.apply) {
      if (this.g?.phase !== "lobby") return;
      Object.assign(this.g, u.apply);
      await this.save();
      return this.say(`⚙️ Sozlandi: ${MODES[this.g.mode].name}, imposter ${this.g.imp ? "yoqilgan" : "o'chirilgan"}.`);
    }
    if (u.menu) return this.menu(u.message);
    if (u.will) {
      const id = u.message.from.id;
      if (!this.g?.wills?.[id]) return this.store().ui(u.message.from, "home");
      delete this.g.wills[id];
      await this.save();
      await this.say(`💬 <b>${esc(u.message.from.first_name)}</b> vasiyati: ${esc(u.message.text.slice(0, 150))}`);
      return send(this.env, id, "Yuborildi ✅");
    }
    if (u.message) return this.command(u.message, u.gid);
    return this.button(u.callback_query);
  }

  lobby() {
    const b = (text, v) => ({ text, callback_data: `g:${this.g.chat}:0:${v}` });
    return [[{ text: "➕ Qo'shilish", url: `https://t.me/${this.env.BOT_USERNAME}?start=${this.g.chat}` }],
      [b("▶️ Boshlash", "boshla"), b("🎮 Rejim", "rejim"), b("⚡️ Tez", "tez")], [b("🦠 Imposter", "imposter"), b("🛑 Bekor qilish", "stop")]];
  }

  async command(m, gid) {
    const [cmd] = m.text.split(/[\s@]/);
    const id = m.from.id, name = esc(m.from.first_name), g = this.g;
    const admin = String(id) === this.env.ADMIN_ID;
    if (m.chat.type === "private") {
      if (!g || g.phase !== "lobby") return send(this.env, id, "Hozir ro'yxat ochiq emas.");
      if (g.players.some((p) => p.id === id)) return send(this.env, id, "Siz ro'yxatdasiz.");
      const cfg = await this.store().cfg();
      if (cfg.banned.includes(id)) return send(this.env, id, "⛔ Siz bloklangansiz.");
      if (g.players.length >= 16) return send(this.env, id, "Joy qolmadi (16/16).");
      g.players.push({ id, name, alive: true, open: [] });
      await this.save();
      await this.store().setUser(id, g.chat);
      await menu(this.env, id, "✅ Qo'shildingiz!");
      await send(this.env, id, HELP);
      return this.say(`${name} qo'shildi (${g.players.length}/16)`, this.lobby());
    }
    if (cmd === "/game") {
      if (g) return this.say("O'yin allaqachon ochiq. /stop");
      this.g = { chat: gid, host: id, phase: "lobby", players: [], round: 0, ...(await this.store().getSet(gid)) };
      await this.save();
      return this.say("☢️ <b>BUNKER</b>\n6–16 o'yinchi. Avval «Qo'shilish»ni, hamma yig'ilgach «Boshlash»ni bosing.", this.lobby());
    }
    if (cmd === "/test") {
      if (!admin) return send(this.env, gid, "Faqat admin uchun.");
      if (g && g.phase !== "lobby") return this.say("Avval /stop");
      this.g = g || { chat: gid, host: id, phase: "lobby", players: [], round: 0, ...(await this.store().getSet(gid)) };
      const ps = this.g.players;
      if (!ps.some((p) => p.id === id)) ps.push({ id, name, alive: true, open: [] });
      for (let i = 1; ps.length < 6; i++) ps.push({ id: -i, name: `Bot ${i}`, alive: true, open: [] });
      this.g.test = true;
      await this.store().setUser(id, gid);
      await this.save();
      return this.say("🧪 Test o'yini tayyor. /boshla, bosqichni o'tkazish: /keyingi", this.lobby());
    }
    if (cmd === "/karta") {
      if (!(await this.isAdmin(gid, id))) return send(this.env, gid, "Faqat guruh admini karta qo'sha oladi.");
      const [, k, ...words] = m.text.trim().split(/\s+/), text = esc(words.join(" ").slice(0, 60));
      if (!["kasb", "fakt", "soglik", "fobiya", "xobbi", "bagaj"].includes(k) || !text) return send(this.env, gid, "Namuna: /karta kasb Kosmonavt\nTurlar: kasb, fakt, soglik, fobiya, xobbi, bagaj");
      const ok = await this.store().addCard(gid, k, text);
      return send(this.env, gid, ok ? "✅ Karta qo'shildi. Keyingi o'yindan ishlaydi." : "Bu turda 30 ta karta to'ldi.");
    }
    if (!g) return;
    if (cmd === "/arvoh" && admin && g.test && g.phase !== "lobby") {
      const me = g.players.find((p) => p.id === id && p.alive);
      if (!me) return;
      me.alive = false;
      await this.save();
      await this.say(`🧪 ${me.name} arvohga aylandi.`);
      return this.askGhost(me);
    }
    const staff = cmd === "/stop" && (await this.store().cfg()).admins.includes(id);
    if (id !== g.host && !admin && !staff) return this.say("Buni faqat o'yinni ochgan odam qila oladi.");
    if (cmd === "/imposter" && g.phase === "lobby") {
      g.imp = !g.imp;
      await this.store().putSet(g.chat, { imp: g.imp });
      await this.save();
      return this.say(`🦠 Imposter rejimi: ${g.imp ? "yoqildi" : "o'chirildi"}`, this.lobby());
    }
    if (cmd === "/tez" && g.phase === "lobby") {
      g.fast = !g.fast;
      await this.store().putSet(g.chat, { fast: g.fast });
      await this.save();
      return this.say(`⚡️ Tez rejim: ${g.fast ? "yoqildi (muhokama 90 soniya)" : "o'chirildi"}`, this.lobby());
    }
    if (cmd === "/rejim" && g.phase === "lobby") {
      const keys = Object.keys(MODES);
      g.mode = keys[(keys.indexOf(g.mode || "bunker") + 1) % keys.length];
      await this.store().putSet(g.chat, { mode: g.mode });
      await this.save();
      return this.say(`🎮 Rejim: ${MODES[g.mode].name}\n${MODES[g.mode].rule || ""}`, this.lobby());
    }
    if (cmd === "/stop") { await this.end(); return this.say("O'yin to'xtatildi."); }
    if (cmd === "/boshla" && g.phase === "lobby") return this.start();
    if (cmd === "/keyingi" && admin) return this.onTime();
  }

  async start() {
    const g = this.g, n = g.players.length;
    if (n < 6) return this.say(`Kamida 6 kishi kerak. Hozir: ${n}`);
    g.places = Math.floor(n / 2) + (MODES[g.mode || "bunker"].places || 0);
    const extra = { ...(await this.store().cfg()).cards };
    for (const [k, v] of Object.entries(await this.store().groupCards(g.chat))) extra[k] = [...(extra[k] || []), ...v];
    const all = (k) => [...C[k], ...(extra[k] || [])];
    const mode = MODES[g.mode || "bunker"];
    const decks = {};
    for (const k of ["kasb", "fakt", "soglik", "fobiya", "xobbi", "bagaj", "maxsus"]) decks[k] = shuffle(k === "bagaj" && mode.bagaj ? [...mode.bagaj, ...(extra.bagaj || [])] : all(k));
    // Karta yetmasa takrorlanadi
    g.players.forEach((p, i) => {
      p.cards = { jy: `${["Erkak", "Ayol"][rnd(2)]}, ${18 + rnd(58)} yosh` };
      for (const k in decks) p.cards[k] = decks[k][i % decks[k].length];
    });
    g.bunker = shuffle(mode === MODES.bunker ? all("bunker") : mode.items).slice(0, 3);
    if (g.imp) for (const p of shuffle(g.players).slice(0, n >= 13 ? 2 : 1)) p.imp = true;
    for (const p of g.players) {
      const o = shuffle(g.players.filter((x) => x.id !== p.id))[0];
      p.task = { id: o.id, in: rnd(2) === 0, text: o.name };
    }
    g.phase = "starting";
    await this.save();
    const f = rnd(mode.fojia.length), img = mode === MODES.bunker ? await this.store().getImg(f + 1) : null;
    if (img) await tg(this.env, "sendPhoto", { chat_id: g.chat, photo: img });
    await this.say(`${mode.name}\n🌋 <b>Fojia:</b> ${mode.fojia[f]}\n<b>${mode.place}:</b> ${g.bunker.join("; ")}\n🚪 Joylar: ${g.places}${mode.rule ? "\n" + mode.rule : ""}`);
    for (const p of g.players)
      await send(this.env, p.id, "<b>Kartalaringiz:</b>\n" + Object.keys(NAMES).map((k) => `${NAMES[k]}: ${p.cards[k]}`).join("\n"));
    const spies = g.players.filter((p) => p.imp);
    for (const p of g.players) {
      await send(this.env, p.id, `🎯 Yashirin vazifa: ${p.task.text} ${p.task.in ? "bunkerga kirsin" : "bunkerga kirmasin"}.`);
      if (p.imp) await send(this.env, p.id, `🦠 Siz IMPOSTERsiz! Bunkerga kiring. Kuchlaringiz "✨ Maxsus karta" tugmasida. Sheriklar: ${spies.map((x) => x.name).join(", ")}`);
    }
    return this.round();
  }

  dead() { return this.g.players.filter((p) => !p.alive); }
  async ghostEvent() {
    const g = this.g;
    if (g.round % 2 === 0) return;
    g.gev ||= {};
    for (const p of this.dead().filter((x) => x.id < 0)) g.gev[p.id] = ["help", "harm"][rnd(2)];
    const v = Object.values(g.gev), help = v.filter((x) => x === "help").length, harm = v.length - help;
    g.gev = null;
    if (help === harm) return;
    const o = this.alive()[rnd(this.alive().length)];
    if (help > harm && !g.gift) {
      g.gift = true; g.places++;
      return this.say("👻🎁 Arvohlar yordami: oziq-ovqat topildi, joy 1 taga ko'paydi!");
    }
    o.cards.bagaj = help > harm ? shuffle(await this.pool("bagaj"))[0] : "Yonib ketdi 🔥";
    await send(this.env, o.id, `Yangi ${NAMES.bagaj}: ${o.cards.bagaj}`);
    return this.say(help > harm ? `👻🎁 Arvohlar ${o.name}ga yangi bagaj yubordi.` : `👻💥 Arvohlar g'azablandi! ${o.name}ning bagaji yonib ketdi.`);
  }

  async askGhost(p) {
    (this.g.wills ||= {})[p.id] = true;
    await this.save();
    await send(this.env, p.id, "💬 Vasiyatingizni shu yerga yozing: guruhga bitta oxirgi gapingiz boradi.");
    return send(this.env, p.id, "👻 Kim bunkerga kiradi? To'g'ri topsangiz +5 🥫", this.alive().map((o) => btn(o.name, `h:${this.g.chat}:0:${o.id}`)));
  }

  async reveal(p, k) {
    const g = this.g;
    p.open.push(k);
    (g.lines ||= []).push(`<b>${p.name}</b> — ${NAMES[k]}: ${p.cards[k]}`);
    const text = "🃏 <b>Ochilgan kartalar</b>\n" + g.lines.join("\n");
    const ok = g.ob && (await tg(this.env, "editMessageText", { chat_id: g.chat, message_id: g.ob, text, parse_mode: "HTML" })).ok;
    if (!ok) g.ob = (await this.say(text))?.result?.message_id;
    await this.save();
  }
  link() { return [[{ text: "➡️ Botga o'tish", url: `https://t.me/${this.env.BOT_USERNAME}?start=k_${this.g.chat}` }]]; }
  closed(p) { return Object.keys(NAMES).filter((k) => k !== "maxsus" && !p.open.includes(k)); }

  async round() {
    const g = this.g;
    g.round++;
    g.lines = []; g.ob = null;
    if (g.round === 1) for (const p of this.alive()) p.open.push("kasb");
    await this.say(`🔔 <b>${g.round}-raund</b>`, [[{ text: "🃏 Kartalarim", url: `https://t.me/${this.env.BOT_USERNAME}?start=k_${g.chat}` }]]);
    const img = await this.store().getImg(MODES[g.mode || "bunker"].img || 0);
    if (img) await tg(this.env, "sendPhoto", { chat_id: g.chat, photo: img });
    for (const p of this.alive().filter((x) => x.ghost && g.round > x.ghost)) {
      p.alive = false;
      await this.save();
      await this.say(`👻 ${p.name} qo'shimcha raundi tugadi va chiqdi.`);
      await send(this.env, p.id, "💀 Siz o'ldingiz. Qo'shimcha raundingiz tugadi.");
      await this.askGhost(p);
    }
    for (const s of g.sick || []) {
      const o = this.alive().find((x) => x.id === s.id);
      // Nishon allaqachon chiqib ketgan bo'lsa, imkoniyat qaytariladi
      if (!o) { delete g.players.find((x) => x.id === s.by).killed; continue; }
      o.alive = false;
      await this.say(`☣️ <b>${o.name}</b> virus tufayli kasallanib vafot etdi.`);
      await send(this.env, o.id, "💀 Siz o'ldingiz. Sizga virus yuqqan edi.");
      await this.askGhost(o);
    }
    g.sick = [];
    await this.ghostEvent();
    await this.save();
    if (this.alive().length <= g.places) return this.finish();
    await this.say(`👥 <b>Tiriklar: ${this.alive().length}</b> | 🚪 Joylar: ${g.places}\n` + this.alive().map((p, i) => `${i + 1}. ${p.name}${p.open.length ? ": " + p.open.map((k) => p.cards[k]).join(", ") : ""}`).join("\n"));
    if (g.round % 2 === 0 && this.alive().some((p) => p.imp)) await this.say("🤧 Kimdadir yo'tal boshlandi...");
    if (g.round % 2 === 0) {
      const list = EVENTS[g.mode || "bunker"], [text, cards] = list[rnd(list.length)], need = cards.split("|");
      const hero = this.alive().some((p) => Object.values(p.cards).some((c) => need.includes(c)));
      const lose = !hero && !g.lost && g.places > 2;
      if (lose) { g.places--; g.lost = true; await this.save(); }
      await this.say(`${text}!\n` + (hero ? "✅ Guruhda buni hal qiladigan odam bor." : lose ? "❌ Hech kim hal qila olmadi: joy 1 taga kamaydi." : "⚠️ Qiyinchilik bilan yengib o'tildi."));
      if (this.alive().length <= g.places) return this.finish();
    }
    if (g.round % 2 === 0) for (const p of this.dead()) await send(this.env, p.id, "👻 Tiriklarga nima yuboramiz?", [btn("🎁 Yordam", `q:${g.chat}:${g.round}:help`), btn("💥 Balo", `q:${g.chat}:${g.round}:harm`)]);
    if (g.round === 1) {
      return this.talk();
    }
    if (!this.alive().some((p) => this.closed(p).length)) return this.talk();
    await this.phase("open", 60);
    // Avval shaxsiy tugmalar, keyin guruhga xabar
    for (const p of this.alive()) await this.ask(p);
    await this.say("Kartangizni tanlang (60 soniya).", this.link());
  }

  // Joriy bosqich tugmalarini o'yinchiga yuboradi
  async ask(p) {
    const g = this.g;
    if (!p.alive || g.acts?.[p.id]) return;
    if (g.phase === "open" && this.closed(p).length)
      await send(this.env, p.id, "Qaysi kartani ochasiz? (60 soniya)", this.closed(p).map((k) => btn(NAMES[k], `o:${g.chat}:${g.round}:${k}`)));
    if (g.phase === "vote")
      await send(this.env, p.id, "Kim chiqsin? (60 soniya)", this.alive().filter((x) => x.id !== p.id).map((x) => btn(x.name, `v:${g.chat}:${g.round}:${x.id}`)).concat([btn("🚫 Hech kimga", `v:${g.chat}:${g.round}:0`)]));
    if (g.phase === "rps" && g.tied.includes(p.id))
      await send(this.env, p.id, "Tanlang (45 soniya):", Object.entries(RPS).map(([k, t]) => btn(t, `r:${g.chat}:${g.round}:${k}`)));
  }

  async talk() {
    const sec = this.g.fast ? 90 : MODES[this.g.mode || "bunker"].talk || 180;
    await this.phase("talk", sec);
    const g = this.g;
    // Eski ro'yxat tepada qolmasin: o'chirib, muhokama xabari bilan pastga tushiramiz
    if (g.ob) { await tg(this.env, "deleteMessage", { chat_id: g.chat, message_id: g.ob }); g.ob = null; await this.save(); }
    const cards = g.lines?.length ? "🃏 <b>Ochilgan kartalar</b>\n" + g.lines.join("\n") + "\n\n" : "";
    return this.say(cards + `🗣 Muhokama: ${sec} soniya.`, this.g.fast ? [btn("✅ Ovozga tayyorman", `t:${this.g.chat}:${this.g.round}:1`)] : undefined);
  }

  async vote() {
    const g = this.g;
    await this.phase("vote", 60);
    g.board = (await this.say(this.board(false), this.link()))?.result?.message_id;
    await this.save();
    for (const p of this.alive()) await this.ask(p);
    g.gv = {};
    await this.save();
    for (const p of this.dead()) await send(this.env, p.id, "👻 Arvoh ovozi: kimga qarshi? (2 ta arvoh kelishsa +1 ovoz)", this.alive().map((o) => btn(o.name, `w:${g.chat}:${g.round}:${o.id}`)));
  }

  async button(q) {
    const g = this.g, [type, chat, round, val] = q.data.split(":");
    const answer = (text) => tg(this.env, "answerCallbackQuery", { callback_query_id: q.id, text });
    if (type === "g") {
      if (val !== "game" && g && q.from.id !== g.host && String(q.from.id) !== this.env.ADMIN_ID) return answer("Buni faqat o'yinni ochgan odam qila oladi.");
      await answer();
      return this.command({ from: q.from, chat: { type: "group" }, text: "/" + val }, Number(chat));
    }
    if (type === "m") return this.special(q, val);
    if (type === "a") return this.ability(q, round, val);
    if (type === "q" || type === "w") {
      const me = g?.players.find((x) => x.id === q.from.id && !x.alive);
      if (!me || Number(round) !== g.round || (type === "w" && g.phase !== "vote")) return answer("Eski tugma.");
      (type === "q" ? (g.gev ||= {}) : (g.gv ||= {}))[me.id] = val;
      await this.save();
      return answer("Qabul qilindi 👻");
    }
    if (type === "h") {
      const me = g?.players.find((x) => x.id === q.from.id && !x.alive);
      if (!me || (g.guess ||= {})[me.id]) return answer("Taxmin qabul qilinmaydi.");
      g.guess[me.id] = Number(val);
      await this.save();
      return answer("Taxmin qabul qilindi 👻");
    }
    if (type === "k") {
      const me = g?.players.find((x) => x.id === q.from.id);
      if (!me?.cards) return answer("Siz o'yinda emassiz.");
      await send(this.env, me.id, "<b>Kartalaringiz:</b>\n" + Object.keys(NAMES).map((k) => `${NAMES[k]}: ${me.cards[k]}${me.open.includes(k) ? " 👁" : ""}`).join("\n"));
      return answer("Shaxsiy chatga yubordim.");
    }
    const p = g?.players.find((x) => x.id === q.from.id && x.alive);
    const need = { o: "open", p: "poll", v: "vote", r: "rps", t: "talk" }[type];
    if (!p || g.phase !== need || Number(round) !== g.round) return answer("Eski tugma yoki vaqt tugagan.");
    if (type === "r" && !g.tied.includes(p.id)) return answer("Siz qatnashmaysiz.");
    if (g.acts[p.id]) return answer("Siz tanlab bo'lgansiz.");
    g.acts[p.id] = val;
    await this.save();
    await answer("Qabul qilindi ✅");
    const done = Object.keys(g.acts).length;
    if (type === "t") { if (done > this.alive().length / 2) return this.vote(); }
    else if (type === "o") {
      await this.reveal(p, val);
      if (done >= this.alive().filter((x) => this.closed(x).length || g.acts[x.id]).length) return this.talk();
    } else if (type === "p") {
      const half = this.alive().length / 2;
      const count = Object.values(g.acts).filter((x) => x === val).length;
      if (count > half) return val === "go" ? this.talk() : this.vote();
      if (done === this.alive().length) return this.vote();
    } else if (type === "v") {
      await this.showVotes(false);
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
      if (g.fast) return this.vote();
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

  nameOf(id) { return this.g.players.find((p) => p.id === Number(id))?.name || "Hech kim"; }
  weight(from, to) {
    const g = this.g, a = g.players.find((p) => p.id === Number(from)), b = g.players.find((p) => p.id === Number(to));
    return a.block === g.round || b?.immune === g.round ? 0 : a.x2 === g.round ? 2 : 1;
  }
  board(closed) {
    const lines = Object.entries(this.g.acts).map(([from, to]) => {
      const w = this.weight(from, to);
      return `${this.nameOf(from)} → ${this.nameOf(to)}${w === 1 ? "" : ` (${w})`}`;
    });
    const head = closed ? "🗳 <b>Ovoz berish yakunlandi</b>" : `🗳 <b>Ovoz berish (60 soniya)</b> ${lines.length}/${this.alive().length}`;
    return head + "\n\n" + (lines.join("\n") || (closed ? "Hech kim ovoz bermadi." : "Hozircha ovoz yo'q."));
  }
  // Bitta xabar yangilanib boradi, guruh limiti to'lib qolmaydi
  async showVotes(closed) {
    const g = this.g, extra = { parse_mode: "HTML", ...(!closed && { reply_markup: { inline_keyboard: this.link() } }) };
    if (g.board) {
      const r = await tg(this.env, "editMessageText", { chat_id: g.chat, message_id: g.board, text: this.board(closed), ...extra });
      if (r.ok) return;
    }
    if (closed) await this.say(this.board(true));
  }

  async tally() {
    const g = this.g, count = {};
    const name = (id) => this.nameOf(id);
    for (const [from, to] of Object.entries(g.acts)) {
      const w = this.weight(from, to);
      if (w) count[to] = (count[to] || 0) + w;
    }
    for (const to of g.extra || []) {
      if (g.players.find((p) => p.id === Number(to))?.immune === g.round) continue;
      count[to] = (count[to] || 0) + 1;
    }
    g.extra = [];
    const gv = {};
    for (const p of this.dead()) {
      const t = p.id < 0 ? this.alive()[rnd(this.alive().length)].id : g.gv?.[p.id];
      if (this.alive().some((o) => o.id === Number(t))) gv[t] = (gv[t] || 0) + 1;
    }
    const [first, second] = Object.entries(gv).sort((a, b) => b[1] - a[1]);
    const ghost = first && first[1] >= 2 && first[1] !== second?.[1] && g.players.find((p) => p.id === Number(first[0]));
    if (ghost && ghost.immune !== g.round) {
      count[ghost.id] = (count[ghost.id] || 0) + 1;
      await this.say(`👻 Arvohlar ${ghost.name}ga qarshi +1 ovoz qo'shdi.`);
    }
    g.gv = {};
    await this.showVotes(true);
    const total = Object.entries(count).sort((a, b) => b[1] - a[1]).map(([to, n]) => `${name(to)}: ${n}`);
    await this.say("📊 <b>Natija:</b>\n" + (total.join("\n") || "Hisobga olingan ovoz yo'q."));
    const max = Math.max(0, ...Object.values(count));
    const top = Object.keys(count).filter((id) => count[id] === max).map(Number);
    if (top.includes(0)) return this.round();
    if (top.length === 1) return this.kick(top[0]);
    if (!top.length) return this.round();
    if (g.mode === "zombi") { await this.say("🤫 Teng ovoz. Shovqin qilmaslik uchun hech kim chiqmadi."); return this.round(); }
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
    g.phase = "next";
    if (!p.ghost && !p.perk && (await this.has(p, "rv"))) {
      p.ghost = g.round + 1; p.perk = true;
      await this.save();
      await this.say(`🔁 ${p.name} bir raundga qaytdi!`);
      return this.round();
    }
    p.alive = false;
    await this.save();
    await this.say(`❌ <b>${p.name}</b> bunkerdan tashqarida qoldi.`);
    await send(this.env, p.id, "💀 Siz o'ldingiz. Ovoz natijasida bunkerdan tashqarida qoldingiz.");
    if (this.alive().length > g.places) await this.askGhost(p);
    return this.alive().length > g.places ? this.round() : this.finish();
  }

  async finish() {
    const g = this.g, inside = this.alive(), spy = inside.filter((p) => p.imp);
    const win = spy.length ? spy : inside;
    const done = (p) => p.task && inside.some((x) => x.id === p.task.id) === p.task.in;
    if (!g.test) await this.store().addStats(g.players.map((p) => {
      const won = win.includes(p) ? 1 : 0;
      return [p.id, p.name, won, 2 + won * 10 + (done(p) ? 5 : 0) + (won && p.imp ? 5 : 0) + (inside.some((x) => x.id === g.guess?.[p.id]) ? 5 : 0)];
    }));
    await this.say((spy.length ? "🦠 <b>Imposter g'alaba qozondi:</b>\n" : "🏆 <b>Bunkerga kirganlar:</b>\n") + win.map((x) => `${x.name} (${x.cards.kasb})`).join("\n"));
    const tasks = g.players.filter(done).map((p) => p.name);
    if (tasks.length) await this.say(`🎯 Yashirin vazifani bajardi: ${tasks.join(", ")}`);
    await this.say(this.story(inside), [btn("🔁 Yana o'ynash", `g:${g.chat}:0:game`)]);
    if (!g.test) {
      await this.store().openStar(g.chat, Object.fromEntries(g.players.map((p) => [p.id, p.name])));
      await this.say("⭐️ Eng ishonarli o'yinchi kim edi? Yarmidan ko'pi tanlasa, +5 🥫", g.players.map((p) => btn(p.name, `e:${g.chat}:0:${p.id}`)));
    }
    return this.end();
  }

  story(win) {
    const has = (k, list) => win.some((p) => list.includes(p.cards[k]));
    const need = MODES[this.g.mode || "bunker"].need;
    const checks = need ? need.map(([l, t]) => [has("kasb", l), t]) : [
      [has("kasb", ["Jarroh", "Hamshira", "Farmatsevt", "Veterinar"]), "kasalliklarni davolaydigan odam"],
      [has("kasb", ["Fermer", "Agronom", "Oshpaz"]), "oziq-ovqatni biladigan odam"],
      [has("kasb", ["Elektrik", "Muhandis", "Santexnik", "Quruvchi", "Payvandchi"]), "bunkerni ta'mirlaydigan odam"],
    ];
    const lines = [];
    let extra = 0;
    for (const [cards, what, score] of STORY) {
      const need = cards.split("|");
      for (const p of win) {
        const c = Object.values(p.cards).find((v) => need.includes(v));
        if (c) { lines.push(`${score > 0 ? "✅" : "⚠️"} ${p.name} (${c}) ${what}.`); extra += score; break; }
      }
    }
    const base = checks.filter((c) => c[0]).length;
    const ok = Math.max(0, Math.min(3, base + (extra >= 3 ? 1 : extra < 0 ? -1 : 0)));
    const end = ["Guruh bir oyga ham chidamadi. ☠️", "Ko'pchilik halok bo'ldi. 😔", "Qiyinchilik bilan omon qolishdi. 😓", "Yangi hayot boshlandi! 🌱"][ok];
    const lack = checks.filter((c) => !c[0]).map((c) => c[1]);
    return `📖 <b>Bir yildan so'ng:</b> ${end}` + (lines.length ? "\n" + lines.join("\n") : "") + (lack.length ? `\nYetishmadi: ${lack.join(", ")}.` : "");
  }
}

export default {
  async fetch(request, env) {
    if (!env.SECRET || request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.SECRET) return new Response("OK");
    try {
      const u = await request.json();
      const m = u.message, q = u.callback_query;
      let gid;
      const main = env.GAME.get(env.GAME.idFromName("stats"));
      const cm = u.my_chat_member;
      if (cm && cm.chat.type.includes("group")) {
        await main.saveGroup(cm.chat.id, ["left", "kicked"].includes(cm.new_chat_member.status) ? null : cm.chat.title);
        if (["left", "kicked"].includes(cm.old_chat_member.status) && ["member", "administrator"].includes(cm.new_chat_member.status)) {
          await setCommands(env);
          await send(env, cm.chat.id, "👋 Salom! O'yin ochish uchun tugmani bosing.", [btn("🎮 O'yin ochish", `g:${cm.chat.id}:0:game`)]);
        }
        return new Response("OK");
      }
      if (m?.chat.type.includes("group") && m.text?.startsWith("/")) {
        await main.saveGroup(m.chat.id, m.chat.title);
        if (m.text.split(/[\s@]/)[0] === "/sozla") {
          await setCommands(env);
          await send(env, m.chat.id, "✅ Guruh saqlandi. Egasi yoki admin botda ⚙️ Sozlash tugmasini bossin.", [[{ text: "⚙️ Botga o'tish", url: `https://t.me/${env.BOT_USERNAME}` }]]);
          return new Response("OK");
        }
      }
      if (q?.data.startsWith("c:") || m?.chat.type === "private") {
        if (await env.GAME.get(env.GAME.idFromName("stats")).panel(u)) return new Response("OK");
      }
      if (q?.data.startsWith("s:") || (m?.chat.type === "private" && m.text === MENU[5])) {
        await main.setup(u);
      } else if (q?.data.startsWith("b:")) {
        const code = q.data.split(":")[2];
        const ok = await env.GAME.get(env.GAME.idFromName("stats")).item(q.from.id, esc(q.from.first_name), code, 1);
        await tg(env, "answerCallbackQuery", { callback_query_id: q.id, text: ok ? "Sotib olindi ✅" : "Konserva yetmaydi 🥫", show_alert: true });
      } else if (q?.data.startsWith("e:")) {
        const [, chat, , target] = q.data.split(":");
        await main.star(q, chat, target);
      } else if (q?.data.startsWith("u:")) {
        await tg(env, "answerCallbackQuery", { callback_query_id: q.id });
        await main.ui(q.from, q.data.split(":")[2]);
      } else if (q) gid = q.data.split(":")[1];
      else if (m?.photo && m.chat.type === "private") {
        const n = Number(m.caption?.match(/^\/rasm (\d+)$/)?.[1]);
        if (String(m.from.id) === env.ADMIN_ID && n >= 0 && n < IMGS.length && m.caption) {
          await env.GAME.get(env.GAME.idFromName("stats")).setImg(n, m.photo.at(-1).file_id);
          await send(env, m.chat.id, `✅ Rasm saqlandi: ${IMGS[n]}`);
        }
      } else if (m?.text && m.chat.type === "private" && MENU.includes(m.text)) {
        gid = String((await env.GAME.get(env.GAME.idFromName("stats")).getUser(m.from.id)) || m.from.id);
        u.menu = true;
      } else if (m?.text) {
        const [cmd, arg] = m.text.split(" ");
        const c = cmd.split("@")[0];
        if (c === "/rasm") {
          await send(env, m.chat.id, "Rasm yuboring, izohiga /rasm RAQAM yozing:\n" + IMGS.map((x, i) => `${i}. ${x}`).join("\n"));
        } else if (c === "/id") {
          await send(env, m.chat.id, `Sizning ID: ${m.from.id}`);
        } else if (c === "/stat") {
          const s = await env.GAME.get(env.GAME.idFromName("stats")).getStats();
          const top = Object.values(s?.p || {}).sort((a, b) => b.w - a.w).slice(0, 10);
          await send(env, m.chat.id, `📈 O'yinlar: ${s?.games || 0}\n` + top.map((x, i) => `${i + 1}. ${x.name}: ${x.w} g'alaba / ${x.g} o'yin`).join("\n"));
        } else if (m.chat.type === "private") {
          if (c === "/start" && arg?.startsWith("k_")) {
            gid = arg.slice(2);
            u.menu = true;
            u.message.text = MENU[1];
          } else if (c === "/start" && arg) gid = arg;
          else {
            const last = !c.startsWith("/") && (await main.getUser(m.from.id));
            if (last) { gid = String(last); u.will = true; } else await main.ui(m.from, "home");
          }
        } else if (["/game", "/boshla", "/stop", "/test", "/keyingi", "/imposter", "/rejim", "/tez", "/karta", "/arvoh"].includes(c)) gid = String(m.chat.id);
      }
      if (gid) await env.GAME.get(env.GAME.idFromName(gid)).handle({ ...u, gid: Number(gid) });
    } catch (e) {
      console.error(e);
    }
    return new Response("OK");
  },
};
