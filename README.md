# NetworkSolutions — учёт внутренних заявок

Репозиторий с выполненным тестовым заданием на позицию Fullstack-разработчика: небольшое приложение для учёта внутренних заявок.

Проект состоит из двух частей:

- **backend** — FastAPI + SQLAlchemy Async + Alembic + SQLite;
- **frontend** — React + TypeScript + Vite;
- **docker-compose.yml** — запуск backend и frontend одной командой.

## Что реализовано

### Backend

- авторизация и регистрация пользователей;
- автоматическое создание администратора с дефолтными данными `admin / admin`;
- JWT/Bearer авторизация;
- создание заявки;
- получение списка заявок;
- backend-фильтрация по `status` и `priority`;
- backend-поиск по `title` и `description`;
- backend-сортировка по дате создания и приоритету;
- backend-пагинация списка;
- изменение статуса заявки;
- удаление заявки только администратором;
- запрет редактирования и удаления заявки в статусе `done`;
- запрет перевода заявки из `done` обратно в другой статус;
- осмысленные HTTP-ответы при нарушении бизнес-правил;
- OpenAPI-документация FastAPI.

### Frontend

- один экран приложения;
- вход пользователя;
- быстрая кнопка входа под `admin / admin`;
- регистрация пользователя;
- хранение Bearer-токена в `localStorage`;
- форма создания заявки;
- таблица заявок;
- строка поиска;
- фильтры по статусу и приоритету;
- управление сортировкой;
- пагинация;
- изменение статуса прямо из списка;
- удаление заявки администратором;
- состояния загрузки, пустого списка и ошибок API.

## Модель заявки

Заявка содержит поля:

| Поле | Описание |
|---|---|
| `id` | уникальный идентификатор |
| `title` | обязательное поле, от 3 до 120 символов |
| `description` | необязательное поле, до 1000 символов |
| `status` | `new`, `in_progress`, `done` |
| `priority` | `low`, `normal`, `high` |
| `created_at` | дата и время создания |
| `updated_at` | дата и время последнего изменения |
| `created_by` | пользователь, создавший заявку |

## Бизнес-правила

1. Администратор создаётся автоматически при старте backend.
2. Данные администратора по умолчанию: `admin / admin`.
3. Удалять заявки может только пользователь с ролью `admin`.
4. Заявку в статусе `done` нельзя редактировать.
5. Заявку в статусе `done` нельзя удалить.
6. Заявку нельзя перевести из `done` обратно в `new` или `in_progress`.
7. Обычный пользователь работает со своими заявками.
8. Администратор может видеть все заявки и удалять те, которые не находятся в статусе `done`.

## Быстрый запуск через Docker Compose

Самый простой способ поднять проект полностью:

```bash
git clone https://github.com/IlyaZakharovK/NetworkSolutions.git
cd NetworkSolutions
docker compose up --build
```

После запуска будут доступны:

| Сервис | Адрес |
|---|---|
| Frontend | http://localhost:8001 |
| Backend API | http://localhost:8000 |
| Swagger / OpenAPI | http://localhost:8000/api/v1/docs |

Для остановки контейнеров:

```bash
docker compose down
```

Для полной очистки вместе с volume SQLite-базы:

```bash
docker compose down -v
```

## Запуск backend локально

Перейдите в папку backend:

```bash
cd backend
```

Создайте и активируйте виртуальное окружение.

Windows PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Linux / macOS:

```bash
python -m venv .venv
source .venv/bin/activate
```

Установите зависимости:

```bash
python -m pip install --upgrade pip
pip install -e .
```

Создайте файл `.env` в папке `backend`:

```env
DB_URL=sqlite+aiosqlite:///./app.db
ADMIN_PWD=admin
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=3600
JWT_SECRET=change_this_secret_for_local_run
```

Примените миграции:

```bash
alembic upgrade head
```

Создайте администратора по умолчанию:

```bash
python -m app.core.default_db
```

Запустите backend:

