import type { CookieOptions } from "@supabase/ssr";

// Students stay signed in for 30 days after they last opened the app.
// The session refreshes on use, which re-sets the cookies and restarts the 30 days.
// (@supabase/ssr always writes 400 days, so the lifetime is applied here.)
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export function withSessionLifetime(options: CookieOptions): CookieOptions {
  // maxAge 0 means "delete this cookie" (sign-out); leave it alone.
  return options.maxAge === 0 ? options : { ...options, maxAge: THIRTY_DAYS };
}
