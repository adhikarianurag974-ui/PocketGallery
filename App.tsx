
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { Artwork, searchArtworks } from "./api/museum";

const PAGE_SIZE = 20;

export default function App() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [searching, setSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(0);
  const [selectedArtwork, setSelectedArtwork] =
    useState<Artwork | null>(null);

  const requestId = useRef(0);

  const hasMore = artworks.length < total;

  useEffect(() => {
    async function loadArtworks() {
      const currentRequest = ++requestId.current;

      try {
        const result = await searchArtworks("", PAGE_SIZE, 0);

        if (currentRequest === requestId.current) {
          setArtworks(result.artworks);
          setTotal(result.total);
        }
      } catch {
        if (currentRequest === requestId.current) {
          setError("Could not load artworks. Please try again.");
        }
      } finally {
        if (currentRequest === requestId.current) {
          setLoading(false);
        }
      }
    }

    loadArtworks();

    return () => {
      requestId.current++;
    };
  }, []);

  async function handleSearch() {
    const currentRequest = ++requestId.current;

    setSearching(true);
    setError("");
    setSelectedArtwork(null);

    try {
      const result = await searchArtworks(
        searchText,
        PAGE_SIZE,
        0
      );

      if (currentRequest === requestId.current) {
        setArtworks(result.artworks);
        setTotal(result.total);
      }
    } catch {
      if (currentRequest === requestId.current) {
        setError("Search failed. Please try again.");
      }
    } finally {
      if (currentRequest === requestId.current) {
        setSearching(false);
      }
    }
  }

  async function handleLoadMore() {
    if (loadingMore || !hasMore) {
      return;
    }

    const currentRequest = ++requestId.current;

    setLoadingMore(true);
    setError("");

    try {
      const result = await searchArtworks(
        searchText,
        PAGE_SIZE,
        artworks.length
      );

      if (currentRequest === requestId.current) {
        setArtworks((previous) => [
          ...previous,
          ...result.artworks,
        ]);
        setTotal(result.total);
      }
    } catch {
      if (currentRequest === requestId.current) {
        setError("Could not load more artworks. Please try again.");
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoadingMore(false);
      }
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text>Loading artworks...</Text>
      </View>
    );
  }

  // Artwork detail screen
  if (selectedArtwork) {
    const artwork = selectedArtwork;

    return (
      <SafeAreaView style={styles.container}>
        <Pressable
          style={styles.backButton}
          onPress={() => setSelectedArtwork(null)}
          accessibilityRole="button"
          accessibilityLabel="Go back to artwork list"
        >
          <Text style={styles.backButtonText}>← Back to gallery</Text>
        </Pressable>

        <ScrollView>
          {artwork.images?.web?.url ? (
            <Image
              source={{ uri: artwork.images.web.url }}
              style={styles.detailImage}
              resizeMode="contain"
              accessibilityLabel={`Large image of ${artwork.title}`}
            />
          ) : (
            <View style={styles.noImage}>
              <Text>Image not available</Text>
            </View>
          )}

          <Text style={styles.detailTitle}>
            {artwork.title}
          </Text>

          <Text style={styles.detailArtist}>
            {artwork.creators?.[0]?.description || "Unknown artist"}
          </Text>

          {artwork.creation_date ? (
            <View style={styles.infoSection}>
              <Text style={styles.infoLabel}>Creation date</Text>
              <Text style={styles.infoValue}>
                {artwork.creation_date}
              </Text>
            </View>
          ) : null}

          {artwork.current_location ? (
            <View style={styles.infoSection}>
              <Text style={styles.infoLabel}>Current location</Text>
              <Text style={styles.infoValue}>
                {artwork.current_location}
              </Text>
            </View>
          ) : null}

          {artwork.tombstone ? (
            <View style={styles.infoSection}>
              <Text style={styles.infoLabel}>About this artwork</Text>
              <Text style={styles.infoValue}>
                {artwork.tombstone}
              </Text>
            </View>
          ) : null}

          {artwork.url ? (
            <View style={styles.infoSection}>
              <Text style={styles.infoLabel}>Museum website</Text>
              <Text style={styles.infoValue}>
                {artwork.url}
              </Text>
            </View>
          ) : null}

          <Text style={styles.source}>
            Data source: Cleveland Museum of Art
          </Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Main gallery screen
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.heading}>Pocket Gallery</Text>

      <Text style={styles.subtitle}>
        Explore museum artworks
      </Text>

      <TextInput
        style={styles.searchInput}
        placeholder="Search artworks..."
        value={searchText}
        onChangeText={setSearchText}
        onSubmitEditing={handleSearch}
        returnKeyType="search"
        accessibilityLabel="Search artworks"
      />

      <Pressable
        style={styles.searchButton}
        onPress={handleSearch}
        disabled={searching}
        accessibilityRole="button"
        accessibilityLabel="Search artworks"
      >
        <Text style={styles.buttonText}>
          {searching ? "Searching..." : "Search"}
        </Text>
      </Pressable>

      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : null}

      <Text style={styles.resultCount}>
        Showing {artworks.length} of {total} artworks
      </Text>

      <FlatList
        data={artworks}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => setSelectedArtwork(item)}
            accessibilityRole="button"
            accessibilityLabel={`View details for ${item.title}`}
          >
            {item.images?.web?.url ? (
              <Image
                source={{ uri: item.images.web.url }}
                style={styles.artworkImage}
                resizeMode="contain"
                accessibilityLabel={`Artwork: ${item.title}`}
              />
            ) : null}

            <Text style={styles.artworkTitle}>
              {item.title}
            </Text>

            <Text style={styles.artist}>
              {item.creators?.[0]?.description || "Unknown artist"}
            </Text>

            {item.creation_date ? (
              <Text style={styles.date}>
                {item.creation_date}
              </Text>
            ) : null}

            <Text style={styles.viewDetails}>
              Tap to view details →
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            No artworks found. Try another search.
          </Text>
        }
        ListFooterComponent={
          <View style={styles.footer}>
            {loadingMore ? (
              <ActivityIndicator size="large" />
            ) : hasMore ? (
              <Pressable
                style={styles.loadMoreButton}
                onPress={handleLoadMore}
                accessibilityRole="button"
                accessibilityLabel="Load more artworks"
              >
                <Text style={styles.buttonText}>Load More</Text>
              </Pressable>
            ) : artworks.length > 0 ? (
              <Text style={styles.endText}>
                You have reached the end.
              </Text>
            ) : null}
          </View>
        }
      />

      <Text style={styles.source}>
        Data source: Cleveland Museum of Art
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f2ed",
    padding: 16,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  heading: {
    fontSize: 30,
    fontWeight: "bold",
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    color: "#555",
    marginBottom: 16,
  },
  searchInput: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#777",
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    marginBottom: 8,
  },
  searchButton: {
    backgroundColor: "#333",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 12,
    minHeight: 48,
    justifyContent: "center",
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
  resultCount: {
    fontSize: 14,
    color: "#555",
    marginBottom: 12,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  artworkImage: {
    width: "100%",
    height: 220,
    backgroundColor: "#eee",
  },
  artworkTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 10,
  },
  artist: {
    fontSize: 14,
    color: "#555",
    marginTop: 4,
  },
  date: {
    fontSize: 14,
    color: "#777",
    marginTop: 4,
  },
  emptyText: {
    textAlign: "center",
    marginTop: 30,
    fontSize: 16,
  },
  footer: {
    paddingVertical: 20,
    alignItems: "center",
  },
  loadMoreButton: {
    backgroundColor: "#333",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    minWidth: 150,
    minHeight: 48,
    justifyContent: "center",
  },
  endText: {
    color: "#555",
    fontSize: 14,
  },
  error: {
    color: "#a00000",
    marginBottom: 10,
  },
  source: {
    fontSize: 12,
    color: "#555",
    textAlign: "center",
    paddingVertical: 8,
  },
  backButton: {
    backgroundColor: "#333",
    padding: 12,
    borderRadius: 10,
    alignSelf: "flex-start",
    marginBottom: 12,
    minHeight: 48,
    justifyContent: "center",
  },
  backButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
  detailImage: {
    width: "100%",
    height: 320,
    backgroundColor: "white",
    borderRadius: 12,
  },
  noImage: {
    height: 200,
    backgroundColor: "#eee",
    justifyContent: "center",
    alignItems: "center",
  },
  detailTitle: {
    fontSize: 26,
    fontWeight: "bold",
    marginTop: 20,
    color: "#222",
  },
  detailArtist: {
    fontSize: 18,
    color: "#555",
    marginTop: 8,
    marginBottom: 16,
  },
  infoSection: {
    backgroundColor: "white",
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 6,
  },
  infoValue: {
    fontSize: 16,
    color: "#555",
    lineHeight: 24,
  },
  viewDetails: {
    color: "#333",
    fontSize: 14,
    fontWeight: "bold",
    marginTop: 12,
  },
});
