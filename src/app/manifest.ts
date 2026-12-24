import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Erasmus planer",
    short_name: "Erasmus",
    description: "Planiraj troškove svog Erasmus boravka · Plan the costs of your Erasmus stay.",
    lang: "hr",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f2e8",
    theme_color: "#f6f2e8",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png" }],
  };
}