```bash
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend будет доступен по адресу:

```text
http://localhost:8000
```

Документация API:

```text
http://localhost:8000/api/v1/docs
```

## Запуск frontend локально

Перейдите в папку frontend:

```bash
cd frontend
```

Установите зависимости:

```bash
npm install
```

Создайте файл `.env` в папке `frontend`:

```env
VITE_API_URL=http://localhost:8000
```

Запустите frontend в режиме разработки:

```bash
npm run dev
```

По умолчанию Vite откроет приложение на адресе вида:

```text
http://localhost:5173
```

## Проверка API вручную

### Авторизация администратора

```bash
curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=admin&password=admin"
```

В ответе будет `access_token`. Его нужно передавать в заголовке:

```http
Authorization: Bearer <access_token>
```

### Создание заявки

```bash
curl -X POST "http://localhost:8000/api/v1/requests" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Проверить доступ к VPN",
    "description": "У пользователя не открывается внутренний ресурс",
    "priority": "high"
  }'
```

### Получение списка с фильтрацией, поиском, сортировкой и пагинацией

```bash
curl "http://localhost:8000/api/v1/requests?page=1&limit=10&status=new&priority=high&title=VPN&description=VPN&sort_date=true&sort_priority=true" \
  -H "Authorization: Bearer <access_token>"
```

### Изменение статуса

```bash
curl -X PATCH "http://localhost:8000/api/v1/requests/status" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "req_id": 1,
    "target_status": "in_progress"
  }'
```

### Удаление заявки администратором

```bash
curl -X DELETE "http://localhost:8000/api/v1/requests/1" \
  -H "Authorization: Bearer <access_token>"
```

## Основные API-роуты

| Метод | URL | Назначение |
|---|---|---|
| `POST` | `/api/v1/auth/register` | регистрация пользователя |
| `POST` | `/api/v1/auth/login` | вход и получение токена |
| `GET` | `/api/v1/auth/me` | получение текущего пользователя |
| `POST` | `/api/v1/requests` | создание заявки |
| `GET` | `/api/v1/requests` | список заявок с фильтрацией, поиском, сортировкой и пагинацией |
| `PATCH` | `/api/v1/requests/status` | изменение статуса заявки |
| `DELETE` | `/api/v1/requests/{request_id}` | удаление заявки администратором |

## Параметры списка заявок

`GET /api/v1/requests` поддерживает query-параметры:

| Параметр | Описание |
|---|---|
| `page` | номер страницы, по умолчанию `1` |
| `limit` | размер страницы, от `1` до `100`, по умолчанию `10` |
| `status` | фильтр по статусу: `new`, `in_progress`, `done` |
| `priority` | фильтр по приоритету: `low`, `normal`, `high` |
| `title` | поиск по заголовку |
| `description` | поиск по описанию |
| `sort_date` | сортировка по дате создания |
| `sort_priority` | сортировка по приоритету |

Поиск выполняется на backend. Один поисковый ввод на frontend отправляется сразу в `title` и `description`; backend ищет совпадение по одному из этих полей.

## Тесты backend

В папке backend есть pytest-тесты для проверки авторизации и работы с заявками.

Запуск:

```bash
cd backend
pytest
```

## Структура проекта

```text
NetworkSolutions/
├── backend/
│   ├── alembic/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── enums/
│   │   ├── models/
│   │   ├── repositories/
│   │   └── schemas/
│   ├── tests/
│   ├── Dockerfile
│   ├── alembic.ini
│   ├── pyproject.toml
│   └── pytest.ini
├── frontend/
│   ├── src/
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   └── vite.config.ts
├── docker-compose.yml
└── .gitignore
```

## Как проверять соответствие ТЗ

1. Открыть frontend: `http://localhost:8001` при Docker-запуске или адрес Vite при локальном запуске.
2. Войти как администратор через кнопку `admin / admin`.
3. Создать несколько заявок с разными статусами и приоритетами.
4. Проверить поиск по заголовку и описанию.
5. Проверить фильтры по статусу и приоритету.
6. Проверить сортировку по дате и приоритету.
7. Проверить пагинацию.
8. Изменить статус заявки.
9. Перевести заявку в `done` и убедиться, что её нельзя изменить или удалить.
10. Войти обычным пользователем и убедиться, что удаление недоступно.
11. Войти администратором и убедиться, что удаление доступно только для заявок не в статусе `done`.

## Примечания

- SQLite-файл при Docker-запуске хранится в volume `backend_data`.
- Для сброса базы при Docker-запуске используйте `docker compose down -v`.
- В production-окружении необходимо заменить `JWT_SECRET` и пароль администратора.
- Дизайн intentionally простой: по условию тестового задания дизайн не оценивается, основной фокус сделан на корректной логике, API и взаимодействии frontend с backend.
