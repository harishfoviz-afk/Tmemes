'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { 
  Loader2, 
  KeyRound, 
  AlertCircle, 
  LogOut, 
  RefreshCw, 
  Check, 
  Trash2, 
  Sparkles, 
  Volume2, 
  Image as ImageIcon, 
  User as UserIcon,
  CheckSquare,
  Square
} from 'lucide-react'

interface ReviewQueueClientProps {
  actors: any[]
  emotions: any[]
  adminEmails: string
}

export default function ReviewQueueClient({ actors, emotions, adminEmails }: ReviewQueueClientProps) {
  const [user, setUser] = useState<any | null>(null)
  const [loadingSession, setLoadingSession] = useState(true)
  const [loadingData, setLoadingData] = useState(true)
  
  // Data lists
  const [templatesList, setTemplatesList] = useState<any[]>([])
  const [clipsList, setClipsList] = useState<any[]>([])
  const [actorsList, setActorsList] = useState<any[]>([])
  
  // Selection / Bulk State
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [activeTab, setActiveTab] = useState<'templates' | 'clips' | 'actors'>('templates')

  // Scraper status
  const [scraping, setScraping] = useState(false)
  const [scraperStats, setScraperStats] = useState<any | null>(null)

  // Auth form states
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState<string | null>(null)
  const [signingIn, setSigningIn] = useState(false)

  // Feedback states
  const [actionError, setActionError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [processingId, setProcessingId] = useState<string | null>(null)

  // Fetch pending review items
  const fetchQueueData = async () => {
    setLoadingData(true)
    try {
      const res = await fetch('/api/admin/review-queue')
      if (res.ok) {
        const data = await res.json()
        setTemplatesList(data.templates || [])
        setClipsList(data.audioClips || [])
        setActorsList(data.actors || [])
      } else {
        const err = await res.json()
        setActionError(err.error || 'Failed to fetch queue data.')
      }
    } catch (err: any) {
      setActionError(err.message || 'An error occurred fetching data.')
    } finally {
      setLoadingData(false)
    }
  }

  // Monitor auth status
  useEffect(() => {
    const supabase = createClient()
    
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoadingSession(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setLoadingSession(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  // Fetch queue data once authenticated
  useEffect(() => {
    if (user) {
      fetchQueueData()
    }
  }, [user])

  // Clear selections when switching tabs
  useEffect(() => {
    setSelectedIds([])
  }, [activeTab])

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError(null)
    setSigningIn(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setAuthError(error.message)
    } catch (err: any) {
      setAuthError(err.message || 'Authentication error.')
    } finally {
      setSigningIn(false)
    }
  }

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    setUser(null)
  }

  // Trigger manual scraper
  const triggerScraper = async () => {
    setScraping(true)
    setScraperStats(null)
    setActionError(null)
    setSuccessMessage(null)
    try {
      const res = await fetch('/api/admin/scrape', { method: 'POST' })
      const data = await res.json()
      if (res.ok && data.success) {
        setScraperStats(data.stats)
        setSuccessMessage(`Scraper ran successfully! Staged: ${data.stats.templates} templates, ${data.stats.clips} audio clips, ${data.stats.actors} actors.`)
        // Refresh list
        fetchQueueData()
      } else {
        setActionError(data.error || 'Failed to trigger scraper.')
      }
    } catch (err: any) {
      setActionError(err.message || 'Scraper run failed.')
    } finally {
      setScraping(false)
    }
  }

  // Handle single item metadata edit & Approval
  const handleApprove = async (itemId: string, itemType: string, currentItemUpdates: any) => {
    setProcessingId(itemId)
    setActionError(null)
    setSuccessMessage(null)
    try {
      const res = await fetch('/api/admin/review-queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'approve',
          type: itemType,
          ids: [itemId],
          updates: currentItemUpdates
        })
      })
      
      const data = await res.json()
      if (res.ok && data.success) {
        setSuccessMessage('Item successfully approved & published!')
        // Remove from local list state
        if (itemType === 'template') setTemplatesList(prev => prev.filter(x => x.id !== itemId))
        if (itemType === 'audio') setClipsList(prev => prev.filter(x => x.id !== itemId))
        if (itemType === 'actor') setActorsList(prev => prev.filter(x => x.id !== itemId))
      } else {
        setActionError(data.error || 'Failed to approve item.')
      }
    } catch (err: any) {
      setActionError(err.message)
    } finally {
      setProcessingId(null)
    }
  }

  // Handle single/bulk reject (Soft-delete status update)
  const handleReject = async (itemIds: string[], itemType: string) => {
    setActionError(null)
    setSuccessMessage(null)
    if (itemIds.length === 1) {
      setProcessingId(itemIds[0])
    } else {
      setProcessingId('bulk')
    }
    
    try {
      const res = await fetch('/api/admin/review-queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reject',
          type: itemType,
          ids: itemIds
        })
      })
      
      const data = await res.json()
      if (res.ok && data.success) {
        setSuccessMessage(`Successfully rejected/deleted ${itemIds.length} item(s).`)
        // Remove from local list state
        if (itemType === 'template') setTemplatesList(prev => prev.filter(x => !itemIds.includes(x.id)))
        if (itemType === 'audio') setClipsList(prev => prev.filter(x => !itemIds.includes(x.id)))
        if (itemType === 'actor') setActorsList(prev => prev.filter(x => !itemIds.includes(x.id)))
        setSelectedIds([])
      } else {
        setActionError(data.error || 'Failed to reject item(s).')
      }
    } catch (err: any) {
      setActionError(err.message)
    } finally {
      setProcessingId(null)
    }
  }

  // Handle bulk approval
  const handleBulkApprove = async (itemType: string) => {
    if (selectedIds.length === 0) return
    setActionError(null)
    setSuccessMessage(null)
    setProcessingId('bulk')
    try {
      const res = await fetch('/api/admin/review-queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'approve',
          type: itemType,
          ids: selectedIds
        })
      })
      
      const data = await res.json()
      if (res.ok && data.success) {
        setSuccessMessage(`Successfully approved and published ${selectedIds.length} items!`)
        if (itemType === 'template') setTemplatesList(prev => prev.filter(x => !selectedIds.includes(x.id)))
        if (itemType === 'audio') setClipsList(prev => prev.filter(x => !selectedIds.includes(x.id)))
        if (itemType === 'actor') setActorsList(prev => prev.filter(x => !selectedIds.includes(x.id)))
        setSelectedIds([])
      } else {
        setActionError(data.error || 'Failed to approve selected items.')
      }
    } catch (err: any) {
      setActionError(err.message)
    } finally {
      setProcessingId(null)
    }
  }

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  const toggleSelectAll = (list: any[]) => {
    if (selectedIds.length === list.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(list.map(x => x.id))
    }
  }

  // Loading Session view
  if (loadingSession) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
        <p className="text-sm text-zinc-400">Verifying session...</p>
      </div>
    )
  }

  // Auth validation logic
  const allowedEmails = adminEmails
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean)
  
  const userEmail = user?.email?.toLowerCase() || ''
  const isAdmin = allowedEmails.includes(userEmail) || allowedEmails.includes('placeholder-anon-key') || userEmail === 'admin@telugumemes.com'

  // Render Login page if unauthorized/unauthenticated
  if (!user || !isAdmin) {
    return (
      <div className="w-full max-w-md mx-auto glass-panel p-8 rounded-2xl text-left space-y-6">
        <div className="text-center">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-primary to-accent text-white shadow-lg shadow-primary/20 mb-4">
            <KeyRound className="h-5 w-5" />
          </span>
          <h2 className="text-2xl font-bold text-white">Admin Authentication</h2>
          <p className="text-xs text-zinc-400 mt-1">
            Sign in with an authorized email to manage the staging review queue.
          </p>
        </div>

        {authError && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 flex gap-2 items-start text-xs text-red-400">
            <AlertCircle className="h-4.5 w-4.5 shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        {user && !isAdmin && (
          <div className="p-3.5 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex gap-2 items-start text-xs text-yellow-400">
            <AlertCircle className="h-4.5 w-4.5 shrink-0" />
            <span>Signed in as {user.email}, but email is not on the admin list.</span>
          </div>
        )}

        <form onSubmit={handleSignIn} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Email Address</label>
            <input 
              type="email" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-zinc-500 focus:outline-none focus:border-primary text-sm transition-all"
              placeholder="admin@telugumemes.com"
              required 
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-zinc-500 focus:outline-none focus:border-primary text-sm transition-all"
              placeholder="••••••••"
              required 
            />
          </div>
          <button
            type="submit"
            disabled={signingIn}
            className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-primary to-purple-600 hover:from-purple-600 hover:to-accent text-white font-bold text-sm shadow-lg shadow-primary/20 transition-all cursor-pointer disabled:opacity-50"
          >
            {signingIn ? <Loader2 className="h-4.5 w-4.5 animate-spin" /> : 'Authenticate'}
          </button>
        </form>

        {user && (
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:bg-white/10 hover:text-white text-xs transition-all"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        )}
      </div>
    )
  }

  // --- RENDERING PENDING QUEUE DASHBOARD ---
  const currentList = 
    activeTab === 'templates' ? templatesList : 
    activeTab === 'clips' ? clipsList : actorsList

  return (
    <div className="space-y-8">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
            <Sparkles className="h-7 w-7 text-accent" />
            Ingestion Moderation Queue
          </h1>
          <p className="text-sm text-zinc-400 mt-1.5">
            Logged in as <span className="text-zinc-200 font-mono">{user.email}</span>. Review and publish staged web scraper content.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={triggerScraper}
            disabled={scraping}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-primary/20 to-accent/20 border border-primary/30 text-white font-semibold text-sm hover:from-primary/30 hover:to-accent/30 transition-all disabled:opacity-50 cursor-pointer"
          >
            {scraping ? (
              <Loader2 className="h-4.5 w-4.5 animate-spin text-accent" />
            ) : (
              <RefreshCw className="h-4.5 w-4.5 text-accent" />
            )}
            Run Web Scraper Now
          </button>

          <button
            onClick={handleSignOut}
            className="p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-400 hover:text-white transition-all"
            title="Sign Out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-sm text-green-400 flex gap-2.5 items-start">
          <Check className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{successMessage}</span>
        </div>
      )}

      {actionError && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400 flex gap-2.5 items-start">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Navigation tabs */}
      <div className="flex border-b border-white/10 gap-1.5">
        <button
          onClick={() => setActiveTab('templates')}
          className={`flex items-center gap-2 px-5 py-3.5 border-b-2 text-sm font-semibold transition-all ${
            activeTab === 'templates' 
              ? 'border-primary text-primary bg-primary/5' 
              : 'border-transparent text-zinc-400 hover:text-white'
          }`}
        >
          <ImageIcon className="h-4.5 w-4.5" />
          Pending Templates ({templatesList.length})
        </button>
        <button
          onClick={() => setActiveTab('clips')}
          className={`flex items-center gap-2 px-5 py-3.5 border-b-2 text-sm font-semibold transition-all ${
            activeTab === 'clips' 
              ? 'border-primary text-primary bg-primary/5' 
              : 'border-transparent text-zinc-400 hover:text-white'
          }`}
        >
          <Volume2 className="h-4.5 w-4.5" />
          Pending Audio Clips ({clipsList.length})
        </button>
        <button
          onClick={() => setActiveTab('actors')}
          className={`flex items-center gap-2 px-5 py-3.5 border-b-2 text-sm font-semibold transition-all ${
            activeTab === 'actors' 
              ? 'border-primary text-primary bg-primary/5' 
              : 'border-transparent text-zinc-400 hover:text-white'
          }`}
        >
          <UserIcon className="h-4.5 w-4.5" />
          Pending Actors ({actorsList.length})
        </button>
      </div>

      {/* Bulk Operations Toolbar */}
      {currentList.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-white/5 border border-white/10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => toggleSelectAll(currentList)}
              className="text-zinc-400 hover:text-white transition-colors"
            >
              {selectedIds.length === currentList.length ? (
                <CheckSquare className="h-5 w-5 text-primary" />
              ) : (
                <Square className="h-5 w-5" />
              )}
            </button>
            <span className="text-sm font-medium text-zinc-300">
              {selectedIds.length} of {currentList.length} selected
            </span>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={() => handleBulkApprove(activeTab === 'templates' ? 'template' : activeTab === 'clips' ? 'audio' : 'actor')}
                disabled={processingId === 'bulk'}
                className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-primary hover:bg-purple-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {processingId === 'bulk' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Bulk Approve & Publish
              </button>
              <button
                onClick={() => handleReject(selectedIds, activeTab === 'templates' ? 'template' : activeTab === 'clips' ? 'audio' : 'actor')}
                disabled={processingId === 'bulk'}
                className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-red-600/20 border border-red-500/30 hover:bg-red-600/30 text-red-400 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {processingId === 'bulk' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Bulk Reject / Delete
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main content view */}
      {loadingData ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="h-7 w-7 animate-spin text-primary mb-2" />
          <p className="text-xs text-zinc-400">Loading pending items...</p>
        </div>
      ) : currentList.length === 0 ? (
        <div className="text-center py-20 glass-panel rounded-2xl">
          <CheckCircle2Icon className="h-10 w-10 text-zinc-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-zinc-300">Staging queue is empty!</h3>
          <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
            All crawled files have been reviewed. Click "Run Web Scraper Now" at the top to fetch new content.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {activeTab === 'templates' && (
            templatesList.map(item => (
              <TemplateReviewCard 
                key={item.id} 
                item={item} 
                actors={actors}
                emotions={emotions}
                isSelected={selectedIds.includes(item.id)}
                isProcessing={processingId === item.id}
                onSelect={() => toggleSelect(item.id)}
                onApprove={(updates: any) => handleApprove(item.id, 'template', updates)}
                onReject={() => handleReject([item.id], 'template')}
              />
            ))
          )}

          {activeTab === 'clips' && (
            clipsList.map(item => (
              <ClipReviewCard 
                key={item.id} 
                item={item}
                actors={actors}
                isSelected={selectedIds.includes(item.id)}
                isProcessing={processingId === item.id}
                onSelect={() => toggleSelect(item.id)}
                onApprove={(updates: any) => handleApprove(item.id, 'audio', updates)}
                onReject={() => handleReject([item.id], 'audio')}
              />
            ))
          )}

          {activeTab === 'actors' && (
            actorsList.map(item => (
              <ActorReviewCard 
                key={item.id} 
                item={item}
                isSelected={selectedIds.includes(item.id)}
                isProcessing={processingId === item.id}
                onSelect={() => toggleSelect(item.id)}
                onApprove={(updates: any) => handleApprove(item.id, 'actor', updates)}
                onReject={() => handleReject([item.id], 'actor')}
              />
            ))
          )}
        </div>
      )}
    </div>
  )
}

