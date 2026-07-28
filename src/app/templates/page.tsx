import TemplateFilters from '@/components/TemplateFilters'
import { getActors, getEmotions, getTemplates } from '@/lib/data-fetcher'
import { Film, ImagePlus, Download, Sparkles } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

interface PageProps {
  searchParams: Promise<{
    search?: string
    actor?: string
    emotion?: string
  }>
}

export default async function TemplatesPage({ searchParams }: PageProps) {
  const params = await searchParams
  
  const [actors, emotions, templates] = await Promise.all([
    getActors(),
    getEmotions(),
    getTemplates({
      search: params.search,
      actor: params.actor,
      emotion: params.emotion,
    })
  ])

  return (
    <div className="py-12 md:py-16 bg-background relative flex-grow">
      {/* Background radial glow */}
      <div className="absolute top-10 left-10 w-[50%] h-[30%] rounded-full bg-primary/5 blur-[120px] pointer-events-none" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-left mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/10 border border-accent/20 text-xs font-semibold text-accent mb-4">
            <Sparkles className="h-3.5 w-3.5" />
            Template Directory
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Telugu Meme Templates
          </h1>
          <p className="text-zinc-400 text-sm mt-2 max-w-2xl">
            Choose from hundreds of iconic High-Definition dialogue and reaction templates. Select a template to edit directly in our canvas workspace.
          </p>
        </div>

        {/* Filters Panel */}
        <TemplateFilters actors={actors} emotions={emotions} />

        {/* Templates Grid */}
        {templates.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {templates.map((template: any) => (
              <div
                key={template.id}
                className="glass-card rounded-2xl overflow-hidden flex flex-col group h-full border border-white/5 hover:border-primary/30 transition-all duration-300"
              >
                {/* Image Wrapper */}
                <div className="relative aspect-video w-full bg-zinc-950 overflow-hidden border-b border-white/5">
                  <Image
                    src={template.image_url || template.fallback_url}
                    alt={template.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    priority={false}
                  />
                  
                  {/* Quick Canvas Edit Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                    <Link
                      href={`/create?template=${encodeURIComponent(template.id)}`}
                      className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-accent text-white font-bold text-xs transition-colors shadow-lg shadow-primary/20"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      Edit in Canvas
                    </Link>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 flex-grow flex flex-col justify-between text-left">
                  <div>
                    {/* Metadata line */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                        {template.movie_name || 'Individual Template'}
                      </span>
                      <span className="text-[10px] bg-primary/10 border border-primary/20 text-primary font-semibold px-2 py-0.5 rounded-full">
                        Score: {template.popularity_score || 0}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-white text-base line-clamp-1 mb-2 group-hover:text-primary transition-colors">
                      {template.title}
                    </h3>

                    {/* Dialogue quote if present */}
                    {template.dialogue && (
                      <p className="text-xs text-zinc-400 italic font-telugu bg-black/20 border-l-2 border-primary/40 pl-2.5 py-1.5 rounded-r-xl mb-4 line-clamp-2">
                        "{template.dialogue}"
                      </p>
                    )}
                  </div>

                  {/* Footer pills / download action */}
                  <div>
                    {/* Tags */}
                    {template.tags && template.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-4">
                        {template.tags.slice(0, 3).map((tag: string) => (
                          <span key={tag} className="text-[9px] bg-white/5 border border-white/10 text-zinc-400 px-2 py-0.5 rounded-md font-medium">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                      <Link
                        href={`/create?template=${encodeURIComponent(template.id)}`}
                        className="flex-grow flex items-center justify-center gap-1 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs border border-white/10 hover:border-white/20 transition-all"
                      >
                        <ImagePlus className="h-3.5 w-3.5 text-primary" />
                        Create Meme
                      </Link>
                      
                      <a
                        href={template.image_url || template.fallback_url}
                        download={`template_${template.title}.jpg`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-400 hover:text-white transition-all"
                        title="Download raw template"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    </div>
                  </div>
                </div>

              </div>
            ))}
          </div>
        ) : (
          <div className="glass-panel p-12 rounded-2xl text-center flex flex-col items-center bg-zinc-950/20">
            <Film className="h-10 w-10 text-zinc-600 mb-3" />
            <h3 className="text-lg font-bold text-white mb-1">No Templates Found</h3>
            <p className="text-zinc-500 text-xs max-w-sm mb-4">
              We couldn't find any templates matching your search criteria. Try removing filters or searching for something else.
            </p>
            <Link
              href="/templates"
              className="px-4 py-2 rounded-xl bg-primary text-white font-semibold text-xs hover:bg-accent transition-all"
            >
              Reset All Filters
            </Link>
          </div>
        )}

      </div>
    </div>
  )
}
