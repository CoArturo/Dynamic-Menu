import {
  handleUploadLogo,
  handleDeleteLogo,
  handleUploadBanner,
  handleDeleteBanner,
  handleUploadMenu,
  handleReplaceMenu,
  handleDeleteMenu,
} from "./routes/upload";

const port = Number(process.env.PORT) || 3001;
const allowedOrigin = process.env.ALLOWED_ORIGIN ?? "*";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Methods": "POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
};

function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(corsHeaders)) headers.set(k, v);
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

function notFound(): Response {
  return new Response(JSON.stringify({ error: "Not Found" }), {
    status: 404,
    headers: { "Content-Type": "application/json" },
  });
}

const server = Bun.serve({
  port,
  async fetch(req) {
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const { pathname } = new URL(req.url);

    if (pathname === "/upload/logo") {
      if (req.method === "POST") return withCors(await handleUploadLogo(req));
      if (req.method === "DELETE") return withCors(await handleDeleteLogo(req));
    }

    if (pathname === "/upload/banner") {
      if (req.method === "POST") return withCors(await handleUploadBanner(req));
      if (req.method === "DELETE")
        return withCors(await handleDeleteBanner(req));
    }

    if (pathname === "/upload/menu") {
      if (req.method === "POST") return withCors(await handleUploadMenu(req));
      if (req.method === "PATCH") return withCors(await handleReplaceMenu(req));
      if (req.method === "DELETE") return withCors(await handleDeleteMenu(req));
    }

    return withCors(notFound());
  },
});

console.log(`Server listening on http://localhost:${server.port}`);
