import type { ReactNode } from "react";

import MarketingChrome from "@/components/layout/MarketingChrome";
import Providers from "@/app/providers";
import "@/styles/globals.css";
import { site } from "@/lib/constants";

export const metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  applicationName: site.name,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <Providers>
          <MarketingChrome>{children}</MarketingChrome>
        </Providers>
      </body>
    </html>
  );
}
