
import { eq } from "drizzle-orm";

import { db, initializeDatabase } from "./index";
import { appSettings } from "./schema";

export async function getSettings() {
  await initializeDatabase();

  const result = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.id, 1))
    .limit(1);

  if (result.length > 0) {
    return result[0];
  }

  await db.insert(appSettings).values({
    id: 1,
    highContrast: false,
    dataSaver: false,
  });

  const newSettings = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.id, 1))
    .limit(1);

  return newSettings[0];
}

export async function updateSettings(
  highContrast: boolean,
  dataSaver: boolean
) {
  await initializeDatabase();

  await db
    .insert(appSettings)
    .values({
      id: 1,
      highContrast,
      dataSaver,
    })
    .onConflictDoUpdate({
      target: appSettings.id,
      set: {
        highContrast,
        dataSaver,
      },
    });
}
