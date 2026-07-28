import CanvasEditor from '@/components/CanvasEditor'
import { getTemplates } from '@/lib/data-fetcher'
import { Sparkles, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

interface PageProps {
  searchParams: Promise<{
    template?: string
  }>
}

export default async function CreatePage({ searchParams }: PageProps) {
  const params = await searchParams
  const templateId = params.template
  
  let selectedTemplate = undefined

  if (templateId) {
    const templates = await getTemplates()
    const found = templates.find((t: any) => t.id === templateId)
    if (found) {
      selectedTemplate = {
        id: found.id,
        title: found.title,
        image_url: found.image_url || found.fallback_url,
        dialogue: found.dialogue || undefined
      }
    }
  }

  return (
    <div className="py-12 md:py-16 bg-background relative flex-grow">
      {/* Background gradients */}
      <div className="absolute top-1/4 left-1/4 w-[40%] h-[40%] rounded-full bg-primary/5 blur-[120px] pointer-events-none" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Navigation / Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <Link
              href="/templates"
              className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-400 hover:text-white mb-3 transition-colors"
            >
              <ArrowLeft className="h-3 w-3" />
              Back to Templates
            </Link>
            <h1 className="text-3xl font-extrabold text-white flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-accent" />
              Interactive Meme Generator
            </h1>
            <p className="text-zinc-400 text-xs mt-1">
              Add draggable Telugu text, adjust sizing, outline stroke, and generate memes directly in your browser.
            </p>
          </div>
        </div>

        {/* Canvas Workspace */}
        <div className="mt-8">
          <CanvasEditor initialTemplate={selectedTemplate} />
        </div>

      </div>
    </div>
  )
}
