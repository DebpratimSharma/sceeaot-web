import type { Metadata } from "next";
import { Inter, Familjen_Grotesk, Martian_Mono } from "next/font/google";
import "./globals.css";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { BackgroundMusic } from "@/components/providers/BackgroundMusic";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-inter",
  display: "swap",
});

const familjenGrotesk = Familjen_Grotesk({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-familjen",
  display: "swap",
});

const martianMono = Martian_Mono({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-martian",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SCEE AOT",
  description: "Students Chapter of Electrical Engineering, Academy of Technology.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${familjenGrotesk.variable} ${martianMono.variable}`}
    >
      <body className={`${familjenGrotesk.className} bg-background font-familjen text-[#424347]`}>
        <SmoothScroll>
          <BackgroundMusic />
          <Navbar />
          {children}
          <Footer />
        </SmoothScroll>
      </body>
    </html>
  );
}
