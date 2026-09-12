// db/schema.ts

import {
  pgTable,
  text,
  timestamp,
  integer,
  primaryKey,
} from "drizzle-orm/pg-core"

export const users = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),

  name: text("name"),
  email: text("email").unique(),

  emailVerified: timestamp("emailVerified", {
    mode: "date",
  }),

  image: text("image"),

  passwordHash: text("passwordHash"),
})