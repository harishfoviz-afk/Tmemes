'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Search, SlidersHorizontal, RefreshCw } from 'lucide-react'
import { useState, useTransition } from 'react'

interface TemplateFiltersProps {
  actors: any[]
  emotions: any[]
}

export default function TemplateFilters({ actors, emotions }: TemplateFiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  // Local state for immediate responsiveness
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [selectedActor, setSelectedActor] = useState(searchParams.get('actor') || '')
  const [selectedEmotion, setSelectedEmotion] = useState(searchParams.get('emotion') || '')

  const handleSearchChange = (val: string) => {
    setSearch(val)
    updateParams({ search: val })
  }

  const handleActorChange = (val: string) => {
    setSelectedActor(val)
    updateParams({ actor: val })
  }

  const handleEmotionChange = (val: string) => {
    setSelectedEmotion(val)
    updateParams({ emotion: val })
  }

  const updateParams = (newParams: Record<string, string>) => {
    const current = new URLSearchParams(Array.from(searchParams.entries()))
    
    Object.entries(newParams).forEach(([key, val]) => {
      if (val) {
        current.set(key, val)
      } else {
        current.delete(key)
      }
    })

    const searchStr = current.toString()
    const query = searchStr ? `?${searchStr}` : ''
    
    startTransition(() => {
      router.push(`/templates${query}`)
    })
  }

  const handleReset = () => {
    setSearch('')
    setSelectedActor('')
    setSelectedEmotion('')
    startTransition(() => {
      router.push('/templates')
    })
  }

  return (
    <div className="glass-panel p-6 rounded-2xl mb-8 flex flex-col gap-6 text-left relative overflow-hidden">
      <div className="absolute top-0 right-0 w-24 h-24 bg-accent/5 rounded-full blur-2xl pointer-events-none" />
      
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <SlidersHorizontal className="h-4.5 w-4.5 text-primary" />
          Filter Templates
        </h3>
        
        {(search || selectedActor || selectedEmotion) && (
          <button
            onClick={handleReset}
            className="text-xs font-semibold text-zinc-400 hover:text-white flex items-center gap-1 transition-colors"
          >
            <RefreshCw className={`h-3 w-3 ${isPending ? 'animate-spin' : ''}`} />
            Reset Filters
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Search Input */}
        <div className="md:col-span-6 relative">
          <label htmlFor="search" className="sr-only">Search Templates</label>
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-zinc-500" />
          </div>
          <input
            id="search"
            type="text"
            placeholder="Search by dialogue, movie, or tags..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full text-sm bg-zinc-900/60 border border-white/10 hover:border-white/20 focus:border-primary/50 focus:ring-1 focus:ring-primary rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none transition-all placeholder:text-zinc-500"
          />
        </div>

        {/* Actor Selector */}
        <div className="md:col-span-3">
          <label htmlFor="actor-filter" className="sr-only">Filter by Actor</label>
          <select
            id="actor-filter"
            value={selectedActor}
            onChange={(e) => handleActorChange(e.target.value)}
            className="w-full text-sm bg-zinc-900/60 border border-white/10 hover:border-white/20 focus:border-primary/50 focus:ring-1 focus:ring-primary rounded-xl px-4 py-2.5 text-zinc-300 focus:outline-none transition-all cursor-pointer"
          >
            <option value="">All Actors / Comedians</option>
            {actors.map(actor => (
              <option key={actor.id} value={actor.name}>
                {actor.name}
              </option>
            ))}
          </select>
        </div>

        {/* Emotion Selector */}
        <div className="md:col-span-3">
          <label htmlFor="emotion-filter" className="sr-only">Filter by Emotion</label>
          <select
            id="emotion-filter"
            value={selectedEmotion}
            onChange={(e) => handleEmotionChange(e.target.value)}
            className="w-full text-sm bg-zinc-900/60 border border-white/10 hover:border-white/20 focus:border-primary/50 focus:ring-1 focus:ring-primary rounded-xl px-4 py-2.5 text-zinc-300 focus:outline-none transition-all cursor-pointer"
          >
            <option value="">All Emotions / Vibes</option>
            {emotions.map(emotion => (
              <option key={emotion.id} value={emotion.name}>
                {emotion.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isPending && (
        <div className="text-[10px] text-zinc-500 text-right animate-pulse">
          Refreshing results...
        </div>
      )}
    </div>
  )
}
