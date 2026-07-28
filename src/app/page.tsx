import Link from 'next/link'
import { ImagePlus, Film, Volume2, Flame, ArrowRight, Star, Sparkles } from 'lucide-react'
import { getActors, getTemplates, getSoundboardClips } from '@/lib/data-fetcher'
import Image from 'next/image'

export default async function Home() {
  const [actors, templates, clips] = await Promise.all([
    getActors(),
    getTemplates(),
    getSoundboardClips()
  ])

  // Limit to featured counts
  const featuredActors = actors.slice(0, 5)
  const featuredTemplates = templates.slice(0, 4)
  const featuredClips = clips.slice(0, 3)

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden bg-background">
      {/* Background Neon Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-accent/5 blur-[150px] pointer-events-none" />

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 md:pt-32 md:pb-24 border-b border-white/5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary mb-6 animate-pulse">
            <Sparkles className="h-3.5 w-3.5" />
            Telugu's #1 Meme Resource Hub
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white mb-6 max-w-4xl mx-auto leading-tight">
            Elevate Your Telugu Meme Game with{' '}
            <span className="bg-gradient-to-r from-primary via-purple-400 to-accent bg-clip-text text-transparent">
              TeluguMemes.com
            </span>
          </h1>
          <p className="text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Create hilarious templates in our high-res Canvas Generator, play/download iconic dialogue audio clips, and discover thousands of ready-to-use meme templates.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              href="/create"
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-primary to-purple-600 hover:from-purple-600 hover:to-accent text-white font-bold text-base shadow-lg shadow-primary/25 hover:shadow-accent/25 hover:-translate-y-0.5 transition-all duration-200"
            >
              <ImagePlus className="h-5 w-5" />
              Meme Generator
            </Link>
            <Link
              href="/templates"
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-white/5 hover:bg-white/10 text-white font-semibold text-base border border-white/10 hover:border-white/20 transition-all duration-200"
            >
              Browse Templates
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="py-16 border-b border-white/5 bg-zinc-950/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Card 1 */}
            <div className="glass-card p-6 rounded-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-all" />
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-5">
                <ImagePlus className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Interactive Meme Generator</h3>
              <p className="text-sm text-zinc-400 leading-relaxed mb-4">
                Add draggable, resizable text blocks over HD templates. Includes Telugu fonts (Gidugu, Ramabhadra), custom strokes, colors, and shadows.
              </p>
              <Link href="/create" className="text-sm font-semibold text-primary inline-flex items-center gap-1 hover:text-accent transition-colors">
                Open Creator <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Card 2 */}
            <div className="glass-card p-6 rounded-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-accent/5 rounded-full blur-2xl group-hover:bg-accent/10 transition-all" />
              <div className="h-12 w-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent mb-5">
                <Film className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">High-Res Template Engine</h3>
              <p className="text-sm text-zinc-400 leading-relaxed mb-4">
                Browse hundreds of clean templates sorted by actors, movies, and emotions. Find exactly what you need with fast Full-Text search.
              </p>
              <Link href="/templates" className="text-sm font-semibold text-accent inline-flex items-center gap-1 hover:text-primary transition-colors">
                Browse Templates <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Card 3 */}
            <div className="glass-card p-6 rounded-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-2xl group-hover:bg-purple-500/10 transition-all" />
              <div className="h-12 w-12 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400 mb-5">
                <Volume2 className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Dialogue Soundboard</h3>
              <p className="text-sm text-zinc-400 leading-relaxed mb-4">
                Play instantly or download famous dialogue sound bites from Brahmanandam, Sunil, Ali, and more. Perfect for edits and sharing.
              </p>
              <Link href="/soundboard" className="text-sm font-semibold text-purple-400 inline-flex items-center gap-1 hover:text-white transition-colors">
                Open Soundboard <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

          </div>
        </div>
      </section>

      {/* Comedian Showcase */}
      <section className="py-16 border-b border-white/5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10 gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">Browse by Comedian</h2>
              <p className="text-zinc-400 text-sm mt-1">Explore iconic templates of your favorite actors</p>
            </div>
            <Link href="/templates" className="text-sm font-semibold text-primary hover:text-white transition-colors flex items-center gap-1">
              View All Actors <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-6">
            {featuredActors.map((actor: any) => (
              <Link
                key={actor.id}
                href={`/templates?actor=${encodeURIComponent(actor.name)}`}
                className="glass-card rounded-2xl p-4 flex flex-col items-center text-center group"
              >
                <div className="relative h-20 w-20 rounded-full overflow-hidden mb-3 border-2 border-white/10 group-hover:border-primary transition-all">
                  <Image
                    src={actor.profile_image_url || 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80'}
                    alt={actor.name}
                    fill
                    sizes="80px"
                    className="object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                </div>
                <h3 className="font-bold text-white text-sm group-hover:text-primary transition-colors">{actor.name}</h3>
                <span className="text-[10px] text-zinc-500 uppercase tracking-widest mt-1">Score: {actor.popularity_score}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Templates Preview */}
      <section className="py-16 border-b border-white/5 bg-zinc-950/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10 gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">Popular Templates</h2>
              <p className="text-zinc-400 text-sm mt-1">Directly import into editor or download</p>
            </div>
            <Link href="/templates" className="text-sm font-semibold text-primary hover:text-white transition-colors flex items-center gap-1">
              All Templates <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
            {featuredTemplates.map((template: any) => (
              <div key={template.id} className="glass-card rounded-2xl overflow-hidden flex flex-col group">
                <div className="relative aspect-video w-full bg-zinc-900 overflow-hidden">
                  <Image
                    src={template.image_url || template.fallback_url}
                    alt={template.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 25vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                    <Link
                      href={`/create?template=${encodeURIComponent(template.id)}`}
                      className="w-full text-center px-4 py-2 rounded-xl bg-primary text-white font-bold text-xs hover:bg-accent transition-colors shadow-lg shadow-primary/20"
                    >
                      Edit in Canvas
                    </Link>
                  </div>
                </div>
                <div className="p-4 flex-grow flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-white text-sm line-clamp-1 mb-1">{template.title}</h3>
                    <p className="text-[11px] text-zinc-500 line-clamp-1">Movie: {template.movie_name || 'N/A'}</p>
                    {template.dialogue && (
                      <p className="text-xs text-zinc-400 italic line-clamp-2 mt-2 font-telugu border-l-2 border-primary/30 pl-2">
                        "{template.dialogue}"
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dialogue Soundboard Preview */}
      <section className="py-16 bg-zinc-950/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10 gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">Trending Sound Bytes</h2>
              <p className="text-zinc-400 text-sm mt-1">Iconic Telugu dialogues for direct audio preview</p>
            </div>
            <Link href="/soundboard" className="text-sm font-semibold text-primary hover:text-white transition-colors flex items-center gap-1">
              Open Soundboard <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {featuredClips.map((clip: any) => (
              <div key={clip.id} className="glass-card p-5 rounded-2xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-zinc-400">
                      {clip.movie_name || 'Movie'}
                    </span>
                    <span className="text-xs text-zinc-500 font-medium">By {clip.actor_name}</span>
                  </div>
                  <h3 className="font-bold text-white mb-2 text-sm">{clip.title}</h3>
                  <p className="text-xs text-zinc-400 bg-black/30 p-2.5 rounded-xl border border-white/5 font-telugu italic mb-4">
                    "{clip.dialogue}"
                  </p>
                </div>
                
                <Link
                  href="/soundboard"
                  className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-medium text-xs border border-white/10 hover:border-white/20 transition-all text-center"
                >
                  <Volume2 className="h-3.5 w-3.5 text-primary" />
                  Listen on Soundboard
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  )
}
