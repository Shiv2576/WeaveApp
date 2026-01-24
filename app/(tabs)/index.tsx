// Import React hooks for state management
import { useState, useEffect } from "react";
// Import React Native components for building UI
import {
  View, // Container for layout
  Text, // Text display component
  StyleSheet, // StyleSheet API for styling
  TouchableOpacity, // Pressable component with opacity feedback
  FlatList, // Performance-optimized list component
  Image, // Image display component
  Dimensions, // Access device screen dimensions
  Alert, // Display native alert dialogs
  ActivityIndicator, // Loading spinner component
} from "react-native";
// Import icon library
import { Ionicons } from "@expo/vector-icons";
// Import router for navigation
import { useRouter } from "expo-router";
// Import custom hook for image picking functionality
import { useImagePicker } from "../../hooks/imagePicker";
// Import PDF service functions
import { generatePdf, sharePdf, savePdf } from "../../services/pdfService";
// Import the separate ImageEditorComponent
import ImageEditorComponent from "../../components/imageEditor";
// Import SavedPdfsComponent to display previously generated PDFs
import SavedPdfsComponent from "../../components/historyPdf";

// Get screen width for responsive design
const { width } = Dimensions.get("window");
// Calculate image size for 3-column grid layout
// width - 48 = screen width minus total padding (12*4)
const imageSize = (width - 48) / 3;

