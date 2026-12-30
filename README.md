# Gerador de Escalas para Farmácias

### 🌐 Aplicação publicada: **https://gerador-de-escala-para-farmacias.onrender.com**

> Hospedado no plano gratuito do Render: após um período sem acessos a instância
> "dorme" e a primeira requisição pode levar ~50 segundos para responder.

[![CI](https://github.com/felipebarsolim/Gerador-de-escala-para-farmacias-ts/actions/workflows/ci.yml/badge.svg)](https://github.com/felipebarsolim/Gerador-de-escala-para-farmacias-ts/actions/workflows/ci.yml)

Sistema web completo (backend + frontend no mesmo repositório) que gera a
escala diária de serviço de uma farmácia a partir dos funcionários disponíveis,
das tarefas pendentes e do fluxo de clientes por hora. Cadastra funcionários,
tarefas, fluxo de clientes e a escala semanal da equipe, e distribui as
tarefas hora a hora respeitando regras de negócio (mínimo de funcionários
livres no balcão, horários de pico, pausas).

## Stack

**Backend**

- TypeScript + Node.js 22
- Express 5 (API HTTP)
- Knex 3 + better-sqlite3 (SQLite)
- JWT (`jsonwebtoken`) + refresh tokens opacos, cookies `httpOnly`
- Pino (logs estruturados com `requestId`)
- `node:test` + `tsx` (testes unitários e de integração)

**Frontend** (pasta `web/`)

- React 19 + TypeScript + Vite
- Tailwind CSS v4 (utility-first + design tokens)
- Zod (validação de formulários no frontend)

## Arquitetura

```
Backend:  Router → Controller → Service → Repository (interface) → Knex/SQLite
Frontend: feature folders em web/src/features/<entidade>/ + shared/ + app/
```

- **Multi-tenancy (row-level):** todas as entidades pertencem a uma farmácia
  (`pharmacy_id` nas tabelas). O `pharmacyId` vem **sempre do JWT** da sessão,
  nunca do corpo da requisição. Um registro de outra farmácia responde `404`
  (não `403`), para não vazar a existência do dado.
- **Autenticação:** access token JWT de 15 minutos em cookie `httpOnly`
  (`auth_token`, path `/`) + refresh token opaco de 7 dias em cookie
  `httpOnly` (`refresh_token`, path `/api/auth`), guardado com hash SHA-256 no
  banco, com rotação a cada uso e revogação de todas as sessões se um token
  já revogado for reutilizado.
- **Rotas públicas:** apenas `POST /api/auth/login`, `POST /api/auth/refresh`,
  `POST /api/auth/logout` e `GET /health`. Todas as demais exigem sessão.

## Getting started — backend

Pré-requisito: **Node.js 22**.

```bash
npm ci
cp .env.example .env   # preencha os valores (veja a tabela abaixo)
npm run migrate:latest # cria as tabelas no SQLite
npm run seed:run       # cria a farmácia e o usuário admin (ADMIN_EMAIL/ADMIN_PASSWORD)
npm run dev            # sobe a API com watch em http://localhost:3000
```

### Variáveis de ambiente

| Variável              | Obrigatória | Descrição                                                                 |
| --------------------- | ----------- | ------------------------------------------------------------------------- |
| `PORT`                | não         | Porta do servidor (padrão `3000`).                                        |
| `NODE_ENV`            | não         | `development` ou `production` (em produção os cookies ganham `Secure`).   |
| `KNEX_ENV`            | não         | Ambiente do Knex: `development`, `test` ou `production`.                  |
| `ADMIN_EMAIL`         | seed        | E-mail do usuário admin criado pelo seed.                                 |
| `ADMIN_PASSWORD`      | seed        | Senha do usuário admin criado pelo seed.                                  |
| `ADMIN_PHARMACY_NAME` | não         | Nome da farmácia criada pelo seed (padrão `My Pharmacy`).                 |
| `JWT_SECRET`          | sim         | Segredo de assinatura do JWT, **mínimo de 32 caracteres**.                |
| `FRONTEND_ORIGIN`     | não         | Origem liberada no CORS (padrão `http://localhost:5173`).                 |
| `LOG_LEVEL`           | não         | Nível do Pino (`info`, `warn`, `error`, `silent`...; padrão `info`).      |
| `DATABASE_PATH`       | não         | Caminho do arquivo SQLite em produção (sem ele usa o caminho padrão).     |

### Scripts (raiz)

| Script                  | O que faz                                                        |
| ----------------------- | ---------------------------------------------------------------- |
| `npm run dev`           | API em modo desenvolvimento (`tsx watch src/index.ts`).          |
| `npm run build`         | Compila o backend (`tsc`) e gera o build do frontend em `web/`. |
| `npm start`             | Roda o backend compilado (`node dist/index.js`), servindo também o `web/dist`. |
| `npm test`              | Suíte de testes (`node:test` via `tsx`).                         |
| `npm run test:coverage` | Testes com cobertura nativa do Node.                             |
| `npm run check-types`   | Verificação de tipos (`tsc --noEmit`).                           |
| `npm run lint`          | ESLint na raiz.                                                  |
| `npm run format`        | Prettier em `src/**/*.ts`.                                       |
| `npm run format:check`  | Confere a formatação de `src/**/*.ts`.                           |
| `npm run migrate:latest`| Aplica as migrations.                                            |
| `npm run migrate:rollback` | Reverte o último lote de migrations.                          |
| `npm run migrate:make`  | Cria uma nova migration.                                         |
| `npm run seed:run`      | Roda o seed (farmácia + admin).                                  |

## Referência da API (backend)

Base local: `http://localhost:3000`. Todas as rotas de entidades ficam sob
`/api` e exigem o cookie de sessão (faça login antes; em ferramentas como
Insomnia/Postman/curl, guarde e reenvie os cookies — ex.: `curl -c cookies.txt`
no login e `curl -b cookies.txt` nas demais).

Convenções:

- `dayOfWeek` / `day` / `startDay` / `finalDay`: inteiro de `0` (domingo) a
  `6` (sábado).
- `hour`: inteiro de `7` a `23` (horário de funcionamento considerado).
- Respostas de sucesso são o próprio objeto/array JSON (sem envelope).
- `DELETE` com sucesso responde `200` com **corpo vazio**.
- Listas vazias: funcionários, escala semanal e escala de serviço respondem
  `200 []`; **tarefas e fluxo de clientes respondem `404`** quando não há
  nenhum registro (comportamento atual, documentado como está).

### Formato de erro

Toda resposta de erro da API tem este formato:

```json
{ "status": "Error", "type": "ValidationError", "message": "Employee name is required" }
```

Erros comuns a **todas** as rotas (além dos específicos de cada uma, listados
abaixo):

| Status | Quando acontece | Exemplo | Como resolver |
| ------ | --------------- | ------- | ------------- |
| `400` | JSON malformado no corpo | `{ "status": "error", "type": "InvalidJsonError", "message": "Malformed JSON payload" }` | Corrija a sintaxe do JSON e envie `Content-Type: application/json`. |
| `401` | Sem cookie `auth_token`, ou token expirado/inválido (rotas protegidas) | `{ "status": "Error", "type": "Unauthorized", "message": "Unauthorized Request" }` | Faça login (`POST /api/auth/login`) ou renove a sessão (`POST /api/auth/refresh`) e reenvie os cookies. |
| `404` | Rota inexistente | `{ "status": "Error", "type": "NotFoundError", "message": "Route GET /api/xyz not found" }` | Confira método e caminho na referência abaixo. |
| `500` | Erro inesperado no servidor (ex.: violação de chave única no banco) | `{ "status": "error", "type": "InternalServerError", "message": "Internal Server Error" }` | Veja o log do servidor pelo `X-Request-Id` da resposta; corrija a causa (ex.: id duplicado) e tente de novo. |

Toda resposta também traz o header `X-Request-Id`, que aparece nos logs
estruturados do servidor para rastrear a requisição.

### Health

#### `GET /health` — pública

Sucesso `200`:

```json
{ "status": "ok" }
```

Erros: nenhum específico (só os comuns `404`/`500` se o servidor estiver fora).

### Autenticação

#### `POST /api/auth/login` — pública (com rate limit)

Requisição:

```json
{ "email": "admin@farmacia.com", "password": "sua-senha" }
```

Sucesso `200` (e cookies `auth_token` + `refresh_token` no header `Set-Cookie`):

```json
{ "id": 1, "name": "ADMIN", "email": "admin@farmacia.com", "pharmacyId": 1 }
```

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `email` ou `password` ausente | `{ "status": "Error", "type": "ValidationError", "message": "Credentials is required" }` | Envie os dois campos. |
| `400` | Campo não é string | `{ "status": "Error", "type": "ValidationError", "message": "Credentials type wrong. Must bto be string" }` | Envie `email` e `password` como strings. |
| `400` | Campo vazio/só espaços | `{ "status": "Error", "type": "ValidationError", "message": "Credentials must to be non-empty" }` | Preencha os dois campos. |
| `401` | E-mail inexistente ou senha errada (resposta genérica) | `{ "status": "Error", "type": "Unauthorized", "message": "Invalid credentials" }` | Confira e-mail/senha; se o admin ainda não existe, rode `npm run seed:run`. |
| `429` | 5 falhas de login em 15 min para o mesmo IP+e-mail | `{ "status": "Error", "type": "TooManyRequests", "message": "Too many login attempts, try again later" }` | Aguarde a janela de 15 minutos; login com sucesso limpa o contador. |

#### `POST /api/auth/refresh` — pública (usa o cookie `refresh_token`)

Sem corpo. Sucesso `200` (novos cookies `auth_token` + `refresh_token`; o
refresh anterior é revogado — rotação):

```json
{ "ok": true }
```

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `401` | Sem cookie, token desconhecido, expirado (7 dias) ou já revogado | `{ "status": "Error", "type": "Unauthorized", "message": "Unauthorized Request" }` | Faça login novamente. Reutilizar um refresh já revogado revoga **todas** as sessões do usuário. |

#### `POST /api/auth/logout` — pública

Sem corpo. Revoga o refresh token atual (se houver) e limpa os cookies.
Sucesso `200` sempre, mesmo sem sessão:

```json
{ "ok": true }
```

Erros: nenhum específico.

#### `GET /api/auth/me` — autenticada

Sucesso `200`:

```json
{ "id": 1, "pharmacyId": 1 }
```

Erros: `401` comum (sem sessão válida) — faça login/refresh.

### Funcionários — `/api/employees` (autenticadas)

Objeto funcionário (respostas):

```json
{
  "id": "1",
  "name": "Maria Silva",
  "role": "atendente",
  "weeklySchedule": [{ "day": 1, "entry": 7, "exit": 17 }],
  "isWorking": false
}
```

> O funcionário nasce com `weeklySchedule: []`; a escala semanal é uma
> entidade separada (`/api/weekly-schedule`) que preenche esse campo.

#### `POST /api/employees`

Requisição (`id` é **string** de número inteiro, escolhido pelo cliente):

```json
{ "id": "1", "name": "Maria Silva", "role": "atendente" }
```

Sucesso `201`: o objeto funcionário criado (com `weeklySchedule: []` e
`isWorking: false`).

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `name` vazio | `{ "status": "Error", "type": "ValidationError", "message": "Employee name is required" }` | Informe um nome não vazio. |
| `400` | `role` vazio | `{ "status": "Error", "type": "ValidationError", "message": "Employee role is required" }` | Informe o cargo (ex.: `atendente`). |
| `400` | `id` não é string de inteiro | `{ "status": "Error", "type": "ValidationError", "message": "Employee ID must be an integer" }` | Envie `id` como string numérica, ex.: `"1"`. |
| `500` | `id` já existe na farmácia, ou campo ausente/não-string | `{ "status": "error", "type": "InternalServerError", "message": "Internal Server Error" }` | Use um `id` ainda não cadastrado e envie os três campos como strings. |

#### `GET /api/employees`

Sucesso `200`: array de funcionários (`[]` se não houver nenhum).

```json
[{ "id": "1", "name": "Maria Silva", "role": "atendente", "weeklySchedule": [], "isWorking": false }]
```

Erros: só os comuns (`401`, `500`).

#### `GET /api/employees/:id`

Sucesso `200`: o objeto funcionário.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `id` não inteiro | `{ "status": "Error", "type": "ValidationError", "message": "Employee ID must be an integer" }` | Use o id numérico do funcionário. |
| `404` | Não existe (ou é de outra farmácia) | `{ "status": "Error", "type": "NotFound", "message": "Employee not found" }` | Confira o id com `GET /api/employees`. |

#### `PATCH /api/employees/:id`

Requisição (ao menos um campo; só `name` e `role` são aceitos):

```json
{ "name": "Maria Souza", "role": "farmacêutica" }
```

Sucesso `200`: o objeto funcionário atualizado.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `id` não é inteiro positivo | `{ "status": "Error", "type": "ValidationError", "message": "Employee's ID must be a positive integer" }` | Use id numérico positivo na URL. |
| `400` | Corpo vazio | `{ "status": "Error", "type": "ValidationError", "message": "No fields to update" }` | Envie `name` e/ou `role`. |
| `400` | Campo não permitido | `{ "status": "Error", "type": "ValidationError", "message": "Invalid field weeklySchedule" }` | Remova campos fora de `name`/`role`. |
| `400` | Campo não-string ou vazio | `{ "status": "Error", "type": "ValidationError", "message": "name must be a string" }` / `"Employee name is required"` | Envie strings não vazias. |
| `404` | Funcionário não existe | `{ "status": "Error", "type": "NotFound", "message": "Employee not found" }` | Confira o id. |

#### `DELETE /api/employees/:id`

Sucesso `200` com corpo vazio.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `id` não inteiro | `{ "status": "Error", "type": "ValidationError", "message": "Employee ID must be an integer" }` | Use o id numérico. |
| `404` | Funcionário não existe | `{ "status": "Error", "type": "NotFound", "message": "Employee not found" }` | Confira o id. |

### Tarefas — `/api/tasks` (autenticadas)

Objeto tarefa (respostas). Atenção aos tipos: na **criação**, `urgency` e
`expectedDuration` são **strings**; na resposta, `urgency` volta como número
e `expectedDuration` continua string (horas):

```json
{
  "id": 1,
  "name": "Conferir validade dos medicamentos",
  "expectedDuration": "2",
  "requiredRole": "atendente",
  "category": "execução",
  "urgency": 4,
  "isFinished": false,
  "onGoing": false
}
```

`category` aceita apenas: `execução`, `financeiro`, `treinamento`, `técnica`.
`requiredRole` precisa ser igual ao `role` de algum funcionário para a tarefa
ser alocada na geração da escala.

#### `POST /api/tasks`

Requisição (todos os campos obrigatórios, todos string):

```json
{
  "name": "Conferir validade dos medicamentos",
  "category": "execução",
  "urgency": "4",
  "requiredRole": "atendente",
  "expectedDuration": "2"
}
```

Sucesso `201`: o objeto tarefa criado.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | Campo ausente/vazio | `{ "status": "Error", "type": "ValidationError", "message": "name must be non-empty" }` | Envie os cinco campos preenchidos. |
| `400` | Campo não-string | `{ "status": "Error", "type": "ValidationError", "message": "urgency must be a string" }` | Envie `urgency`/`expectedDuration` como string (`"4"`, `"2"`). |
| `400` | Campo extra | `{ "status": "Error", "type": "ValidationError", "message": "Invalid field foo" }` | Remova campos fora dos cinco aceitos. |
| `400` | `urgency` fora de 1–5 ou não inteira | `{ "status": "Error", "type": "ValidationError", "message": "urgency must be between 1 and 5" }` | Use `"1"` a `"5"`. |
| `400` | `expectedDuration` não é inteiro positivo | `{ "status": "Error", "type": "ValidationError", "message": "expectedDuration must be a positive integer" }` | Informe as horas como inteiro positivo em string. |
| `400` | `category` inválida | `{ "status": "Error", "type": "ValidationError", "message": "category must be one of: execução, financeiro, treinamento, técnica" }` | Use uma das quatro categorias, com acento. |

#### `GET /api/tasks`

Sucesso `200`: array de tarefas.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `404` | Nenhuma tarefa cadastrada | `{ "status": "Error", "type": "NotFound", "message": "No data founded" }` | Cadastre uma tarefa com `POST /api/tasks` (lista vazia responde 404, não `[]`). |

#### `GET /api/tasks/:id`

Sucesso `200`: o objeto tarefa.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `id` não inteiro | `{ "status": "Error", "type": "ValidationError", "message": "Invalid Params abc" }` | Use o id numérico. |
| `404` | Tarefa não existe | `{ "status": "Error", "type": "NotFound", "message": "Task not found" }` | Confira o id com `GET /api/tasks`. |

#### `PATCH /api/tasks/:id`

Requisição (ao menos um campo; aceitos: `name`, `category`, `urgency`,
`requiredRole`, `expectedDuration` como string e `isFinished` boolean):

```json
{ "urgency": "5", "isFinished": true }
```

Sucesso `200`: o objeto tarefa atualizado.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `id` não inteiro | `{ "status": "Error", "type": "ValidationError", "message": "Invalid Params abc" }` | Use o id numérico. |
| `400` | Corpo vazio | `{ "status": "Error", "type": "ValidationError", "message": "No fields to update" }` | Envie ao menos um campo. |
| `400` | Campo não permitido | `{ "status": "Error", "type": "ValidationError", "message": "Invalid field foo" }` | Use só os campos aceitos. |
| `400` | Campo string inválido/vazio | `{ "status": "Error", "type": "ValidationError", "message": "Task name is required" }` | Envie strings não vazias. |
| `400` | `expectedDuration` ≤ 0 ou não numérica | `{ "status": "Error", "type": "ValidationError", "message": "Expected Duration must be a positive integer" }` | Informe horas positivas. |
| `400` | `isFinished` não boolean | `{ "status": "Error", "type": "BAD_REQUEST", "message": "isFinished must be a boolean" }` | Envie `true`/`false` sem aspas. |
| `404` | Tarefa não existe | `{ "status": "Error", "type": "NotFound", "message": "Task not found" }` | Confira o id. |

#### `DELETE /api/tasks/:id`

Sucesso `200` com corpo vazio.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `id` não inteiro | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'abc' in URL" }` | Use o id numérico. |
| `404` | Tarefa não existe | `{ "status": "Error", "type": "NotFound", "message": "Task not found" }` | Confira o id. |

### Fluxo de clientes — `/api/customer-traffic` (autenticadas)

Objeto fluxo (respostas):

```json
{ "id": 1, "dayOfWeek": 1, "hour": 9, "customerVolume": 25 }
```

#### `POST /api/customer-traffic`

Requisição: **array** não vazio de registros (`dayOfWeek` 0–6, `hour` 7–23,
`customerVolume` número ≥ 0):

```json
[
  { "dayOfWeek": 1, "hour": 9, "customerVolume": 25 },
  { "dayOfWeek": 1, "hour": 10, "customerVolume": 40 }
]
```

Sucesso `201`: array com os registros criados (com `id`).

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | Corpo não é array ou está vazio | `{ "status": "Error", "type": "ValidationError", "message": "data payload must be a non-empty array" }` | Envie um array com ao menos um registro. |
| `400` | Registro inválido (dia/hora/volume fora da faixa ou tipo errado) | `{ "status": "Error", "type": "ValidationError", "message": "Invalid payload. verify the body's params" }` | Confira: `dayOfWeek` inteiro 0–6, `hour` inteiro 7–23, `customerVolume` número ≥ 0. |

#### `GET /api/customer-traffic`

Sucesso `200`: array de registros.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `404` | Nenhum registro cadastrado | `{ "status": "Error", "type": "NotFound", "message": "Customer Traffic data is empty" }` | Cadastre com `POST /api/customer-traffic`. |

#### `GET /api/customer-traffic/hour/:hour`

Sucesso `200`: array de registros daquela hora (todos os dias).

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `hour` fora de 7–23 ou não inteiro | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'hour' in URL" }` | Use hora inteira entre 7 e 23. |
| `404` | Nenhum registro nessa hora | `{ "status": "Error", "type": "NotFound", "message": "Customer Traffic data was not fount" }` | Cadastre fluxo para essa hora. |

#### `GET /api/customer-traffic/days/:startDay/:finalDay`

Sucesso `200`: array de registros dos dias no intervalo.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | Dia fora de 0–6 ou não inteiro | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'startDay' in URL" }` | Use dias inteiros de 0 (domingo) a 6 (sábado). |
| `400` | `startDay` > `finalDay` | `{ "status": "Error", "type": "ValidationError", "message": "start day must be minor than final day" }` | Inverta/ajuste o intervalo. |
| `404` | Nenhum registro no intervalo | `{ "status": "Error", "type": "NotFound", "message": "No data founded" }` | Cadastre fluxo nesses dias. |

#### `GET /api/customer-traffic/:id`

Sucesso `200`: o objeto fluxo.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `id` inválido | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'id' in URL" }` | Use id inteiro positivo. |
| `404` | Registro não existe | `{ "status": "Error", "type": "NotFound", "message": "Customer Traffic data was not fount" }` | Confira o id. |

#### `PATCH /api/customer-traffic/:id`

Requisição (único campo aceito: `customerVolume`, inteiro ≥ 0):

```json
{ "customerVolume": 30 }
```

Sucesso `200`: o objeto fluxo atualizado.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `id` inválido | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'id' in URL" }` | Use id inteiro positivo. |
| `400` | Corpo vazio | `{ "status": "Error", "type": "ValidationError", "message": "No fields to update" }` | Envie `customerVolume`. |
| `400` | Campo não permitido | `{ "status": "Error", "type": "ValidationError", "message": "Invalid field hour" }` | Só `customerVolume` pode ser atualizado. |
| `400` | `customerVolume` não é inteiro ≥ 0 | `{ "status": "Error", "type": "ValidationError", "message": "Customer Volume must be a positive integer" }` | Envie inteiro maior ou igual a zero, sem aspas. |
| `404` | Registro não existe | `{ "status": "Error", "type": "NotFound", "message": "Customer traffic not found" }` | Confira o id. |

#### `DELETE /api/customer-traffic/:id`

Sucesso `200` com corpo vazio.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `id` inválido | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'id' in URL" }` | Use id inteiro positivo. |
| `404` | Registro não existe | `{ "status": "Error", "type": "NotFound", "message": "Customer Traffic not found" }` | Confira o id. |

### Escala semanal — `/api/weekly-schedule` (autenticadas)

Objeto escala semanal (respostas). `month` 1–12, `startDay` 1–31 (primeiro dia
da semana), `endDay` calculado (`startDay + 6`); `daysOfWeek[].dayOfWeek` 0–6;
`timeSlot[].hour` 7–23; `employeeId` é array de ids (string) dos funcionários
presentes naquela hora:

```json
{
  "id": 1,
  "month": 12,
  "startDay": 28,
  "endDay": 34,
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

Requisição: **array** não vazio de escalas (mesmo formato acima, sem `id` da
escala e sem `endDay`). Se já existir escala da mesma farmácia com período de
7 dias sobreposto no mesmo mês, ela é **atualizada** (upsert) em vez de
duplicada; a escala dos funcionários citados é sincronizada.

```json
[
  {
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

Sucesso `201`: array com as escalas criadas/atualizadas.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | Corpo não é array não vazio | `{ "status": "Error", "type": "ValidationError", "message": "Body must be a non-empty array of weekly schedules" }` | Envie um array com ao menos uma escala. |
| `400` | Campo fora da faixa/tipo (mensagem indica o caminho) | `{ "status": "Error", "type": "ValidationError", "message": "body[0].month must be an integer from 1 to 12" }` | Corrija o campo indicado: `month` 1–12, `startDay` 1–31, `dayOfWeek` 0–6, `hour` 7–23, `id`s inteiros positivos, `employeeId` array de strings não vazias. |
| `400` | Duas escalas do mesmo envio com períodos sobrepostos | `{ "status": "Error", "type": "ValidationError", "message": "Submitted schedules cannot have overlapping 7-day ranges" }` | Envie uma escala por período de 7 dias. |
| `400` | Algum `employeeId` não existe na farmácia | `{ "status": "Error", "type": "ValidationError", "message": "some employee id has wrong syntax or don´t exists" }` | Cadastre o funcionário antes ou corrija o id. |

#### `GET /api/weekly-schedule`

Sucesso `200`: array de escalas (`[]` se não houver nenhuma).

Erros: só os comuns (`401`, `500`).

#### `GET /api/weekly-schedule/:id`

Sucesso `200`: o objeto escala semanal.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `id` não é inteiro positivo | `{ "status": "Error", "type": "ValidationError", "message": "Weekly schedule id must be a positive integer" }` | Use o id numérico. |
| `404` | Escala não existe | `{ "status": "Error", "type": "NotFound", "message": "Weekly schedule not found" }` | Confira o id com `GET /api/weekly-schedule`. |

#### `DELETE /api/weekly-schedule/:id`

Sucesso `200` com corpo vazio.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `id` inválido | `{ "status": "Error", "type": "ValidationError", "message": "Weekly schedule id must be a positive integer" }` | Use o id numérico. |
| `404` | Escala não existe | `{ "status": "Error", "type": "NotFound", "message": "Id not found" }` | Confira o id. |

### Escala de serviço — `/api/service-schedule` (autenticadas)

Resultado da geração: um registro por dia, com as alocações hora a hora.
`service[].task` é o objeto tarefa completo:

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
        "requiredRole": "atendente",
        "category": "execução",
        "urgency": 4,
        "isFinished": false,
        "onGoing": false
      }
    }
  ]
}
```

Regras da geração: tarefas pendentes são alocadas ao funcionário compatível
com o cargo, da maior urgência para a menor; ao menos 3 funcionários ficam
livres para o balcão; em hora de pico (fluxo > 30 clientes) ninguém é alocado
em tarefa; horários de pausa (13h, 15h, 16h) não recebem alocação.

#### `POST /api/service-schedule`

Requisição (`startDay`/`finalDay` inteiros de 0 a 6, `startDay <= finalDay`).
Gera (ou regenera, substituindo) a escala dos dias no intervalo:

```json
{ "startDay": 1, "finalDay": 5 }
```

Sucesso `201`: array com um registro por dia gerado (dias sem alocação voltam
com `service: []`).

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | Corpo não é objeto | `{ "status": "Error", "type": "ValidationError", "message": "Request body must be an object" }` | Envie `{ "startDay": 1, "finalDay": 5 }`. |
| `400` | Dia fora de 0–6 ou não inteiro | `{ "status": "Error", "type": "ValidationError", "message": "startDay must be an integer from 0 to 6" }` | Use inteiros de 0 (domingo) a 6 (sábado), sem aspas. |
| `400` | `startDay` > `finalDay` | `{ "status": "Error", "type": "ValidationError", "message": "startDay must be less than or equal to finalDay" }` | Ajuste o intervalo. |

#### `GET /api/service-schedule`

Sucesso `200`: array com todos os dias gerados (`[]` se nada foi gerado).

Erros: só os comuns (`401`, `500`).

#### `GET /api/service-schedule/day/:day`

Sucesso `200`: o registro daquele dia da semana (0–6).

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `day` fora de 0–6 ou não inteiro | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'day' in URL" }` | Use dia de 0 a 6. |
| `404` | Dia ainda não gerado | `{ "status": "Error", "type": "NotFound", "message": "Service schedule not found" }` | Gere com `POST /api/service-schedule`. |

