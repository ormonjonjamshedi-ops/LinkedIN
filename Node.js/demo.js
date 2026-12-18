const fs = require("node:fs");
const path = require("node:path");

const drafts = [
  [1, "Начал учить Next.js. Что вы обычно выносите в отдельный компонент?", [2]],
  [3, "Разобрался с авторизацией в Express. Теперь все закрытые маршруты проверяют токен.", [5]],
  [4, "Проверяю мобильную версию. Нашла ошибку с длинными названиями компаний.", [1, 3]],
  [2, "Собрала палитру для карьерного сервиса. Тёплый фон и синий акцент хорошо работают вместе.", [1, 4, 5]],
  [5, "Ищу напарника для практики по Express. Напишем API для бронирования переговорных?", []],
  [3, "Перед каждым коммитом запускаю тесты и проверяю права доступа с другого аккаунта.", [1, 4]],
  [1, "Закончил поиск по имени и профессии. Как лучше показать, что совпадений нет?", [2, 5]],
  [4, "Подготовила задания на GET, POST и PUT. Кто хочет потренироваться?", [3, 5]],
  [5, "В субботу разберём портфолио в Душанбе. Напишите в комментариях, кто придёт.", [2, 3]],
  [2, "Завершила обложку для SkillLink. Вдохновлялась рассветом в горах Таджикистана. Как вам сочетание синего и золотого?", [3, 4, 5]],
];

const posts = drafts.map(([authorId, text, likes], i) => {
  const date = new Date(Date.UTC(2026, 11, i + 3, 9)).toISOString();
  return {
    id: i + 1, authorId, text, likes,
    imageUrl: i === 9 ? "/cover.svg" : "",
    createdAt: date, updatedAt: date,
  };
});

const comments = [
  { id: 1, postId: 1, authorId: 2, text: "Я бы начала с аватара и карточки пользователя.", createdAt: "2026-12-05T09:00:00.000Z" },
  { id: 2, postId: 10, authorId: 4, text: "Мне нравится! На телефоне волны тоже хорошо видны.", createdAt: "2026-12-12T10:00:00.000Z" },
];

for (const name of ["seed", "data"]) {
  const folder = path.join(__dirname, name);
  fs.mkdirSync(folder, { recursive: true });
  const files = ["posts", "comments"].map((key) => path.join(folder, key + ".json"));
  const empty = files.every((file) => {
    if (!fs.existsSync(file)) return true;
    const rows = JSON.parse(fs.readFileSync(file, "utf8"));
    return Array.isArray(rows) && rows.length === 0;
  });

  if (!empty) {
    console.log(name, "уже содержит записи. Сохраняем их без изменений.");
    continue;
  }

  fs.writeFileSync(files[0], JSON.stringify(posts, null, 2) + "\n");
  fs.writeFileSync(files[1], JSON.stringify(comments, null, 2) + "\n");
  console.log(name, "готово. Добавлено 10 постов и 2 комментария.");
}
