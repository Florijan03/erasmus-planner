"use client";

import "./globals.css";
import Failed from "./error";

// The same when even the app's frame fails to draw.
export default function GlobalFailed(props: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="hr">
      <body>
        <Failed {...props} />
      </body>
    </html>
  );
}
