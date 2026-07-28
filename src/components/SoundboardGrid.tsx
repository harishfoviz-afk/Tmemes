'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Play, Pause, Download, Share2, Search, Volume2, Copy, Check, Sparkles } from 'lucide-react'

interface SoundboardClip {
  id: string
  title: string
  audio_url: string
  dialogue: string
  movie_name: string
  actor_name: string
  popularity_score: number
  tags: string[]
}

interface SoundboardGridProps {
  initialClips: SoundboardClip[]
}

export default function SoundboardGrid({ initialClips }: SoundboardGridProps) {
  const [clips, setClips] = useState<SoundboardClip[]>(initialClips)
  const [search, setSearch] = useState('')
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // Real-time client-side search filtering
  useEffect(() => {
    if (!search.trim()) {
      setClips(initialClips)
      return
    }

    const query = search.toLowerCase()
    const filtered = initialClips.filter(
      clip =>
        clip.title.toLowerCase().includes(query) ||
        clip.movie_name.toLowerCase().includes(query) ||
        clip.dialogue.toLowerCase().includes(query) ||
        clip.actor_name.toLowerCase().includes(query) ||
        clip.tags.some(tag => tag.toLowerCase().includes(query))
    )
    setClips(filtered)
  }, [search, initialClips])

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
    }
  }, [])

  const handlePlayPause = (clip: SoundboardClip) => {
    // If clicking the currently playing audio -> pause it
    if (playingId === clip.id) {
      if (audioRef.current) {
        audioRef.current.pause()
      }
      setPlayingId(null)
      return
    }

    // Stop current audio if playing
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }

    // Play new audio
    const audio = new Audio(clip.audio_url)
    audio.play().then(() => {
      setPlayingId(clip.id)
      audioRef.current = audio
    }).catch(err => {
      console.error('Audio play failed:', err)
      alert('Could not play this audio clip. Please try again.')
    })

    // Listen for end of audio
    audio.onended = () => {
      setPlayingId(null)
    }
  }

  // CORS-safe download function
  const handleDownload = async (clip: SoundboardClip) => {
    try {
      const response = await fetch(clip.audio_url)
      const blob = await response.blob()
      const blobUrl = URL.createObjectURL(blob)
      
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = `${clip.title.toLowerCase().replace(/\s+/g, '_')}.mp3`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(blobUrl)
    } catch (error) {
      console.error('Failed to download audio file:', error)
      // Fallback: open in new tab
      window.open(clip.audio_url, '_blank')
    }
  }

  const handleShare = (clip: SoundboardClip) => {
    // Direct audio URL sharing
    navigator.clipboard.writeText(clip.audio_url)
    setCopiedId(clip.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <div className="w-full flex flex-col gap-8">
      
      {/* Search Header */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col sm:flex-row gap-4 items-center justify-between text-left">
        <div className="w-full sm:max-w-md relative">
          <label htmlFor="soundboard-search" className="sr-only">Search Soundboard</label>
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-zinc-500" />
          </div>
          <input
            id="soundboard-search"
            type="text"
            placeholder="Search audio by dialogue keyword, actor, movie..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-sm bg-zinc-900/60 border border-white/10 hover:border-white/20 focus:border-primary/50 focus:ring-1 focus:ring-primary rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none transition-all placeholder:text-zinc-500"
          />
        </div>

        <div className="flex gap-2 text-xs font-semibold text-zinc-400">
          Total Clips: <span className="text-white">{clips.length}</span>
        </div>
      </div>

      {/* Grid of Dialogue Clips */}
      {clips.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {clips.map(clip => {
            const isPlaying = playingId === clip.id
            return (
              <div
                key={clip.id}
                className={`glass-card p-5 rounded-2xl flex flex-col justify-between border transition-all duration-300 ${
                  isPlaying ? 'border-primary bg-primary/5 shadow-lg shadow-primary/5' : 'border-white/5'
                }`}
              >
                <div>
                  {/* Category / Movie Header */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                      {clip.movie_name || 'Iconic Movie'}
                    </span>
                    <span className="text-[10px] text-zinc-400 font-semibold bg-white/5 border border-white/10 px-2 py-0.5 rounded-full">
                      By {clip.actor_name}
                    </span>
                  </div>

                  {/* Play Action Hub */}
                  <div className="flex items-center gap-4 mb-4">
                    {/* Play/Pause Button */}
                    <button
                      onClick={() => handlePlayPause(clip)}
                      className={`h-12 w-12 rounded-xl flex items-center justify-center transition-all ${
                        isPlaying
                          ? 'bg-accent text-white scale-95 shadow-lg shadow-accent/20'
                          : 'bg-primary text-white hover:scale-105 shadow-lg shadow-primary/20'
                      }`}
                      aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
                    >
                      {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
                    </button>
                    
                    {/* Dialogue Text */}
                    <div className="text-left">
                      <h3 className="font-extrabold text-white text-sm line-clamp-1">{clip.title}</h3>
                      
                      {/* Audio visualizer elements */}
                      {isPlaying ? (
                        <div className="flex items-end gap-0.5 h-6 mt-1">
                          <span className="w-0.75 bg-accent bar-anim rounded-full" />
                          <span className="w-0.75 bg-accent bar-anim rounded-full" />
                          <span className="w-0.75 bg-accent bar-anim rounded-full" />
                          <span className="w-0.75 bg-accent bar-anim rounded-full" />
                          <span className="w-0.75 bg-accent bar-anim rounded-full" />
                        </div>
                      ) : (
                        <p className="text-[10px] text-zinc-500 mt-0.5">Popularity score: {clip.popularity_score || 0}</p>
                      )}
                    </div>
                  </div>

                  {/* Dialogue Quote box */}
                  <div className="bg-black/35 rounded-xl border border-white/5 p-3 text-left font-telugu text-xs italic text-zinc-300 leading-relaxed mb-4 min-h-[50px] flex items-center">
                    "{clip.dialogue}"
                  </div>
                </div>

                {/* Actions row */}
                <div className="flex items-center gap-2 border-t border-white/5 pt-3">
                  <button
                    onClick={() => handleDownload(clip)}
                    className="flex-grow flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs border border-white/10 hover:border-white/20 transition-all"
                  >
                    <Download className="h-3.5 w-3.5 text-zinc-400" />
                    Download MP3
                  </button>

                  <button
                    onClick={() => handleShare(clip)}
                    className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-400 hover:text-white transition-all"
                    title="Copy direct audio link"
                  >
                    {copiedId === clip.id ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Share2 className="h-3.5 w-3.5" />}
                  </button>
                </div>

              </div>
            )
          })}
        </div>
      ) : (
        <div className="glass-panel p-12 rounded-2xl text-center flex flex-col items-center bg-zinc-950/20">
          <Volume2 className="h-10 w-10 text-zinc-600 mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">No Clips Found</h3>
          <p className="text-zinc-500 text-xs max-w-sm mb-4">
            We couldn't find any dialogue sound clips matching your search query. Try typing something else.
          </p>
          <button
            onClick={() => setSearch('')}
            className="px-4 py-2 rounded-xl bg-primary text-white font-semibold text-xs hover:bg-accent transition-all"
          >
            Clear Search
          </button>
        </div>
      )}

    </div>
  )
}
