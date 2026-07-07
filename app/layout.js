import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "CV Reviewer AI — Intelligent Resume Analyzer",
  description:
    "Analyze your resume against job descriptions using AI-powered ATS scoring. Get instant feedback on strengths, weaknesses, and actionable recommendations to land your dream job.",
  keywords: [
    "resume analyzer",
    "CV reviewer",
    "ATS score",
    "job application",
    "AI resume",
  ],
  authors: [{ name: "DickyFerdy" }],
  openGraph: {
    title: "CV Reviewer AI — Intelligent Resume Analyzer",
    description:
      "AI-powered resume analysis with ATS scoring, strength/weakness detection, and actionable recommendations.",
    type: "website",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
