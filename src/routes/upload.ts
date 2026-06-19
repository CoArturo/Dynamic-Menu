import { randomUUID } from "node:crypto";
import { authMiddleware } from "../middleware/auth";
import { validateUpload } from "../lib/validate";
import { processImage } from "../lib/process";
import {
  uploadToR2,
  deleteFromR2,
  listObjectKeys,
  deleteManyFromR2,
  getPublicUrl,
} from "../lib/r2";

const MENU_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const CATALOGOS_FOLDER = "catalogos";

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function buildKey(prefix: string): string {
  return `${prefix}/${Date.now()}-${randomUUID()}.webp`;
}

type FormLike = Awaited<ReturnType<Request["formData"]>>;

async function readImageFromForm(
  form: FormLike,
): Promise<
  | { ok: true; buffer: Buffer; size: number }
  | { ok: false; status: number; error: string }
> {
  const entry = form.get("file");
  if (!(entry instanceof File)) {
    return { ok: false, status: 400, error: "Missing 'file' field" };
  }

  const validation = validateUpload(entry);
  if (!validation.valid) {
    return { ok: false, status: 400, error: validation.error };
  }

  const inputBuffer = Buffer.from(await entry.arrayBuffer());
  const processed = await processImage(inputBuffer);
  return { ok: true, buffer: processed.buffer, size: processed.size };
}

export async function handleUploadLogo(req: Request): Promise<Response> {
  return authMiddleware(req, async ({ user }) => {
    try {
      const form = await req.formData();
      const image = await readImageFromForm(form);
      if (!image.ok) return json({ error: image.error }, image.status);

      const logoPrefix = `${user.id}/logo/`;
      const key = buildKey(`${user.id}/logo`);
      await uploadToR2(key, image.buffer, "image/webp");

      try {
        const existing = await listObjectKeys(logoPrefix);
        const stale = existing.filter((k) => k !== key);
        if (stale.length > 0) await deleteManyFromR2(stale);
      } catch (cleanupErr) {
        console.error("[logo:upload] cleanup failed:", cleanupErr);
      }

      return json({ url: getPublicUrl(key), key, size: image.size }, 200);
    } catch (err) {
      console.error("[logo:upload] internal error:", err);
      return json({ error: "Internal Server Error" }, 500);
    }
  });
}

export async function handleDeleteLogo(req: Request): Promise<Response> {
  return authMiddleware(req, async ({ user }) => {
    try {
      const logoPrefix = `${user.id}/logo/`;
      const existing = await listObjectKeys(logoPrefix);
      if (existing.length > 0) await deleteManyFromR2(existing);
      return json({ deleted: true }, 200);
    } catch (err) {
      console.error("[logo:delete] internal error:", err);
      return json({ error: "Internal Server Error" }, 500);
    }
  });
}

export async function handleUploadBanner(req: Request): Promise<Response> {
  return authMiddleware(req, async ({ user }) => {
    try {
      const form = await req.formData();
      const image = await readImageFromForm(form);
      if (!image.ok) return json({ error: image.error }, image.status);

      const bannerPrefix = `${user.id}/banner/`;
      const key = buildKey(`${user.id}/banner`);
      await uploadToR2(key, image.buffer, "image/webp");

      try {
        const existing = await listObjectKeys(bannerPrefix);
        const stale = existing.filter((k) => k !== key);
        if (stale.length > 0) await deleteManyFromR2(stale);
      } catch (cleanupErr) {
        console.error("[banner:upload] cleanup failed:", cleanupErr);
      }

      return json({ url: getPublicUrl(key), key, size: image.size }, 200);
    } catch (err) {
      console.error("[banner:upload] internal error:", err);
      return json({ error: "Internal Server Error" }, 500);
    }
  });
}

