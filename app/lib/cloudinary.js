// app/lib/cloudinary.js
let cloudinaryInstance = null;

function getCloudinary() {
  if (process.env.CLOUDINARY_URL && !process.env.CLOUDINARY_URL.startsWith("cloudinary://")) {
    delete process.env.CLOUDINARY_URL;
  }

  const { v2 } = require("cloudinary");
  cloudinaryInstance = v2;

  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || "").trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();

  if (process.env.CLOUDINARY_URL && process.env.CLOUDINARY_URL.startsWith("cloudinary://")) {
    cloudinaryInstance.config({ secure: true });
  } else if (cloudName && apiKey && apiSecret) {
    cloudinaryInstance.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
  }
  return cloudinaryInstance;
}

export async function uploadToCloudinary(fileData, folder = "a2v_graphics") {
  const cloudinary = getCloudinary();
  const preset = process.env.CLOUDINARY_UPLOAD_PRESET;

  try {
    const options = {
      folder,
      resource_type: "auto",
    };
    if (preset) {
      options.upload_preset = preset;
    }
    const result = await cloudinary.uploader.upload(fileData, options);
    return result;
  } catch (error) {
    if (preset) {
      try {
        console.warn("Attempting unsigned Cloudinary upload with preset:", preset);
        const res = await cloudinary.uploader.unsigned_upload(fileData, preset, { folder });
        return res;
      } catch (unsignedErr) {
        console.warn("Unsigned Cloudinary upload error:", unsignedErr.message || unsignedErr);
      }
    }
    console.warn("Cloudinary API upload error (403/Forbidden): Cloud Name, API Key, or API Secret in .env is invalid or rejected by Cloudinary server.");
    if (typeof fileData === "string" && fileData.startsWith("data:")) {
      console.warn("Returning fallback data URL due to Cloudinary API issue.");
      return { secure_url: fileData, public_id: `fallback-${Date.now()}` };
    }
    throw error;
  }
}

export async function ensureCloudinaryUrl(strOrUrl, folder = "a2v_graphics") {
  if (!strOrUrl || typeof strOrUrl !== "string") return strOrUrl;
  // If it is a Base64 data URL, upload it to Cloudinary first
  if (strOrUrl.startsWith("data:")) {
    try {
      const res = await uploadToCloudinary(strOrUrl, folder);
      if (res && res.secure_url) {
        return res.secure_url;
      }
    } catch (err) {
      console.error("ensureCloudinaryUrl error uploading base64 to Cloudinary:", err);
    }
  }
  return strOrUrl;
}

export default getCloudinary;
