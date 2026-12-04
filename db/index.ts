
import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";

import * as schema from "./schema";

const sqlite = openDatabaseSync("pocket-gallery.db");

export const db = drizzle(sqlite, { schema });

export async function initializeDatabase() {
  await sqlite.execAsync(`
    CREATE TABLE IF NOT EXISTS favourites (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      artist TEXT,
      image_url TEXT,
      creation_date TEXT,
      current_location TEXT,
      tombstone TEXT,
      museum_url TEXT
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      id INTEGER PRIMARY KEY,
      high_contrast INTEGER NOT NULL DEFAULT 0,
      data_saver INTEGER NOT NULL DEFAULT 0
    );
  `);
}
