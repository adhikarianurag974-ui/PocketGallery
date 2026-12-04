
const BASE_URL = "https://openaccess-api.clevelandart.org";

export interface Artwork {
  id: number;
  title: string;
  creators?: { description?: string }[];
  images?: { web?: { url?: string } };
  creation_date?: string;
  current_location?: string;
  tombstone?: string;
  url?: string;
}

interface MuseumResponse {
  info: { total: number };
  data: Artwork[];
}

export interface ArtworkSearchResult {
  artworks: Artwork[];
  total: number;
}

export async function searchArtworks(
  searchTerm = "",
  limit = 20,
  skip = 0,
  signal?: AbortSignal
): Promise<ArtworkSearchResult> {
  const params = new URLSearchParams();

  params.append("has_image", "1");
  params.append("limit", String(limit));
  params.append("skip", String(skip));

  if (searchTerm.trim()) {
    params.append("q", searchTerm.trim());
  }

  const response = await fetch(
    `${BASE_URL}/api/artworks/?${params.toString()}`,
    { signal }
  );

  if (!response.ok) {
    throw new Error("Could not load artworks.");
  }

  const result: MuseumResponse = await response.json();

  return {
    artworks: result.data,
    total: result.info.total,
  };
}
