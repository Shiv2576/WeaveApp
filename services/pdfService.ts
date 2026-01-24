import * as Print from "expo-print";
import * as FileSystem from "expo-file-system/legacy"; // IMPORTANT: Use legacy API
import * as Sharing from "expo-sharing";
import { EditedImage } from "../types";

// Helper function to sanitize filenames
const sanitizeFileName = (fileName: string): string => {
  let sanitized = fileName;

  // Ensure it ends with .pdf (case-insensitive)
  if (!sanitized.toLowerCase().endsWith(".pdf")) {
    sanitized += ".pdf";
  }

  // Remove invalid characters for filenames
  sanitized = sanitized.replace(/[<>:"/\\|?*\x00-\x1F]/g, "_");

  // Remove leading/trailing spaces and dots
  sanitized = sanitized.trim().replace(/^\.+|\.+$/g, "");

  // Limit length to prevent issues
  const maxLength = 100;
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }

  // If name becomes empty after sanitization, use default
  if (sanitized === ".pdf" || sanitized.trim() === "") {
    return `document-${Date.now()}.pdf`;
  }

  return sanitized;
};

// Helper function to safely get file size from FileInfo
const getSafeFileSize = (fileInfo: any): string => {
  if (fileInfo.exists && fileInfo.size !== undefined) {
    const sizeInMB = (fileInfo.size / (1024 * 1024)).toFixed(2);
    return `${sizeInMB} MB`;
  }
  return "Unknown size";
};

// Update generatePdf to accept a custom PDF name
export const generatePdf = async (
  images: EditedImage[],
  pdfName?: string,
): Promise<string> => {
  try {
    console.log("Starting PDF generation with", images.length, "images");

    if (images.length === 0) {
      throw new Error("No images to generate PDF");
    }

    // Convert images to base64 for PDF generation
    const htmlImages = await Promise.all(
      images.map(async (img, index) => {
        try {
          console.log(`Processing image ${index + 1}:`, img.uri);

          // For file:// URIs from image picker, convert to base64
          // NOTE: Using string encoding for legacy API
          const base64 = await FileSystem.readAsStringAsync(img.uri, {
            encoding: "base64", // Use string instead of enum for legacy API
          });

          // Determine image type from URI or default to jpeg
          let mimeType = "image/jpeg";
          if (img.uri.toLowerCase().includes(".png")) {
            mimeType = "image/png";
          } else if (img.uri.toLowerCase().includes(".gif")) {
            mimeType = "image/gif";
          } else if (img.uri.toLowerCase().includes(".webp")) {
            mimeType = "image/webp";
          }

          return `data:${mimeType};base64,${base64}`;
        } catch (error) {
          console.error(`Error processing image ${index + 1}:`, error);
          // Return a placeholder if image conversion fails
          return "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDEwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjEwMCIgaGVpZ2h0PSIxMDAiIGZpbGw9IiNGRkYiLz48dGV4dCB4PSI1MCIgeT0iNTAiIGZvbnQtc2l6ZT0iMTIiIGZpbGw9IiMwMDAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGRvbWluYW50LWJhc2VsaW5lPSJtaWRkbGUiPkltYWdlIEVycm9yPC90ZXh0Pjwvc3ZnPg==";
        }
      }),
    );

    // Filter out any failed images
    const validImages = htmlImages.filter(
      (img) => img && img.startsWith("data:image"),
    );

    if (validImages.length === 0) {
      throw new Error("Failed to process any images for PDF");
    }

    console.log(`Successfully processed ${validImages.length} images`);

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body {
              margin: 0;
              padding: 20px;
            }
            .page {
              page-break-after: always;
              display: flex;
              justify-content: center;
              align-items: center;
              height: 95vh;
            }
            img {
              max-width: 90%;
              max-height: 85vh;
              object-fit: contain;
            }
          </style>
        </head>
        <body>
          ${validImages
            .map(
              (imgSrc) => `
            <div class="page">
              <img src="${imgSrc}" />
            </div>
          `,
            )
            .join("")}
        </body>
      </html>
    `;

    // Generate PDF
    const { uri } = await Print.printToFileAsync({
      html: htmlContent,
      base64: false,
    });

    console.log("PDF successfully generated at:", uri);

    // If a custom name is provided, rename the file
    if (pdfName) {
      const cleanFileName = sanitizeFileName(pdfName);
      const newUri = FileSystem.documentDirectory + cleanFileName;

      // Copy the file to new location with custom name
      await FileSystem.copyAsync({
        from: uri,
        to: newUri,
      });

      // Optionally delete the original file with default name
      try {
        await FileSystem.deleteAsync(uri);
      } catch (deleteError) {
        console.log("Could not delete original file:", deleteError);
      }

      // Get the actual file size
      const fileInfo = await FileSystem.getInfoAsync(newUri);
      if (fileInfo.exists) {
        console.log("PDF size:", fileInfo.size, "bytes");
      }

      console.log("PDF renamed to:", newUri);
      return newUri;
    }

    // Get the actual file size for the default named file too
    const fileInfo = await FileSystem.getInfoAsync(uri);
    if (fileInfo.exists) {
      console.log("PDF size:", fileInfo.size, "bytes");
    }

    return uri;
  } catch (error: any) {
    console.error("Error generating PDF:", error);
    throw new Error(`Failed to generate PDF: ${error.message}`);
  }
};

export const sharePdf = async (
  pdfUri: string,
  fileName: string = "document.pdf",
): Promise<void> => {
  try {
    // Clean up filename
    const cleanFileName = sanitizeFileName(fileName);

    // Use cache directory for temporary storage
    const newUri = FileSystem.cacheDirectory + cleanFileName;

    // Copy the file
    await FileSystem.copyAsync({
      from: pdfUri,
      to: newUri,
    });

    // Share the PDF
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(newUri, {
        mimeType: "application/pdf",
        dialogTitle: "Share PDF",
        UTI: "com.adobe.pdf",
      });
    } else {
      alert("Sharing is not available on this device");
    }
  } catch (error) {
    console.error("Error sharing PDF:", error);
    throw error;
  }
};

export const savePdf = async (
  pdfUri: string,
  fileName: string = "document.pdf",
): Promise<string> => {
  try {
    // Clean up filename
    const cleanFileName = sanitizeFileName(fileName);

    // Use document directory for persistent storage
    const saveUri = FileSystem.documentDirectory + cleanFileName;

    // Copy the file
    await FileSystem.copyAsync({
      from: pdfUri,
      to: saveUri,
    });

    console.log("PDF saved with custom name:", saveUri);
    return saveUri;
  } catch (error) {
    console.error("Error saving PDF:", error);
    throw error;
  }
};

// Additional helper function to get file info
export const getPdfFileInfo = async (
  pdfUri: string,
): Promise<{
  uri: string;
  size: number;
  modificationTime: number;
  filename: string;
  sizeFormatted: string;
}> => {
  try {
    const fileInfo = await FileSystem.getInfoAsync(pdfUri);

    // Check if file exists before accessing size
    if (!fileInfo.exists) {
      throw new Error("PDF file not found");
    }

    // Now TypeScript knows fileInfo.exists is true, so size is available
    return {
      uri: pdfUri,
      size: fileInfo.size, // This is now safe
      modificationTime: fileInfo.modificationTime,
      filename: pdfUri.split("/").pop() || "document.pdf",
      sizeFormatted: getSafeFileSize(fileInfo),
    };
  } catch (error) {
    console.error("Error getting PDF info:", error);
    throw error;
  }
};

// Function to list all PDFs in document directory
export const listAllPdfs = async (): Promise<
  Array<{
    id: string;
    name: string;
    uri: string;
    size: string;
    date: string;
  }>
> => {
  try {
    const files = await FileSystem.readDirectoryAsync(
      FileSystem.documentDirectory!,
    );

    const pdfFiles = files.filter((file) =>
      file.toLowerCase().endsWith(".pdf"),
    );

    return await Promise.all(
      pdfFiles.map(async (file) => {
        const fileUri = FileSystem.documentDirectory + file;
        const fileInfo = await FileSystem.getInfoAsync(fileUri);

        // Check if file exists before accessing size
        if (fileInfo.exists) {
          return {
            id: file,
            name: file,
            uri: fileUri,
            size: getSafeFileSize(fileInfo),
            date: fileInfo.modificationTime
              ? new Date(fileInfo.modificationTime).toLocaleDateString()
              : "Unknown",
          };
        } else {
          // Handle case where file doesn't exist
          return {
            id: file,
            name: file,
            uri: fileUri,
            size: "Unknown",
            date: "Unknown",
          };
        }
      }),
    );
  } catch (error) {
    console.error("Error listing PDFs:", error);
    return [];
  }
};

// Delete a PDF file
export const deletePdfFile = async (pdfUri: string): Promise<boolean> => {
  try {
    await FileSystem.deleteAsync(pdfUri);
    return true;
  } catch (error) {
    console.error("Error deleting PDF:", error);
    throw error;
  }
};

// Get file size helper
export const getFileSize = async (fileUri: string): Promise<string> => {
  try {
    const fileInfo = await FileSystem.getInfoAsync(fileUri);

    if (fileInfo.exists && fileInfo.size !== undefined) {
      const sizeInBytes = fileInfo.size;
      const sizeInMB = (sizeInBytes / (1024 * 1024)).toFixed(2);
      return `${sizeInMB} MB`;
    }

    return "Unknown size";
  } catch (error) {
    console.error("Error getting file size:", error);
    return "Unknown size";
  }
};

// Check if file exists
export const checkFileExists = async (fileUri: string): Promise<boolean> => {
  try {
    const fileInfo = await FileSystem.getInfoAsync(fileUri);
    return fileInfo.exists;
  } catch (error) {
    console.error("Error checking file existence:", error);
    return false;
  }
};

// Create a unique filename with timestamp
export const createUniqueFileName = (baseName: string = "document"): string => {
  const now = new Date();
  const timestamp = now.getTime();
  const dateStr = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, "0")}-${now.getDate().toString().padStart(2, "0")}`;
  const timeStr = `${now.getHours().toString().padStart(2, "0")}${now.getMinutes().toString().padStart(2, "0")}${now.getSeconds().toString().padStart(2, "0")}`;

  return `${baseName}-${dateStr}-${timeStr}.pdf`;
};
