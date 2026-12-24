import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Everything except Next internals and the PWA files the browser fetches without a session.
    "/((?!_next/static|_next/image|manifest.webmanifest|icon|apple-icon|favicon.ico|sw.js|offline.html).*)",
  ],
};
