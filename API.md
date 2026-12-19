# SkillLink API

Суроғаи асосӣ `http://localhost:4000/api` аст. Барои воридшавӣ ва сабти ном JSON фиристед. Барои дигар дархостҳо сарлавҳаи `Authorization: Bearer <token>` лозим аст. Ҷавоби `204` бадан надорад. Ҳангоми хато ба `message` ва агар мавҷуд бошад, ба `field` нигаред.

## Ҳисоб ва профил

| Метод | Роҳ | Маълумот ва натиҷа |
| --- | --- | --- |
| POST | `/auth/register` | firstName, lastName, headline, email, password → 201, token ва user |
| POST | `/auth/login` | email, password → token ва user. Пас аз 10 кӯшиши нодуруст аз як IP сервер то анҷоми як дақиқа 429 медиҳад. |
| GET | `/auth/me` | Ҳисоби худ |
| GET | `/users/search?q=design` | Ном, насаб ё касб |
| GET | `/users/suggestions` | Шиносҳои эҳтимолӣ |
| GET | `/users/:id` | Профил, тамос, шумораи обуначиён ва тасдиқи малакаҳо |
| PUT | `/users/me` | firstName, lastName, headline, location, about, avatarUrl, coverUrl |
| POST | `/users/me/experience` | position, company, startDate, endDate, description. Моҳ дар шакли YYYY-MM. |
| PUT | `/users/me/experience/:id` | Таҳрири таҷриба бо ҳамон майдонҳо |
| DELETE | `/users/me/experience/:id` | Ҳазфи таҷриба |
| POST | `/users/me/education` | school, specialty, startYear, endYear |
| PUT | `/users/me/education/:id` | Таҳрири таҳсил бо ҳамон майдонҳо |
| DELETE | `/users/me/education/:id` | Ҳазфи таҳсил |
| POST | `/users/me/skills` | skill |
| DELETE | `/users/me/skills` | skill дар бадани JSON |
| PUT, DELETE | `/users/:id/follow` | Обуна шудан ё бекор кардани обуна |
| PUT, DELETE | `/users/:id/endorse` | skill дар бадани JSON. Танҳо малакаи шахси дигар. |

## Тамосҳо ва ҷойҳои корӣ

| Метод | Роҳ | Маълумот ва натиҷа |
| --- | --- | --- |
| GET | `/connections` | Тамосҳои тасдиқшуда |
| GET | `/connections/requests` | Дархостҳои воридшуда |
| POST | `/connections/:userId` | Фиристодани дархост ба шахс |
| PUT | `/connections/:id/accept` | Қабул бо connectionId |
| PUT | `/connections/:id/decline` | Рад бо connectionId |
| DELETE | `/connections/:id` | Қатъи тамос ё бекор кардани дархост |
| GET | `/jobs` | Рӯйхати ҷойҳои корӣ, savedByMe ва appliedByMe |
| GET | `/jobs/:id` | Тафсилоти як ҷойи кор |
| POST | `/jobs/:id/apply` | coverLetter, cvUrl. Барои як ҷойи кор танҳо як дархост. |
| PUT, DELETE | `/jobs/:id/save` | Нигоҳ доштан ё хориҷ кардан аз рӯйхати захираҳо |

## Навор, чат ва огоҳиномаҳо

| Метод | Роҳ | Маълумот ва натиҷа |
| --- | --- | --- |
| GET | `/posts` | Рӯйхати постҳо аз нав то кӯҳна. Параметрҳо дар поён. |
| POST | `/posts` | text, imageUrl |
| PUT | `/posts/:id` | Таҳрири пост аз тарафи муаллиф |
| DELETE | `/posts/:id` | Ҳазфи пост, шарҳҳо ва огоҳиномаҳои он |
| POST | `/posts/:id/like` | Лайк ё бекор кардан → likesCount, likedByMe |
| GET | `/posts/:id/comments` | Шарҳҳо бо муаллифон |
| POST | `/posts/:id/comments` | text то 1000 аломат |
| PUT, DELETE | `/posts/:id/bookmark` | Илова ба хатчӯб ё хориҷ кардан |
| PUT, DELETE | `/posts/:id/repost` | Репост ё бекор кардан |
| GET | `/conversations` | Тамосҳо, паёми охирин ва unreadCount |
| GET | `/conversations/:userId/messages` | Таърихи суҳбат |
| POST | `/conversations/:userId/messages` | text то 2000 аломат |
| PUT | `/conversations/:userId/messages/read` | lastId → 204. Танҳо паёмҳои воридшуда то ҳамин рақам. |
| GET | `/notifications` | items, unreadCount |
| PUT | `/notifications/read-all` | Ҳамаи огоҳиномаҳои худ хондашуда мешаванд → 204 |
| GET | `/uploads/:filename` | Акси боршуда барои корбари воридшуда |

### Саҳифабандӣ

`GET /posts?tab=allPosts&limit=5&offset=0` панҷ пости аввал ва шумораи умумиро дар `{ items, total, published }` бармегардонад. Барои панҷтои дигар `offset=5` гузоред. Қимати `limit` аз 1 то 50 аст. Бе `limit` ҷавоб рӯйхати одӣ мемонад. `published` шумораи посту репостҳои шахси воридшуда аст.

Параметри `tab` яке аз `allPosts`, `myNetwork`, `following`, `popular`, `myPosts` ё `bookmarks` мебошад. `q` аз рӯйи матн ҷустуҷӯ мекунад ва `post` як пости аслиро аз рӯйи ID мегирад.

### Аксҳо

Ҳангоми фиристодани акс `multipart/form-data` истифода кунед. Файл дар майдони `avatarUrl`, `coverUrl` ё `imageUrl` меояд. JPG, PNG, GIF ва WebP то 5 МБ барои ҳар акс қабул мешаванд. Барои ҳазф, масалан, `remove_coverUrl=1` фиристед. Агар майдони акс набошад, акси пешина мемонад.