// Main component function
export default function HomeScreen() {
  // Initialize router for navigation
  const router = useRouter();
  // Use custom image picker hook to manage images
  const { images, pickImages, setImages } = useImagePicker();
  // State for loading indicator during async operations
  const [loading, setLoading] = useState(false);
  // State to store generated PDF URI
  const [pdfUri, setPdfUri] = useState<string | null>(null);
  // State to control visibility of ImageEditorComponent modal
  const [editorVisible, setEditorVisible] = useState(false);
  // State to store list of previously saved PDFs
  const [savedPdfs, setSavedPdfs] = useState<any[]>([]);
  // State to track when images are being picked
  const [isPickingImages, setIsPickingImages] = useState(false);

  // Effect to open editor after images are picked
  useEffect(() => {
    if (isPickingImages && images.length > 0) {
      setEditorVisible(true);
      setIsPickingImages(false);
    }
  }, [images, isPickingImages]);

  // Function to remove an image from the list
  const removeImage = (id: string): void => {
    // Show confirmation alert before removal
    Alert.alert("Remove Image", "Are you sure you want to remove this image?", [
      { text: "Cancel", style: "cancel" }, // Cancel button
      {
        text: "Remove",
        style: "destructive", // iOS destructive action (red text)
        onPress: () => {
          // Filter out the image with matching id
          setImages(images.filter((img) => img.id !== id));
          // Clear PDF if image is removed (since PDF depends on images)
          setPdfUri(null);
        },
      },
    ]);
  };

  // Handle opening the image editor
  const handleOpenEditor = async (): Promise<void> => {
    try {
      setIsPickingImages(true);
      // Clear previous images before picking new ones
      setImages([]);
      // Open image picker and wait for it to complete
      await pickImages();
      // Note: The useEffect above will handle opening the editor
      // when images are populated
    } catch (error) {
      console.error("Error picking images:", error);
      setIsPickingImages(false);
      Alert.alert("Error", "Failed to pick images");
    }
  };

  // Alternative approach: Open editor directly if there are already images
  const handleEditExistingImages = (): void => {
    if (images && images.length > 0) {
      setEditorVisible(true);
    } else {
      handleOpenEditor();
    }
  };

  // Handle PDF generation from ImageEditorComponent
  const handleGeneratePdfFromEditor = async (
    editedImages: any,
  ): Promise<void> => {
    // Validate that at least one image is selected
    if (editedImages.length === 0) {
      Alert.alert("No Images", "Please select at least one image");
      return; // Exit early if no images
    }

    setLoading(true); // Show loading indicator
    try {
      // Transform ImageItem objects to match EditedImage type expected by generatePdf
      const pdfImages = editedImages.map((img: any) => ({
        uri: img.uri,
        id: img.id,
        fileName: img.fileName,
        width: img.width,
        height: img.height,
        rotation: img.rotation || 0,
      }));

      // Call PDF generation service
      const uri = await generatePdf(pdfImages);
      setPdfUri(uri); // Store generated PDF URI in state
      Alert.alert("Success", "PDF generated successfully!");

      // Create new PDF object with metadata
      const newPdf = {
        id: Date.now().toString(), // Unique ID based on timestamp
        name: `Document-${Date.now()}.pdf`, // Filename with timestamp
        date: new Date().toLocaleDateString(), // Current date formatted
        size: "0 MB", // TODO: Get actual file size
        uri: uri, // Store PDF URI for sharing
      };

      // Add new PDF to saved PDFs list
      setSavedPdfs((prev) => [newPdf, ...prev]);

      setEditorVisible(false); // Close editor modal
      setImages([]); // Clear selected images
    } catch (error: any) {
      // Handle errors during PDF generation
      Alert.alert("Error", error.message || "Failed to generate PDF");
      console.error("Generate PDF error:", error); // Log error for debugging
    } finally {
      setLoading(false); // Hide loading indicator
    }
  };

  // Async function to share generated PDF
  const handleSharePdf = async (): Promise<void> => {
    // Check if PDF has been generated
    if (!pdfUri) {
      Alert.alert("No PDF", "Please generate a PDF first");
      return;
    }

    setLoading(true);
    try {
      // Call share service with PDF URI and filename
      await sharePdf(pdfUri, "my-document.pdf");
      Alert.alert("Success", "PDF shared successfully!");
    } catch (error) {
      Alert.alert("Error", "Failed to share PDF");
      console.error("Share PDF error:", error);
    } finally {
      setLoading(false);
    }
  };

  // Async function to share a saved PDF from the list
  const handleShareSavedPdf = async (
    pdfId: string,
    pdfUri: string | undefined,
  ): Promise<void> => {
    // Validate PDF URI exists
    if (!pdfUri) {
      Alert.alert("Error", "PDF URI not found");
      return;
    }

    setLoading(true);
    try {
      // Call share service with PDF URI
      await sharePdf(pdfUri, "document.pdf");
      Alert.alert("Success", "PDF shared successfully!");
    } catch (error) {
      Alert.alert("Error", "Failed to share PDF");
      console.error("Share PDF error:", error);
    } finally {
      setLoading(false);
    }
  };

  // Delete a saved PDF from the list
  const handleDeleteSavedPdf = (pdfId: string): void => {
    // Remove PDF from savedPdfs list by filtering out matching ID
    setSavedPdfs((prev) => prev.filter((pdf) => pdf.id !== pdfId));
    Alert.alert("Success", "PDF deleted successfully!");
  };

  // Async function to save PDF to device storage
  const handleSavePdf = async (): Promise<void> => {
    // Check if PDF has been generated
    if (!pdfUri) {
      Alert.alert("No PDF", "Please generate a PDF first");
      return;
    }

    setLoading(true);
    try {
      // Call save service with PDF URI and filename
      const savedUri = await savePdf(pdfUri, "my-document.pdf");
      Alert.alert("Success", "PDF saved successfully!");
      console.log("Saved at:", savedUri); // Log save location for debugging
    } catch (error) {
      Alert.alert("Error", "Failed to save PDF");
      console.error("Save PDF error:", error);
    } finally {
      setLoading(false);
    }
  };

  // Main component JSX
  return (
    <View style={styles.container}>
      {/* Background: SavedPdfsComponent showing previously generated PDFs */}
      <SavedPdfsComponent
        pdfs={savedPdfs}
        onShare={handleShareSavedPdf}
        onDelete={handleDeleteSavedPdf}
        loading={loading}
      />

      {/* Floating action button to add images and open editor */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={handleOpenEditor}
        disabled={loading || isPickingImages}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Image Editor Component Modal */}
      <ImageEditorComponent
        visible={editorVisible}
        images={images}
        onClose={() => {
          setEditorVisible(false);
          setIsPickingImages(false);
        }}
        onGeneratePdf={handleGeneratePdfFromEditor}
        loading={loading}
      />

      {/* Display current images if any */}
      {images.length > 0 && !editorVisible && (
        <View style={styles.imagesPreview}>
          <Text style={styles.previewTitle}>Selected Images</Text>
          <FlatList
            data={images}
            numColumns={3}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.imageContainer}>
                <Image source={{ uri: item.uri }} style={styles.image} />
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => removeImage(item.id)}
                >
                  <Ionicons name="close-circle" size={24} color="#ff4444" />
                </TouchableOpacity>
              </View>
            )}
            contentContainerStyle={styles.gridContainer}
          />
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => setEditorVisible(true)}
            disabled={loading}
          >
            <Ionicons name="create-outline" size={20} color="#fff" />
            <Text style={styles.editButtonText}>Edit Images</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// StyleSheet for component styling
