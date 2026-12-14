import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const MAX_BYTES = 5 * 1024 * 1024; // 5MB

export function detectImageMime(buf: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buf.length < 12) return null;
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  // WebP: RIFF....WEBP
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return "image/webp";
  }
  return null;
}

export async function saveValidatedUpload(params: {
  file: File;
  subDir: string;
  maxWidth?: number;
  createThumb?: boolean;
}) {
  const arrayBuf = await params.file.arrayBuffer();
  const buf = Buffer.from(arrayBuf);
  if (buf.length === 0 || buf.length > MAX_BYTES) {
    throw new Error("Kích thước ảnh phải từ 1 byte đến 5MB.");
  }

  const mime = detectImageMime(buf);
  if (!mime) {
    throw new Error("Định dạng ảnh không hợp lệ. Chỉ chấp nhận JPEG, PNG hoặc WebP.");
  }

  const id = crypto.randomBytes(8).toString("hex");
  const relBase = `/media/${params.subDir.replace(/^\/+|\/+$/g, "")}`;
  const outDir = path.join(process.cwd(), "public", "media", params.subDir);
  fs.mkdirSync(outDir, { recursive: true });

  const maxW = params.maxWidth || 1200;
  const webpName = `${id}.webp`;
  const avifName = `${id}.avif`;

  await sharp(buf)
    .rotate()
    .resize(maxW, maxW, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84 })
    .toFile(path.join(outDir, webpName));

  await sharp(buf)
    .rotate()
    .resize(maxW, maxW, { fit: "inside", withoutEnlargement: true })
    .avif({ quality: 70 })
    .toFile(path.join(outDir, avifName));

  let thumbUrl: string | null = null;
  if (params.createThumb) {
    const thumbName = `${id}-thumb.webp`;
    await sharp(buf)
      .rotate()
      .resize(400, 400, { fit: "cover" })
      .webp({ quality: 80 })
      .toFile(path.join(outDir, thumbName));
    thumbUrl = `${relBase}/${thumbName}`;
  }

  return {
    url: `${relBase}/${webpName}`,
    webpUrl: `${relBase}/${webpName}`,
    avifUrl: `${relBase}/${avifName}`,
    thumbUrl,
  };
}
