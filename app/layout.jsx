import "./globals.css";
import "@/styles/design/menus.css";

const FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='6 8 110 106'%3E%3Cg transform='rotate(-4 60 88)'%3E%3Cpath d='M34.2 82L25 108L52.6 82Z' fill='%232BD99F' stroke='%232BD99F' stroke-width='7' stroke-linejoin='round'/%3E%3Crect x='14' y='18' width='92' height='70' rx='30.8' fill='%232BD99F'/%3E%3Cg fill='%231E1A2E'%3E%3Cellipse cx='46.2' cy='47.4' rx='4.2' ry='5.2'/%3E%3Cellipse cx='73.8' cy='47.4' rx='4.2' ry='5.2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E";

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://cohorts.rockpaperscissors.studio"),
  title: { default: "Cohorts · Live design workshops by rockpaperscissors", template: "%s · Cohorts" },
  description: "Live design workshops from the designers at rockpaperscissors. One topic at a time, on Google Meet, recorded.",
  icons: { icon: FAVICON },
  openGraph: { siteName: "Cohorts", type: "website", images: [{ url: "/c/og-cohorts.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
};

export const viewport = { themeColor: "#2BD99F" };

// Auth-driven pages that read Supabase at request time: nothing to prerender.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,300..800&family=Figtree:wght@400;500;600;700;800&family=Instrument+Serif:ital@0;1&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
