import type { Metadata } from "next"
import { Inter, Gidugu, Ramabhadra } from "next/font/google"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import "./globals.css"

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
})

const gidugu = Gidugu({
  variable: "--font-gidugu",
  subsets: ["telugu"],
  weight: "400",
})

const ramabhadra = Ramabhadra({
  variable: "--font-ramabhadra",
  subsets: ["telugu"],
  weight: "400",
})

export const metadata: Metadata = {
  title: "TeluguMemes.com - Telugu Meme Templates, Soundboard & Meme Generator",
  description: "The ultimate hub for Telugu meme templates, iconic dialogue soundboard, and interactive canvas meme generator. Create, download, and share Telugu memes instantly!",
  keywords: ["telugu memes", "telugu meme templates", "brahmanandam memes", "telugu soundboard", "meme generator", "telugumemes.com"],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${gidugu.variable} ${ramabhadra.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col font-sans bg-background text-foreground">
        <Navbar />
        <main className="flex-grow flex flex-col w-full">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  )
}
