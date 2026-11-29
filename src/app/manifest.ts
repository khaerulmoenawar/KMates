import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KMates",
    short_name: "KMates",
    description:
      "Multiplayer tabletop board & party games online with instant room codes or locally on one shared device.",
    start_url: "/",
    display: "standalone",
    background_color: "#0D0F14",
    theme_color: "#0D0F14",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon/32",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/icon/64",
        sizes: "64x64",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
