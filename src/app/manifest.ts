import type { MetadataRoute } from "next";

// Generates /manifest.webmanifest (PLAN.md §2: PWA, add-to-home-screen).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sonika OS",
    short_name: "Sonika OS",
    description: "Founder cockpit — the 90-day first-paying-agency sprint in one place.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#0a0a0c",
    theme_color: "#0a0a0c",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
