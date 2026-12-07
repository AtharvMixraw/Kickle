import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import footballIcon from "../../assets/football.png";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kickle",
  description: "Show your ball knowledge and play Kickle",
  icons: {
    icon: footballIcon.src,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
