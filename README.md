# Pharmacy Schedule Generator

### 🌐 Live application: **https://gerador-de-escala-para-farmacias.onrender.com**

> Hosted on Render's free tier: after a period without traffic the instance
> "sleeps" and the first request may take ~50 seconds to respond.

[![CI](https://github.com/felipebarsolim/Gerador-de-escala-para-farmacias-ts/actions/workflows/ci.yml/badge.svg)](https://github.com/felipebarsolim/Gerador-de-escala-para-farmacias-ts/actions/workflows/ci.yml)

A complete web system (backend + frontend in the same repository) that
generates a pharmacy's daily service schedule from the available employees,
the pending tasks, and the hourly customer flow. It manages employees, tasks,
customer traffic, and the team's weekly schedule, then distributes tasks hour
by hour following business rules (at least two employees free at the counter,
peak hours, breaks).

## Stack

**Backend**

- TypeScript + Node.js 22
- Express 5 (HTTP API)
- Knex 3 + better-sqlite3 (SQLite)
- JWT (`jsonwebtoken`) + opaque refresh tokens, `httpOnly` cookies
- Pino (structured logs with `requestId`)
- `node:test` + `tsx` (unit and integration tests)

**Frontend** (`web/` folder)

- React 19 + TypeScript + Vite
- Tailwind CSS v4 (utility-first + design tokens)
- Zod (frontend form validation)

## Architecture

```
Backend:  Router → Controller → Service → Repository (interface) → Knex/SQLite
Frontend: feature folders in web/src/features/<entity>/ + shared/ + app/
```

- **Multi-tenancy (row-level):** every entity belongs to a pharmacy
  (`pharmacy_id` on the tables). The `pharmacyId` always comes **from the
  session JWT**, never from the request body. A record belonging to another
  pharmacy returns `404` (not `403`), so its existence is not leaked.
- **Authentication:** a 15-minute JWT access token in an `httpOnly` cookie
  (`auth_token`, path `/`) + a 7-day opaque refresh token in an `httpOnly`
  cookie (`refresh_token`, path `/api/auth`), stored hashed with SHA-256 in
  the database, rotated on every use, with all sessions revoked if an
  already-revoked token is reused.
- **Public routes:** `POST /api/auth/signup`, `POST /api/auth/join`,
  `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`,
  and `GET /health`. All other routes require a session.

## Getting started — backend

Prerequisite: **Node.js 22**.

```bash
npm ci
cp .env.example .env   # fill in the values (see the table below)
npm run migrate:latest # creates the SQLite tables
npm run seed:run       # creates the pharmacy and the admin user (ADMIN_EMAIL/ADMIN_PASSWORD)
npm run dev            # starts the API with watch at http://localhost:3000
```

### Environment variables

| Variable              | Required | Description                                                              |
| --------------------- | -------- | ------------------------------------------------------------------------ |
| `PORT`                | no       | Server port (default `3000`).                                            |
| `NODE_ENV`            | no       | `development` or `production` (in production cookies get `Secure`).      |
| `KNEX_ENV`            | no       | Knex environment: `development`, `test`, or `production`.                |
| `ADMIN_EMAIL`         | seed     | E-mail of the admin user created by the seed.                            |
| `ADMIN_PASSWORD`      | seed     | Password of the admin user created by the seed.                          |
| `ADMIN_PHARMACY_NAME` | no       | Name of the pharmacy created by the seed (default `My Pharmacy`).        |
| `JWT_SECRET`          | yes      | JWT signing secret, **minimum 32 characters**.                           |
| `FRONTEND_ORIGIN`     | no       | Origin allowed by CORS (default `http://localhost:5173`).                |
| `LOG_LEVEL`           | no       | Pino level (`info`, `warn`, `error`, `silent`...; default `info`).       |
| `DATABASE_PATH`       | no       | Path of the SQLite file in production (default path if unset).           |

### Scripts (root)

| Script                  | What it does                                                        |
| ----------------------- | ------------------------------------------------------------------- |
| `npm run dev`           | API in development mode (`tsx watch src/index.ts`).                 |
| `npm run build`         | Compiles the backend (`tsc`) and builds the frontend in `web/`.     |
| `npm start`             | Runs the compiled backend (`node dist/index.js`), also serving `web/dist`. |
| `npm test`              | Test suite (`node:test` via `tsx`).                                 |
| `npm run test:coverage` | Tests with Node's native coverage.                                  |
| `npm run check-types`   | Type checking (`tsc --noEmit`).                                     |
| `npm run lint`          | ESLint at the root.                                                 |
| `npm run format`        | Prettier on `src/**/*.ts`.                                          |
| `npm run format:check`  | Checks formatting of `src/**/*.ts`.                                 |
| `npm run migrate:latest`| Applies the migrations.                                             |
| `npm run migrate:rollback` | Rolls back the last migration batch.                             |
| `npm run migrate:make`  | Creates a new migration.                                            |
| `npm run seed:run`      | Runs the seed (pharmacy + admin).                                   |

## API reference (backend)

Local base: `http://localhost:3000`. All entity routes live under `/api` and
require the session cookie (log in first; in tools like Insomnia/Postman/curl,
store and resend the cookies — e.g. `curl -c cookies.txt` on login and
`curl -b cookies.txt` on the other requests).

Conventions:

- `dayOfWeek` / `day` / `finalDay`: integer from `0` (Sunday) to `6`
  (Saturday). In weekly schedule requests, `startDay` is the calendar day
  (1–31) in the selected `month` and `year`; in service schedule requests, it
  is a weekday (0–6).
- `hour`: integer from `7` to `23` (the opening hours considered).
- Success responses are the JSON object/array itself (no envelope).
- A successful `DELETE` returns `200` with an **empty body**.
- Empty lists: employees, tasks, customer traffic, weekly schedule, and service
  schedule return `200 []`.

### Error format

Every API error response has this shape:

```json
{ "status": "Error", "type": "ValidationError", "message": "Employee name is required" }
```

Errors common to **all** routes (in addition to each route's specific ones,
listed below):

| Status | When it happens | Example | How to fix |
| ------ | --------------- | ------- | ---------- |
| `400` | Malformed JSON in the body | `{ "status": "error", "type": "InvalidJsonError", "message": "Malformed JSON payload" }` | Fix the JSON syntax and send `Content-Type: application/json`. |
| `401` | No `auth_token` cookie, or expired/invalid token (protected routes) | `{ "status": "Error", "type": "Unauthorized", "message": "Unauthorized Request" }` | Log in (`POST /api/auth/login`) or renew the session (`POST /api/auth/refresh`) and resend the cookies. |
| `404` | Route does not exist | `{ "status": "Error", "type": "NotFoundError", "message": "Route GET /api/xyz not found" }` | Check the method and path in the reference below. |
| `500` | Unexpected server error (e.g. unique-key violation in the database) | `{ "status": "error", "type": "InternalServerError", "message": "Internal Server Error" }` | Check the server log by the response's `X-Request-Id`; fix the cause (e.g. duplicate id) and retry. |

Every response also carries the `X-Request-Id` header, which appears in the
server's structured logs to trace the request.

### Health

#### `GET /health` — public

Success `200`:

```json
{ "status": "ok" }
```

Errors: none specific (only the common `404`/`500` if the server is down).

### Authentication

#### `POST /api/auth/signup` — public

Creates a pharmacy and its owner account. New accounts start with the `owner`
role and `active` status. The response sets the `auth_token` and
`refresh_token` cookies.

Request:

```json
{
  "name": "Maria Souza",
  "email": "maria@farmacia.com",
  "password": "uma-senha-segura",
  "pharmacyName": "Farmácia Central"
}
```

Success `201`:

```json
{
  "id": 2,
  "name": "Maria Souza",
  "email": "maria@farmacia.com",
  "role": "owner",
  "pharmacyId": 2
}
```

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | Required field is missing or not a string | `{ "status": "Error", "type": "ValidationError", "message": "Name, email, password and pharmacyName are required" }` | Send all four fields as strings. |
| `400` | Name or pharmacy name is empty, email is invalid, or password is shorter than 8 characters | `{ "status": "Error", "type": "ValidationError", "message": "Invalid email" }` | Provide a name, pharmacy name, valid email, and password with at least 8 characters. |
| `409` | Email is already registered | `{ "status": "Error", "type": "Conflict", "message": "Email already registered" }` | Use a different email or log in. |

#### `POST /api/auth/join` — public

Joins the pharmacy associated with an invite code. The new user starts with
the `viewer` role and `pending` status.

Request:

```json
{
  "name": "João Silva",
  "email": "joao@farmacia.com",
  "password": "uma-senha-segura",
  "inviteCode": "codigo-de-convite"
}
```

Success `201`:

```json
{ "status": "pending" }
```

An invalid invite code returns `400`; an already registered email returns
`409`. A pending user cannot log in until the pharmacy owner approves the
account.

#### `POST /api/auth/login` — public (rate-limited)

Request:

```json
{ "email": "admin@farmacia.com", "password": "sua-senha" }
```

Success `200` (plus `auth_token` + `refresh_token` cookies in the `Set-Cookie`
header):

```json
{ "id": 1, "name": "ADMIN", "email": "admin@farmacia.com", "pharmacyId": 1 }
```

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | `email` or `password` missing | `{ "status": "Error", "type": "ValidationError", "message": "Credentials is required" }` | Send both fields. |
| `400` | Field is not a string | `{ "status": "Error", "type": "ValidationError", "message": "Credentials type wrong. Must bto be string" }` | Send `email` and `password` as strings. |
| `400` | Empty/whitespace-only field | `{ "status": "Error", "type": "ValidationError", "message": "Credentials must to be non-empty" }` | Fill in both fields. |
| `401` | Unknown e-mail or wrong password (generic response) | `{ "status": "Error", "type": "Unauthorized", "message": "Invalid credentials" }` | Check e-mail/password; if the admin does not exist yet, run `npm run seed:run`. |
| `429` | 5 failed logins in 15 min for the same IP+e-mail | `{ "status": "Error", "type": "TooManyRequests", "message": "Too many login attempts, try again later" }` | Wait out the 15-minute window; a successful login clears the counter. |

#### `POST /api/auth/refresh` — public (uses the `refresh_token` cookie)

No body. Success `200` (new `auth_token` + `refresh_token` cookies; the
previous refresh token is revoked — rotation):

```json
{ "ok": true }
```

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `401` | No cookie, unknown token, expired (7 days), or already revoked | `{ "status": "Error", "type": "Unauthorized", "message": "Unauthorized Request" }` | Log in again. Reusing an already-revoked refresh token revokes **all** of the user's sessions. |

#### `POST /api/auth/logout` — public

No body. Revokes the current refresh token (if any) and clears the cookies.
Success `200` always, even without a session:

```json
{ "ok": true }
```

Errors: none specific.

#### `GET /api/auth/me` — authenticated

Success `200`:

```json
{
  "id": 1,
  "name": "ADMIN",
  "email": "admin@farmacia.com",
  "pharmacyId": 1
}
```

Errors: the common `401` (no valid session) — log in/refresh.

### Employees — `/api/employees` (authenticated)

Employee object (responses):

```json
{
  "id": "1",
  "name": "Maria Silva",
  "role": "atendente",
  "weeklySchedule": [{ "day": 1, "entry": 7, "exit": 17 }],
  "isWorking": false
}
```

> An employee is created with `weeklySchedule: []`; the weekly schedule is a
> separate entity (`/api/weekly-schedule`) that fills this field.

#### `POST /api/employees`

Request (`id` is an integer **string**, chosen by the client):

```json
{ "id": "1", "name": "Maria Silva", "role": "atendente" }
```

Success `201`: the created employee object (with `weeklySchedule: []` and
`isWorking: false`).

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | Empty `name` | `{ "status": "Error", "type": "ValidationError", "message": "Employee name is required" }` | Provide a non-empty name. |
| `400` | Empty `role` | `{ "status": "Error", "type": "ValidationError", "message": "Employee role is required" }` | Provide the role (e.g. `atendente`). |
| `400` | `id` is not an integer string | `{ "status": "Error", "type": "ValidationError", "message": "Employee ID must be an integer" }` | Send `id` as a numeric string, e.g. `"1"`. |
| `500` | `id` already exists in the pharmacy, or a field is missing/not a string | `{ "status": "error", "type": "InternalServerError", "message": "Internal Server Error" }` | Use an id that is not registered yet and send all three fields as strings. |

#### `GET /api/employees`

Success `200`: array of employees (`[]` if there are none).

```json
[{ "id": "1", "name": "Maria Silva", "role": "atendente", "weeklySchedule": [], "isWorking": false }]
```

Errors: only the common ones (`401`, `500`).

#### `GET /api/employees/:id`

Success `200`: the employee object.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | `id` is not an integer | `{ "status": "Error", "type": "ValidationError", "message": "Employee ID must be an integer" }` | Use the employee's numeric id. |
| `404` | Does not exist (or belongs to another pharmacy) | `{ "status": "Error", "type": "NotFound", "message": "Employee not found" }` | Check the id with `GET /api/employees`. |

#### `PATCH /api/employees/:id`

Request (at least one field; only `name` and `role` are accepted):

```json
{ "name": "Maria Souza", "role": "farmacêutica" }
```

Success `200`: the updated employee object.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | `id` is not a positive integer | `{ "status": "Error", "type": "ValidationError", "message": "Employee's ID must be a positive integer" }` | Use a positive numeric id in the URL. |
| `400` | Empty body | `{ "status": "Error", "type": "ValidationError", "message": "No fields to update" }` | Send `name` and/or `role`. |
| `400` | Field not allowed | `{ "status": "Error", "type": "ValidationError", "message": "Invalid field weeklySchedule" }` | Remove fields other than `name`/`role`. |
| `400` | Field is not a string or is empty | `{ "status": "Error", "type": "ValidationError", "message": "name must be a string" }` / `"Employee name is required"` | Send non-empty strings. |
| `404` | Employee does not exist | `{ "status": "Error", "type": "NotFound", "message": "Employee not found" }` | Check the id. |

#### `DELETE /api/employees/:id`

Success `200` with an empty body.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | `id` is not an integer | `{ "status": "Error", "type": "ValidationError", "message": "Employee ID must be an integer" }` | Use the numeric id. |
| `404` | Employee does not exist | `{ "status": "Error", "type": "NotFound", "message": "Employee not found" }` | Check the id. |

### Tasks — `/api/tasks` (authenticated)

Task object (responses). `urgency` and `expectedDuration` are strings;
`requiredRole` is an array of role names:

```json
{
  "id": 1,
  "name": "Conferir validade dos medicamentos",
  "expectedDuration": "2",
  "requiredRole": ["atendente", "farmacêutico"],
  "category": "execução",
  "urgency": "4",
  "isFinished": false,
  "onGoing": false
}
```

`category` only accepts: `execução`, `financeiro`, `treinamento`, `técnica`.
`requiredRole` must be a non-empty array of non-empty strings. During schedule
generation, an employee can perform a task if their role exactly matches any
item in `requiredRole`; managers can perform tasks with any required roles.

#### `POST /api/tasks`

Request (all fields required; `requiredRole` is an array):

```json
{
  "name": "Conferir validade dos medicamentos",
  "category": "execução",
  "urgency": "4",
  "requiredRole": ["atendente", "farmacêutico"],
  "expectedDuration": "2"
}
```

Success `201`: the created task object.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | Missing/empty field | `{ "status": "Error", "type": "ValidationError", "message": "name must be non-empty" }` | Send all five fields filled in. |
| `400` | `requiredRole` is missing, not an array, or empty | `{ "status": "Error", "type": "ValidationError", "message": "requiredRole must be a non-empty array" }` | Send one or more role names in an array. |
| `400` | A `requiredRole` item is not a non-empty string | `{ "status": "Error", "type": "ValidationError", "message": "requiredRole items must be non-empty strings" }` | Send only non-empty role names. |
| `400` | String field has the wrong type | `{ "status": "Error", "type": "ValidationError", "message": "urgency must be a string" }` | Send `name`, `category`, `urgency`, and `expectedDuration` as strings. |
| `400` | Extra field | `{ "status": "Error", "type": "ValidationError", "message": "Invalid field foo" }` | Remove fields outside the five accepted ones. |
| `400` | `urgency` outside 1–5 or not an integer | `{ "status": "Error", "type": "ValidationError", "message": "urgency must be between 1 and 5" }` | Use `"1"` to `"5"`. |
| `400` | `expectedDuration` is not a positive integer | `{ "status": "Error", "type": "ValidationError", "message": "expectedDuration must be a positive integer" }` | Provide the hours as a positive integer string. |
| `400` | Invalid `category` | `{ "status": "Error", "type": "ValidationError", "message": "category must be one of: execução, financeiro, treinamento, técnica" }` | Use one of the four categories, accents included. |

#### `GET /api/tasks`

Success `200`: array of tasks (`[]` if there are none).

#### `GET /api/tasks/:id`

Success `200`: the task object.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | `id` is not an integer | `{ "status": "Error", "type": "ValidationError", "message": "Invalid Params abc" }` | Use the numeric id. |
| `404` | Task does not exist | `{ "status": "Error", "type": "NotFound", "message": "Task not found" }` | Check the id with `GET /api/tasks`. |

#### `PATCH /api/tasks/:id`

Request (at least one field; accepted: `name`, `category`, `urgency`, and
`expectedDuration` as strings; `requiredRole` as a non-empty array of strings;
and `isFinished` as a boolean):

```json
{ "requiredRole": ["atendente", "farmacêutico"], "isFinished": true }
```

Success `200`: the updated task object.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | `id` is not an integer | `{ "status": "Error", "type": "ValidationError", "message": "Invalid Params abc" }` | Use the numeric id. |
| `400` | Empty body | `{ "status": "Error", "type": "ValidationError", "message": "No fields to update" }` | Send at least one field. |
| `400` | Field not allowed | `{ "status": "Error", "type": "ValidationError", "message": "Invalid field foo" }` | Use only the accepted fields. |
| `400` | Invalid/empty string field | `{ "status": "Error", "type": "ValidationError", "message": "Task name is required" }` | Send non-empty strings. |
| `400` | `requiredRole` is not a non-empty array | `{ "status": "Error", "type": "ValidationError", "message": "requiredRole must be a non-empty array" }` | Send one or more role names in an array. |
| `400` | A `requiredRole` item is not a non-empty string | `{ "status": "Error", "type": "ValidationError", "message": "requiredRole items must be non-empty strings" }` | Send only non-empty role names. |
| `400` | `expectedDuration` is not positive or numeric | `{ "status": "Error", "type": "ValidationError", "message": "Expected Duration must be a positive integer" }` | Provide positive hours as a string. |
| `400` | `isFinished` is not a boolean | `{ "status": "Error", "type": "BAD_REQUEST", "message": "isFinished must be a boolean" }` | Send `true`/`false` without quotes. |
| `404` | Task does not exist | `{ "status": "Error", "type": "NotFound", "message": "Task not found" }` | Check the id. |

#### `DELETE /api/tasks/:id`

Success `200` with an empty body.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | `id` is not an integer | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'abc' in URL" }` | Use the numeric id. |
| `404` | Task does not exist | `{ "status": "Error", "type": "NotFound", "message": "Task not found" }` | Check the id. |

### Customer traffic — `/api/customer-traffic` (authenticated)

Traffic object (responses):

```json
{ "id": 1, "dayOfWeek": 1, "hour": 9, "customerVolume": 25 }
```

#### `POST /api/customer-traffic`

Request: a non-empty **array** of records (`dayOfWeek` 0–6, `hour` 7–23,
`customerVolume` number ≥ 0):

```json
[
  { "dayOfWeek": 1, "hour": 9, "customerVolume": 25 },
  { "dayOfWeek": 1, "hour": 10, "customerVolume": 40 }
]
```

Success `201`: array with the created records (including `id`).

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | Body is not an array or is empty | `{ "status": "Error", "type": "ValidationError", "message": "data payload must be a non-empty array" }` | Send an array with at least one record. |
| `400` | Invalid record (day/hour/volume out of range or wrong type) | `{ "status": "Error", "type": "ValidationError", "message": "Invalid payload. verify the body's params" }` | Check: `dayOfWeek` integer 0–6, `hour` integer 7–23, `customerVolume` number ≥ 0. |

#### `GET /api/customer-traffic`

Success `200`: array of records (`[]` if there are none).

#### `GET /api/customer-traffic/hour/:hour`

Success `200`: array of records for that hour (all days).

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | `hour` outside 7–23 or not an integer | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'hour' in URL" }` | Use an integer hour between 7 and 23. |
| `404` | No record at that hour | `{ "status": "Error", "type": "NotFound", "message": "Customer Traffic data was not fount" }` | Register traffic for that hour. |

#### `GET /api/customer-traffic/days/:startDay/:finalDay`

Success `200`: array of records for the days in the range.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | Day outside 0–6 or not an integer | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'startDay' in URL" }` | Use integer days from 0 (Sunday) to 6 (Saturday). |
| `400` | `startDay` > `finalDay` | `{ "status": "Error", "type": "ValidationError", "message": "start day must be minor than final day" }` | Swap/adjust the range. |
| `404` | No record in the range | `{ "status": "Error", "type": "NotFound", "message": "No data founded" }` | Register traffic for those days. |

#### `GET /api/customer-traffic/:id`

Success `200`: the traffic object.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | Invalid `id` | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'id' in URL" }` | Use a positive integer id. |
| `404` | Record does not exist | `{ "status": "Error", "type": "NotFound", "message": "Customer Traffic data was not fount" }` | Check the id. |

#### `PATCH /api/customer-traffic/:id`

Request (only accepted field: `customerVolume`, integer ≥ 0):

```json
{ "customerVolume": 30 }
```

Success `200`: the updated traffic object.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | Invalid `id` | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'id' in URL" }` | Use a positive integer id. |
| `400` | Empty body | `{ "status": "Error", "type": "ValidationError", "message": "No fields to update" }` | Send `customerVolume`. |
| `400` | Field not allowed | `{ "status": "Error", "type": "ValidationError", "message": "Invalid field hour" }` | Only `customerVolume` can be updated. |
| `400` | `customerVolume` is not an integer ≥ 0 | `{ "status": "Error", "type": "ValidationError", "message": "Customer Volume must be a positive integer" }` | Send an integer greater than or equal to zero, without quotes. |
| `404` | Record does not exist | `{ "status": "Error", "type": "NotFound", "message": "Customer traffic not found" }` | Check the id. |

#### `DELETE /api/customer-traffic/:id`

Success `200` with an empty body.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | Invalid `id` | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'id' in URL" }` | Use a positive integer id. |
| `404` | Record does not exist | `{ "status": "Error", "type": "NotFound", "message": "Customer Traffic not found" }` | Check the id. |

### Weekly schedule — `/api/weekly-schedule` (authenticated)

Weekly schedule object (responses). `year` 1900–9999, `month` 1–12, and
`startDay` (the first day) are stored with the schedule. The end of the
7-day period is represented by `endDay`, `endMonth`, and `endYear`.
`daysOfWeek[].dayOfWeek` is 0–6; `timeSlot[].hour` is 7–23; `employeeId` is
an array of employee ids (strings) present at that hour:

```json
{
  "id": 1,
  "year": 2026,
  "month": 12,
  "startDay": 28,
  "endDay": 3,
  "endMonth": 1,
  "endYear": 2027,
  "daysOfWeek": [
    {
      "id": 1,
      "dayOfWeek": 1,
      "timeSlot": [{ "id": 1, "hour": 7, "employeeId": ["1", "2"] }]
    }
  ]
}
```

#### `POST /api/weekly-schedule`

Request: a non-empty **array** of schedules (same shape as above, without the
schedule `id`, `endDay`, `endMonth`, or `endYear`). `year`, `month`, and
`startDay` identify the first date of the period; the following six dates can
fall in another month or year. If a schedule for the same pharmacy has an
overlapping 7-day period, it is **updated** (upsert) instead of duplicated;
the cited employees' schedules are synced.

```json
[
  {
    "year": 2026,
    "month": 12,
    "startDay": 28,
    "daysOfWeek": [
      {
        "id": 1,
        "dayOfWeek": 1,
        "timeSlot": [{ "id": 1, "hour": 7, "employeeId": ["1", "2"] }]
      }
    ]
  }
]
```

Success `201`: array with the created/updated schedules.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | Body is not a non-empty array | `{ "status": "Error", "type": "ValidationError", "message": "Body must be a non-empty array of weekly schedules" }` | Send an array with at least one schedule. |
| `400` | Field out of range/wrong type (the message points to the path) | `{ "status": "Error", "type": "ValidationError", "message": "body[0].month must be an integer from 1 to 12" }` | Fix the indicated field: `year` 1900–9999, `month` 1–12, `startDay` a valid date in that month and year, `dayOfWeek` 0–6, `hour` 7–23, `id`s positive integers, `employeeId` an array of non-empty strings. |
| `400` | Two schedules in the same submission with overlapping 7-day periods | `{ "status": "Error", "type": "ValidationError", "message": "Submitted schedules cannot have overlapping 7-day ranges" }` | Send schedules with non-overlapping date ranges. |
| `400` | Some `employeeId` does not exist in the pharmacy | `{ "status": "Error", "type": "ValidationError", "message": "some employee id has wrong syntax or don´t exists" }` | Register the employee first or fix the id. |

#### `GET /api/weekly-schedule`

Success `200`: array of schedules (`[]` if there are none).

Errors: only the common ones (`401`, `500`).

#### `GET /api/weekly-schedule/:id`

Success `200`: the weekly schedule object.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | `id` is not a positive integer | `{ "status": "Error", "type": "ValidationError", "message": "Weekly schedule id must be a positive integer" }` | Use the numeric id. |
| `404` | Schedule does not exist | `{ "status": "Error", "type": "NotFound", "message": "Weekly schedule not found" }` | Check the id with `GET /api/weekly-schedule`. |

#### `DELETE /api/weekly-schedule/:id`

Success `200` with an empty body.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | Invalid `id` | `{ "status": "Error", "type": "ValidationError", "message": "Weekly schedule id must be a positive integer" }` | Use the numeric id. |
| `404` | Schedule does not exist | `{ "status": "Error", "type": "NotFound", "message": "Id not found" }` | Check the id. |

### Service schedule — `/api/service-schedule` (authenticated)

Generation result: one record per day, with the hour-by-hour allocations.
`service[].task` is the full task object:

```json
{
  "id": 1,
  "day": 1,
  "service": [
    {
      "id": 3,
      "employeeId": "1",
      "hour": 9,
      "task": {
        "id": 3,
        "name": "Conferir validade dos medicamentos",
        "expectedDuration": "2",
        "requiredRole": ["atendente", "farmacêutico"],
        "category": "execução",
        "urgency": "4",
        "isFinished": false,
        "onGoing": false
      }
    }
  ]
}
```

Generation rules: pending tasks are allocated to a role-compatible employee,
from highest to lowest urgency; at least 2 employees stay free for the
counter; at peak hours (flow > 30 customers) nobody is allocated to a task;
break hours (13h, 15h, 16h) receive no allocation.

#### `POST /api/service-schedule`

Request (`startDay`/`finalDay` integers from 0 to 6, `startDay <= finalDay`).
Generates (or regenerates, replacing) the schedule for the days in the range:

```json
{ "startDay": 1, "finalDay": 5 }
```

Success `201`: array with one record per generated day (days with no
allocation come back with `service: []`).

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | Body is not an object | `{ "status": "Error", "type": "ValidationError", "message": "Request body must be an object" }` | Send `{ "startDay": 1, "finalDay": 5 }`. |
| `400` | Day outside 0–6 or not an integer | `{ "status": "Error", "type": "ValidationError", "message": "startDay must be an integer from 0 to 6" }` | Use integers from 0 (Sunday) to 6 (Saturday), without quotes. |
| `400` | `startDay` > `finalDay` | `{ "status": "Error", "type": "ValidationError", "message": "startDay must be less than or equal to finalDay" }` | Adjust the range. |

#### `GET /api/service-schedule`

Success `200`: array with all generated days (`[]` if nothing was generated).

Errors: only the common ones (`401`, `500`).

#### `GET /api/service-schedule/day/:day`

Success `200`: the record for that weekday (0–6).

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | `day` outside 0–6 or not an integer | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'day' in URL" }` | Use a day from 0 to 6. |
| `404` | Day not generated yet | `{ "status": "Error", "type": "NotFound", "message": "Service schedule not found" }` | Generate it with `POST /api/service-schedule`. |

#### `GET /api/service-schedule/:id`

Success `200`: the record by id.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | Invalid `id` | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'id' in URL" }` | Use a positive integer id. |
| `404` | Record does not exist | `{ "status": "Error", "type": "NotFound", "message": "Service schedule not found" }` | Check the id with `GET /api/service-schedule`. |

#### `DELETE /api/service-schedule/:id`

Success `200` with an empty body.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | Invalid `id` | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'id' in URL" }` | Use a positive integer id. |
| `404` | Record does not exist | `{ "status": "Error", "type": "ValidationError", "message": "Id not found" }` | Check the id. |

#### `DELETE /api/service-schedule/day/:day`

Success `200` with an empty body. Deletes the record for that weekday.

| Status | When | Example | How to fix |
| ------ | ---- | ------- | ---------- |
| `400` | `day` outside 0–6 or not an integer | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'day' in URL" }` | Use a day from 0 to 6. |
| `404` | No record for that day | `{ "status": "Error", "type": "ValidationError", "message": "there is not data in this date" }` | Nothing to delete; generate the schedule first if needed. |

### Project decisions (backend)

Decisions made throughout development, with the reasoning and the cost of each
one — no sugar-coating:

- **Knex (query builder) instead of an ORM or raw SQL.** The project's goal is
  learning: Knex keeps the SQL visible (you can read the generated query)
  without the repetitive work of assembling strings by hand, and it brings
  versioned migrations. Cost: less "magic" than an ORM — row → domain mapping
  is manual in the repositories. The path to PostgreSQL stays short (swap the
  client and review the migrations), and a future move to Drizzle can be
  re-evaluated later, with the system working.
- **SQLite via better-sqlite3.** Zero setup: a single file, no database server
  to install — ideal for developing and testing (in tests, an in-memory
  database). Cost: on Render's free tier the disk is ephemeral, so data
  disappears on every deploy/restart until the migration to PostgreSQL. For
  the current stage (demo/portfolio) that is acceptable; for real use by a
  pharmacy, it is not.
- **Express 5.** The best-known HTTP framework in the Node ecosystem, with
  routing and middlewares that are simple to understand. Cost: validation,
  CORS, and error handling are our responsibility (they do not come ready-made).
- **TypeScript strict.** Type errors show up at compile time, not in
  production — important in a learning project. Cost: more ceremony in
  DTO/row types and explicit conversions.
- **Layered architecture + repository interfaces with dependency injection.**
  The controller only translates HTTP, the service holds the business rule, and
  the repository isolates the database behind an interface. This makes it
  possible to test a service with a fake repository and to swap the database
  implementation without touching the rule. Cost: more files and indirection
  for a simple CRUD.
- **JWT in an `httpOnly` cookie + refresh token with rotation.** The token is
  out of reach of the page's JavaScript (never `localStorage`), with a short
  access token (15 min) and a 7-day opaque refresh token stored hashed in the
  database, revocable and with reuse detection. Cost: the refresh flow on the
  frontend and care with the cookies' `path`/`SameSite`/`Secure`.
- **Row-level multi-tenancy (`pharmacy_id` on every table).** A single
  database, isolation by column, with `pharmacyId` always coming from the JWT —
  never from the client. A record from another pharmacy returns `404`, not
  `403`, so as not to confirm the data exists. Cost: every query must filter
  by `pharmacy_id`; forgetting one filter leaks data between pharmacies (which
  is why there are dedicated isolation tests).
- **Pino for structured logs.** One JSON line per request with `requestId`,
  method, route, status, and duration; an unexpected error logs the stack with
  the same `requestId` returned in the `X-Request-Id` header. Sensitive fields
  (password, token, cookie, Authorization) are redacted and the request body
  is never logged. Cost: JSON logs are great for machines and hard to read by
  eye without tooling.
- **Native `node:test` + Node's native coverage.** No external test framework:
  fewer dependencies to maintain and update. Cost: fewer ready-made features
  (mocks, snapshots) than Jest/Vitest — the helpers are written by hand.
- **Zod on the frontend first, backend later.** New forms are born validated on
  the client (per-field errors, without calling the API); backend validation
  is still manual for now and will be migrated to Zod reusing the schemas,
  without redoing end-to-end validation twice. Temporary cost: duplicated
  rules between front and back until the migration.
- **Manual CORS (no `cors` package).** A few lines, a single configurable
  origin (`FRONTEND_ORIGIN`), and explicit `credentials` — enough for a known
  frontend, and you can read exactly what happens in the preflight. Cost:
  exotic CORS cases become our problem.
- **A single Render service serving API + SPA.** Express serves `web/dist` on
  the same origin as the API: one URL, no CORS between front and back in
  production, and cookies working with no extra configuration. Cost: front and
  back go up and down together, and the free tier sleeps after inactivity.

## Frontend (`web/`)

### Getting started — development mode

Prerequisites: Node.js 22 and the **backend running** on port 3000 (see
"Getting started — backend" above). Vite proxies `/api` to
`http://localhost:3000` (configured in `web/vite.config.ts`), so the frontend
calls the API on the same origin and the session cookies work without CORS.

```bash
cd web
npm ci
npm run dev   # http://localhost:5173
```

Other frontend scripts: `npm run build` (typecheck + production build),
`npm run lint` (ESLint), and `npm run preview` (previews the build).

### Project structure (frontend)

```
web/
├── index.html
├── vite.config.ts          # React + Tailwind + /api proxy -> localhost:3000
├── package.json
└── src/
    ├── main.tsx            # entry point
    ├── index.css           # Tailwind v4 + design tokens (@theme)
    ├── app/
    │   ├── App.tsx         # session (loading/logged in/logged out) and initial screen
    │   └── MainShell.tsx   # entity carousel + main card
    ├── shared/
    │   ├── api.ts          # fetch with credentials + automatic refresh on 401
    │   └── Modal.tsx       # reusable modal (blurred backdrop)
    ├── assets/
    └── features/           # one folder per entity; a feature never imports a feature
        ├── auth/           # LoginPage
        ├── employees/      # EmployeesPage + employeeSchema (Zod)
        ├── tasks/          # TasksPage + taskSchema (Zod)
        ├── customer-traffic/ # CustomerTrafficPage + customerTrafficSchema
        ├── weekly-schedule/  # page + components/ + hooks/ + utils/ + types
        └── service-schedule/ # page + components/ + hooks/ + types
```

## Project structure (backend)

```
src/
├── index.ts                # starts the server (PORT)
├── app.ts                  # Express: middlewares, routes, /health, static SPA
├── config/env.ts           # loads the root .env
├── router/                 # one router per entity + Auth.routes
├── controllers/            # translates HTTP <-> service
├── services/               # business rules and validation
├── entities/               # domain objects
├── repositories/           # repository interfaces (contracts)
├── databases/better-sqlite/
│   ├── connection.ts       # Knex connection per environment
│   ├── knexConfig.ts       # test / development / production
│   ├── migrations/         # versioned schema
│   └── repositories/       # Knex implementation of the interfaces
├── middlewares/            # requireAuth, loginRateLimit, cors, request-logger, errorHandler
├── utils/                  # ApiError, cookies, jwt, refreshToken, password, logger
├── scripts/seedAdmin.ts    # seed: pharmacy + admin user
└── test/                   # unit (controllers/services/entities) + integration/
```

## Tests and CI

```bash
npm test               # full suite (node:test)
npm run test:coverage  # with a coverage report
```

The integration tests bring the API up with an in-memory SQLite database
(`KNEX_ENV=test`), including isolation between pharmacies, the
login/refresh/logout flow, and the request logger.

CI (GitHub Actions, workflow `CI`, job `verify`) runs on every PR and push to
`main`: lint, check-types, format:check, tests with coverage,
`npm audit --audit-level=high`, and, on the frontend, install + lint + build.
The `main` branch is protected: code only lands via PR with `verify` green,
and the Render deploy only happens after CI passes.

## Deploy

A single web service on Render (free tier) serving API and frontend:

- **Build:** compiles backend and frontend (`npm run build` at the root, with
  devDependencies installed — `tsc`/Vite/`tsx` are needed for the build and the
  migrations).
- **Start:** `npm run migrate:latest && npm run seed:run && npm start`.
- **Health check:** `GET /health`.
- Environment variables as in the table above (`NODE_ENV=production`, its own
  `JWT_SECRET`, `ADMIN_*`, `FRONTEND_ORIGIN` with the public URL).
- Free-tier limitations: the instance sleeps after inactivity (first request
  ~50s) and SQLite is ephemeral — data resets on every deploy until the
  migration to PostgreSQL.

Live application: **https://gerador-de-escala-para-farmacias.onrender.com**
