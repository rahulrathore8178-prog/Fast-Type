# TypeMaster — Full-Stack Typing Speed Game

> A reaction-time typing test built as a full-stack take-home assignment. Backend on Bun + GraphQL Yoga + Prisma + Supabase, frontend on React + Vite, fully containerized with Docker Compose.

## Table of Contents

- [About This Project](#about-this-project)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Getting Started (Without Docker)](#getting-started-without-docker)
- [Running with Docker Compose (Recommended)](#running-with-docker-compose-recommended)
- [GraphQL API](#graphql-api)
- [Game Mechanics](#game-mechanics)
- [Known Limitations and Notes](#known-limitations-and-notes)
- [Available Scripts](#available-scripts)
- [About This Submission](#about-this-submission)
- [Author](#author)

## About This Project

This is a full-stack typing speed game. Rather than a standard word-by-word typing test, it's built as a **reaction-time character test**: the game shows one random letter at a time, and the very next keystroke — right or wrong — is scored immediately as the answer. There's no text box to type into, and no space or enter key needed to submit an answer; every keypress is captured directly by the game.

The backend is built on **Bun, TypeScript, GraphQL Yoga, PostgreSQL, and Prisma**, with **Supabase** providing both database hosting and authentication. The frontend is a **React (Vite)** single-page app. The entire stack is containerized with **Docker Compose**, so both services can be built and started with a single command.

## Features

- Reaction-time typing test: a single random character (from the full uppercase + lowercase alphabet) is shown at a time, answered by direct keypress — no input field, no space/enter required
- Instant visual feedback: the character flashes green for a correct keystroke or red for an incorrect one before the next character appears
- No look-ahead: upcoming characters are never shown in advance, so each one is a genuine reaction-time test
- Live countdown timer per round, with pause/resume (on-screen button or the Esc key) and a surrender option
- A round auto-completes once every character in the sequence has been answered, stopping the timer at that instant
- Best-time tracking: a new best time is only recorded — and persisted to the backend — on a **perfect** round (zero mistakes) that beats the player's previous best
- Authenticated GraphQL API backed by Supabase (Postgres + Auth)
- Dark/light theme toggle
- Fully containerized with Docker Compose — one command builds and starts both services

## Tech Stack

### Frontend (`/frontend`)

| Tool | Purpose |
|---|---|
| React 19 + Vite | UI framework and build tooling |
| Tailwind CSS v4 | Styling |
| GSAP (`gsap`, `@gsap/react`) | Entrance and reveal animations |
| Recharts | Performance chart |
| React Router DOM | Client-side routing |
| Axios | GraphQL API requests |
| lucide-react | Icons |
| @supabase/supabase-js | Auth session handling on the client |

### Backend (`/server`)

| Tool | Purpose |
|---|---|
| Bun | JavaScript/TypeScript runtime, package manager, and task runner |
| TypeScript | Language |
| GraphQL Yoga | GraphQL server |
| Prisma (`@prisma/client`) | ORM / database access |
| PostgreSQL (via Supabase) | Database |
| Supabase (`@supabase/supabase-js`, `@supabase/server`) | Database hosting and authentication |

### Infrastructure

| Tool | Purpose |
|---|---|
| Docker and Docker Compose | Containerized local development and deployment |
| Nginx (`nginx:alpine`) | Serves the built frontend's static files inside its container |

## Project Structure

```
Typing-Game/
├── docker-compose.yml
├── server/                   # Backend — Bun + GraphQL Yoga + Prisma
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── .env                  # not committed — see Environment Variables
│   ├── index.ts               # app entry point — GraphQL Yoga server via Bun.serve
│   ├── package.json
│   ├── bun.lock
│   ├── prisma7.config.ts     # Prisma config
│   └── prisma/
│       └── schema.prisma
└── frontend/                  # Frontend — React + Vite
    ├── Dockerfile
    ├── .dockerignore
    ├── nginx.conf              # SPA fallback config for React Router, used inside the container
    ├── .env                    # not committed — see Environment Variables
    ├── package.json
    ├── package-lock.json
    ├── index.html
    └── src/
```

## Prerequisites

- [Bun](https://bun.com) v1.4+ — for local, non-Docker backend development
- Node.js v18+ and npm — for local, non-Docker frontend development
- [Docker Desktop](https://www.docker.com/products/docker-desktop) (includes Docker Compose) — for the containerized workflow
- A [Supabase](https://supabase.com) project (Postgres database + Auth) with its connection string and API keys

## Environment Variables

Neither `.env` file is committed to this repository — create both manually before running the project.

### `server/.env`

| Variable | Description |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SECRET_KEY` | Supabase service-role / secret key — server-only, never exposed to the client |
| `DATABASE_URL` | Postgres connection string used by Prisma to reach the Supabase database |

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SECRET_KEY=your-server-only-secret-key
DATABASE_URL=postgresql://user:password@host:port/database
```

> `SUPABASE_SECRET_KEY` must stay on the server. It must never be added to the frontend's `.env` or bundled into client-side code.

### `frontend/.env`

| Variable | Description |
|---|---|
| `VITE_API_URL` | URL of the GraphQL backend the frontend calls |
| `VITE_SUPABASE_URL` | Supabase project URL (safe for the client) |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon/public key (safe for the client) |

```env
VITE_API_URL=http://localhost:4000
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

> Vite only exposes variables prefixed with `VITE_` to client-side code, and reads them **at build time** — changing `frontend/.env` requires a rebuild (`npm run build`, or `docker compose up --build` for the containerized version) to take effect.

## Getting Started (Without Docker)

### 1. Backend

```bash
cd server
bun install
```

Create `server/.env` as shown above, then:

```bash
bun run start        # run the server once
# or, for development with auto-restart on file changes:
bun run dev
```

The GraphQL server starts at **http://localhost:4000/graphql**.

### 2. Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env` as shown above, then:

```bash
npm run dev
```

The app is available at **http://localhost:5173**.

## Running with Docker Compose (Recommended)

The entire stack — backend and frontend, each in its own container — starts with a single command from the project root.

```bash
# from the Typing-Game/ root, not inside server/ or frontend/
docker compose up --build
```

- `--build` forces both images to rebuild. It's only needed the first time, or after changing a Dockerfile, a dependency, or a build-time environment variable. For a routine restart with no changes, `docker compose up` alone is enough.
- Frontend: **http://localhost:5173**
- Backend / GraphQL endpoint: **http://localhost:4000/graphql**

Useful commands:

```bash
docker compose up -d --build     # run in the background
docker compose logs -f           # stream logs from both containers
docker compose logs -f server    # stream logs from just the backend
docker compose down              # stop and remove both containers
```

**How the containers are built:**

- `server/Dockerfile` uses the official `oven/bun:1` image, installs dependencies with `bun install --frozen-lockfile`, runs `bunx prisma generate` to generate the Prisma Client inside the image, and starts the server by running `index.ts` directly.
- `frontend/Dockerfile` is a two-stage build: a `node:20-alpine` stage installs dependencies and runs `npm run build` to produce a static production bundle, which is then copied into a lightweight `nginx:alpine` stage that serves it. `nginx.conf` adds a single-page-app fallback so refreshing a React Router route doesn't 404.
- `VITE_API_URL` is passed into the frontend build as `http://localhost:4000` — the host-published address, not Docker's internal `server` hostname — because the compiled JS bundle runs in the user's browser, outside Docker's internal network.
- CORS is enabled on the GraphQL Yoga server for `http://localhost:5173` so the browser accepts responses from the backend container.
- This project connects to a Supabase-hosted Postgres database rather than running a local `postgres` container in `docker-compose.yml` — see Known Limitations.

## GraphQL API

The GraphQL endpoint is served at `/graphql` (e.g. `http://localhost:4000/graphql`). Requests are authenticated with a Supabase access token sent as a bearer token; the frontend's Axios client attaches this automatically from `localStorage`.

### Query: `me`

Returns the currently authenticated user.

```graphql
query Me {
  me {
    id
    username
    bestTime
    createdAt
  }
}
```

### Mutation: `bestTime`

Updates a user's stored best time.

```graphql
mutation UpdateBestTime($userId: ID!, $bestTime: Int!) {
  bestTime(userId: $userId, bestTime: $bestTime) {
    id
    username
    bestTime
  }
}
```

| Argument | Type | Description |
|---|---|---|
| `userId` | `ID!` | The authenticated user's ID |
| `bestTime` | `Int!` | The new best time, in seconds |

The frontend only calls this mutation when a round finishes with zero mistakes and the resulting time beats the player's current best — see Game Mechanics below.

## Game Mechanics

Unlike a typical typing test that shows full words or sentences, this game tests raw reaction time to a single character:

1. At the start of a round, a fixed-length sequence of random characters is generated from a pool of all 26 uppercase and 26 lowercase letters.
2. Only the **current** character in that sequence is shown on screen — upcoming characters are never revealed in advance, so there's no way to prepare for what comes next.
3. The game listens for keydown events directly; there is no visible text input. The next alphabetic keypress is compared against the current target character and scored immediately as correct or incorrect.
4. That character briefly flashes green (correct) or red (incorrect) for a fraction of a second — during which further input is locked — before the game advances to the next character.
5. Because both uppercase and lowercase letters are valid targets, matching an uppercase target requires actually holding Shift, so the test implicitly measures shift-key accuracy as well as reaction time.
6. Enter, space, and any other non-alphabet key are ignored entirely — they don't count as an answer and don't advance the round.
7. The round ends automatically once every character in the sequence has been answered, and the countdown timer stops at that instant.
8. If the round was completed with no incorrect keystrokes, and the completion time beats the player's previously recorded best, the new best time is saved locally and persisted to the backend via the `bestTime` mutation.

## Known Limitations and Notes

Documented honestly, given the project's tight timeline:

- **Client-side scoring.** Round timing and correctness are calculated entirely in the frontend and sent to the backend only once, at the end of a round. This was sufficient for the assignment's scope, but a modified client could in principle report a fabricated result — a production version would need server-side validation of individual gameplay events.
- **No local Postgres container.** `docker-compose.yml` intentionally has no `postgres` service; the backend connects directly to a Supabase-hosted Postgres instance via `DATABASE_URL`. This is a deliberate choice to use Supabase for both hosting and Auth, not an oversight.
- **Some dashboard panels use placeholder data.** The Rank/XP, Streak, WPM, Accuracy, Level, Performance chart, and Global Rank panels currently display static sample values rather than being computed from real gameplay history. Only the round's right/wrong count and best-time persistence are backed by live data. Wiring these panels to real historical stats is a natural next step.
- **Prisma config filename.** This project's Prisma config file is named `prisma7.config.ts` rather than the more conventional `prisma.config.ts`.

## Available Scripts

### Backend (`server/package.json`)

| Command | Description |
|---|---|
| `bun install` | Install dependencies |
| `bun run start` | Start the server |
| `bun run dev` | Start the server with auto-restart on file changes |

### Frontend (`frontend/package.json`)

| Command | Description |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Build a production bundle to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

## About This Submission

This repository was built as a take-home assignment for an internship application, rated medium difficulty with an estimated 6–8 hour scope. The required backend stack — Bun, TypeScript, GraphQL Yoga, PostgreSQL, Prisma, and Docker Compose — was specified by the assignment; the frontend technology was left to the candidate's choice.

## Author

**Vivek**
GitHub: [@rahulrathore8178-prog](https://github.com/rahulrathore8178-prog)
