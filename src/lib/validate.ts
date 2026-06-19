export type ValidationResult =
  | { valid: true }
  | { valid: false; error: string };

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function getMaxFileSizeBytes(): number {
  const raw = process.env.MAX_FILE_SIZE_MB;
  const parsed = raw ? Number(raw) : NaN;
  const mb = Number.isFinite(parsed) && parsed > 0 ? parsed : 10;
  return mb * 1024 * 1024;
}

export function validateUpload(file: File): ValidationResult {
  if (!file.name || file.name.trim() === "") {
    return { valid: false, error: "Filename is required" };
  }

  const maxBytes = getMaxFileSizeBytes();
  if (file.size > maxBytes) {
    const mb = maxBytes / (1024 * 1024);
    return { valid: false, error: `File exceeds maximum size of ${mb}MB` };
  }

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return {
      valid: false,
      error: `Unsupported file type: ${file.type || "unknown"}`,
    };
  }

  return { valid: true };
}
