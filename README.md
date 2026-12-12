# Pharmacy Shift Scheduler

An API that creates the daily pharmacy service schedule based on the employees available that day, pending tasks, and customer volume per hour.

The project registers employees, tasks, customer volume, and the team's weekly schedule. It uses this data to generate an hourly daily schedule, assigning employees to the counter or to specific tasks.

## Tech Stack

- TypeScript and Node.js
- Express 5 for the HTTP API
- Knex 3 and better-sqlite3 for the local SQLite development database
- `node:test` with `tsx` for the tests

## Getting Started

Prerequisites: Node.js

### Initial commands

```bash
npm install
npm run migrate:latest
npm run dev
```

The `npm run migrate:latest` command applies the migrations to the SQLite database. The server listens on port `3000` by default.

### Other utility commands

```bash
npm test                               # Run the test suite
npm run check-types                    # Check TypeScript types
npm run migrate:rollback               # Roll back the applied migrations
npm run migrate:make -- migration_name # Create a new migration
```

### Project Structure

```text
src/
├── app.ts
├── index.ts
├── controllers/
├── databases/
│   └── better-sqlite/
├── entities/
├── middlewares/
├── repositories/
├── router/
├── services/
├── test/
└── utils/
```

## API Routes

### Employees

| Method   | Route                | Description           |
| -------- | -------------------- | --------------------- |
| `POST`   | `/api/employees`     | Create an employee    |
| `GET`    | `/api/employees`     | List all employees    |
| `GET`    | `/api/employees/:id` | Get an employee by ID |
| `DELETE` | `/api/employees/:id` | Delete an employee    |

### Tasks

| Method   | Route            | Description    |
| -------- | ---------------- | -------------- |
| `GET`    | `/api/tasks`     | List all tasks |
| `POST`   | `/api/tasks`     | Create a task  |
| `DELETE` | `/api/tasks/:id` | Delete a task  |

### Customer Traffic

| Method   | Route                                              | Description                         |
| -------- | -------------------------------------------------- | ----------------------------------- |
| `POST`   | `/api/customer-traffic`                            | Create a customer traffic record    |
| `GET`    | `/api/customer-traffic`                            | List all customer traffic records   |
| `GET`    | `/api/customer-traffic/hour/:hour`                 | Get records for a specific hour     |
| `GET`    | `/api/customer-traffic/days/:inicialDay/:finalDay` | Get records between two days        |
| `GET`    | `/api/customer-traffic/:id`                        | Get a customer traffic record by ID |
| `DELETE` | `/api/customer-traffic/:id`                        | Delete a customer traffic record    |

### Weekly Schedule

| Method   | Route                      | Description              |
| -------- | -------------------------- | ------------------------ |
| `GET`    | `/api/weekly-schedule`     | List the weekly schedule |
| `POST`   | `/api/weekly-schedule`     | Create a weekly schedule |
| `DELETE` | `/api/weekly-schedule/:id` | Delete a weekly schedule |

### Service Schedule

| Method   | Route                            | Description                                    |
| -------- | -------------------------------- | ---------------------------------------------- |
| `GET`    | `/api/service-schedule`          | List all service schedules                     |
| `GET`    | `/api/service-schedule/day/:day` | Get the service schedule for a specific day    |
| `GET`    | `/api/service-schedule/:id`      | Get a service schedule by ID                   |
| `POST`   | `/api/service-schedule`          | Create a service schedule                      |
| `DELETE` | `/api/service-schedule/:id`      | Delete a service schedule by ID                |
| `DELETE` | `/api/service-schedule/day/:day` | Delete the service schedule for a specific day |
