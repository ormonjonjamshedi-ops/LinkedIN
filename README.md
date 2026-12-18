# LinkedIN

## SkillLink · Dev 1

Ин қисми лоиҳа профил, ҷустуҷӯи одамон, тамосҳо ва ҷойҳои кориро дар бар мегирад. Дар менюи забон «Русский», «English» ё «Тоҷикӣ»-ро интихоб кунед. Интихоб дар браузер нигоҳ дошта мешавад.

Матнҳои интерфейс дар [ru.json](Next.js/frontend/i18n/ru.json), [en.json](Next.js/frontend/i18n/en.json) ва [tj.json](Next.js/frontend/i18n/tj.json) ҳастанд. Масалан, `t.save` мувофиқи забони интихобшуда «Сохранить», «Save» ё «Сабт кардан»-ро нишон медиҳад.

### Чӣ тавр оғоз кунем

Аз папкаи асосии `LinkedIN` ду терминал кушоед. Барои ин лоиҳа Node.js 22 ё 24 мувофиқ аст.

**Терминали якум** сервери Express-ро дар порти 4000 оғоз мекунад.

```sh
npm --prefix Node.js ci
npm --prefix Node.js run dev
```

**Терминали дуюм** интерфейси Next.js-ро дар порти 3000 оғоз мекунад.

```sh
npm --prefix Next.js/frontend ci
npm --prefix Next.js/frontend run dev
```

Фармонҳои `ci` барои насби китобхонаҳо баъд аз гирифтани лоиҳа ё тағйири вобастагиҳо лозиманд. Барои оғози ҳаррӯза ду фармони `run dev` кофӣ ҳастанд.

