import Link from 'next/link'
import { ImagePlus, Code, Heart } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-background py-8 md:py-12 mt-auto">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          
          {/* Logo / Copyright */}
          <div className="flex flex-col items-center md:items-start gap-2">
            <Link href="/" className="flex items-center gap-2 group">
              <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr from-primary to-accent text-white shadow-lg shadow-primary/20">
                <ImagePlus className="h-4 w-4" />
              </span>
              <span className="text-lg font-bold tracking-tight text-white">
                TeluguMemes<span className="text-accent font-semibold">.com</span>
              </span>
            </Link>
            <p className="text-xs text-zinc-500 mt-1">
              &copy; {new Date().getFullYear()} TeluguMemes.com. Built with ❤️ for Telugu Meme lovers.
            </p>
          </div>

          {/* Quick links */}
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm text-zinc-400">
            <Link href="/templates" className="hover:text-white transition-colors">
              Templates
            </Link>
            <Link href="/create" className="hover:text-white transition-colors">
              Meme Creator
            </Link>
            <Link href="/soundboard" className="hover:text-white transition-colors">
              Soundboard
            </Link>
            <Link href="/trending" className="hover:text-white transition-colors">
              Trending UGC
            </Link>
          </div>

          {/* External Social / Code link */}
          <div className="flex items-center gap-4 text-zinc-400">
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg hover:bg-white/5 hover:text-white transition-all"
              aria-label="GitHub Repository"
            >
              <Code className="h-5 w-5" />
            </a>
            <span className="text-xs flex items-center gap-1 bg-white/5 border border-white/10 px-2.5 py-1 rounded-full text-zinc-400">
              Made with <Heart className="h-3 w-3 text-red-500 fill-red-500 animate-pulse" /> for the Telugu Web
            </span>
          </div>

        </div>
      </div>
    </footer>
  )
}
