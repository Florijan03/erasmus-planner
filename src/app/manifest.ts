import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Erasmus planer",
    short_name: "Erasmus",
    description: "Planiraj troškove svog Erasmus boravka.",
    lang: "hr",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf8f0",
    theme_color: "#fbf8f0",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png" }],
  };
}
