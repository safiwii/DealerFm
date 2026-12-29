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
  unions: ["Moon Court", "Cobalt Room", "Silver Koi", "Night Shift", "Velvet Ace", "Paper Fan", "Ice Lantern", "Black Lotus", "Chrome Tiger", "Quiet Storm", "Late Train", "North Gate"]
    .map((name, i) => ({ id: `union-${i + 1}`, name, note: "Демо-союз дома", link: "https://t.me/", tier: i < 3 ? "inner" : "friend" })),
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