#### `GET /api/service-schedule/:id`

Sucesso `200`: o registro pelo id.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `id` inválido | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'id' in URL" }` | Use id inteiro positivo. |
| `404` | Registro não existe | `{ "status": "Error", "type": "NotFound", "message": "Service schedule not found" }` | Confira o id com `GET /api/service-schedule`. |

#### `DELETE /api/service-schedule/:id`

Sucesso `200` com corpo vazio.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `id` inválido | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'id' in URL" }` | Use id inteiro positivo. |
| `404` | Registro não existe | `{ "status": "Error", "type": "ValidationError", "message": "Id not found" }` | Confira o id. |

#### `DELETE /api/service-schedule/day/:day`

Sucesso `200` com corpo vazio. Apaga o registro daquele dia da semana.

| Status | Quando | Exemplo | Como resolver |
| ------ | ------ | ------- | ------------- |
| `400` | `day` fora de 0–6 ou não inteiro | `{ "status": "Error", "type": "ValidationError", "message": "Invalid param 'day' in URL" }` | Use dia de 0 a 6. |
| `404` | Não há registro nesse dia | `{ "status": "Error", "type": "ValidationError", "message": "there is not data in this date" }` | Nada a apagar; gere a escala antes se precisar. |

### Decisões de projeto (backend)

