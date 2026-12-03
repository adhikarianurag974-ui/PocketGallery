
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Artwork, searchArtworks } from "./api/museum";

export default function App() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadArtworks() {
      try {
        const results = await searchArtworks();
        setArtworks(results);
      } catch {
        setError("Could not load artworks. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadArtworks();
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text>Loading artworks...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text>{error}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.heading}>Pocket Gallery</Text>
      <Text style={styles.subtitle}>Explore museum artworks</Text>

      <FlatList
        data={artworks}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={styles.card}>
            {item.images?.web?.url ? (
              <Image
                source={{ uri: item.images.web.url }}
                style={styles.artworkImage}
                resizeMode="contain"
                accessibilityLabel={`Artwork: ${item.title}`}
              />
            ) : null}

            <Text style={styles.artworkTitle}>{item.title}</Text>
            <Text style={styles.artist}>
              {item.creators?.[0]?.description || "Unknown artist"}
            </Text>
          </View>
        )}
      />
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
});
