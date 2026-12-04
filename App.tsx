import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Switch,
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

import { searchArtworks } from "./api/museum";
import type { Artwork } from "./api/museum";

import {
  addFavourite,
  getFavourites,
  removeFavourite,
} from "./db/favourites";

import { getSettings, updateSettings } from "./db/settings";

const PAGE_SIZE = 20;

function convertSavedArtwork(item: {
  id: number;
  title: string;
  artist: string | null;
  imageUrl: string | null;
  creationDate: string | null;
  currentLocation: string | null;
  tombstone: string | null;
  museumUrl: string | null;
}): Artwork {
  return {
    id: item.id,
    title: item.title,
    creators: item.artist ? [{ description: item.artist }] : [],
    images: item.imageUrl
      ? { web: { url: item.imageUrl } }
      : undefined,
    creation_date: item.creationDate ?? undefined,
    current_location: item.currentLocation ?? undefined,
    tombstone: item.tombstone ?? undefined,
    url: item.museumUrl ?? undefined,
  };
}

export default function App() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [savedArtworks, setSavedArtworks] = useState<Artwork[]>([]);
  const [favouriteIds, setFavouriteIds] = useState<number[]>([]);

  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [searching, setSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [favouriteActionLoading, setFavouriteActionLoading] =
    useState(false);

  const [error, setError] = useState("");
  const [total, setTotal] = useState(0);
  const [selectedArtwork, setSelectedArtwork] =
    useState<Artwork | null>(null);

  const [showFavourites, setShowFavourites] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [dataSaver, setDataSaver] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const requestId = useRef(0);
  const abortController = useRef<AbortController | null>(null);

  const hasMore = artworks.length < total;

  const displayedArtworks = showFavourites
    ? savedArtworks
    : artworks;

  const backgroundColor = highContrast ? "#000000" : "#f5f2ed";
  const textColor = highContrast ? "#ffffff" : "#222222";
  const cardColor = highContrast ? "#222222" : "#ffffff";
  const buttonColor = highContrast ? "#ffffff" : "#333333";
  const buttonTextColor = highContrast ? "#000000" : "#ffffff";

  async function refreshFavourites() {
    const saved = await getFavourites();

    setFavouriteIds(saved.map((item) => item.id));
    setSavedArtworks(saved.map(convertSavedArtwork));
  }

  // Load artworks
  useEffect(() => {
    const controller = new AbortController();
    abortController.current = controller;

    async function loadArtworks() {
      const currentRequest = ++requestId.current;

      try {
        const result = await searchArtworks(
          "",
          PAGE_SIZE,
          0,
          controller.signal
        );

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
      controller.abort();
      abortController.current = null;
    };
  }, []);

  // Load saved settings
  useEffect(() => {
    async function loadSettings() {
      try {
        const settings = await getSettings();
        setHighContrast(settings.highContrast);
        setDataSaver(settings.dataSaver);
      } catch (error) {
        console.log("Could not load settings:", error);
      }
    }

    loadSettings();
  }, []);

  // Load saved favourites
  useEffect(() => {
    async function loadSavedFavourites() {
      try {
        await refreshFavourites();
      } catch {
        setError("Could not load saved favourites.");
      }
    }

    loadSavedFavourites();
  }, []);

  // Search artworks
  async function handleSearch() {
    abortController.current?.abort();

    const controller = new AbortController();
    abortController.current = controller;

    const currentRequest = ++requestId.current;

    setSearching(true);
    setLoadingMore(false);
    setError("");
    setShowFavourites(false);
    setSelectedArtwork(null);

    try {
      const result = await searchArtworks(
        searchText,
        dataSaver ? 10 : PAGE_SIZE,
        0,
        controller.signal
      );

      if (currentRequest === requestId.current) {
        setArtworks(result.artworks);
        setTotal(result.total);
      }
    } catch (error) {
      if (
        currentRequest === requestId.current &&
        !(error instanceof Error && error.name === "AbortError")
      ) {
        setError("Search failed. Please try again.");
      }
    } finally {
      if (currentRequest === requestId.current) {
        setSearching(false);
      }
    }
  }

  // Load more artworks
  async function handleLoadMore() {
    if (loadingMore || !hasMore || showFavourites) {
      return;
    }

    abortController.current?.abort();

    const controller = new AbortController();
    abortController.current = controller;

    const currentRequest = ++requestId.current;

    setLoadingMore(true);
    setError("");

    try {
      const result = await searchArtworks(
        searchText,
        dataSaver ? 10 : PAGE_SIZE,
        artworks.length,
        controller.signal
      );

      if (currentRequest === requestId.current) {
        setArtworks((previous) => [
          ...previous,
          ...result.artworks,
        ]);

        setTotal(result.total);
      }
    } catch (error) {
      if (
        currentRequest === requestId.current &&
        !(error instanceof Error && error.name === "AbortError")
      ) {
        setError("Could not load more artworks. Please try again.");
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoadingMore(false);
      }
    }
  }

  // Add or remove favourite
  async function toggleFavourite(artwork: Artwork) {
    if (favouriteActionLoading) {
      return;
    }

    setFavouriteActionLoading(true);
    setError("");

    try {
      const isSaved = favouriteIds.includes(artwork.id);

      if (isSaved) {
        await removeFavourite(artwork.id);
      } else {
        await addFavourite(artwork);
      }

      await refreshFavourites();
    } catch {
      setError("Could not update favourites. Please try again.");
    } finally {
      setFavouriteActionLoading(false);
    }
  }

  // Save settings to SQLite
  async function handleSettingsChange(
    newHighContrast: boolean,
    newDataSaver: boolean
  ) {
    setHighContrast(newHighContrast);
    setDataSaver(newDataSaver);

    try {
      await updateSettings(newHighContrast, newDataSaver);
    } catch (error) {
      console.log("Could not save settings:", error);
      setError("Could not save settings. Please try again.");
    }
  }

  // Settings screen
  if (showSettings) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor }]}
      >
        <Pressable
          style={[styles.backButton, { backgroundColor: buttonColor }]}
          onPress={() => setShowSettings(false)}
          accessibilityRole="button"
          accessibilityLabel="Back to gallery"
        >
          <Text style={[styles.buttonText, { color: buttonTextColor }]}>
            ← Back to Gallery
          </Text>
        </Pressable>

        <Text style={[styles.heading, { color: textColor }]}>
          Settings
        </Text>

        <View style={[styles.settingCard, { backgroundColor: cardColor }]}>
          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text style={[styles.settingTitle, { color: textColor }]}>
                High Contrast
              </Text>

              <Text style={[styles.settingDescription, { color: textColor }]}>
                Use stronger colours to make the app easier to read.
              </Text>
            </View>

            <Switch
              value={highContrast}
              onValueChange={(value) =>
                handleSettingsChange(value, dataSaver)
              }
              accessibilityLabel="High Contrast"
            />
          </View>
        </View>

        <View style={[styles.settingCard, { backgroundColor: cardColor }]}>
          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text style={[styles.settingTitle, { color: textColor }]}>
                Data Saver
              </Text>

              <Text style={[styles.settingDescription, { color: textColor }]}>
                Load fewer artworks per page to reduce data usage.
              </Text>
            </View>

            <Switch
              value={dataSaver}
              onValueChange={(value) =>
                handleSettingsChange(highContrast, value)
              }
              accessibilityLabel="Data Saver"
            />
          </View>
        </View>

        <Text style={[styles.source, { color: textColor }]}>
          Settings are saved on this device.
        </Text>
      </SafeAreaView>
    );
  }

  // Loading screen
  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor }]}>
        <ActivityIndicator size="large" />
        <Text style={{ color: textColor }}>Loading artworks...</Text>
      </View>
    );
  }

  // Artwork detail screen
  if (selectedArtwork) {
    const artwork = selectedArtwork;
    const isFavourite = favouriteIds.includes(artwork.id);

    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor }]}
      >
        <Pressable
          style={[styles.backButton, { backgroundColor: buttonColor }]}
          onPress={() => setSelectedArtwork(null)}
          accessibilityRole="button"
          accessibilityLabel="Go back to artwork list"
        >
          <Text style={[styles.backButtonText, { color: buttonTextColor }]}>
            ← Back to gallery
          </Text>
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

          <Text style={[styles.detailTitle, { color: textColor }]}>
            {artwork.title}
          </Text>

          <Text style={[styles.detailArtist, { color: textColor }]}>
            {artwork.creators?.[0]?.description || "Unknown artist"}
          </Text>

          <Pressable
            style={[
              styles.favouriteButton,
              { backgroundColor: buttonColor },
              isFavourite && styles.removeFavouriteButton,
            ]}
            onPress={() => toggleFavourite(artwork)}
            disabled={favouriteActionLoading}
            accessibilityRole="button"
            accessibilityLabel={
              isFavourite
                ? "Remove from favourites"
                : "Save to favourites"
            }
          >
            <Text style={[styles.buttonText, { color: buttonTextColor }]}>
              {favouriteActionLoading
                ? "Please wait..."
                : isFavourite
                  ? "♥ Remove from Favourites"
                  : "♡ Save to Favourites"}
            </Text>
          </Pressable>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          {artwork.creation_date ? (
            <View style={[styles.infoSection, { backgroundColor: cardColor }]}>
              <Text style={[styles.infoLabel, { color: textColor }]}>
                Creation date
              </Text>

              <Text style={[styles.infoValue, { color: textColor }]}>
                {artwork.creation_date}
              </Text>
            </View>
          ) : null}

          {artwork.current_location ? (
            <View style={[styles.infoSection, { backgroundColor: cardColor }]}>
              <Text style={[styles.infoLabel, { color: textColor }]}>
                Current location
              </Text>

              <Text style={[styles.infoValue, { color: textColor }]}>
                {artwork.current_location}
              </Text>
            </View>
          ) : null}

          {artwork.tombstone ? (
            <View style={[styles.infoSection, { backgroundColor: cardColor }]}>
              <Text style={[styles.infoLabel, { color: textColor }]}>
                About this artwork
              </Text>

              <Text style={[styles.infoValue, { color: textColor }]}>
                {artwork.tombstone}
              </Text>
            </View>
          ) : null}

          {artwork.url ? (
            <View style={[styles.infoSection, { backgroundColor: cardColor }]}>
              <Text style={[styles.infoLabel, { color: textColor }]}>
                Museum website
              </Text>

              <Text style={[styles.infoValue, { color: textColor }]}>
                {artwork.url}
              </Text>
            </View>
          ) : null}

          <Text style={[styles.source, { color: textColor }]}>
            Data source: Cleveland Museum of Art
          </Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Main gallery
  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor }]}
    >
      <Text style={[styles.heading, { color: textColor }]}>
        Pocket Gallery
      </Text>

      <Text style={[styles.subtitle, { color: textColor }]}>
        Explore museum artworks
      </Text>

      <View style={styles.topButtons}>
        <Pressable
          style={[styles.favouritesToggle, { backgroundColor: buttonColor }]}
          onPress={() => {
            setShowFavourites((previous) => !previous);
            setError("");
          }}
          accessibilityRole="button"
          accessibilityLabel={
            showFavourites
              ? "Show gallery"
              : `Show favourites, ${savedArtworks.length} saved`
          }
        >
          <Text style={[styles.buttonText, { color: buttonTextColor }]}>
            {showFavourites
              ? "← Back to Gallery"
              : `♥ Favourites (${savedArtworks.length})`}
          </Text>
        </Pressable>

        <Pressable
          style={[styles.settingsButton, { backgroundColor: buttonColor }]}
          onPress={() => setShowSettings(true)}
          accessibilityRole="button"
          accessibilityLabel="Open settings"
        >
          <Text style={[styles.buttonText, { color: buttonTextColor }]}>
            Settings
          </Text>
        </Pressable>
      </View>

      {!showFavourites ? (
        <>
          <TextInput
            style={[
              styles.searchInput,
              {
                backgroundColor: cardColor,
                color: textColor,
                borderColor: textColor,
              },
            ]}
            placeholder="Search artworks..."
            placeholderTextColor={highContrast ? "#cccccc" : "#777777"}
            value={searchText}
            onChangeText={setSearchText}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
            accessibilityLabel="Search artworks"
          />

          <Pressable
            style={[styles.searchButton, { backgroundColor: buttonColor }]}
            onPress={handleSearch}
            disabled={searching}
            accessibilityRole="button"
            accessibilityLabel="Search artworks"
          >
            <Text style={[styles.buttonText, { color: buttonTextColor }]}>
              {searching ? "Searching..." : "Search"}
            </Text>
          </Pressable>

          <Text style={[styles.resultCount, { color: textColor }]}>
            Showing {artworks.length} of {total} artworks
          </Text>
        </>
      ) : (
        <Text style={[styles.resultCount, { color: textColor }]}>
          Your saved artworks
        </Text>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={displayedArtworks}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <Pressable
            style={[styles.card, { backgroundColor: cardColor }]}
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

            <Text style={[styles.artworkTitle, { color: textColor }]}>
              {item.title}
            </Text>

            <Text style={[styles.artist, { color: textColor }]}>
              {item.creators?.[0]?.description || "Unknown artist"}
            </Text>

            {item.creation_date ? (
              <Text style={[styles.date, { color: textColor }]}>
                {item.creation_date}
              </Text>
            ) : null}

            <Text style={[styles.viewDetails, { color: textColor }]}>
              Tap to view details →
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: textColor }]}>
            {showFavourites
              ? "You have not saved any artworks yet."
              : "No artworks found. Try another search."}
          </Text>
        }
        ListFooterComponent={
          !showFavourites ? (
            <View style={styles.footer}>
              {loadingMore ? (
                <ActivityIndicator size="large" />
              ) : hasMore ? (
                <Pressable
                  style={[
                    styles.loadMoreButton,
                    { backgroundColor: buttonColor },
                  ]}
                  onPress={handleLoadMore}
                  accessibilityRole="button"
                  accessibilityLabel="Load more artworks"
                >
                  <Text style={[styles.buttonText, { color: buttonTextColor }]}>
                    Load More
                  </Text>
                </Pressable>
              ) : artworks.length > 0 ? (
                <Text style={[styles.endText, { color: textColor }]}>
                  You have reached the end.
                </Text>
              ) : null}
            </View>
          ) : undefined
        }
      />

      <Text style={[styles.source, { color: textColor }]}>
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
    marginBottom: 12,
  },
  topButtons: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  favouritesToggle: {
    flex: 1,
    backgroundColor: "#555",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    minHeight: 48,
    justifyContent: "center",
  },
  settingsButton: {
    backgroundColor: "#333",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    minHeight: 48,
    justifyContent: "center",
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
    color: "#ff5555",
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
  favouriteButton: {
    backgroundColor: "#333",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    marginBottom: 16,
  },
  removeFavouriteButton: {
    backgroundColor: "#7a3030",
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
  settingCard: {
    backgroundColor: "white",
    padding: 16,
    borderRadius: 12,
    marginBottom: 14,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 6,
  },
  settingDescription: {
    fontSize: 14,
    lineHeight: 21,
  },
});