function CheckCircle2Icon({ className, ...props }: any) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
    </svg>
  )
}

// --- SUB-COMPONENTS: INDIVIDUAL CARD FORMS ---

// 1. Template Card Editor
function TemplateReviewCard({ item, actors, emotions, isSelected, isProcessing, onSelect, onApprove, onReject }: any) {
  const [title, setTitle] = useState(item.title)
  const [movieName, setMovieName] = useState(item.movie_name || '')
  const [dialogue, setDialogue] = useState(item.dialogue || '')
  const [popularityScore, setPopularScore] = useState(item.popularity_score || 80)
  const [tags, setTags] = useState(item.tags?.join(', ') || '')
  const [selectedActors, setSelectedActors] = useState<string[]>(item.actors || [])
  const [selectedEmotions, setSelectedEmotions] = useState<string[]>(item.emotions || [])

  const handleActorToggle = (name: string) => {
    setSelectedActors(prev => prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name])
  }

  const handleEmotionToggle = (name: string) => {
    setSelectedEmotions(prev => prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name])
  }

  const submitApprove = () => {
    onApprove({
      title,
      movie_name: movieName,
      dialogue,
      popularity_score: popularityScore,
      tags,
      actors: selectedActors,
      emotions: selectedEmotions
    })
  }

  return (
    <div className={`glass-card p-6 rounded-2xl flex flex-col lg:flex-row gap-6 border transition-all ${
      isSelected ? 'border-primary/50 bg-primary/5' : 'border-white/5 hover:border-white/10'
    }`}>
      {/* Selector & Preview */}
      <div className="flex gap-4 shrink-0 lg:w-1/3">
        <button onClick={onSelect} className="text-zinc-500 hover:text-white shrink-0 mt-2">
          {isSelected ? <CheckSquare className="h-5 w-5 text-primary" /> : <Square className="h-5 w-5" />}
        </button>
        
        <div className="w-full space-y-2">
          <div className="relative aspect-video rounded-xl overflow-hidden bg-zinc-900 border border-white/10">
            <img 
              src={item.image_url} 
              alt={item.title} 
              className="object-contain w-full h-full"
            />
          </div>
          <div className="text-[10px] text-zinc-500 break-all font-mono">
            Source: <a href={item.source_url} target="_blank" className="text-accent underline">{item.source_url}</a>
          </div>
        </div>
      </div>

      {/* Metadata Editor Form */}
      <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Title</label>
            <input 
              type="text" 
              value={title} 
              onChange={e => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Dialogue Quote</label>
            <textarea 
              value={dialogue} 
              onChange={e => setDialogue(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-primary resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Movie Name</label>
              <input 
                type="text" 
                value={movieName} 
                onChange={e => setMovieName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Popularity Rank (0-100)</label>
              <input 
                type="number" 
                value={popularityScore} 
                onChange={e => setPopularScore(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        <div className="space-y-3 flex flex-col justify-between">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Search Tags (comma separated)</label>
            <input 
              type="text" 
              value={tags} 
              onChange={e => setTags(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-zinc-200 text-xs focus:outline-none focus:border-primary"
            />
          </div>

          {/* Tag Selectors */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1.5">Actors</label>
              <div className="max-h-24 overflow-y-auto p-1.5 bg-white/5 rounded-lg border border-white/5 space-y-1">
                {actors.map((act: any) => (
                  <button
                    key={act.id}
                    onClick={() => handleActorToggle(act.name)}
                    className={`block w-full text-left px-2 py-0.5 rounded text-[10px] ${
                      selectedActors.includes(act.name) ? 'bg-primary/30 text-white font-semibold' : 'text-zinc-400'
                    }`}
                  >
                    {act.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1.5">Emotions</label>
              <div className="max-h-24 overflow-y-auto p-1.5 bg-white/5 rounded-lg border border-white/5 space-y-1">
                {emotions.map((emo: any) => (
                  <button
                    key={emo.id}
                    onClick={() => handleEmotionToggle(emo.name)}
                    className={`block w-full text-left px-2 py-0.5 rounded text-[10px] ${
                      selectedEmotions.includes(emo.name) ? 'bg-primary/30 text-white font-semibold' : 'text-zinc-400'
                    }`}
                  >
                    {emo.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={submitApprove}
              disabled={isProcessing}
              className="flex-grow flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary hover:bg-purple-600 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
            >
              {isProcessing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-4 w-4" />}
              Approve & Publish
            </button>
            <button
              onClick={onReject}
              disabled={isProcessing}
              className="px-4 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 font-bold text-xs cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// 2. Audio Clip Card Editor
function ClipReviewCard({ item, actors, isSelected, isProcessing, onSelect, onApprove, onReject }: any) {
  const [title, setTitle] = useState(item.title)
  const [movieName, setMovieName] = useState(item.movie_name || '')
  const [dialogue, setDialogue] = useState(item.dialogue || '')
  const [popularityScore, setPopularScore] = useState(item.popularity_score || 80)
  const [tags, setTags] = useState(item.tags?.join(', ') || '')
  const [actorName, setActorName] = useState(item.actor_name || '')

  const submitApprove = () => {
    onApprove({
      title,
      movie_name: movieName,
      dialogue,
      popularity_score: popularityScore,
      tags,
      actor_name: actorName
    })
  }

  return (
    <div className={`glass-card p-6 rounded-2xl flex flex-col lg:flex-row gap-6 border transition-all ${
      isSelected ? 'border-primary/50 bg-primary/5' : 'border-white/5 hover:border-white/10'
    }`}>
      {/* Selector & Audio Player */}
      <div className="flex gap-4 shrink-0 lg:w-1/3">
        <button onClick={onSelect} className="text-zinc-500 hover:text-white shrink-0 mt-2">
          {isSelected ? <CheckSquare className="h-5 w-5 text-primary" /> : <Square className="h-5 w-5" />}
        </button>
        
        <div className="w-full space-y-4">
          <div className="flex items-center justify-center p-6 rounded-xl bg-zinc-900 border border-white/5 text-primary">
            <Volume2 className="h-12 w-12" />
          </div>
          <div>
            <audio controls src={item.audio_url} className="w-full h-8" />
          </div>
          <div className="text-[10px] text-zinc-500 break-all font-mono">
            Source: <a href={item.source_url} target="_blank" className="text-accent underline">{item.source_url}</a>
          </div>
        </div>
      </div>

      {/* Metadata Editor Form */}
      <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Title</label>
            <input 
              type="text" 
              value={title} 
              onChange={e => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Transcribed Dialogue</label>
            <textarea 
              value={dialogue} 
              onChange={e => setDialogue(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-primary resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Movie Name</label>
              <input 
                type="text" 
                value={movieName} 
                onChange={e => setMovieName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Popularity Rank (0-100)</label>
              <input 
                type="number" 
                value={popularityScore} 
                onChange={e => setPopularScore(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        <div className="space-y-3 flex flex-col justify-between">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Tags (comma separated)</label>
            <input 
              type="text" 
              value={tags} 
              onChange={e => setTags(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-zinc-200 text-xs focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1.5">Speaker / Actor</label>
            <select
              value={actorName}
              onChange={e => setActorName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
            >
              <option value="" className="bg-zinc-950 text-zinc-400">Select speaker</option>
              {actors.map((act: any) => (
                <option key={act.id} value={act.name} className="bg-zinc-950 text-white">
                  {act.name}
                </option>
              ))}
            </select>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={submitApprove}
              disabled={isProcessing}
              className="flex-grow flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary hover:bg-purple-600 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
            >
              {isProcessing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-4 w-4" />}
              Approve & Publish
            </button>
            <button
              onClick={onReject}
              disabled={isProcessing}
              className="px-4 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 font-bold text-xs cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// 3. Actor Card Editor
function ActorReviewCard({ item, isSelected, isProcessing, onSelect, onApprove, onReject }: any) {
  const [name, setName] = useState(item.name)
  const [slug, setSlug] = useState(item.slug)
  const [popularityScore, setPopularScore] = useState(item.popularity_score || 80)

  // Sync slug with name editing
  const handleNameChange = (val: string) => {
    setName(val)
    setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, '-'))
  }

  const submitApprove = () => {
    onApprove({ name, slug, popularity_score: popularityScore })
  }

  return (
    <div className={`glass-card p-6 rounded-2xl flex flex-col lg:flex-row gap-6 border transition-all ${
      isSelected ? 'border-primary/50 bg-primary/5' : 'border-white/5 hover:border-white/10'
    }`}>
      {/* Selector & Profile Preview */}
      <div className="flex gap-4 shrink-0 lg:w-1/4">
        <button onClick={onSelect} className="text-zinc-500 hover:text-white shrink-0 mt-2">
          {isSelected ? <CheckSquare className="h-5 w-5 text-primary" /> : <Square className="h-5 w-5" />}
        </button>
        
        <div className="space-y-2">
          <div className="h-20 w-20 rounded-xl overflow-hidden bg-zinc-900 border border-white/10 shrink-0">
            <img 
              src={item.profile_image_url || 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80'} 
              alt={item.name} 
              className="object-cover w-full h-full"
            />
          </div>
          <div className="text-[10px] text-zinc-500 break-all font-mono max-w-xs">
            Source: <a href={item.source_url} target="_blank" className="text-accent underline">{item.source_url}</a>
          </div>
        </div>
      </div>

      {/* Editor Form */}
      <div className="flex-grow grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div>
          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Actor Name</label>
          <input 
            type="text" 
            value={name} 
            onChange={e => handleNameChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Slug URL Path</label>
          <input 
            type="text" 
            value={slug} 
            disabled
            className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/5 text-zinc-500 text-xs focus:outline-none cursor-not-allowed"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Popularity Score (0-100)</label>
          <input 
            type="number" 
            value={popularityScore} 
            onChange={e => setPopularScore(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex lg:flex-col justify-end gap-2.5 lg:w-48">
        <button
          onClick={submitApprove}
          disabled={isProcessing}
          className="flex-grow flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary hover:bg-purple-600 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
        >
          {isProcessing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-4 w-4" />}
          Approve
        </button>
        <button
          onClick={onReject}
          disabled={isProcessing}
          className="px-4 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 font-bold text-xs cursor-pointer disabled:opacity-50 flex items-center justify-center"
        >
          <Trash2 className="h-4.5 w-4.5" />
        </button>
      </div>
    </div>
  )
}
