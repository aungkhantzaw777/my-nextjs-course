# First App

A Next.js App Router project using TypeScript, React, and Tailwind CSS, with dashboard and data-fetching examples.

## Getting started

Use Node.js 20.9 or newer and npm.

```bash
npm ci
```

Configure `.env.local` using the [authentication environment setup](./README.authentication.md#2-set-environment-variables), then start the development server:

```bash
npm run dev
```

Open [localhost:3000](http://localhost:3000). Edit `app/page.tsx` to update the home page.

## Authentication

See [Authentication setup with Auth.js and Drizzle](./README.authentication.md) for exact package versions, prerequisites, dependency installation, environment variables, Google OAuth, PostgreSQL schema and migrations, Auth.js configuration, sign-in/sign-out examples, protected pages, and troubleshooting.

The schema and Auth.js configuration are present. The authentication route handler and sign-in UI still need to be added as described in the guide.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Build the application for production. |
| `npm start` | Serve the production build. |
| `npm run lint` | Run ESLint. |
