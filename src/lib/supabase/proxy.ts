import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "./env";
import { withSessionLifetime } from "./session-cookie";

// The design preview (/predlozak, made-up data) is reachable only in development.
// The test sign-in answers for itself: a 404 outside local development.
const PUBLIC_PATHS = [
  "/prijava",
  "/auth/",
  "/razvoj/prijava",
  ...(process.env.NODE_ENV === "development" ? ["/predlozak/"] : []),
];

// Refreshes the Supabase session cookie on every request and sends anyone
// without a session to the sign-in page.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, withSessionLifetime(options));
        }
      },
    },
  });

  // Verifies the session token locally (the project signs tokens with an
  // asymmetric key) and refreshes it when it is about to expire.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims.sub;

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(p));
  if (!user && !isPublic) {
    const signIn = request.nextUrl.clone();
    signIn.pathname = "/prijava";
    signIn.search = "";
    return NextResponse.redirect(signIn);
  }

  return response;
}