const styles = StyleSheet.create({
  container: {
    flex: 1, // Take full screen
    backgroundColor: "#f5f5f5", // Light gray background
  },
  emptyContainer: {
    flex: 1, // Take full available space
    justifyContent: "center", // Center vertically
    alignItems: "center", // Center horizontally
    padding: 20, // Internal padding
  },
  emptyText: {
    fontSize: 20,
    fontWeight: "600", // Semi-bold
    color: "#333", // Dark gray text
    marginTop: 16, // Space above text
  },
  emptySubtext: {
    fontSize: 14,
    color: "#666", // Medium gray text
    marginTop: 8, // Space above text
    textAlign: "center", // Center align text
  },
  content: {
    flex: 1, // Take full available space
  },
  header: {
    flexDirection: "row", // Horizontal layout
    justifyContent: "space-between", // Space items evenly
    alignItems: "center", // Center vertically
    padding: 16, // Internal padding
    backgroundColor: "#fff", // White background
    borderBottomWidth: 1, // Bottom border
    borderBottomColor: "#e0e0e0", // Light gray border
  },
  countText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  pdfBadge: {
    flexDirection: "row", // Horizontal layout
    alignItems: "center", // Center vertically
    backgroundColor: "#e8f5e9", // Light green background
    paddingHorizontal: 12, // Horizontal padding
    paddingVertical: 6, // Vertical padding
    borderRadius: 16, // Pill-shaped corners
    gap: 6, // Space between icon and text
  },
  pdfBadgeText: {
    color: "#2e7d32", // Dark green text
    fontSize: 12,
    fontWeight: "500", // Medium weight
  },
  imagesPreview: {
    position: "absolute",
    bottom: 140,
    left: 16,
    right: 16,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
  },
  gridContainer: {
    padding: 12, // Internal padding for grid
  },
  imageContainer: {
    margin: 4, // Space around each image
    position: "relative", // For absolute positioning of remove button
  },
  image: {
    width: imageSize, // Dynamic width based on screen
    height: imageSize, // Square images
    borderRadius: 8, // Rounded corners
    backgroundColor: "#e0e0e0", // Placeholder color
  },
  removeButton: {
    position: "absolute", // Position relative to imageContainer
    top: -8, // Offset above top edge
    right: -8, // Offset beyond right edge
    backgroundColor: "#fff", // White background
    borderRadius: 12, // Circular button
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2196F3",
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    gap: 8,
  },
  editButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  pdfActions: {
    paddingHorizontal: 16, // Horizontal padding
    paddingVertical: 12, // Vertical padding
    backgroundColor: "#fff", // White background
    borderTopWidth: 1, // Top border
    borderTopColor: "#e0e0e0", // Light gray border
  },
  pdfButton: {
    flexDirection: "row", // Horizontal layout
    alignItems: "center", // Center vertically
    justifyContent: "center", // Center horizontally
    padding: 14, // Internal padding
    borderRadius: 10, // Rounded corners
    gap: 8, // Space between icon and text
    flex: 1, // Take available space
  },
  generateButton: {
    backgroundColor: "#2196F3", // Blue color (Material Design)
    marginBottom: 10, // Space below button
  },
  shareSaveContainer: {
    flexDirection: "row", // Horizontal layout
    gap: 10, // Space between buttons
  },
  shareButton: {
    backgroundColor: "#4CAF50", // Green color
    flex: 1, // Equal width
  },
  saveButton: {
    backgroundColor: "#FF9800", // Orange color
    flex: 1, // Equal width
  },
  pdfButtonText: {
    color: "#fff", // White text
    fontSize: 16,
    fontWeight: "600",
  },
  nextButton: {
    flexDirection: "row", // Horizontal layout
    alignItems: "center", // Center vertically
    justifyContent: "center", // Center horizontally
    backgroundColor: "#007AFF", // iOS blue
    margin: 16, // External margin
    padding: 16, // Internal padding
    borderRadius: 12, // Rounded corners
    gap: 8, // Space between text and icon
  },
  nextButtonText: {
    color: "#fff", // White text
    fontSize: 16,
    fontWeight: "600",
  },
  addButton: {
    position: "absolute", // Floating button
    bottom: 80, // Position from bottom
    right: 20, // Position from right
    width: 56, // Fixed width
    height: 56, // Fixed height (square)
    borderRadius: 28, // Perfect circle (half of width/height)
    backgroundColor: "#007AFF", // iOS blue
    justifyContent: "center", // Center icon vertically
    alignItems: "center", // Center icon horizontally
    elevation: 4, // Android shadow
    shadowColor: "#000", // iOS shadow color
    shadowOffset: { width: 0, height: 2 }, // iOS shadow offset
    shadowOpacity: 0.25, // iOS shadow opacity
    shadowRadius: 4, // iOS shadow blur
  },
});
