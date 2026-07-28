import SoundboardGrid from '@/components/SoundboardGrid'
import { getSoundboardClips } from '@/lib/data-fetcher'
import { Sparkles, Volume2 } from 'lucide-react'

export const metadata = {
  title: 'Telugu Dialogue Soundboard - TeluguMemes.com',
  description: 'Listen and download iconic Telugu comedy dialogue bytes from Brahmanandam, Sunil, MS Narayana, Ali. Play instantly or save MP3 audio clips for your edits.',
}

export default async function SoundboardPage() {
  const clips = await getSoundboardClips()

  return (
    <div className="py-12 md:py-16 bg-background relative flex-grow">
      {/* Background gradients */}
      <div className="absolute top-1/4 right-1/4 w-[40%] h-[40%] rounded-full bg-accent/5 blur-[120px] pointer-events-none" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-left mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary mb-4">
            <Sparkles className="h-3.5 w-3.5" />
            Dialogue Soundboard
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Volume2 className="h-7 w-7 text-primary" />
            Telugu dialogue bytes
          </h1>
          <p className="text-zinc-400 text-sm mt-2 max-w-2xl">
            Listen to legendary reactions and dialogue bytes from classic movies. Click play for instant preview or download MP3 files directly for your video editing.
          </p>
        </div>

        {/* Soundboard Workspace */}
        <SoundboardGrid initialClips={clips} />

      </div>
    </div>
  )
}
