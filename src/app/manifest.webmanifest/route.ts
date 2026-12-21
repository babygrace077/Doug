export function GET() {
  return Response.json({
    name: "Doug",
    short_name: "Doug",
    description: "Espaces personnels, objectifs et bilan du jour.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3eee4",
    theme_color: "#1d4a3c",
    lang: "fr",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  });
}
