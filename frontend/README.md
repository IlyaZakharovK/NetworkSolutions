# Frontend для тестового задания Network Solution

React + TypeScript frontend под FastAPI API из OpenAPI-спецификации.

## Что реализовано

- вход пользователя;
- быстрая кнопка входа `admin/admin`;
- регистрация пользователя;
- хранение Bearer-токена в `localStorage`;
- список заявок с backend-фильтрацией;
- поиск по `title` и `description`;
- фильтр по `status` и `priority`;
- сортировка по дате и приоритету;
- пагинация;
- создание заявки;
- смена статуса заявки;
- удаление заявки только при роли `admin`;
- запрет на изменение и удаление заявки в статусе `done` на уровне UI;
- состояния загрузки, пустого списка и ошибок API.

## Запуск

```bash
npm install
npm run dev
```

По умолчанию API ожидается по адресу:

```bash
http://localhost:8000
```

Если backend запущен на другом адресе, создайте `.env`:

```bash
VITE_API_URL=http://localhost:8000
```

## Важный момент по поиску

Один поисковый input отправляет одно и то же значение сразу в query-параметры `title` и `description`:

```ts
title: debouncedSearch,
description: debouncedSearch
```

Это корректно, если backend ищет по этим двум полям через `OR`. Если backend сейчас применяет `AND`, лучше поправить backend-фильтр на `OR`, потому что по ТЗ нужен поиск по `title` и `description` из одной строки поиска.

## Важно по Node.js и зависимостям

В этом архиве версии Vite/React/TypeScript зафиксированы, чтобы проект не подтягивал `latest` и не ломался из-за несовместимости свежего Vite с Node.js 21.x.

Если проект уже запускался и появились ошибки `Cannot find native binding` или `@rolldown/binding-win32-x64-msvc`, очистите зависимости и поставьте их заново:

```powershell
Remove-Item -Recurse -Force node_modules
Remove-Item -Force package-lock.json
npm install
npm run dev
```

Рекомендуемый вариант окружения: Node.js 22 LTS или Node.js 20.19+.

