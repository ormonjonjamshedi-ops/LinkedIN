# SkillLink — карта кода

Проект состоит из двух приложений. Интерфейс и оформление не изменены.

## Архитектура

```text
Браузер → Next.js (React, TypeScript)
        → lib/request.ts : HTTP + JWT
        → Express (Node.js/index.js)
        → routes : адреса и методы API
        → middleware : авторизация, обработка ошибок
        → controllers : логика модулей
        → utils/db.js : чтение, запись и ID
        → локальные JSON / Vercel Blob (на хостинге)
```

## Backend — Node.js

| Файл / папка | Ответственность |
| --- | --- |
| `index.js` | Настройка Express, CORS, подключение маршрутов, запуск |
| `src/routes/` | Только URL, HTTP-методы и вызовы обработчиков |
| `src/controllers/auth.js` | Регистрация, вход, JWT |
| `src/controllers/users.js` | Профиль, поиск, навыки, образование, опыт, подписки |
| `src/controllers/connections.js` | Заявки и подтверждённые контакты |
| `src/controllers/jobs.js` | Вакансии, отклики, избранное |
| `src/controllers/posts.js` | Посты, лайки, комментарии, репосты, закладки |
| `src/controllers/messages.js` | Список диалогов, история, отправка, прочтение |
| `src/controllers/notifications.js` | Уведомления и отметка прочтения |
| `src/middleware/` | Проверка токена и ответы на ошибки |
| `src/utils/db.js` | Чтение и запись данных, выдача уникального ID |
| `src/utils/cloudStore.js` | Общая база на Vercel: сохраняет данные между экземплярами сервера |
| `src/utils/images.js` | Проверка, сохранение и удаление изображений |
| `src/utils/fields.js` | Проверка текста, URL и публичное представление пользователя |
| `src/utils/contacts.js` | Общая проверка подтверждённых контактов |
| `src/utils/createNotification.js` | Создание уведомлений |
| `seed/` | Стартовые данные для демонстрации |
| `data/` | Локальные рабочие данные (не входят в Git) |
| `test/` | Автоматические проверки API |

## Frontend — Next.js/frontend

| Файл / папка | Ответственность |
| --- | --- |
| `app/login/`, `app/register/` | Авторизация и регистрация |
| `app/(main)/feed/` | Лента |
| `app/(main)/messages/` | Переписка |
| `app/(main)/notifications/` | Уведомления |
| `app/(main)/profile/`, `network/`, `search/`, `jobs/` | Остальные страницы |
| `components/feed/` | Форма публикации, карточка поста, комментарии |
| `components/Chat.tsx` | Интерфейс выбранного диалога |
| `components/layout/` | Общая навигация и шапка |
| `components/ui/` | Переиспользуемые UI-компоненты |
| `context/AuthContext.tsx` | Текущий пользователь и сессия |
| `lib/request.ts` | Единственная функция HTTP-запросов, JWT и ошибки |
| `lib/api.ts` | Общие React Query-хуки и обновление кеша |
| `lib/queries.ts` | Общие запросы списка диалогов и входящих заявок |
| `lib/usePosts.ts`, `usePostAction.ts` | Загрузка ленты и действия с постами |
| `lib/notifications.ts` | Единый запрос уведомлений |
| `lib/types.ts` | TypeScript-типы данных API |
| `i18n/` | Переводы RU, EN, TJ |
| `app/*.css`, CSS внутри страниц, `public/` | Стили, изображения и прочие ресурсы |

### Пример: лайк

1. `components/feed/PostCard.tsx` вызывает действие.
2. `lib/usePostAction.ts` отправляет запрос через `lib/request.ts`.
3. `routes/posts.js` передаёт запрос в `controllers/posts.js`.
4. Контроллер изменяет данные через `utils/db.js` и при необходимости создаёт уведомление.
5. React Query обновляет данные, которые использует карточка.

### Запуск

Из корневой папки, в двух терминалах:

```bash
npm ci --prefix Node.js
npm run dev --prefix Node.js
```

```bash
npm ci --prefix Next.js/frontend
npm run dev --prefix Next.js/frontend -- --port 3000
```

Локальный интерфейс: http://localhost:3000. API: http://localhost:4000/api.

### Хостинг

Локально БД остаётся JSON. На Vercel уже использован отдельный адаптер
Blob: данные не пропадают при смене экземпляра API. В облачном окружении
нужны существующие серверные переменные `BLOB_READ_WRITE_TOKEN`,
`JWT_SECRET`, `DATA_DIR` (доступная для записи папка, например
`/tmp/skilllink-data`) и `CLIENT_URL`. Frontend получает URL API
через `NEXT_PUBLIC_API_URL`. Секреты не записываются в Git.

### Проверка

```bash
npm test --prefix Node.js
npm run lint --prefix Next.js/frontend
npm run build --prefix Next.js/frontend
```

Полный список эндпоинтов: [API.md](API.md).
