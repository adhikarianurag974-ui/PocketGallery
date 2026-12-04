
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const favourites = sqliteTable("favourites", {
  id: integer("id").primaryKey(),
  title: text("title").notNull(),
  artist: text("artist"),
  imageUrl: text("image_url"),
  creationDate: text("creation_date"),
  currentLocation: text("current_location"),
  tombstone: text("tombstone"),
  museumUrl: text("museum_url"),
});

export const appSettings = sqliteTable("app_settings", {
  id: integer("id").primaryKey(),
  highContrast: integer("high_contrast", { mode: "boolean" })
    .notNull()
    .default(false),
  dataSaver: integer("data_saver", { mode: "boolean" })
    .notNull()
    .default(false),
});
