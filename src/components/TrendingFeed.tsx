'use client'

import React, { useState, useEffect } from 'react'
import { Flame, ThumbsUp, Share2, Copy, Check, Sparkles } from 'lucide-react'

interface Meme {
  id: string
  title: string
  image_url: string
  upvotes: number
  created_at: string
}

interface TrendingFeedProps {
  initialMemes: Meme[]
  highlightMemeId?: string
}

export default function TrendingFeed({ initialMemes, highlightMemeId }: TrendingFeedProps) {
  const [memes, setMemes] = useState<Meme[]>(initialMemes)
  const [userUpvotes, setUserUpvotes] = useState<string[]>([])
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Load user's previous upvotes from LocalStorage
  useEffect(() => {
    const saved = localStorage.getItem('telugumemes_upvotes')
    if (saved) {
      try {
        setUserUpvotes(JSON.parse(saved))
      } catch (e) {
        console.error(e)
      }
    }
  }, [])

  // Highlight specific meme from sharing link
  useEffect(() => {
    if (highlightMemeId) {
      const element = document.getElementById(`meme-card-${highlightMemeId}`)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' })
        element.classList.add('ring-2', 'ring-accent', 'scale-[1.02]')
        setTimeout(() => {
          element.classList.remove('ring-2', 'ring-accent', 'scale-[1.02]')
        }, 4000)
      }
    }
  }, [highlightMemeId])

  const handleUpvote = async (memeId: string) => {
    const hasUpvoted = userUpvotes.includes(memeId)
    
    // 1. Optimistic UI update
    setMemes(prev =>
      prev.map(m =>
        m.id === memeId
          ? { ...m, upvotes: hasUpvoted ? Math.max(0, m.upvotes - 1) : m.upvotes + 1 }
          : m
      )
    )

    const updatedUpvotes = hasUpvoted
      ? userUpvotes.filter(id => id !== memeId)
      : [...userUpvotes, memeId]
    
    setUserUpvotes(updatedUpvotes)
    localStorage.setItem('telugumemes_upvotes', JSON.stringify(updatedUpvotes))

    // 2. Database Sync
    try {
      const res = await fetch('/api/upvote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memeId })
      })

      if (!res.ok) throw new Error('Failed to save upvote')
      
      const data = await res.json()
      // Synchronize with database returned value
      setMemes(prev =>
        prev.map(m =>
          m.id === memeId ? { ...m, upvotes: data.upvotes } : m
        )
      )

      // Adjust userUpvotes state if server response differed from client guess
      const finalUpvoted = data.active
      if (finalUpvoted !== !hasUpvoted) {
        const syncedUpvotes = finalUpvoted
          ? [...userUpvotes, memeId]
          : userUpvotes.filter(id => id !== memeId)
        setUserUpvotes(syncedUpvotes)
        localStorage.setItem('telugumemes_upvotes', JSON.stringify(syncedUpvotes))
      }

    } catch (err) {
      console.error(err)
      // Revert optimistic updates
      setMemes(prev =>
        prev.map(m =>
          m.id === memeId
            ? { ...m, upvotes: hasUpvoted ? m.upvotes + 1 : Math.max(0, m.upvotes - 1) }
            : m
        )
      )
      setUserUpvotes(userUpvotes)
      localStorage.setItem('telugumemes_upvotes', JSON.stringify(userUpvotes))
    }
  }

  const handleCopyLink = (memeId: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    const shareLink = `${origin}/trending?meme=${memeId}`
    navigator.clipboard.writeText(shareLink)
    setCopiedId(memeId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const formatDate = (isoString: string) => {
    const d = new Date(isoString)
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="w-full flex flex-col gap-8">
      {memes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {memes.map(meme => {
            const hasUpvoted = userUpvotes.includes(meme.id)
            const isHighlighted = highlightMemeId === meme.id
            return (
              <div
                key={meme.id}
                id={`meme-card-${meme.id}`}
                className={`glass-card rounded-2xl overflow-hidden flex flex-col justify-between border transition-all duration-300 ${
                  isHighlighted ? 'border-accent bg-accent/5' : 'border-white/5'
                }`}
              >
                {/* Image and Header */}
                <div>
                  <div className="p-4 flex items-center justify-between border-b border-white/5 bg-black/20">
                    <span className="text-xs text-white font-bold tracking-wide flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-accent fill-current" />
                      {meme.title || 'UGC Creation'}
                    </span>
                    <span className="text-[10px] text-zinc-500">{formatDate(meme.created_at)}</span>
                  </div>

                  {/* Image Aspect ratio container */}
                  <div className="relative aspect-square w-full bg-zinc-950 flex items-center justify-center p-2">
                    <img
                      src={meme.image_url}
                      alt={meme.title || 'Community meme'}
                      className="max-w-full max-h-full object-contain rounded-lg shadow-md"
                      loading="lazy"
                    />
                  </div>
                </div>

                {/* Actions Section */}
                <div className="p-4 border-t border-white/5 bg-zinc-900/20 flex gap-4 items-center">
                  {/* Upvote Toggle */}
                  <button
                    onClick={() => handleUpvote(meme.id)}
                    className={`flex-grow flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                      hasUpvoted
                        ? 'bg-accent/20 border-accent text-accent'
                        : 'bg-white/5 border-white/10 hover:border-white/20 text-zinc-300 hover:text-white'
                    }`}
                  >
                    <ThumbsUp className={`h-4 w-4 ${hasUpvoted ? 'fill-current' : ''}`} />
                    Upvotes ({meme.upvotes})
                  </button>

                  {/* Share button */}
                  <button
                    onClick={() => handleCopyLink(meme.id)}
                    className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-zinc-400 hover:text-white transition-all text-xs font-semibold flex items-center gap-1.5"
                    title="Copy sharing link"
                  >
                    {copiedId === meme.id ? (
                      <>
                        <Check className="h-4 w-4 text-green-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Share2 className="h-4 w-4" />
                        Share
                      </>
                    )}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="glass-panel p-12 rounded-2xl text-center flex flex-col items-center bg-zinc-950/20">
          <Flame className="h-10 w-10 text-zinc-600 mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">Trending Feed Empty</h3>
          <p className="text-zinc-500 text-xs max-w-sm mb-4">
            No community memes have been generated yet. Be the first to create one and share it!
          </p>
          <a
            href="/create"
            className="px-4 py-2 rounded-xl bg-primary text-white font-semibold text-xs hover:bg-accent transition-all"
          >
            Create a Meme
          </a>
        </div>
      )}
    </div>
  )
}
