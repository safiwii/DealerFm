// TODO: заменить ответами команды — все имена, тексты и ссылки ниже демонстрационные
(() => {
const T = "https://t.me/";
const A = (id, role, roleLabel, name, character, status, quote, bio, track, extra = {}) =>
  ({ id, role, roleLabel, name, character, status, quote, bio, track, photos: [], telegram: "", hasSecretSeal: false, ...extra });
const R = (roman, title, note) => ({ roman, title, note });
const U = (id, name, note, tier) => ({ id, name, note, tier, link: T });
// TODO: положить сжатые mp3 (96-128 kbps) в assets/audio/ и при желании квадратные обложки
const P = (n, owner, ownerRole, title, artist, reason, accentHue) =>
  ({ id: "t" + n, owner, ownerRole, title, artist, reason, duration: "3:00", src: `assets/audio/track-0${n}.mp3`, cover: "", accentHue });
const M = (id, frontQuote, backAuthor, backContext, rotation, xPct, yPct, hasSecretSeal = false) =>
  ({ id, frontQuote, backAuthor, backContext, rotation, xPct, yPct, hasSecretSeal });

window.DEALER_DATA = {
  family: {
    name: "DEALER FAMILY", shortCode: "D·F", foundedYear: 2024,
    slogan: "Chillin’ out w Dealer Family and still ballin",
    passphrase: "ballin",
    links: { channel: T, chat: T, bot: T + "Dealer", authorName: "ST★R", authorUrl: T },
    optionalBg: { hero: "", ogImage: "" }
  },
  admins: [
    A("sonya", "OWN", "Хозяйка дома", "Sonya", "Лунная госпожа", "active", "Дом там, где тебя ждут ночью.", "Держит курс семьи с первого дня.", "Blue Hour"),
    A("nastya", "CHAT", "Голос флудилки", "Nastya", "Искра", "active", "Молчишь? Значит, налью чаю.", "Разгоняет чат и мирит спорщиков.", "Paper Smoke"),
    A("marina", "UNION", "Дипломат", "Marina", "Речная лиса", "rest", "Союз начинается с «привет».", "Зажигает фонари для новых семей.", "Lantern Tide"),
    A("lera", "INFO", "Летописец", "Lera", "Тушь и перо", "active", "Всё важное уже записано.", "Хранит даты, новости и чужие оговорки.", "Ink Letters", { hasSecretSeal: true }),
    A("daiana", "INTER", "Хозяйка вечеров", "Daiana", "Серебряная тень", "rest", "Ещё один раунд — и спать.", "Придумывает ивенты и ночные игры.", "Chrome Rain")
  ],
  rules: [
    R("I", "Уважай тишину так же, как шум.", "Не все готовы болтать — это нормально."),
    R("II", "Шутка хороша, пока смеются оба.", "Слово «стоп» закрывает тему."),
    R("III", "Роль — маска, человек под ней настоящий.", "Конфликт персонажей не переносим в жизнь."),
    R("IV", "Чужое личное остаётся чужим.", "Без пересылок и скриншотов без согласия."),
    R("V", "Обиду несут админу, а не на публику.", "Выслушаем обе стороны спокойно."),
    R("VI", "Уходишь отдыхать — скажи и возвращайся.", "Рест не стыден, место подождёт.")
  ],
  unions: [
    U("u1", "Moonlit", "Поздние разговоры и общие игры.", "близкие"), U("u2", "Sakura Noir", "Весенние ивенты.", "близкие"),
    U("u3", "Velvet Tide", "Музыкальные вечера.", "близкие"), U("u4", "Koi House", "Спокойный чат.", "союз"),
    U("u5", "Silver Fang", "Квизы по пятницам.", "союз"), U("u6", "Nocturne", "Ночная смена.", "союз"),
    U("u7", "Jade Smoke", "Мемы без расписания.", "союз"), U("u8", "Aurora", "Творческие конкурсы.", "союз"),
    U("u9", "Kitsune", "Ролевые сюжеты.", "союз"), U("u10", "Frostbell", "Уютные войсы.", "новые"),
    U("u11", "Hanabi", "Праздники каждый месяц.", "новые"), U("u12", "Onyx Club", "Стиль и коллажи.", "новые")
  ],
  playlist: [
    P(1, "Sonya", "OWN", "Blue Hour", "Demo Artist", "Звучит как свет в окне после двух.", 208),
    P(2, "Nastya", "CHAT", "Paper Smoke", "Demo Artist", "Под это флудилка пишет капсом.", 222),
    P(3, "Marina", "UNION", "Lantern Tide", "Demo Artist", "Для гостей, которые остаются.", 196),
    P(4, "Lera", "INFO", "Ink Letters", "Demo Artist", "Чтобы дописывать хронику.", 214),
    P(5, "Daiana", "INTER", "Chrome Rain", "Demo Artist", "Финал любого ивента.", 202)
  ],
  memes: [
    M("m1", "«Я на пять минут» — сказано три часа назад", "Nastya", "Флудилка, 2025", -7, 3, 5),
    M("m2", "Кто съел мой рест?", "Daiana", "Ночной войс, 2025", 5, 46, 9),
    M("m3", "Это не драма, это сюжет", "Marina", "Разбор ролки, 2026", -3, 22, 37, true),
    M("m4", "Спать — для слабых. Спокойной ночи", "Sonya", "04:12, 2026", 6, 4, 62),
    M("m5", "still ballin, даже в тапках", "Lera", "День семьи, 2026", -5, 48, 60)
  ],
  timeline: [
    { date: "2024 · начало", title: "Первый огонь", text: "Открылись двери павильона." },
    { date: "2024 · зима", title: "Первый союз", text: "На реке появился чужой фонарь." },
    { date: "2025 · лето", title: "500 гостей", text: "Дом перестал помещаться в один вечер." },
    { date: "2026 · весна", title: "Два года", text: "Отметили войсом до рассвета." },
    { date: "2026 · осень", title: "1000+", text: "Still ballin." }
  ],
  sealHints: [
    "Там, где луна касается крыши.", "У хранителя записей есть сноска.", "Отражение прячется внизу тихой воды.",
    "Один фонарь плывёт холодным.", "Переверни то, над чем смеялись."
  ]
};
})();