Decisões tomadas ao longo do desenvolvimento, com o porquê e o custo de cada
uma — sem maquiagem:

- **Knex (query builder) em vez de ORM ou SQL puro.** O objetivo do projeto é
  aprender: o Knex deixa o SQL visível (dá para ler a query gerada) sem o
  trabalho repetitivo de montar string na mão, e traz migrations versionadas.
  Custo: menos "mágica" que um ORM — mapeamento linha → domínio é manual nos
  repositories. O caminho para PostgreSQL fica curto (trocar o client e
  revisar migrations), e uma eventual troca por Drizzle pode ser reavaliada
  depois, com o sistema funcionando.
- **SQLite via better-sqlite3.** Zero setup: um arquivo só, sem servidor de
  banco para instalar — ideal para desenvolver e testar (nos testes, banco em
  memória). Custo: no Render gratuito o disco é efêmero, então os dados somem
  a cada deploy/reinício até a migração para PostgreSQL. Para o estágio atual
  (demo/portfólio) é aceitável; para uso real de uma farmácia, não.
- **Express 5.** Framework HTTP mais conhecido do ecossistema Node, com
  roteamento e middlewares simples de entender. Custo: validação, CORS e
  tratamento de erro são responsabilidade nossa (não vêm prontos).
- **TypeScript strict.** Erros de tipo aparecem na compilação, não em
  produção — importante num projeto de aprendizado. Custo: mais cerimônia em
  tipos de DTO/row e conversões explícitas.
