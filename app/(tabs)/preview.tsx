import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
import { generatePdf, sharePdf, savePdf } from "../../services/pdfService";

export default function PreviewScreen() {
  const [loading, setLoading] = useState(false);
  const [pdfUri, setPdfUri] = useState<string | null>(null);

  // For testing: Use a local image or convert URL to local file
  const prepareTestImage = async () => {
    try {
      // If you have a local image in your app
      // return { uri: require("../../assets/test-image.jpg") };

      // OR download a test image locally
      const imageUrl = "https://via.placeholder.com/600";
      const localUri = FileSystem.Directory + "test-image.jpg";

      // Download image to local storage
      const { uri } = await FileSystem.downloadAsync(imageUrl, localUri);
      return { uri };
    } catch (error) {
      console.error("Error preparing test image:", error);
      throw error;
    }
  };

  const handleGeneratePdf = async () => {
    setLoading(true);
    try {
      // Prepare a real local image first
      const testImage = await prepareTestImage();

      // Use the actual generatePdf function with proper images
      const uri = await generatePdf([testImage] as any);
      setPdfUri(uri);
      Alert.alert("Success", "PDF generated successfully!");
    } catch (error) {
      Alert.alert("Error", "Failed to generate PDF");
      console.error("Generate PDF error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSharePdf = async () => {
    if (!pdfUri) {
      Alert.alert("No PDF", "Please generate a PDF first");
      return;
    }

    setLoading(true);
    try {
      await sharePdf(pdfUri, "my-document.pdf");
    } catch (error) {
      Alert.alert("Error", "Failed to share PDF");
      console.error("Share PDF error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSavePdf = async () => {
    if (!pdfUri) {
      Alert.alert("No PDF", "Please generate a PDF first");
      return;
    }

    setLoading(true);
    try {
      const savedUri = await savePdf(pdfUri, "my-document.pdf");
      Alert.alert("Success", `PDF saved to: ${savedUri}`);
    } catch (error) {
      Alert.alert("Error", "Failed to save PDF");
      console.error("Save PDF error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>PDF Preview</Text>
        <Text style={styles.subtitle}>Generate, share, and save your PDF</Text>
      </View>

      <View style={styles.previewSection}>
        <View style={styles.imagePreview}>
          <Image
            source={{ uri: "https://via.placeholder.com/600" }}
            style={styles.image}
            resizeMode="contain"
          />
          <Text style={styles.previewText}>Document Preview</Text>
        </View>
      </View>

      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={[styles.button, styles.generateButton]}
          onPress={handleGeneratePdf}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="document-text" size={24} color="#fff" />
              <Text style={styles.buttonText}>Generate PDF</Text>
            </>
          )}
        </TouchableOpacity>

        {pdfUri && (
          <>
            <TouchableOpacity
              style={[styles.button, styles.shareButton]}
              onPress={handleSharePdf}
              disabled={loading}
            >
              <Ionicons name="share-outline" size={24} color="#fff" />
              <Text style={styles.buttonText}>Share PDF</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.saveButton]}
              onPress={handleSavePdf}
              disabled={loading}
            >
              <Ionicons name="download-outline" size={24} color="#fff" />
              <Text style={styles.buttonText}>Save PDF</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {pdfUri && (
        <View style={styles.pdfInfo}>
          <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
          <Text style={styles.pdfInfoText}>PDF ready for sharing/saving</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    padding: 20,
  },
  header: {
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
  },
  previewSection: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    marginBottom: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  imagePreview: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: 300,
    borderRadius: 8,
    backgroundColor: "#f0f0f0",
  },
  previewText: {
    marginTop: 20,
    fontSize: 16,
    color: "#666",
    fontStyle: "italic",
  },
  actionsContainer: {
    gap: 16,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
    borderRadius: 12,
    gap: 12,
  },
  generateButton: {
    backgroundColor: "#2196F3",
  },
  shareButton: {
    backgroundColor: "#4CAF50",
  },
  saveButton: {
    backgroundColor: "#FF9800",
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
  pdfInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 20,
    padding: 12,
    backgroundColor: "#e8f5e9",
    borderRadius: 8,
  },
  pdfInfoText: {
    color: "#2e7d32",
    fontSize: 14,
    fontWeight: "500",
  },
});
