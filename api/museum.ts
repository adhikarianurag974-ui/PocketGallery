
const BASE_URL = "https://openaccess-api.clevelandart.org";

export interface Artwork {
  id: number;
  title: string;
  creators?: {
    description?: string;
  }[];
  images?: {
    web?: {
      url?: string;
    };
  };
  creation_date?: string;
  current_location?: string;
  tombstone?: string;
  url?: string;
}

interface MuseumResponse {
  info: {
    total: number;
  };
  data: Artwork[];
}

export async function searchArtworks(
  searchTerm = "",
  limit = 20,
  skip = 0
): Promise<Artwork[]> {
  const params = new URLSearchParams();

  params.append("has_image", "1");
  params.append("limit", String(limit));
  params.append("skip", String(skip));

  if (searchTerm.trim()) {
    params.append("q", searchTerm.trim());
  }

  const response = await fetch(
    `${BASE_URL}/api/artworks/?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error("Could not load artworks from the museum.");
  }

  const result: MuseumResponse = await response.json();

  return result.data;
}
