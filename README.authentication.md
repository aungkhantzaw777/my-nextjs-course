# Authentication setup with Auth.js and Drizzle

[Back to project README](./README.md)

This Next.js App Router project configures Google authentication through Auth.js. `next-auth` is its Next.js integration package; `NextAuth()` creates the route handlers and server helpers. The Drizzle adapter connects Auth.js to PostgreSQL to store users, linked accounts, and sessions.


## Versions and prerequisites

These are the exact versions recorded in this project’s `package-lock.json`, not a list of latest releases.

| Package | Locked version |
| --- | --- |
| `next` | `16.3.2` |
| `react` | `19.2.8` |
| `react-dom` | `19.2.8` |
| `next-auth` | `5.0.0-beta.32` |
| `@auth/drizzle-adapter` | `1.11.3` |
| `drizzle-orm` | `0.45.2` |
| `postgres` | `3.4.9` |
| `drizzle-kit` | `0.31.10` |
| `@next/env` | `16.3.2` |
| `@t3-oss/env-nextjs` | `0.13.11` |
| `zod` | `4.6.1` |

Use Node.js 20.9 or newer, npm, a running PostgreSQL server, and a Google Cloud project with an OAuth web client. This guide uses Auth.js v5 beta APIs.

Follow the numbered steps from dependency installation through login verification. The existing repository already contains the schema, environment validator, adapter configuration, and an initial migration; the code below explains how to recreate those pieces in a Next.js App Router project using TypeScript and the `@/*` root alias.

## Current implementation

| File | Purpose |
| --- | --- |
| [auth.ts](./auth.ts) | Configures Google and the adapter; exports `handlers`, `auth`, `signIn`, and `signOut`. |
| [schema.ts](./schema.ts) | Defines authentication tables and the database connection using the `postgres` driver. |
| [env.ts](./env.ts) | Validates application environment variables. |
| [package.json](./package.json) | Declares dependencies and development commands. |

Authentication uses the root `schema.ts`. The separate `db/schema.ts` contains another user definition with `passwordHash`, and `db/index.ts` creates another connection. Neither is imported by `auth.ts`. Password authentication is not configured.

**Setup still required:** configure environment variables and Google OAuth, apply the migrations, and add the Auth.js route handler. The repository includes `drizzle.config.ts`; the authentication route and UI examples below still need to be added.

## 1. Install dependencies

```bash
npm ci
```

`npm ci` installs the existing repository from its lockfile. If adding authentication to a fresh Next.js project, install the same authentication dependencies explicitly instead:

```bash
npm install --save-exact next-auth@5.0.0-beta.32 @auth/drizzle-adapter@1.11.3 drizzle-orm@0.45.2 postgres@3.4.9 @t3-oss/env-nextjs@0.13.11 zod@4.6.1
npm install --save-dev --save-exact drizzle-kit@0.31.10 @next/env@16.3.2
```

The authentication connection uses `postgres`; the separate `pg` connection and `bcryptjs` dependency are not needed for this Google sign-in flow.

Keep Drizzle ORM on the configured `^0.45.2` range with this adapter. ORM 1.0 RC caused incompatible table types and a runtime failure because the adapter imports the removed `BaseSQLiteDatabase` export.

## 2. Set environment variables

Create or update `.env.local` at the project root with your own values:

```dotenv
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/first_app
AUTH_DRIZZLE_URL=postgresql://postgres:postgres@localhost:5432/first_app
NEXT_PUBLIC_API_URL=http://localhost:3000/api
AUTH_SECRET=replace-with-a-generated-secret
AUTH_GOOGLE_ID=your-google-oauth-client-id
AUTH_GOOGLE_SECRET=your-google-oauth-client-secret
```

Generate a secret locally and copy its output into `AUTH_SECRET`:

```bash
openssl rand -base64 32
```

`schema.ts` connects using **`DATABASE_URL`**. `AUTH_DRIZZLE_URL` is required by `env.ts`, but is not used by the authentication connection. `NEXT_PUBLIC_API_URL` is also required by the validator; set it to your application's API URL.