- **Arquitetura em camadas + interfaces de repository com injeção de
  dependência.** Controller só traduz HTTP, service guarda a regra de negócio,
  repository isola o banco atrás de uma interface. Isso permite testar service
  com repository falso e trocar a implementação do banco sem tocar na regra.
  Custo: mais arquivos e indireção para um CRUD simples.
- **JWT em cookie `httpOnly` + refresh token com rotação.** Token fora do
  alcance do JavaScript da página (nunca `localStorage`), access curto (15
  min) e refresh opaco de 7 dias guardado com hash no banco, revogável e com
  detecção de reuso. Custo: fluxo de refresh no frontend e cuidado com
  `path`/`SameSite`/`Secure` dos cookies.
- **Multi-tenancy row-level (`pharmacy_id` em todas as tabelas).** Um banco
  só, isolamento por coluna, com o `pharmacyId` vindo sempre do JWT — nunca
  do cliente. Registro de outra farmácia responde `404`, não `403`, para não
  confirmar que o dado existe. Custo: toda query precisa filtrar por
  `pharmacy_id`; esquecer um filtro vaza dado entre farmácias (por isso há
  testes de isolamento dedicados).
- **Pino para logs estruturados.** Uma linha JSON por requisição com
  `requestId`, método, rota, status e duração; erro inesperado loga stack com
  o mesmo `requestId` devolvido no header `X-Request-Id`. Campos sensíveis
  (senha, token, cookie, Authorization) são redigidos e o corpo da requisição
  nunca é logado. Custo: log JSON é ótimo para máquina e ruim de ler no olho
  sem ferramenta.
