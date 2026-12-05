import type { MetadataRoute } from "next";

/** Lets the app be added to a phone home screen for quick capture. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Productivity",
    short_name: "Productivity",
    description: "Notes, tasks and calendar in one quiet place.",
    start_url: "/today",
    display: "standalone",
    background_color: "#13100e",
    theme_color: "#13100e",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
