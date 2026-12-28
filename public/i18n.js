// English and Russian. Arrays are [male, female] forms, chosen by the host's character.
const STRINGS = {
  en: {
    pageTitle: 'Our Museum', tagline: 'A flower garden, a royal gallery of your memories, one link to send.', museumSec: 'The museum',
    titleLabel: 'Title', museum: 'Our Museum', welcomeLabel: 'Welcome words (write them in your partner’s language)', welcomePh: 'I made this for you.',
    langLabel: 'Language your partner will see', wallsLabel: 'Royal hall', ruby: 'Ruby red', emerald: 'Emerald', sapphire: 'Sapphire', ivory: 'Ivory',
    you: 'You', partner: 'Your partner', name: 'Name', yourName: 'Your name', theirName: 'Their name', sub: 'Title under name', optional: 'optional',
    character: 'Character', male: 'Male', female: 'Female', outfit: 'Outfit colour', photos: 'Photos', photosHint: 'The first photo gets the grand wall facing the entrance.',
    add: '+ Add photos', captionPh: 'Caption, e.g. Our first trip', preview: 'Preview the story', create: 'Create my link', uploading: 'Uploading…',
    ready: 'Your museum is ready', send: 'Send this to your partner:', copyPartner: 'Copy partner link', keep: 'Keep this one for yourself. Open it to walk in as your own character:', copyMine: 'Copy my link', copied: 'Copied ✓',
    wordsSec: 'Words of the tour', wordsHint: 'Leave a box empty to keep the words shown in grey.',
    w_leg1: 'Garden, first stop', w_leg2: 'Garden, second stop', w_leg3: 'Garden, before the gate', w_after: 'At the gate', w_welcome: 'Entering the museum', w_love: 'After the kiss', w_forYou: 'Written in the night sky',
    edit: '✎ Edit museum', save: 'Save changes', savedTitle: 'Saved ✓', savedText: 'Your partner’s link stays the same and now shows the changes.', view: 'Open my museum', offline: 'Cannot reach the server. Check your internet and try again.', swap: 'Tap a photo to replace it. Use the arrows to change the tour order.',
    waltz: 'Classic dance', sayBtn: 'Say', p_thanks: 'Thank you ❤', p_love: 'I love you ❤', p_appreciate: 'I appreciate it so much 🥹', p_surprised: 'I’m so surprised! 😍',
    tracked: '{host} can see what you do in this museum.', visits: 'Her visits', noVisits: 'No visits yet.', closeBtn: 'Close',
    ev_open: 'Opened the link', ev_enter: 'Entered', ev_stop: 'Saw picture', ev_zoom: 'Opened picture', ev_act: 'Pressed', ev_say: 'Said', ev_next: 'Pressed Next', ev_skip: 'Skipped the story', ev_again: 'Watched again', ev_stay: 'Stayed in the museum', ev_sound: 'Pressed music', ev_back: 'Pressed Back', ev_end: 'Reached the ending', ev_leave: 'Left the page', ev_return: 'Came back', ev_heart: '♥',
    hugHim: 'Hug {host} 🤗', gift: '{guest}, these flowers and chocolates are for you 💐', accept: 'Take them', gifted: 'Keep them with you. Tap 🧺 any time to look inside.',
    truffleName: 'Heart truffles', basketBtn: 'Basket', basketTitle: 'Your chocolate basket 🧺', yum: 'Yummy! A sweet one from {host} 😋', ev_basket: 'Opened the basket', ev_choco: 'Picked chocolate',
    ch_kitkat: 'Crispy wafer fingers', ch_kinder: 'Milky little sticks', ch_bueno: 'Hazelnut cream bars', ch_joy: 'The surprise egg', ch_ferrero: 'Golden hazelnut balls', ch_snickers: 'Caramel and peanuts', ch_dairy: 'Smooth milk chocolate', ch_truffle: 'Sweet little hearts',
    musicSec: 'Music', musicHint: 'Your song plays on repeat during the visit. MP3 or M4A, up to 8 MB. Without one, the built-in tune plays.', addMusic: '♪ Upload music', removeMusic: 'Remove music', bigMusic: 'That song is over 8 MB. Choose a smaller file.', badMusic: 'This music file cannot be played. Try an MP3.', musicNotSaved: 'The music was not saved yet because the server is still updating. Wait a few minutes, open your own link and add it again.',
    fwAsk: '{guest}, will you watch the New Year fireworks with me? 🎆', fwLook: 'Look up 🎆', newYear: 'Happy New Year,\n{guest} ❤',
    chapter: 'Chapter {n}', chapter1: 'The Garden', chapter2: 'Our New Year', chapter3: 'The Royal Museum', chapter4: 'The Letter', chapter5: 'A Wish',
    letterSec: 'Your love letter', letterHint: 'After the kiss they open a sealed envelope and read this. Write it in their language. Leave it empty to use the grey words.', sinceLabel: 'Together since (optional, shows how many days)',
    letterFor: 'For {guest}', openLetter: 'Tap to open', closeLetter: 'Fold the letter',
    letterText: '{guest},\n\nI made this place so that our memories would have a home.\n\nDistance is only a number of kilometres. Every evening you are the one I want to tell about my day.\n\nThank you for being in my life. The best rooms of this museum are still empty, and I want to fill them with you.',
    together_one: '{n} day together', together_other: '{n} days together',
    wishAsk: '{guest}, close your eyes and make a wish. Then we let it fly.', wishGo: 'Let it fly ✨', ev_letter: 'Opened the letter', ev_lantern: 'Released the lantern',
    chocSec: 'Chocolate basket', chocHint: 'The basket already holds eight kinds of chocolate. You can add your own photos of her favourites; they are shown first.', addChoc: '＋ Add chocolate photos', chocPh: 'Name, for example Kinder', maxChocs: 'Up to 8 chocolate photos.',
    needPhoto: 'Add at least one photo first.', maxPhotos: 'Up to 12 photos.', badFile: 'Could not read {file}. Use a JPG or PNG.', demo: 'This is a preview copy. Share links work once the site is hosted.',
    tooMany: 'Too many rooms from this network. Try again in an hour.', notFound: 'This museum was not found.', uploadFail: 'Upload failed. Try fewer photos.', photoFail: 'A photo did not load.',
    close: '✕ Close preview', skip: 'Skip', musicOn: '♪ Music on', musicOff: '♪ Music off', tour: 'Tour', hug: 'Hug', kiss: 'Kiss', dance: 'Dance', sit: 'Sit', wave: 'Wave',
    from: 'From {host} · To {guest}', preparing: 'Preparing your museum', loaded: 'Ready', enter: 'Enter', next: 'Next', finish: 'Finish',
    here: '{name} is here with you', notHere: '{name} is not here yet', sayHug: 'Come here', sayDance: 'Dance with me', saySit: 'Sit with me', sayWave: 'Hi!',
    garden: '{guest}, I grew this garden for you ♥', isHere: '{host} is here, waiting for a hug', takeHand: 'Take hand',
    leg1: 'Every flower here is for you. None of them will ever wilt.', leg2: 'Walk slowly with me. I like this part best, the one beside you.', leg3: 'The sun is setting, {guest}. Come, I have one more thing to show you.',
    after: 'After you ♥', welcome: 'Welcome to “{title}”. These are our memories.', startTour: 'Start tour', memory: 'Memory {i} of {n}', oneMore: 'One more thing',
    love: 'I love you, {guest} ♥', forYou: 'for you', end: 'The End', again: 'Watch again', stay: 'Stay in the museum', done: 'That was our museum. Stay as long as you like.'
  },
  ru: {
    pageTitle: 'Наш музей', tagline: 'Цветочный сад, королевская галерея воспоминаний и одна ссылка.', museumSec: 'Музей',
    titleLabel: 'Название', museum: 'Наш музей', welcomeLabel: 'Приветствие (напишите на языке партнёра)', welcomePh: 'Это для тебя.',
    langLabel: 'Язык, который увидит партнёр', wallsLabel: 'Королевский зал', ruby: 'Рубиновый', emerald: 'Изумрудный', sapphire: 'Сапфировый', ivory: 'Слоновая кость',
    you: 'Вы', partner: 'Ваш партнёр', name: 'Имя', yourName: 'Ваше имя', theirName: 'Имя партнёра', sub: 'Подпись под именем', optional: 'необязательно',
    character: 'Персонаж', male: 'Мужчина', female: 'Женщина', outfit: 'Цвет одежды', photos: 'Фотографии', photosHint: 'Первое фото висит на главной стене напротив входа.',
    add: '+ Добавить фото', captionPh: 'Подпись, например: Наша первая поездка', preview: 'Посмотреть историю', create: 'Создать ссылку', uploading: 'Загрузка…',
    ready: 'Ваш музей готов', send: 'Отправьте это партнёру:', copyPartner: 'Копировать ссылку партнёра', keep: 'Эту оставьте себе. По ней вы войдёте своим персонажем:', copyMine: 'Копировать мою ссылку', copied: 'Скопировано ✓',
    wordsSec: 'Слова экскурсии', wordsHint: 'Оставьте поле пустым, чтобы остались серые слова.',
    w_leg1: 'Сад, первая остановка', w_leg2: 'Сад, вторая остановка', w_leg3: 'Сад, перед воротами', w_after: 'У ворот', w_welcome: 'Вход в музей', w_love: 'После поцелуя', w_forYou: 'Надпись в ночном небе',
    edit: '✎ Изменить музей', save: 'Сохранить', savedTitle: 'Сохранено ✓', savedText: 'Ссылка партнёра осталась прежней и уже показывает изменения.', view: 'Открыть мой музей', offline: 'Нет связи с сервером. Проверьте интернет и попробуйте снова.', swap: 'Нажмите на фото, чтобы заменить. Стрелки меняют порядок экскурсии.',
    waltz: 'Вальс', sayBtn: 'Сказать', p_thanks: 'Спасибо ❤', p_love: 'Я люблю тебя ❤', p_appreciate: 'Я это очень ценю 🥹', p_surprised: 'Вот это сюрприз! 😍',
    tracked: '{host} видит, что вы делаете в этом музее.', visits: 'Визиты', noVisits: 'Пока визитов нет.', closeBtn: 'Закрыть',
    ev_open: 'Ссылка открыта', ev_enter: 'Вход', ev_stop: 'Просмотр картины', ev_zoom: 'Открыта картина', ev_act: 'Нажато', ev_say: 'Сказано', ev_next: 'Нажато «Дальше»', ev_skip: 'История пропущена', ev_again: 'Повторный просмотр', ev_stay: 'Прогулка по музею', ev_sound: 'Музыка', ev_back: 'Назад', ev_end: 'Конец истории', ev_leave: 'Страница закрыта', ev_return: 'Возвращение', ev_heart: '♥',
    hugHim: 'Обнять 🤗', gift: '{guest}, эти цветы и сладости для тебя 💐', accept: 'Взять', gifted: 'Они твои. Нажми 🧺, чтобы заглянуть внутрь.',
    truffleName: 'Трюфели-сердечки', basketBtn: 'Корзинка', basketTitle: 'Твоя шоколадная корзинка 🧺', yum: ['Вкусно! {host} выбрал это для тебя 😋', 'Вкусно! {host} выбрала это для тебя 😋'], ev_basket: 'Открыта корзинка', ev_choco: 'Выбран шоколад',
    ch_kitkat: 'Хрустящие вафельные палочки', ch_kinder: 'Молочные дольки', ch_bueno: 'Батончики с ореховым кремом', ch_joy: 'Яйцо с сюрпризом', ch_ferrero: 'Золотые шарики с фундуком', ch_snickers: 'Карамель и арахис', ch_dairy: 'Нежный молочный шоколад', ch_truffle: 'Маленькие сладкие сердечки',
    musicSec: 'Музыка', musicHint: 'Ваша песня играет по кругу во время визита. MP3 или M4A, до 8 МБ. Без неё играет встроенная мелодия.', addMusic: '♪ Загрузить музыку', removeMusic: 'Убрать музыку', bigMusic: 'Песня больше 8 МБ. Выберите файл поменьше.', badMusic: 'Этот файл не воспроизводится. Попробуйте MP3.', musicNotSaved: 'Музыка пока не сохранилась: сервер ещё обновляется. Подождите несколько минут, откройте свою ссылку и добавьте её снова.',
    fwAsk: '{guest}, посмотришь со мной новогодний салют? 🎆', fwLook: 'Смотреть 🎆', newYear: 'С Новым годом,\n{guest} ❤',
    chapter: 'Глава {n}', chapter1: 'Сад', chapter2: 'Наш Новый год', chapter3: 'Королевский музей', chapter4: 'Письмо', chapter5: 'Желание',
    letterSec: 'Ваше любовное письмо', letterHint: 'После поцелуя партнёр откроет запечатанный конверт и прочитает это письмо. Пишите на его языке. Если оставить пустым, будут серые слова.', sinceLabel: 'Вместе с какого дня (необязательно, покажет число дней)',
    letterFor: 'Кому: {guest}', openLetter: 'Нажми, чтобы открыть', closeLetter: 'Сложить письмо',
    letterText: '{guest},\n\nя хочу, чтобы у наших воспоминаний был свой дом, и поэтому здесь есть это место.\n\nРасстояние — это всего лишь километры. Каждый вечер именно тебе мне хочется рассказать, как прошёл мой день.\n\nСпасибо, что ты есть в моей жизни. Лучшие залы этого музея пока пусты, и я хочу заполнить их вместе с тобой.',
    together_one: '{n} день вместе', together_few: '{n} дня вместе', together_many: '{n} дней вместе', together_other: '{n} дня вместе',
    wishAsk: '{guest}, закрой глаза и загадай желание. А потом мы его отпустим.', wishGo: 'Отпустить ✨', ev_letter: 'Письмо открыто', ev_lantern: 'Фонарик отпущен',
    chocSec: 'Шоколадная корзинка', chocHint: 'В корзинке уже есть восемь видов шоколада. Можно добавить свои фото любимых сладостей, они будут первыми.', addChoc: '＋ Добавить фото шоколада', chocPh: 'Название, например Kinder', maxChocs: 'Не больше 8 фото шоколада.',
    needPhoto: 'Сначала добавьте хотя бы одно фото.', maxPhotos: 'Не больше 12 фото.', badFile: 'Не удалось прочитать {file}. Нужен JPG или PNG.', demo: 'Это пробная копия. Ссылки заработают после размещения сайта.',
    tooMany: 'Слишком много комнат из этой сети. Попробуйте через час.', notFound: 'Музей не найден.', uploadFail: 'Не удалось загрузить. Попробуйте меньше фото.', photoFail: 'Одно из фото не загрузилось.',
    close: '✕ Закрыть', skip: 'Пропустить', musicOn: '♪ Музыка', musicOff: '♪ Без звука', tour: 'Экскурсия', hug: 'Обнять', kiss: 'Поцелуй', dance: 'Танец', sit: 'Сесть', wave: 'Привет',
    from: 'От кого: {host} · Кому: {guest}', preparing: 'Готовим ваш музей', loaded: 'Готово', enter: 'Войти', next: 'Дальше', finish: 'Конец',
    here: '{name} сейчас здесь', notHere: '{name} ещё не здесь', sayHug: 'Иди ко мне', sayDance: 'Потанцуй со мной', saySit: 'Посиди со мной', sayWave: 'Привет!',
    garden: ['{guest}, я вырастил этот сад для тебя ♥', '{guest}, я вырастила этот сад для тебя ♥'], isHere: '{host} рядом и ждёт твоих объятий', takeHand: 'Взять за руку',
    leg1: 'Все цветы здесь для тебя. Ни один из них не завянет.', leg2: 'Пойдём не спеша. Больше всего мне нравится идти рядом с тобой.', leg3: 'Солнце садится, {guest}. Пойдём, я хочу показать тебе ещё кое-что.',
    after: 'Только после тебя ♥', welcome: 'Добро пожаловать в «{title}». Это наши воспоминания.', startTour: 'Начать', memory: 'Воспоминание {i} из {n}', oneMore: 'И ещё кое-что',
    love: 'Я люблю тебя, {guest} ♥', forYou: 'для тебя', end: 'Конец', again: 'Посмотреть снова', stay: 'Остаться в музее', done: 'Это был наш музей. Оставайся сколько хочешь.'
  }
};
let LANG = (navigator.language || '').startsWith('ru') ? 'ru' : 'en', GENDER = 'male';
function t(key, vars = {}) {
  let s = STRINGS[LANG][key];
  if (Array.isArray(s)) s = s[GENDER === 'female' ? 1 : 0];
  return s.replace(/\{(\w+)\}/g, (m, k) => vars[k] === undefined ? m : vars[k]);
}
// fill every element marked with data-t (text) or data-ph (placeholder)
function translate(root = document) {
  document.documentElement.lang = LANG;
  root.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  root.querySelectorAll('[data-ph]').forEach(e => e.placeholder = t(e.dataset.ph));
}
