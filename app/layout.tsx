import type { Metadata, Viewport } from "next";
import { PublicChrome } from "@/components/SiteChrome";
import { ServiceWorkerRegistration } from "@/components/ServiceWorkerRegistration";
import { getSiteUrl } from "@/lib/site-url";
import { dmSans, notoSansSinhala, parisienne, playfairDisplay } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: "KVERSE.ONLINE",
    template: "%s · KVERSE.ONLINE",
  },
  description:
    "A cozy corner to discover Korean dramas and movies, save the stories you love, and find your next favorite.",
  openGraph: {
    type: "website",
    siteName: "KVERSE.ONLINE",
    title: "KVERSE.ONLINE",
    description: "A cozy corner for stories that stay.",
  },
  manifest: "/manifest.webmanifest",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#08080D",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${dmSans.variable} ${playfairDisplay.variable} ${parisienne.variable} ${notoSansSinhala.variable}`}>
      <body>
        <ServiceWorkerRegistration />
        <PublicChrome>{children}</PublicChrome>
      </body>
    </html>
  );
}