[Саҳифаи воридшавӣ](http://localhost:3000/login)-ро кушоед. Ҳисобҳои зер танҳо барои санҷиши маҳаллӣ сохта шудаанд.

| Почта | Рамз | Вазъият |
| --- | --- | --- |
| demo1@example.org | Training1Demo | Як тамос ва як дархости нав дорад |
| demo2@example.org | Training2Demo | Бо корбари якум дар тамос аст |
| demo3@example.org | Training3Demo | Ба корбари якум дархост фиристодааст |
| demo4@example.org | Training4Demo | Барои санҷиши дархости нав |

Барои санҷиши ду ҳисоб якеашро дар равзанаи одӣ ва дигареро дар равзанаи хусусӣ кушоед.

### Кодро аз куҷо хонем

Мисолеро бо илова кардани малакаи CSS дида мебароем.

1. Дар профил тугмаи **+**-ро дар паҳлуи «Навыки» пахш кунед. [ProfileForms.tsx](Next.js/frontend/components/ProfileForms.tsx) қимати майдони `skill`-ро аз форма мегирад.
2. [api.ts](Next.js/frontend/lib/api.ts) бо ёрии `useMutation` дархости `POST /api/users/me/skills` мефиристад. Дар бадани дархост `{"skill":"CSS"}` ва дар сарлавҳа токени воридшавӣ ҳаст.
3. [index.js](Node.js/index.js) дархостро ба Express медиҳад. [authMiddleware.js](Node.js/src/middleware/authMiddleware.js) токенро месанҷад ва корбарро мешиносад.
4. [users.js](Node.js/src/routes/users.js) такрорӣ набудани CSS-ро месанҷад. [db.js](Node.js/src/utils/db.js) рӯйхати навро ба `Node.js/data/users.json` менависад.
5. Пас аз сабт `invalidateQueries()` ба TanStack Query хабар медиҳад, ки маълумот нав шуд. `useQuery` профилро боз мехонад ва CSS дар экран пайдо мешавад.

### Қисмҳои дигар

| Қисм | Файли сервер | Саҳифа |
| --- | --- | --- |
| Сабти ном ва воридшавӣ | [auth.js](Node.js/src/controllers/auth.js) | `/register`, `/login` |
| Профил, таҳсил, таҷриба, ҷустуҷӯ | [users.js](Node.js/src/routes/users.js) | `/profile/1`, `/search?q=designer` |
| Фиристодан, қабул ва рад кардани дархостҳо | [connections.js](Node.js/src/routes/connections.js) | `/network` |
| Хондан ва фиристодани паёмҳо | [messages.js](Node.js/src/routes/messages.js) | `/messages`, `/messages?userId=2` |
| Ҷойҳои корӣ, мактуб ва пайванди CV | [jobs.js](Node.js/src/routes/jobs.js) | `/jobs`, `/jobs/1` |

Ҳангоми оғози аввал сервер аз `Node.js/seed` ба `Node.js/data` нусхаи корӣ мегирад. Тағйирот дар компютери шумо мемонанд. Дархости корӣ танҳо дар файли `applications.json` сабт мешавад.

### Чӣ тавр чатро санҷем

1. Бо ҳисоби якум ба «Шабакаи ман» дароед. Дар рӯйхати тамосҳо ё профили шахси дуюм «Навиштан»-ро пахш кунед.
2. Паёмро нависед ва тугмаи фиристодан ё `Enter`-ро пахш кунед. Барои сатри нав `Shift + Enter`-ро истифода баред.
3. Бо ҳисоби дуюм дар равзанаи хусусӣ «Паёмҳо»-ро кушоед ва ҷавоб диҳед. [Chat.tsx](Next.js/frontend/components/Chat.tsx) бо TanStack Query ҳар 4 сония паёмҳои навро месанҷад.

Сервер пеш аз хондан ва фиристодани паём робитаи ду шахсро месанҷад. Агар яке аз онҳо тамосро хориҷ кунад, дастрасӣ ба суҳбат баста мешавад. Таърихи паёмҳо дар `Node.js/data/messages.json` мемонад.

### Санҷиш

```sh
npm --prefix Node.js test
npm --prefix Next.js/frontend run lint
npm --prefix Next.js/frontend run build
```

Санҷишҳои сервер дар папкаи муваққатӣ кор мекунанд ва маълумоти корбарро тағйир намедиҳанд.

## Dev 2 - Abdullo

- Ormon: Profile, Network, Search, Jobs.
- Abdullo: Posts, Likes, Comments, Messaging, Notifications.
- Shared: Auth, Layout, GitHub, Testing.
- Frontend: Next.js, TypeScript, Tailwind CSS.
- Backend: Express, JWT, fs, JSON.
- Languages: RU, TJ, EN. Dark Mode, Responsive UI.

## REST API

| Method | Endpoint |
| --- | --- |
| POST | /api/auth/register |
| POST | /api/auth/login |
| GET | /api/auth/me |
| GET | /api/users/search |
| GET | /api/users/suggestions |
| GET | /api/users/:id |
| PUT | /api/users/me |
| POST | /api/users/me/experience |
| PUT | /api/users/me/experience/:expId |
| POST | /api/users/me/education |
| PUT | /api/users/me/education/:id |
| DELETE | /api/users/me/experience/:id |
| DELETE | /api/users/me/education/:id |
| POST | /api/users/me/skills |
| DELETE | /api/users/me/skills |
| GET | /api/connections |
| GET | /api/connections/requests |
| POST | /api/connections/:userId |
| PUT | /api/connections/:id/accept |
| PUT | /api/connections/:id/decline |
| DELETE | /api/connections/:id |
| GET | /api/jobs |
| GET | /api/jobs/:id |
| POST | /api/jobs/:id/apply |
| GET | /api/posts |
| POST | /api/posts |
| PUT | /api/posts/:id |
| DELETE | /api/posts/:id |
| POST | /api/posts/:id/like |
| GET | /api/posts/:id/comments |
| POST | /api/posts/:id/comments |
| GET | /api/conversations |
| GET | /api/conversations/:userId/messages |
| POST | /api/conversations/:userId/messages |
| PUT | /api/conversations/:userId/messages/read |
| GET | /api/notifications |
| PUT | /api/notifications/read-all |