- **`node:test` nativo + cobertura nativa do Node.** Sem framework de teste
  externo: menos dependência para manter e atualizar. Custo: menos recursos
  prontos (mocks, snapshots) que Jest/Vitest — os helpers são escritos à mão.
- **Zod primeiro no frontend, backend depois.** Os formulários novos já nascem
  validados no cliente (erro por campo, sem chamar a API); a validação do
  backend continua manual por enquanto e será migrada para Zod reutilizando
  os schemas, sem refazer a validação de ponta a ponta duas vezes. Custo
  temporário: regras duplicadas entre front e back até a migração.
- **CORS manual (sem pacote `cors`).** Poucas linhas, origem única configurável
  (`FRONTEND_ORIGIN`) e `credentials` explícito — o suficiente para um
  frontend conhecido, e dá para ler exatamente o que acontece no preflight.
  Custo: casos exóticos de CORS viram problema nosso.
- **Um único serviço no Render servindo API + SPA.** O Express serve o
  `web/dist` na mesma origem da API: uma URL só, sem CORS entre front e back
  em produção e cookies funcionando sem configuração extra. Custo: front e
  back sobem e caem juntos, e o plano gratuito dorme após inatividade.

## Frontend (`web/`)

### Getting started — modo de desenvolvimento

Pré-requisitos: Node.js 22 e o **backend rodando** na porta 3000 (veja
"Getting started — backend" acima). O Vite faz proxy de `/api` para
`http://localhost:3000` (configurado em `web/vite.config.ts`), então o
frontend chama a API na mesma origem e os cookies de sessão funcionam sem
CORS.

