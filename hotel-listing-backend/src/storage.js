// Image storage: files are saved in uploads/ (inside the project folder).
// Data lives in PostgreSQL, see src/db.js.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const UPLOAD_DIR = path.join(ROOT, "uploads");

const TYPES = [
  { ext: ".jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    ext: ".png",
    test: (b) =>
      b
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    ext: ".webp",
    test: (b) =>
      b.toString("ascii", 0, 4) === "RIFF" &&
      b.toString("ascii", 8, 12) === "WEBP",
  },
  {
    ext: ".avif",
    test: (b) =>
      b.toString("ascii", 4, 8) === "ftyp" &&
      ["avif", "avis"].includes(b.toString("ascii", 8, 12)),
  },
];

// Returns ".jpg" / ".png" / ... based on the actual bytes, or null
function detectExt(buffer) {
  if (!buffer || buffer.length < 12) return null;
  return TYPES.find((t) => t.test(buffer))?.ext ?? null;
}

// Validate ALL files first, then write. A bad 3rd file won't leave 2 orphans on disk.
async function saveImages(files = []) {
  const checked = files.map((file) => {
    const ext = detectExt(file.buffer);
    if (!ext) {
      throw Object.assign(
        new Error(
          `${file.originalname} is not a valid JPG, PNG, WebP or AVIF image`,
        ),
        { status: 400 },
      );
    }
    return { file, ext };
  });

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const urls = [];
  for (const { file, ext } of checked) {
    // extension comes from the detected type, never from originalname
    const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, name), file.buffer);
    urls.push(`/uploads/${name}`);
  }
  return urls;
}

async function deleteImages(urls = []) {
  for (const value of urls.filter(Boolean)) {
    try {
      const pathname = new URL(value, "http://localhost").pathname;
      const match = pathname.match(/^\/uploads\/([^/]+)$/);
      if (match) {
        fs.rmSync(path.join(UPLOAD_DIR, match[1]), { force: true });
      }
    } catch (err) {
      console.error("Could not delete image:", err.message);
    }
  }
}

module.exports = { saveImages, deleteImages, UPLOAD_DIR };
