
import { eq } from "drizzle-orm";

import { db, initializeDatabase } from "./index";
import { favourites } from "./schema";
import { Artwork } from "../api/museum";

// Get all saved artworks
export async function getFavourites() {
  await initializeDatabase();

  return await db.select().from(favourites);
}

// Check whether an artwork is already saved
export async function isFavourite(artworkId: number) {
  await initializeDatabase();

  const result = await db
    .select()
    .from(favourites)
    .where(eq(favourites.id, artworkId))
    .limit(1);

  return result.length > 0;
}

// Save an artwork
export async function addFavourite(artwork: Artwork) {
  await initializeDatabase();

  await db
    .insert(favourites)
    .values({
      id: artwork.id,
      title: artwork.title,
      artist: artwork.creators?.[0]?.description ?? null,
      imageUrl: artwork.images?.web?.url ?? null,
      creationDate: artwork.creation_date ?? null,
      currentLocation: artwork.current_location ?? null,
      tombstone: artwork.tombstone ?? null,
      museumUrl: artwork.url ?? null,
    })
    .onConflictDoNothing();
}

// Remove a saved artwork
export async function removeFavourite(artworkId: number) {
  await initializeDatabase();

  await db
    .delete(favourites)
    .where(eq(favourites.id, artworkId));
}