```bash
cd web
npm ci
npm run dev   # http://localhost:5173
```

Outros scripts do frontend: `npm run build` (typecheck + build de produção),
`npm run lint` (ESLint) e `npm run preview` (pré-visualiza o build).

### Estrutura do projeto (frontend)

```
web/
├── index.html
├── vite.config.ts          # React + Tailwind + proxy /api -> localhost:3000
├── package.json
└── src/
    ├── main.tsx            # ponto de entrada
    ├── index.css           # Tailwind v4 + design tokens (@theme)
    ├── app/
    │   ├── App.tsx         # sessão (loading/logado/deslogado) e tela inicial
    │   └── MainShell.tsx   # carrossel de entidades + card principal
    ├── shared/
    │   ├── api.ts          # fetch com credentials + refresh automático no 401
    │   └── Modal.tsx       # modal reutilizável (backdrop com blur)
    ├── assets/
    └── features/           # uma pasta por entidade; feature não importa feature
        ├── auth/           # LoginPage
        ├── employees/      # EmployeesPage + employeeSchema (Zod)
        ├── tasks/          # TasksPage + taskSchema (Zod)
        ├── customer-traffic/ # CustomerTrafficPage + customerTrafficSchema
        ├── weekly-schedule/  # página + components/ + hooks/ + utils/ + types
        └── service-schedule/ # página + components/ + hooks/ + types
```

