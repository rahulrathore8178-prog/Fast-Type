# server

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run start
```

For development with automatic restarts:

```bash
bun run dev
```

These scripts load `Server/.env`. Add the Supabase project URL and server-only
secret key to that file:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SECRET_KEY=your-server-only-secret-key
```

The secret key must stay on the server and must never be added to the frontend.
The client is available in GraphQL resolvers through the Yoga context as `context.supabase`.

This project was created using `bun init` in bun v1.4.0. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.
