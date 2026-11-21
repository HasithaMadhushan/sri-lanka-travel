import "server-only";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";

export function cloudinaryClient() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) return null;
  cloudinary.config({ cloud_name: CLOUDINARY_CLOUD_NAME, api_key: CLOUDINARY_API_KEY, api_secret: CLOUDINARY_API_SECRET, secure: true });
  return cloudinary;
}

export function photoFormat(bytes: Buffer) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export async function uploadPhoto(client: NonNullable<ReturnType<typeof cloudinaryClient>>, bytes: Buffer) {
  return new Promise<UploadApiResponse>((resolve, reject) => {
    client.uploader.upload_stream({
      resource_type: "image", allowed_formats: ["jpg", "png", "webp"],
      folder: "travel", overwrite: false, unique_filename: true, timeout: 30_000,
    }, (error, result) => {
      if (error || !result) reject(error || new Error("Image upload returned no result."));
      else resolve(result);
    }).end(bytes);
  });
}