## Estrutura do projeto (backend)

```
src/
├── index.ts                # sobe o servidor (PORT)
├── app.ts                  # Express: middlewares, rotas, /health, SPA estática
├── config/env.ts           # carrega o .env da raiz
├── router/                 # uma rota por entidade + Auth.routes
├── controllers/            # traduz HTTP <-> service
├── services/               # regras de negócio e validação
├── entities/               # objetos de domínio
├── repositories/           # interfaces (contratos) dos repositories
├── databases/better-sqlite/
│   ├── connection.ts       # conexão Knex por ambiente
│   ├── knexConfig.ts       # test / development / production
│   ├── migrations/         # schema versionado
│   └── repositories/       # implementação Knex das interfaces
├── middlewares/            # requireAuth, loginRateLimit, cors, request-logger, errorHandler
├── utils/                  # ApiError, cookies, jwt, refreshToken, password, logger
├── scripts/seedAdmin.ts    # seed: farmácia + usuário admin
└── test/                   # unitários (controllers/services/entities) + integration/
```

## Testes e CI

```bash
npm test               # suíte completa (node:test)
npm run test:coverage  # com relatório de cobertura
```

Os testes de integração sobem a API com banco SQLite em memória
(`KNEX_ENV=test`), incluindo isolamento entre farmácias, fluxo de
login/refresh/logout e o logger de requisições.

O CI (GitHub Actions, workflow `CI`, job `verify`) roda em todo PR e push na
`main`: lint, check-types, format:check, testes com cobertura,
`npm audit --audit-level=high` e, no frontend, install + lint + build. A
branch `main` é protegida: só entra código via PR com o `verify` verde, e o
deploy no Render só acontece depois do CI passar.

## Deploy

Um único serviço web no Render (plano gratuito) servindo API e frontend:

- **Build:** compila backend e frontend (`npm run build` na raiz, com
  devDependencies instaladas — `tsc`/Vite/`tsx` são necessários no build e nas
  migrations).
- **Start:** `npm run migrate:latest && npm run seed:run && npm start`.
- **Health check:** `GET /health`.
- Variáveis de ambiente conforme a tabela acima (`NODE_ENV=production`,
  `JWT_SECRET` próprio, `ADMIN_*`, `FRONTEND_ORIGIN` com a URL pública).
- Limitações do plano gratuito: a instância dorme após inatividade (primeira
  requisição ~50s) e o SQLite é efêmero — dados resetam a cada deploy até a
  migração para PostgreSQL.

Aplicação publicada: **https://gerador-de-escala-para-farmacias.onrender.com**