Auth.js reads the secret and Google credentials directly from the environment; they are not currently validated by `env.ts`. Keep secrets out of Git and never prefix them with `NEXT_PUBLIC_`. Restart the server after changes. See the [Auth.js installation guide](https://authjs.dev/getting-started/installation).

### Environment validator

The root [env.ts](./env.ts) is imported by the authentication schema. When reproducing this setup in another project, create that file before importing the schema:

```ts
import { createEnv } from "@t3-oss/env-nextjs"
import { z } from "zod"

export const env = createEnv({
  server: {
    DATABASE_URL: z.string(),
    AUTH_DRIZZLE_URL: z.string(),
  },
  client: { NEXT_PUBLIC_API_URL: z.string() },
  runtimeEnv: {
    DATABASE_URL: process.env.DATABASE_URL,
    AUTH_DRIZZLE_URL: process.env.AUTH_DRIZZLE_URL,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
})
```

## 3. Configure Google OAuth

Create an OAuth client for a web application in your Google Cloud project and configure its consent screen. Copy the client ID and secret into the variables above. Register this authorized redirect URI locally:

```text
http://localhost:3000/api/auth/callback/google
```

For deployment, register the callback on your actual HTTPS domain. If the OAuth application is in testing mode, add your sign-in accounts as test users. See the [Google provider guide](https://authjs.dev/getting-started/providers/google).

## 4. Prepare PostgreSQL tables

Create a PostgreSQL database matching `DATABASE_URL`. For a locally installed PostgreSQL server with a `postgres` role, for example:

```bash
createdb -h localhost -U postgres first_app
```

Use the database role’s actual password in your environment variables. A hosted PostgreSQL database also works; use its supplied connection URL and SSL settings. Defining tables in TypeScript does not create them in PostgreSQL.

### Define the schema and connection

The root [schema.ts](./schema.ts) contains the connection and all authentication tables. To recreate it, use the following project schema:

```ts
import {
  boolean,
  timestamp,
  pgTable,
  text,
  primaryKey,
  integer,
} from "drizzle-orm/pg-core"
import postgres from "postgres"
import { drizzle } from "drizzle-orm/postgres-js"
import type { AdapterAccountType } from "@auth/core/adapters"
import { env } from "./env"
 
const connectionString = env.DATABASE_URL
const pool = postgres(connectionString, { max: 1 })
 
export const db = drizzle({ client: pool })
 
export const users = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
})
 
export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
  ]
)
 
export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
})
 
export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (verificationToken) => [
    primaryKey({
      columns: [verificationToken.identifier, verificationToken.token],
    }),
  ]
)
 
export const authenticators = pgTable(
  "authenticator",
  {
    credentialID: text("credentialID").notNull().unique(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    providerAccountId: text("providerAccountId").notNull(),
    credentialPublicKey: text("credentialPublicKey").notNull(),
    counter: integer("counter").notNull(),
    credentialDeviceType: text("credentialDeviceType").notNull(),
    credentialBackedUp: boolean("credentialBackedUp").notNull(),
    transports: text("transports"),
  },
  (authenticator) => [
    primaryKey({
      columns: [authenticator.userId, authenticator.credentialID],
    }),
  ]
)
```

`postgres()` creates the client, `drizzle()` wraps it, and the exported tables are passed to the Auth.js adapter. The UUID default runs in application code when Drizzle inserts a user.


| Schema export | SQL table | Purpose |
| --- | --- | --- |
| `users` | `user` | User profiles. |
| `accounts` | `account` | Linked provider accounts and OAuth token data. |
| `sessions` | `session` | Session tokens and expiration times. |
| `verificationTokens` | `verificationToken` | Email sign-in tokens; unused by the Google-only setup. |
| `authenticators` | `authenticator` | WebAuthn credentials; WebAuthn is not configured. |

The repository uses Drizzle Kit 0.31.10 with ORM 0.45.x and `@next/env` to load environment variables. Keep Kit on the 0.31.x range: Kit 1.0 RC imports `drizzle-orm/_relations`, which ORM 0.45.x does not export. These dependencies are included in `npm ci`; to reinstall them explicitly:

```bash
npm install --save-dev drizzle-kit@0.31.10 @next/env@16.3.2
```

The included `drizzle.config.ts` uses the root authentication schema:

```ts
import { loadEnvConfig } from "@next/env"
import { defineConfig } from "drizzle-kit"

loadEnvConfig(process.cwd())

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required")
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL },
})
```

Set all variables from step 2: loading the schema also imports `env.ts`. Use only the root schema to avoid loading both definitions of the `user` table.

The repository already includes an initial migration in `drizzle/`. For a fresh database using the existing schema, review that SQL and apply it:

```bash
npx drizzle-kit migrate
```

When recreating the setup without existing migrations, or after changing the schema, generate a migration, review its SQL in `drizzle/`, then apply it:

```bash
npx drizzle-kit generate
npx drizzle-kit migrate
```

See the [Drizzle configuration reference](https://orm.drizzle.team/docs/drizzle-config-file) for these options and the [Auth.js adapter guide](https://authjs.dev/getting-started/adapters/drizzle) for custom table mappings.

## 5. Configure Auth.js and expose authentication endpoints

The root [auth.ts](./auth.ts) connects the Google provider to the Drizzle tables. It already exists here; when starting from scratch, create it with:

```ts
import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import { DrizzleAdapter } from "@auth/drizzle-adapter"

import { accounts, db, sessions, users, verificationTokens } from "./schema"

export const {
  handlers,
  auth,
  signIn,
  signOut,
} = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),

  providers: [Google],
})
```

`handlers` serves the authentication endpoints, `auth()` reads the session on the server, and `signIn` / `signOut` are server helpers. The custom table mappings match the exports in the root schema.


Create `app/api/auth/[...nextauth]/route.ts`:

```ts
import { handlers } from "@/auth"

export const { GET, POST } = handlers
export const runtime = "nodejs"
```

This exposes the Google callback, built-in sign-in page, and session endpoint. The PostgreSQL driver uses Node.js. The existing `app/api/route.ts` is a separate endpoint and does not expose Auth.js.

## 6. Add sign-in and sign-out buttons

For example, create `app/signin/page.tsx` as a Server Component:

```tsx
import { auth, signIn, signOut } from "@/auth"

export default async function SignInPage() {
  const session = await auth()

  if (session?.user) {
    return (
      <form
        action={async () => {
          "use server"
          await signOut({ redirectTo: "/signin" })
        }}
      >
        <p>Signed in as {session.user.email}</p>
        <button type="submit">Sign out</button>
      </form>
    )
  }

  return (
    <form
      action={async () => {
        "use server"
        await signIn("google", { redirectTo: "/dashboard" })
      }}
    >
      <button type="submit">Sign in with Google</button>
    </form>
  )
}
```

These helpers run on the server, so this example needs no `SessionProvider`. Adding this page does not automatically replace Auth.js's built-in sign-in page; visit `/signin` directly to use it.

## 7. Protect a page

Integrate this server-side check into the existing `app/dashboard/page.tsx`, preserving its dashboard UI:

```tsx
import { auth } from "@/auth"
import { redirect } from "next/navigation"

export default async function DashboardPage() {
  const session = await auth()

  if (!session?.user) {
    redirect("/signin")
  }

  return <h1>Welcome, {session.user.name ?? session.user.email}</h1>
}
```

If the dashboard needs to remain a Client Component, move its interactive UI into a separate component and render it from this server wrapper. Check authentication and ownership independently in Server Actions and API handlers that access protected data; a page redirect alone does not protect them.

With an adapter and no strategy override, Auth.js uses database sessions. After Google authentication, the adapter stores the user/account and a session record. The browser holds a session cookie, and `auth()` resolves it to the current session. Signing out removes the session through the adapter.

## Run and verify

After completing setup:

```bash
npm run dev
```

1. Open `/api/auth/providers` and confirm Google is listed.
2. Visit `/signin` if you added the example page, or `/api/auth/signin` for the built-in page.
3. Sign in with Google and confirm records appear in `user`, `account`, and `session`.
4. Visit `/api/auth/session` and confirm the signed-in user is returned.
5. Sign out and confirm the session is cleared and the protected page redirects.

For static checks:

```bash
npx next typegen
npx tsc --noEmit
npx eslint auth.ts
```

These checks do not verify Google credentials, database connectivity, or a complete login. This guide's setup and migration examples have not been executed against a database.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| `/api/auth/*` returns 404 | Add the catch-all route handler from step 5. |
| Google reports `redirect_uri_mismatch` | Match the callback's scheme, host, port, and path exactly. |
| Environment validation fails | Set all variables required by `env.ts`, including `AUTH_DRIZZLE_URL`. |
| `MissingSecret` | Set `AUTH_SECRET` and restart the server. |
| A database relation does not exist | Apply migrations to the database selected by `DATABASE_URL`. |
| Table type errors or missing `BaseSQLiteDatabase` | Check that Drizzle ORM remains on 0.45.x. |
| Drizzle Kit requests another ORM version | Align Kit with the ORM as described in step 4. |
| TypeScript refers to removed routes under `.next/types` | Run `npx next typegen` before checking types again. |
