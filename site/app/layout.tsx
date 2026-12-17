import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Serif, Poppins } from "next/font/google";
import { site } from "@/content/site";
import { ScrollProvider } from "@/lib/scroll";
import { Chrome } from "@/components/ui/Chrome";
import { Cursor } from "@/components/ui/Cursor";
import "./globals.css";
import "./chrome.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["wdth", "opsz"],
  variable: "--font-bricolage",
  display: "swap",
});
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-poppins",
  display: "swap",
});
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} — ${site.thesis}`, template: `%s · ${site.name}` },
  description: site.description,
  openGraph: { title: `${site.name} — ${site.thesis}`, description: site.description, type: "website" },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#d5ebe4",
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: "Graphic Designer",
  email: `mailto:${site.contact.email}`,
  address: { "@type": "PostalAddress", addressLocality: "Greater Noida", addressRegion: "UP", addressCountry: "IN" },
  sameAs: [site.contact.linkedin],
};

const prePaint = `try{var d=document.documentElement;if(localStorage.getItem("thumbstop-calm")==="on")d.classList.add("calm");if(localStorage.getItem("thumbstop-theme")==="alter")d.dataset.theme="alter"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${poppins.variable} ${instrument.variable}`} suppressHydrationWarning>
      <head>
        {/* saved Calm and theme choices apply before first paint, so nothing moves or flashes first */}
        <script dangerouslySetInnerHTML={{ __html: prePaint }} />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        <ScrollProvider>
          <Chrome />
          <Cursor />
          {children}
        </ScrollProvider>
        <div className="grain" aria-hidden="true" />
      </body>
    </html>
  );
}
