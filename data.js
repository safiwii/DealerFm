// TODO: заменить демо-данные ответами команды
(() => {
const room = (id, n, label, subtitle) => ({ id, code: `${n} // ${id.toUpperCase()}`, label, subtitle });
window.DEALER_DATA = {
  family: {
    name: "DEALER FAMILY", shortCode: "D·F", foundedYear: 2022,
    slogan: "Chillin’ out w Dealer Family and still ballin", passphrase: "ballin",
    media: { bgVideo: "assets/bg/pavilion.mp4", bgPoster: "assets/bg/pavilion-poster.jpg" },
    links: { channel: "https://t.me/", chat: "https://t.me/", bot: "https://t.me/Dealer", authorName: "ST★R", authorUrl: "https://t.me/" }
  },
  rooms: {
    hall: room("hall", "00", "Холл", "Стол накрыт, дилер на месте"),
    dossier: room("dossier", "01", "Хранители", "Те, кто держит дом после полуночи"),
    code: { ...room("code", "02", "Кодекс", "Шесть договорённостей за общим столом"), edition: "05.08.2025" },
    alliance: room("alliance", "03", "Союзы", "Дома, которым у нас открыта дверь"),
    lounge: room("lounge", "04", "02:14 Ночь", "Треки, записки и тихие разговоры"),
    vault: room("vault", "05", "Сейф", "Пять печатей и хроника дома")
  },
  // треки админов: assets/audio/admins/01-sonya.mp3, 02-nastya.mp3, 03-marina.mp3, 04-lera.mp3, 05-daiana.mp3
  // впишите путь в trackSrc и длительность в trackDuration; 04 // LOUNGE возьмёт те же файлы
  admins: [
    { id: "sonya", name: "Sonya", role: "OWN", roleLabel: "Хозяйка дома", status: "active", telegram: "https://t.me/",
      character: "Чонгук (JK)", kanji: "主", daiji: "壱", archetype: "sovereign", archetypeCode: "I · SOVEREIGN",
      shadeTitle: "Линия власти", edition: "EDITION 01 · CROWN", quote: "Курс дома и финальное слово.",
      rolePoints: ["Основа дома и курс", "Финальное слово", "Архитектура правил"],
      track: "Кондиции - Влад Раговский", trackTag: "ВЫБОР КОМАНДЫ", trackSrc: "", trackDuration: "", backTeaser: "Курс, границы и финальное слово\u00A0дома.",
      specs: [{ k: "КАРТА", v: "壱 · OWN" }, { k: "ГРАНЬ", v: "I · SOVEREIGN" }, { k: "ФОКУС", v: "Стратегия" }],
      photoHint: "assets/admins/01-sonya.jpg", photos: ["assets/admins/01-sonya.jpg"], hasSecretSeal: false },
    { id: "nastya", name: "Nastya", role: "CHAT", roleLabel: "Чат", status: "active", telegram: "https://t.me/",
      character: "Чонгук (JK)", kanji: "談", daiji: "弐", archetype: "pulse", archetypeCode: "II · PULSE",
      shadeTitle: "Пульс 02:14", edition: "EDITION 02 · 02:14", quote: "Живой ритм ночного чата.",
      rolePoints: ["Живой ритм чата", "Контакт с людьми", "Тепло флудилки без лишнего шума"],
      track: "Полный бак - Бустер", trackTag: "ВЫБОР КОМАНДЫ", trackSrc: "", trackDuration: "", backTeaser: "Ночной пульс чата, где не гаснет\u00A0свет.",
      specs: [{ k: "КАРТА", v: "弐 · CHAT" }, { k: "ГРАНЬ", v: "II · PULSE" }, { k: "ФОКУС", v: "До утра" }],
      photoHint: "assets/admins/02-nastya.jpg", photos: ["assets/admins/02-nastya.jpg"], hasSecretSeal: false },
    { id: "marina", name: "Marina", role: "UNION", roleLabel: "Союзы", status: "active", telegram: "https://t.me/",
      character: "Чонгук (JK)", kanji: "縁", daiji: "参", archetype: "envoy", archetypeCode: "III · ENVOY",
      shadeTitle: "Холодная дипломатия", edition: "EDITION 03 · PACT", quote: "Мосты между домами.",
      rolePoints: ["Мосты с союзными семьями", "Договорённости", "Лицо дома за павильоном"],
      track: "3D - Jung Kook", trackTag: "МИКС · 02:14", trackSrc: "", trackDuration: "", backTeaser: "Мосты с союзниками и лицо за пределами\u00A0павильона.",
      specs: [{ k: "КАРТА", v: "参 · UNION" }, { k: "ГРАНЬ", v: "III · ENVOY" }, { k: "ФОКУС", v: "Связи" }],
      photoHint: "assets/admins/03-marina.jpg", photos: ["assets/admins/03-marina.jpg"], hasSecretSeal: false },
    { id: "lera", name: "Lera", role: "INFO", roleLabel: "Инфо", status: "active", telegram: "https://t.me/",
      character: "Чонгук (JK)", kanji: "録", daiji: "肆", archetype: "archive", archetypeCode: "IV · ARCHIVE",
      shadeTitle: "Точный кадр", edition: "EDITION 04 · RECORD", quote: "Хроника и голос канала.",
      rolePoints: ["Хроника и публикации", "Чистая подача", "Архивный голос канала с 2022"],
      track: "Daechwita - Agust D", trackTag: "МИКС · 02:14", trackSrc: "", trackDuration: "", backTeaser: "Память канала, точность кадра и архив с\u00A02022.",
      specs: [{ k: "КАРТА", v: "肆 · INFO" }, { k: "ГРАНЬ", v: "IV · ARCHIVE" }, { k: "ФОКУС", v: "Факты" }],
      photoHint: "assets/admins/04-lera.jpg", photos: ["assets/admins/04-lera.jpg"], hasSecretSeal: true },
    { id: "daiana", name: "Daiana", role: "INTER", roleLabel: "Интерактивы", status: "active", telegram: "https://t.me/",
      character: "Чонгук (JK)", kanji: "遊", daiji: "伍", archetype: "spark", archetypeCode: "V · SPARK",
      shadeTitle: "Ночной драйв", edition: "EDITION 05 · LIVE", quote: "Вечера, игры и сцена.",
      rolePoints: ["Интерактивы", "Энергия вечеров", "Движение и сцена семьи"],
      track: "Still With You - Jung Kook", trackTag: "МИКС · 02:14", trackSrc: "", trackDuration: "", backTeaser: "Искры вечеров, интерактивы и темп внутри\u00A0зала.",
      specs: [{ k: "КАРТА", v: "伍 · INTER" }, { k: "ГРАНЬ", v: "V · SPARK" }, { k: "ФОКУС", v: "Азарт" }],
      photoHint: "assets/admins/05-daiana.jpg", photos: ["assets/admins/05-daiana.jpg"], hasSecretSeal: false }
  ],
  // кодекс, редакция 05.08.2025
  rules: [
    { roman: "I", kanji: "盟", title: "Два дома - предел",
      note: "Максимум две семьи, включая Dealer. Разменивать имя здесь не принято.",
      stamp: "ЛИМИТ · 02 СЕМЬИ", details: "", critical: false },
    { roman: "II", kanji: "印", title: "Знак на виду",
      note: "Инициал dealer / дилер / vt's в био - либо метка d07 в ник.",
      stamp: "МЕТКА · BIO / d07", details: "Если в нике или премиуме нет другой семьи - инициал идёт в био. Наш премиум засчитывается, только если Dealer читается чётко; если нет или в био уже стоит другая семья - дублируешь инициал.", critical: false },
    { roman: "III", kanji: "律", title: "Держи пульс",
      note: "Норма - 100 сообщений в день. За столом не отсиживаются молча.",
      stamp: "100 / СУТКИ · WARN", details: "Не дотягиваешь до проверки - предупреди заранее в инфо-чате. Тишина без предупреждения закрывается варном.", critical: false },
    { roman: "IV", kanji: "礼", title: "Тон равных",
      note: "Уважение ко всем без исключений - к участникам и к администрации.",
      stamp: "КОДЕКС · УВАЖЕНИЕ", details: "", critical: false },
    { roman: "V", kanji: "黙", title: "Чёрная черта",
      note: "Унижения, оскорбления, слив из чата и обсуждение других семей - под полным запретом.",
      stamp: "ЗАПРЕТ · KICK", details: "", critical: true, verdict: "Наказание без торга - кик из семьи.", hasSecretSeal: true },
    { roman: "VI", kanji: "休", title: "Пауза без побега",
      note: "Рест до 7 дней - остаёшься в чате. Дольше - временный выход, по возвращении ждём обратно.",
      stamp: "7 ДН · РАЗ В 1,5 МЕС", details: "Инициал на время реста снимать запрещено. Полноценный рест доступен раз в 1,5 месяца.", critical: false }
  ],
  alliances: [['ares','01','Ares','#c9a24b','#6e1f2a','#efe4c8','#0b0706','shoji-arch','asanoha','冠','gold','bell-arch','Золотой зал, бархатный тон и амбиции на год вперёд.','ЗАЛ|ЗОЛОТО|2026/27',1,20,2,7.4,-1.2,-2.4,0],
['cypher','02','Cypher','#d96b27','#2b6b78','#f0dfd1','#090605','ink-slash','diagonal-rain','焔','ember','rising-embers','Слишком горячо для рая - угли, дым и дерзкий бит.','ЖАР|УГЛИ|НОЧЬ',2,41,1,8.6,-3.4,2.1,6],
['spectrum','03','Spectrum','#b8bec7','#7a3333','#e6e9ed','#070709','vhs-badge','crt-vinyl','響','chrome','vhs-wave','Помехи старого ТВ, трубка в руке и живой характер.','VHS|ВОЛНА|ИРОНИЯ',1,72,1,8.1,-5.1,2.6,34],
['blizzard','04','BLIZZARD','#b84a86','#cdd5e0','#f0e4ec','#090509','editorial-fade','fine-grid-orbits','氷','chrome','glass-bubbles','Хром, стекло и неоновые лепестки посреди ночной вьюги.','Y2K ХРОМ|ЛЁД|ШЁЛК',2,82,2,6.9,-2,-2.2,28],
['morukh','05','Morukh','#c2553a','#5b334e','#e5e0dc','#080507','poster','halftone','蝕','ember','airlock-halo','Шипастый нимб, растр и тихая готика закрытого шлюза.','ПОСТЕР|ГОТИКА|AIRLOCK 004',4,50,3,6.2,-.6,1.5,10],
['anora','06','Anora','#d6c4b0','#7a5c47','#efe5d8','#0a0807','shoji-browser','corner-marks','艶','gold','lookbook-sphere','Тёплый эспрессо, чистый глянец и журнальная тишина.','ЛЮКС|ГЛЯНЕЦ|ЭСТЕТИКА',3,19,2,7.8,-4.2,1.9,18],
['hird','07','Hird','#d49a3a','#3d2817','#f0dfc0','#0a0705','crest-stamp','washi-grain','炉','gold','hearth-breath','Тихий огонь камина, резное золото и вкус старого дома.','ОЧАГ|ВИНТАЖ|ТЕПЛО',5,27,1,9,-2.7,-2,26],
['arena','08','Arena','#39b8be','#1c2a2e','#d7f0f2','#050a0c','tactical-badge','coord-grid','陣','chrome','quartz-crack','Камуфляж, бирюзовый кварц и холодный прицел ночного боя.','КИБЕР|КВАРЦ|АРЕНА',3,64,2,6.7,-1.5,-2.7,0],
['degum','09','Degum','#5f8a3e','#9e2f2b','#dfe3dc','#070807','grunge-frame','scratches-35mm','闘','ember','film-glitch','Правило подвала, угольная плёнка и вопрос без ответа.','ГРАНЖ|ПОДВАЛ|35ММ',6,18,2,7.1,-5.8,2.8,4],
['hazard','10','Hazard','#a8242e','#d0d5dd','#eef0f4','#090506','fan-fade','seigaiha-steel','刃','ember','steel-fan','Две маски, точёная сталь и вспышка кармина в темноте.','СТАЛЬ|КАРМИН|КЛИНОК',7,34,3,5.8,-1.1,-2.5,10],
['kendon','11','Kendon','#2f78d8','#dce4ee','#e2ebf6','#060910','chain-badge','blueprint-rim','鎖','chrome','chain-wheel','Цепи, хром, дым и тяжёлый бас ночного проспекта.','ХРОМ|ЦЕПИ|БАС',6,66,3,6.4,-3.9,-1.8,36],
['syntra','12','Syntra','#7cc2eb','#dceefa','#e6f3fc','#060b12','frost-shoji','asanoha-ice','雪','chrome','frost-snow','Зимний сон, кристальный лёд и светлый юмор среди сугробов.','ЛЁД|СНЕГ|СОН',5,78,2,7.6,-4.7,2.3,0],
['furbo','13','Furbo','#d89b72','#842532','#f4e4d8','#0c0809','editorial-bokeh','bokeh-corners','華','gold','copper-garland','Острый взгляд, медный блеск и подарки под бой часов.','ШИК|МЕДЬ|ОГОНЬКИ',7,79,2,7.2,-2.3,1.7,26],
['wang','P·01','WANG','#d8d5ce','#141414','#eceae4','#070708','cartridge-zine','halftone-ink','墨','ember','raw-concrete','Сырой спрей, тушь на бетоне и честное портфолио без глянца.','PORTFOLIO|INK|LIVE'],
['cccl','P·02','CCCL','#e2a94b','#3d74c7','#f2e5ce','#110e0b','cartridge-archive','dark-wood','茶','gold','polaroid-archive','Полароиды на тёмном столе: чай, слухи и тёплые сводки.','GOSSIP|TEA|MESSAGES']
  ].map(([id,index,name,accent,secondary,ink,bg,layout,texture,kanji,sound,artifact,verdict,tags,row,x,depth,duration,delay,tilt,y]) => ({
    id, index, name, type: row ? "house" : "project", status: row ? "ally" : "live", url: "#", avatar: `assets/alliances/${id}.jpg`,
    palette: { accent, secondary, ink, bg }, layout, texture, kanji, sound, artifact, verdict, tags: tags.split("|"),
    ctaLabel: id === "anora" ? "swipe →" : row ? "КАНАЛ →" : "ПРОЕКТ →", sky: row ? { row, x, y, depth, duration, delay, tilt } : null
  })),
  // track: первые 2 - реальный выбор команды (без привязки к конкретной админше),
  // остальные 3 - временный микс 02:14, их легко заменить
  playlist: [
    ["Кондиции", "Влад Раговский", "выбор · админы"],
    ["Полный бак", "Бустер", "выбор · админы"],
    ["3D", "Jung Kook", "микс · 02:14"],
    ["Daechwita", "Agust D", "микс · 02:14"],
    ["Still With You", "Jung Kook", "микс · 02:14"]
  ].map(([title, artist, tag], i) => ({ id: `track-0${i + 1}`, title, artist, tag, duration: "", src: "", cover: "", accentHue: 205 + i * 6 })),
  memes: [
    ["«Я на пять минут»", "Nastya", "сказано в 02:14"],
    ["«Это не спам, это искусство»", "Daiana", "после сорока стикеров"],
    ["«Сейчас всё оформлю»", "Lera", "за минуту до дедлайна"],
    ["«Союз? Наливайте чай»", "Marina", "новым гостям"],
    ["«Спать - для других домов»", "Sonya", "на рассвете"]
  ].map(([frontQuote, backAuthor, backContext], i) => ({ id: `meme-${i + 1}`, frontQuote, backAuthor, backContext, hasSecretSeal: i === 2 })),
  timeline: [
    ["2022", "Первая раздача", "Дом открывает двери."],
    ["2023", "Первые союзы", "За столом появляются гости."],
    ["2024", "Ночной лаунж", "02:14 становится нашим временем."],
    ["2025", "1K+", "Тысяча человек под одной луной."],
    ["2026", "Павильон", "Дом получает свою вселенную."]
  ].map(([date, title, text]) => ({ date, title, text })),
  sealHints: { 1: "Ищи рядом с луной.", 2: "У того, кто всё записывает.", 3: "Ищи в отражении за чертой.", 4: "Назови слово, которым всё кончается.", 5: "Досмотри хронику до конца." }
};
})();