export async function handleDeleteBanner(req: Request): Promise<Response> {
  return authMiddleware(req, async ({ user }) => {
    try {
      const bannerPrefix = `${user.id}/banner/`;
      const existing = await listObjectKeys(bannerPrefix);
      if (existing.length > 0) await deleteManyFromR2(existing);
      return json({ deleted: true }, 200);
    } catch (err) {
      console.error("[banner:delete] internal error:", err);
      return json({ error: "Internal Server Error" }, 500);
    }
  });
}

export async function handleUploadMenu(req: Request): Promise<Response> {
  return authMiddleware(req, async ({ user }) => {
    try {
      const form = await req.formData();

      const menuIdEntry = form.get("menuId");
      const menuId = typeof menuIdEntry === "string" ? menuIdEntry : "";
      if (!MENU_ID_REGEX.test(menuId)) {
        return json({ error: "Invalid or missing 'menuId'" }, 400);
      }

      const image = await readImageFromForm(form);
      if (!image.ok) return json({ error: image.error }, image.status);

      const key = buildKey(`${user.id}/${CATALOGOS_FOLDER}/${menuId}`);
      await uploadToR2(key, image.buffer, "image/webp");

      return json({ url: getPublicUrl(key), key, size: image.size }, 200);
    } catch (err) {
      console.error("[menu:upload] internal error:", err);
      return json({ error: "Internal Server Error" }, 500);
    }
  });
}

export async function handleReplaceMenu(req: Request): Promise<Response> {
  return authMiddleware(req, async ({ user }) => {
    try {
      const form = await req.formData();

      const menuIdEntry = form.get("menuId");
      const menuId = typeof menuIdEntry === "string" ? menuIdEntry : "";
      if (!MENU_ID_REGEX.test(menuId)) {
        return json({ error: "Invalid or missing 'menuId'" }, 400);
      }

      const previousKeyEntry = form.get("previousKey");
      const previousKey =
        typeof previousKeyEntry === "string" && previousKeyEntry.length > 0
          ? previousKeyEntry
          : null;

      const menuPrefix = `${user.id}/${CATALOGOS_FOLDER}/${menuId}/`;
      if (previousKey && !previousKey.startsWith(menuPrefix)) {
        return json({ error: "Forbidden" }, 403);
      }

      const image = await readImageFromForm(form);
      if (!image.ok) return json({ error: image.error }, image.status);

      const key = buildKey(`${user.id}/${CATALOGOS_FOLDER}/${menuId}`);
      await uploadToR2(key, image.buffer, "image/webp");

      if (previousKey) {
        try {
          await deleteFromR2(previousKey);
        } catch (delErr) {
          console.error(
            "[menu:replace] failed to delete previousKey:",
            previousKey,
            delErr,
          );
        }
      }

      return json({ url: getPublicUrl(key), key, size: image.size }, 200);
    } catch (err) {
      console.error("[menu:replace] internal error:", err);
      return json({ error: "Internal Server Error" }, 500);
    }
  });
}

export async function handleDeleteMenu(req: Request): Promise<Response> {
  return authMiddleware(req, async ({ user }) => {
    try {
      let body: unknown;
      try {
        body = await req.json();
      } catch {
        return json({ error: "Invalid JSON body" }, 400);
      }

      const key =
        body && typeof body === "object" && "key" in body
          ? (body as { key: unknown }).key
          : undefined;

      if (typeof key !== "string" || key.length === 0) {
        return json({ error: "Missing 'key' field" }, 400);
      }

      const segments = key.split("/");
      if (
        segments.length < 4 ||
        segments[0] !== user.id ||
        segments[1] !== CATALOGOS_FOLDER ||
        !MENU_ID_REGEX.test(segments[2]!)
      ) {
        return json({ error: "Forbidden" }, 403);
      }

      await deleteFromR2(key);
      return json({ deleted: true }, 200);
    } catch (err) {
      console.error("[menu:delete] internal error:", err);
      return json({ error: "Internal Server Error" }, 500);
    }
  });
}
