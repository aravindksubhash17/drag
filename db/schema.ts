import { sqliteTable, integer, text, primaryKey, index } from "drizzle-orm/sqlite-core";
export const scores = sqliteTable("scores", {
  driver: text("driver").notNull(), track: integer("track").notNull(),
  alias: text("alias").notNull(), car: integer("car").notNull(),
  ms: integer("ms").notNull(), speed: integer("speed").notNull(),
  stamp: integer("stamp").notNull()
}, t=>[primaryKey({columns:[t.driver,t.track]}),index("fastest").on(t.track,t.ms)]);

export const duels = sqliteTable("duels", {
  id: text("id").primaryKey(),
  revision: integer("revision").notNull(),
  expires: integer("expires").notNull(),
  state: text("state").notNull(),
}, t=>[index("duel_expiry").on(t.expires)]);
