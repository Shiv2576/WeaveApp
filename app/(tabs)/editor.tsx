// Import React's useState hook for managing component state
import { useState } from "react";
// Import React Native components for building the UI
import {
  View, // Container component for layout
  Text, // For displaying text
  StyleSheet, // For creating stylesheets
  TouchableOpacity, // For touchable elements with opacity feedback
  Image, // For displaying images
  Dimensions, // For getting device screen dimensions
  ScrollView, // For scrollable content area
  TextInput, // For text input fields
  Alert, // For showing alert dialogs
} from "react-native";
// Import icon library from Expo
import { Ionicons } from "@expo/vector-icons";
// Import router for navigation between screens
import { useRouter } from "expo-router";
// Import custom image manipulation services
import { cropImage, resizeImage } from "../../services/imageServices";

// Get device screen dimensions for responsive design
const { width, height } = Dimensions.get("window");

// Main component function
export default function EditorScreen() {
  // Initialize router for navigation
  const router = useRouter();

  // State variables with TypeScript-like type annotations:
  // - selectedImage: stores the URI of the currently selected image (string or null)
  // - resizeWidth/resizeHeight: store user input for resizing dimensions as strings
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [resizeWidth, setResizeWidth] = useState("");
  const [resizeHeight, setResizeHeight] = useState("");

  // Async function to handle image cropping
  const handleCrop = async () => {
    // Check if an image is selected
    if (!selectedImage) {
      Alert.alert("No Image", "Please select an image to crop");
      return; // Exit early if no image
    }

    try {
      // Call cropImage service with hardcoded values for demo
      // In a real app, you might let users select crop area interactively
      const result = await cropImage(selectedImage, {
        originX: 100, // Starting X coordinate
        originY: 100, // Starting Y coordinate
        width: 500, // Crop width
        height: 500, // Crop height
      });
      // Update state with the new cropped image URI
      setSelectedImage(result.uri);
      Alert.alert("Success", "Image cropped successfully");
    } catch (error) {
      // Handle any errors during cropping
      Alert.alert("Error", "Failed to crop image");
    }
  };

  // Async function to handle image resizing
  const handleResize = async () => {
    // Check if an image is selected
    if (!selectedImage) {
      Alert.alert("No Image", "Please select an image to resize");
      return;
    }

    // Parse input strings to integers
    const w = parseInt(resizeWidth);
    const h = parseInt(resizeHeight);

    // Validate the parsed dimensions
    if (!w || !h || w <= 0 || h <= 0) {
      Alert.alert("Invalid Size", "Please enter valid dimensions");
      return;
    }

    try {
      // Call resizeImage service with user-provided dimensions
      const result = await resizeImage(selectedImage, {
        width: w,
        height: h,
      });
      // Update state with the resized image URI
      setSelectedImage(result.uri);
      Alert.alert("Success", "Image resized successfully");
    } catch (error) {
      // Handle any errors during resizing
      Alert.alert("Error", "Failed to resize image");
    }
  };

  // Main component JSX return
  return (
    // ScrollView allows content to be scrollable if it exceeds screen height
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        {/* Image preview section */}
        <View style={styles.imagePreview}>
          {/* Conditional rendering: show image if selected, otherwise show placeholder */}
          {selectedImage ? (
            // Image component to display the selected image
            <Image
              source={{ uri: selectedImage }} // Load image from URI
              style={styles.image} // Apply styling
            />
          ) : (
            // Placeholder shown when no image is selected
            <View style={styles.placeholder}>
              <Ionicons name="image-outline" size={60} color="#ccc" />
              <Text style={styles.placeholderText}>
                Select an image from the Images tab
              </Text>
            </View>
          )}
        </View>

        {/* Controls section containing all editing options */}
        <View style={styles.controls}>
          {/* Crop section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Crop Image</Text>
            <Text style={styles.sectionDesc}>Apply center crop (500x500)</Text>
            {/* Touchable button for cropping */}
            <TouchableOpacity
              style={styles.button}
              onPress={handleCrop} // Calls handleCrop function when pressed
              disabled={!selectedImage} // Disable button if no image selected
            >
              <Ionicons name="crop" size={20} color="#fff" />
              <Text style={styles.buttonText}>Crop Image</Text>
            </TouchableOpacity>
          </View>

          {/* Visual divider between sections */}
          <View style={styles.divider} />

          {/* Resize section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Resize Image</Text>
            {/* Row containing width and height inputs */}
            <View style={styles.inputRow}>
              {/* Width input container */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Width</Text>
                <TextInput
                  style={styles.input}
                  placeholder="800" // Hint text
                  keyboardType="number-pad" // Shows numeric keyboard
                  value={resizeWidth} // Controlled component value
                  onChangeText={setResizeWidth} // Update state on change
                />
              </View>
              {/* Multiplication symbol separator */}
              <Text style={styles.inputSeparator}>×</Text>
              {/* Height input container */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Height</Text>
                <TextInput
                  style={styles.input}
                  placeholder="600"
                  keyboardType="number-pad"
                  value={resizeHeight}
                  onChangeText={setResizeHeight}
                />
              </View>
            </View>
            {/* Resize button */}
            <TouchableOpacity
              style={styles.button}
              onPress={handleResize}
              disabled={!selectedImage}
            >
              <Ionicons name="resize" size={20} color="#fff" />
              <Text style={styles.buttonText}>Resize Image</Text>
            </TouchableOpacity>
          </View>

          {/* Another visual divider */}
          <View style={styles.divider} />

          {/* Primary action button to navigate to PDF preview */}
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push("/preview")} // Navigate to preview screen
          >
            <Text style={styles.primaryButtonText}>Continue to PDF</Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

// StyleSheet.create creates an optimized stylesheet object
const styles = StyleSheet.create({
  container: {
    flex: 1, // Take all available space
    backgroundColor: "#f5f5f5", // Light gray background
  },
  content: {
    flex: 1, // Fill available space in parent
  },
  imagePreview: {
    backgroundColor: "#fff", // White background for the preview area
    padding: 16, // Internal spacing
    alignItems: "center", // Center children horizontally
  },
  image: {
    width: width - 32, // Full width minus padding (16*2)
    height: 300, // Fixed height
    borderRadius: 12, // Rounded corners
    resizeMode: "contain", // Fit image within bounds, maintain aspect ratio
    backgroundColor: "#f0f0f0", // Background color while loading
  },
  placeholder: {
    width: width - 32,
    height: 300,
    borderRadius: 12,
    backgroundColor: "#f0f0f0",
    justifyContent: "center", // Center children vertically
    alignItems: "center", // Center children horizontally
    borderWidth: 2, // Dashed border thickness
    borderColor: "#e0e0e0", // Border color
    borderStyle: "dashed", // Dashed line style
  },
  placeholderText: {
    marginTop: 12, // Space above text
    color: "#999", // Medium gray color
    fontSize: 14,
    textAlign: "center", // Center text alignment
  },
  controls: {
    padding: 16, // Internal spacing around controls
  },
  section: {
    marginBottom: 16, // Space below each section
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600", // Semi-bold (similar to 'semibold')
    color: "#333", // Dark gray text
    marginBottom: 4, // Small space below title
  },
  sectionDesc: {
    fontSize: 14,
    color: "#666", // Medium-dark gray
    marginBottom: 12, // Space above button
  },
  button: {
    flexDirection: "row", // Arrange icon and text horizontally
    alignItems: "center", // Center vertically
    justifyContent: "center", // Center horizontally
    backgroundColor: "#007AFF", // iOS blue color
    padding: 14, // Internal button padding
    borderRadius: 10, // Rounded corners
    gap: 8, // Space between icon and text (React Native 0.71+)
  },
  buttonText: {
    color: "#fff", // White text
    fontSize: 16,
    fontWeight: "600",
  },
  divider: {
    height: 1, // Thin line
    backgroundColor: "#e0e0e0", // Light gray color
    marginVertical: 20, // Space above and below
  },
  inputRow: {
    flexDirection: "row", // Arrange inputs horizontally
    alignItems: "center", // Center vertically in row
    marginBottom: 12, // Space below inputs
  },
  inputContainer: {
    flex: 1, // Each container takes equal space
  },
  inputLabel: {
    fontSize: 14,
    color: "#666",
    marginBottom: 6, // Space between label and input
  },
  input: {
    backgroundColor: "#fff", // White background
    borderWidth: 1, // Border thickness
    borderColor: "#ddd", // Light border color
    borderRadius: 8, // Slightly rounded corners
    padding: 12, // Internal text padding
    fontSize: 16,
  },
  inputSeparator: {
    fontSize: 20,
    color: "#999",
    marginHorizontal: 12, // Space on left and right of "×"
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#34C759", // iOS green color
    padding: 16, // Slightly more padding than regular buttons
    borderRadius: 12, // More rounded corners
    gap: 8,
    marginTop: 8, // Space above button
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
