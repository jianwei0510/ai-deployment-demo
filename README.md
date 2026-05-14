# TodoDesk

A focused todo list app built with Next.js, PostgreSQL, Prisma, and Tailwind CSS.

## Local Development

Install dependencies:

```bash
npm install
```

Set the database URL in `.env`:

```bash
DATABASE_URL="postgresql://todo:todo@localhost:5432/todo_app?schema=public"
```

If Docker is available, start PostgreSQL:

```bash
docker compose up -d postgres
```

Apply the database schema:

```bash
npm run db:migrate
```

Start the app:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Useful Commands

```bash
npm run lint
npm run build
npm run db:generate
npm run db:migrate
npm run db:deploy
npm run db:studio
```

## Deployment Notes

The project includes a `Dockerfile` with Next.js standalone output enabled. For Dokploy, provide a production `DATABASE_URL`, run migrations with `npm run db:deploy`, and expose port `3000`.
