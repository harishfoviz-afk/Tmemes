'use client'

import React, { useState, useRef } from 'react'
import { Upload, File, Trash2, CheckCircle2, AlertCircle, Plus, Loader2, Sparkles, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface AdminIngestProps {
  actors: any[]
  emotions: any[]
  userEmail: string
}

interface UploadItem {
  id: string
  file: File
  type: 'image' | 'audio'
  status: 'pending' | 'uploading' | 'success' | 'error'
  errorMsg?: string
}

export default function AdminIngest({ actors, emotions, userEmail }: AdminIngestProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<UploadItem[]>([])
  
  // Batch meta values
  const [selectedActorId, setSelectedActorId] = useState('')
  const [selectedEmotionId, setSelectedEmotionId] = useState('')
  const [movieName, setMovieName] = useState('')
  const [dialogue, setDialogue] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [popularityScore, setPopularScore] = useState(80)

  const [isProcessing, setIsProcessing] = useState(false)
  const [progressMsg, setProgressMsg] = useState('')

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return
    addFiles(Array.from(files))
  }

  const addFiles = (fileList: File[]) => {
    const newItems = fileList.map(file => {
      const isAudio = file.type.startsWith('audio/') || file.name.endsWith('.mp3')
      const isImage = file.type.startsWith('image/')
      
      return {
        id: `upload-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        file,
        type: isAudio ? 'audio' as const : 'image' as const,
        status: (isAudio || isImage) ? 'pending' as const : 'error' as const,
        errorMsg: !(isAudio || isImage) ? 'Unsupported file format (must be Image/MP3)' : undefined
      }
    })
    
    setItems(prev => [...prev, ...newItems])
  }

  const removeItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id))
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    if (e.dataTransfer.files) {
      addFiles(Array.from(e.dataTransfer.files))
    }
  }

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.refresh()
  }

  const startIngestion = async () => {
    const pendingItems = items.filter(item => item.status === 'pending')
    if (pendingItems.length === 0) {
      alert('No pending files to ingest!')
      return
    }

    setIsProcessing(true)
    const supabase = createClient()
    const parsedTags = tagsInput.split(',').map(t => t.trim()).filter(Boolean)
    
    // Process items sequentially
    for (let i = 0; i < pendingItems.length; i++) {
      const item = pendingItems[i]
      setProgressMsg(`Processing file ${i + 1} of ${pendingItems.length}: ${item.file.name}...`)
      
      // Update item status to uploading
      setItems(prev => prev.map(x => x.id === item.id ? { ...x, status: 'uploading' } : x))

      try {
        const bucket = item.type === 'image' ? 'meme-templates' : 'meme-audio'
        const ext = item.file.name.substring(item.file.name.lastIndexOf('.'))
        const storageFileName = `admin_${Date.now()}_${Math.random().toString(36).substring(7)}${ext}`

        // 1. Upload to Supabase Storage
        const { error: storageError } = await supabase.storage
          .from(bucket)
          .upload(storageFileName, item.file, {
            cacheControl: '3600',
            upsert: true
          })

        if (storageError) throw storageError

        // 2. Get Public URL
        const { data: { publicUrl } } = supabase.storage
          .from(bucket)
          .getPublicUrl(storageFileName)

        // 3. Save metadata into Postgres tables
        if (item.type === 'image') {
          // Templates table insert
          const { data: templateData, error: templateError } = await supabase
            .from('templates')
            .insert({
              title: item.file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " "), // strip extension and format title
              image_url: publicUrl,
              movie_name: movieName || null,
              dialogue: dialogue || null,
              tags: parsedTags,
              popularity_score: popularityScore
            })
            .select('id')
            .single()

          if (templateError) throw templateError

          // Link Actor if selected
          if (selectedActorId) {
            const { error: actorRelError } = await supabase
              .from('template_actors')
              .insert({
                template_id: templateData.id,
                actor_id: selectedActorId
              })
            if (actorRelError) console.error('Failed to link actor:', actorRelError)
          }

          // Link Emotion if selected
          if (selectedEmotionId) {
            const { error: emotionRelError } = await supabase
              .from('template_emotions')
              .insert({
                template_id: templateData.id,
                emotion_id: selectedEmotionId
              })
            if (emotionRelError) console.error('Failed to link emotion:', emotionRelError)
          }

        } else {
          // Soundboard clips insert
          const { error: clipError } = await supabase
            .from('soundboard_clips')
            .insert({
              title: item.file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " "),
              audio_url: publicUrl,
              dialogue: dialogue || item.file.name.replace(/\.[^/.]+$/, ""),
              movie_name: movieName || null,
              actor_id: selectedActorId || null,
              tags: parsedTags,
              popularity_score: popularityScore
            })

          if (clipError) throw clipError
        }

        // Mark success
        setItems(prev => prev.map(x => x.id === item.id ? { ...x, status: 'success' } : x))

      } catch (err: any) {
        console.error(err)
        setItems(prev => prev.map(x => x.id === item.id ? { ...x, status: 'error', errorMsg: err.message || 'Upload failed' } : x))
      }
    }

    setIsProcessing(false)
    setProgressMsg('Ingestion process complete!')
  }

  const clearCompleted = () => {
    setItems(prev => prev.filter(item => item.status !== 'success'))
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full max-w-7xl mx-auto items-start text-left">
      
      {/* LEFT: SETTINGS FORM */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        
        {/* Admin Card Info */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Ingestion Admin
            </h2>
            <button
              onClick={handleSignOut}
              className="text-xs text-red-400 hover:text-red-300 font-semibold flex items-center gap-1 bg-white/5 border border-white/5 px-2.5 py-1.5 rounded-lg"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
          <p className="text-xs text-zinc-400">Authenticated as: <span className="text-white font-mono">{userEmail}</span></p>
        </div>

        {/* Batch Meta Configuration */}
        <div className="glass-panel p-6 rounded-2xl space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider text-zinc-400 border-b border-white/5 pb-2">
            Batch Metadata Assignment
          </h3>

          {/* Actor selection */}
          <div>
            <label htmlFor="batch-actor" className="block text-xs font-semibold text-zinc-400 mb-1.5">
              Assign Comedian / Actor
            </label>
            <select
              id="batch-actor"
              value={selectedActorId}
              onChange={e => setSelectedActorId(e.target.value)}
              className="w-full text-sm bg-zinc-900 border border-white/10 rounded-xl px-4 py-2 text-zinc-300 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary cursor-pointer"
            >
              <option value="">No Actor Assigned</option>
              {actors.map(actor => (
                <option key={actor.id} value={actor.id}>
                  {actor.name}
                </option>
              ))}
            </select>
          </div>

          {/* Emotion selection */}
          <div>
            <label htmlFor="batch-emotion" className="block text-xs font-semibold text-zinc-400 mb-1.5">
              Assign Emotion Vibe (For Templates only)
            </label>
            <select
              id="batch-emotion"
              value={selectedEmotionId}
              onChange={e => setSelectedEmotionId(e.target.value)}
              className="w-full text-sm bg-zinc-900 border border-white/10 rounded-xl px-4 py-2 text-zinc-300 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary cursor-pointer"
            >
              <option value="">No Emotion Assigned</option>
              {emotions.map(emotion => (
                <option key={emotion.id} value={emotion.id}>
                  {emotion.name}
                </option>
              ))}
            </select>
          </div>

          {/* Movie Name */}
          <div>
            <label htmlFor="batch-movie" className="block text-xs font-semibold text-zinc-400 mb-1.5">
              Movie Name
            </label>
            <input
              id="batch-movie"
              type="text"
              placeholder="e.g. Ready, Sontham, King"
              value={movieName}
              onChange={e => setMovieName(e.target.value)}
              className="w-full text-sm bg-zinc-900 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary rounded-xl px-3 py-2 text-white focus:outline-none transition-all"
            />
          </div>

          {/* Dialogue text */}
          <div>
            <label htmlFor="batch-dialogue" className="block text-xs font-semibold text-zinc-400 mb-1.5">
              Dialogue text (Telugu / English)
            </label>
            <input
              id="batch-dialogue"
              type="text"
              placeholder="Famous dialogue quote"
              value={dialogue}
              onChange={e => setDialogue(e.target.value)}
              className="w-full text-sm bg-zinc-900 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary rounded-xl px-3 py-2 text-white focus:outline-none transition-all font-telugu"
            />
          </div>

          {/* Tags */}
          <div>
            <label htmlFor="batch-tags" className="block text-xs font-semibold text-zinc-400 mb-1.5">
              Meta Tags (Comma-separated)
            </label>
            <input
              id="batch-tags"
              type="text"
              placeholder="brahmi, shocked, classic"
              value={tagsInput}
              onChange={e => setTagsInput(e.target.value)}
              className="w-full text-sm bg-zinc-900 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary rounded-xl px-3 py-2 text-white focus:outline-none transition-all"
            />
          </div>

          {/* Popularity score */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label htmlFor="batch-popularity" className="text-xs font-semibold text-zinc-400">
                Popularity Score
              </label>
              <span className="text-xs text-zinc-500">{popularityScore}</span>
            </div>
            <input
              id="batch-popularity"
              type="range"
              min="50"
              max="100"
              value={popularityScore}
              onChange={e => setPopularScore(parseInt(e.target.value))}
              className="w-full accent-primary bg-zinc-900 h-1.5 rounded-lg appearance-none cursor-pointer"
            />
          </div>

        </div>

      </div>

      {/* RIGHT: DRAG & DROP & UPLOAD LIST */}
      <div className="lg:col-span-7 flex flex-col gap-6">
        
        {/* Dropzone */}
        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="glass-panel border-2 border-dashed border-white/15 hover:border-primary/40 hover:bg-zinc-950/20 transition-all rounded-2xl p-10 text-center flex flex-col items-center justify-center cursor-pointer group min-h-[220px]"
        >
          <Upload className="h-10 w-10 text-zinc-500 group-hover:text-primary transition-colors mb-3" />
          <h3 className="text-base font-bold text-white mb-1">Drag and drop files here</h3>
          <p className="text-zinc-500 text-xs max-w-sm mb-4">
            Upload multiple image templates (.jpg, .png) or audio bytes (.mp3). Mapped settings apply to the whole batch.
          </p>
          <button
            type="button"
            className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 group-hover:border-white/20 text-xs font-bold text-white transition-all"
          >
            Browse Files
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            multiple
            accept="image/*,audio/mpeg"
            className="hidden"
          />
        </div>

        {/* Upload list */}
        {items.length > 0 && (
          <div className="glass-panel p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <h3 className="text-sm font-bold text-white">
                Queue ({items.length} files ready)
              </h3>
              <button
                onClick={clearCompleted}
                className="text-[11px] font-semibold text-zinc-400 hover:text-white"
              >
                Clear Completed
              </button>
            </div>

            <div className="max-h-[300px] overflow-y-auto space-y-2 pr-2">
              {items.map(item => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/5"
                >
                  <div className="flex items-center gap-3">
                    <File className={`h-5 w-5 ${item.type === 'image' ? 'text-accent' : 'text-primary'}`} />
                    <div className="text-left">
                      <p className="text-xs font-bold text-white line-clamp-1 max-w-[280px]">{item.file.name}</p>
                      <p className="text-[10px] text-zinc-500">
                        {item.type.toUpperCase()} • {(item.file.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Status badge */}
                    {item.status === 'pending' && (
                      <span className="text-[9px] font-semibold px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
                        Pending
                      </span>
                    )}
                    {item.status === 'uploading' && (
                      <span className="text-[9px] font-semibold px-2 py-0.5 rounded bg-primary/20 text-primary flex items-center gap-1">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Uploading
                      </span>
                    )}
                    {item.status === 'success' && (
                      <span className="text-[9px] font-semibold px-2 py-0.5 rounded bg-green-500/20 text-green-400 flex items-center gap-0.5">
                        <CheckCircle2 className="h-3 w-3" />
                        Done
                      </span>
                    )}
                    {item.status === 'error' && (
                      <span
                        className="text-[9px] font-semibold px-2 py-0.5 rounded bg-red-500/20 text-red-400 flex items-center gap-0.5"
                        title={item.errorMsg}
                      >
                        <AlertCircle className="h-3 w-3" />
                        Error
                      </span>
                    )}

                    {/* Delete button */}
                    <button
                      onClick={() => removeItem(item.id)}
                      disabled={isProcessing}
                      className="p-1 text-zinc-500 hover:text-red-400 transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Start batch upload button */}
            <div className="pt-2 border-t border-white/5 flex flex-col gap-3">
              {isProcessing && (
                <div className="text-xs text-zinc-400 flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  {progressMsg}
                </div>
              )}
              
              <button
                onClick={startIngestion}
                disabled={isProcessing}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-accent hover:from-accent hover:to-primary text-white font-bold text-sm shadow-lg shadow-primary/20 disabled:opacity-50 disabled:pointer-events-none transition-all"
              >
                {isProcessing ? 'Processing Batch Ingestion...' : 'Start Ingestion Pipeline'}
              </button>
            </div>

          </div>
        )}

      </div>

    </div>
  )
}
