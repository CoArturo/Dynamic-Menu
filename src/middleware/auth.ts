import type { User } from "@supabase/supabase-js";
import { supabaseAuth } from "../lib/supabase";

export type AuthContext = { user: User };

export type NextHandler = (ctx: AuthContext) => Response | Promise<Response>;

function unauthorized(): Response {
  return new Response(JSON.stringify({ error: "Unauthorized" }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  });
}

export async function authMiddleware(
  req: Request,
  next: NextHandler,
): Promise<Response> {
  const header = req.headers.get("authorization") ?? req.headers.get("Authorization");
  if (!header || !header.toLowerCase().startsWith("bearer ")) {
    return unauthorized();
  }

  const token = header.slice(7).trim();
  if (!token) return unauthorized();

  const { data, error } = await supabaseAuth.auth.getUser(token);
  if (error || !data?.user) return unauthorized();

  return next({ user: data.user });
}
