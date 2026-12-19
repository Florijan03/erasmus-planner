import { ImageResponse } from "next/og";

// The app icon: an orange with a leaf on cream. Opaque, as iOS home-screen icons must be.
export function orangeIcon(px: number) {
  const fruit = Math.round(px * 0.62);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#fbf8f0",
          position: "relative",
        }}
      >
        <div
          style={{
            width: fruit,
            height: fruit,
            borderRadius: "50%",
            background: "#f28c18",
            marginTop: px * 0.08,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: px * 0.12,
            left: px * 0.5,
            width: px * 0.24,
            height: px * 0.12,
            background: "#2f6b3a",
            borderRadius: "0 100% 0 100%",
          }}
        />
      </div>
    ),
    { width: px, height: px },
  );
}
