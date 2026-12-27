// TODO: заменить демо-данные ответами команды
(() => {
const room = (id, n, label, subtitle) => ({ id, code: `${n} // ${id.toUpperCase()}`, label, subtitle });
const admin = (id, name, role, roleLabel, character, quote, bio, track, status = "active") =>
  ({ id, name, role, roleLabel, character, status, photos: [], quote, bio, track, telegram: "https://t.me/", hasSecretSeal: id === "lera" });

window.DEALER_DATA = {
  family: {
    name: "DEALER FAMILY", shortCode: "D·F", foundedYear: 2024,
    slogan: "Chillin’ out w Dealer Family and still ballin", passphrase: "ballin",
    media: { bgVideo: "assets/bg/pavilion.mp4", bgPoster: "assets/bg/pavilion-poster.jpg" },
    links: { channel: "https://t.me/", chat: "https://t.me/", bot: "https://t.me/Dealer", authorName: "ST★R", authorUrl: "https://t.me/" }
  },
  rooms: {
    hall: room("hall", "00", "Холл", "Стол накрыт, дилер на месте"),
    dossier: room("dossier", "01", "Хранители", "Те, кто держит дом после полуночи"),
    code: room("code", "02", "Кодекс", "Шесть договорённостей за общим столом"),
    alliance: room("alliance", "03", "Союзы", "Дома, которым у нас открыта дверь"),
    lounge: room("lounge", "04", "02:14 Ночь", "Треки, записки и тихие разговоры"),
    vault: room("vault", "05", "Сейф", "Пять печатей и хроника дома")
  },
  admins: [
    admin("sonya", "Sonya", "OWN", "Хозяйка дома", "Дилер", "Раздаю карты, а не приказы.", "Держит дом и последнее слово.", "Midnight Deal"),
    admin("nastya", "Nastya", "CHAT", "Чат", "Голос ночи", "Тишина в чате — не наш жанр.", "Бережёт атмосферу разговоров.", "Lacquer Talk"),
    admin("marina", "Marina", "UNION", "Союзы", "Дипломат", "Друзей дома встречаем лично.", "Ведёт союзы и гостей.", "Open Doors", "rest"),
    admin("lera", "Lera", "INFO", "Инфо", "Архивариус", "Всё записано. Почти всё.", "Отвечает за новости и хронику.", "Paper Moon"),
    admin("daiana", "Daiana", "INTER", "Интерактивы", "Крупье", "Ставка сделана — играем.", "Придумывает игры и вечера.", "All In")
  ],
  rules: [
    ["I", "Уважай стол", "Спорить можно, унижать нельзя."],
    ["II", "Без чужого", "Личное остаётся личным."],
    ["III", "Не сливай", "Что было в доме, живёт в доме."],
    ["IV", "Без спама", "Шуми красиво и по делу."],
    ["V", "Бережно", "Видишь, что кому-то плохо, — позови админа."],
    ["VI", "Still ballin", "Отдыхаем, но держим уровень."]
  ].map(([roman, title, note]) => ({ roman, title, note })),
  unions: ["Moon Court", "Cobalt Room", "Silver Koi", "Night Shift", "Velvet Ace", "Paper Fan", "Ice Lantern", "Black Lotus", "Chrome Tiger", "Quiet Storm", "Late Train", "North Gate"]
    .map((name, i) => ({ id: `union-${i + 1}`, name, note: "Демо-союз дома", link: "https://t.me/", tier: i < 3 ? "inner" : "friend" })),
  playlist: [
    ["Sonya", "OWN", "Midnight Deal", "С него начинается ночь"],
    ["Nastya", "CHAT", "Lacquer Talk", "Под длинные разговоры"],
    ["Marina", "UNION", "Open Doors", "Встречать гостей"],
    ["Lera", "INFO", "Paper Moon", "Писать хронику"],
    ["Daiana", "INTER", "All In", "Перед игрой"]
  ].map(([owner, ownerRole, title, reason], i) => ({ id: `track-0${i + 1}`, owner, ownerRole, title, artist: "Demo Artist", reason, duration: "03:00", src: `assets/audio/track-0${i + 1}.mp3`, cover: "", accentHue: 205 + i * 6 })),
  memes: [
    ["«Я на пять минут»", "Nastya", "сказано в 02:14"],
    ["«Это не спам, это искусство»", "Daiana", "после сорока стикеров"],
    ["«Сейчас всё оформлю»", "Lera", "за минуту до дедлайна"],
    ["«Союз? Наливайте чай»", "Marina", "новым гостям"],
    ["«Спать — для других домов»", "Sonya", "на рассвете"]
  ].map(([frontQuote, backAuthor, backContext], i) => ({ id: `meme-${i + 1}`, frontQuote, backAuthor, backContext, hasSecretSeal: i === 2 })),
  timeline: [
    ["2024", "Первая раздача", "Дом открывает двери."],
    ["2024 · осень", "Первые союзы", "За столом появляются гости."],
    ["2025", "Ночной лаунж", "02:14 становится нашим временем."],
    ["2026", "1K+", "Тысяча человек под одной луной."],
    ["2026 · зима", "Павильон", "Дом получает свою вселенную."]
  ].map(([date, title, text]) => ({ date, title, text })),
  sealHints: { 1: "Ищи рядом с луной.", 2: "У того, кто всё записывает.", 3: "Переверни записку.", 4: "Назови слово, которым всё кончается.", 5: "Досмотри хронику до конца." }
};
})();
