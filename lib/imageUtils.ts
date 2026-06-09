/**
 * Compresses an image file and converts it to a Base64 string.
 * @param file The image file to process.
 * @param maxWidth The maximum width of the output image.
 * @param quality The quality of the compression (0 to 1, for formats that support it like JPEG).
 * @returns A Promise that resolves to the Base64 string.
 */
export const compressImage = (
  file: File,
  maxWidth: number = 800,
  quality: number = 0.7,
): Promise<string> => {
  return new Promise((resolve, reject) => {
    // Determine the output format based on the input file type
    const isPng = file.type === "image/png" || file.type === "image/gif";
    const outputFormat = isPng ? "image/png" : "image/jpeg";

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not get canvas context"));
          return;
        }

        // Clear canvas with transparency (useful for PNGs)
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to Base64 with appropriate format
        // Note: quality parameter only affects image/jpeg and image/webp
        const base64 = isPng
          ? canvas.toDataURL(outputFormat)
          : canvas.toDataURL(outputFormat, quality);
        resolve(base64);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};
