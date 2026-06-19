import sharp from "sharp";

const MAX_DIMENSION = 1920;
const WEBP_QUALITY = 82;

export type ProcessedImage = {
  buffer: Buffer;
  size: number;
};

export async function processImage(buffer: Buffer): Promise<ProcessedImage> {
  const output = await sharp(buffer)
    .rotate()
    .resize({
      width: MAX_DIMENSION,
      height: MAX_DIMENSION,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer();

  return { buffer: output, size: output.byteLength };
}
