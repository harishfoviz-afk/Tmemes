'use client'

import React, { useRef, useState, useEffect } from 'react'
import { Plus, Download, Share2, Trash2, Type, FileImage, Sparkles, Copy, Check, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

interface TextElement {
  id: string
  text: string
  x: number
  y: number
  fontSize: number
  color: string
  strokeColor: string
  strokeWidth: number
  fontFamily: string
}

interface CanvasEditorProps {
  initialTemplate?: {
    id: string
    title: string
    image_url: string
    dialogue?: string
  }
}

export default function CanvasEditor({ initialTemplate }: CanvasEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [imageSrc, setImageSrc] = useState<string>('')
  const [textElements, setTextElements] = useState<TextElement[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  
  // Sharing & Export States
  const [isSharing, setIsSharing] = useState(false)
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  // Default Canvas Dimensions
  const [canvasWidth, setCanvasWidth] = useState(600)
  const [canvasHeight, setCanvasHeight] = useState(400)

  // Set initial template if provided
  useEffect(() => {
    if (initialTemplate) {
      loadImage(initialTemplate.image_url)
      // Add a default text element with the template's dialogue if available
      const defaultText = initialTemplate.dialogue || 'టెక్స్ట్ ఇక్కడ రాయండి'
      setTextElements([
        {
          id: 'default-text-1',
          text: defaultText,
          x: 300,
          y: 350,
          fontSize: 32,
          color: '#ffffff',
          strokeColor: '#000000',
          strokeWidth: 4,
          fontFamily: 'var(--font-gidugu)'
        }
      ])
      setSelectedId('default-text-1')
    } else {
      // Load a default placeholder
      setImageSrc('')
      setImage(null)
    }
  }, [initialTemplate])

  // Load image helper
  const loadImage = (src: string) => {
    const img = new Image()
    img.crossOrigin = 'anonymous' // To prevent security errors on export
    img.src = src
    img.onload = () => {
      setImage(img)
      setImageSrc(src)
      
      // Calculate scale to fit max width (e.g. 600px)
      const maxWidth = 600
      const scale = Math.min(1, maxWidth / img.width)
      const w = img.width * scale
      const h = img.height * scale
      
      setCanvasWidth(w)
      setCanvasHeight(h)
      
      // Reposition existing text elements if needed
      setTextElements(prev =>
        prev.map(el => ({
          ...el,
          x: Math.min(el.x, w - 50),
          y: Math.min(el.y, h - 20)
        }))
      )
    }
  }

  // Draw Canvas
  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Clear
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Draw Background Image
    if (image) {
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    } else {
      // Placeholder state
      ctx.fillStyle = '#18181b'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      
      ctx.fillStyle = '#52525b'
      ctx.font = '16px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('Select a template or upload an image to start', canvas.width / 2, canvas.height / 2)
    }

    // Draw Text Elements
    textElements.forEach(el => {
      ctx.font = `bold ${el.fontSize}px ${el.fontFamily}, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      
      // Setup styles
      ctx.fillStyle = el.color
      ctx.strokeStyle = el.strokeColor
      ctx.lineWidth = el.strokeWidth
      ctx.lineJoin = 'round'
      ctx.miterLimit = 2

      // Draw stroke first, then fill
      if (el.strokeWidth > 0) {
        ctx.strokeText(el.text, el.x, el.y)
      }
      ctx.fillText(el.text, el.x, el.y)

      // Draw bounding box if selected
      if (el.id === selectedId) {
        ctx.strokeStyle = '#d946ef'
        ctx.lineWidth = 1.5
        ctx.setLineDash([4, 4])
        
        // Measure text
        const metrics = ctx.measureText(el.text)
        const textWidth = metrics.width
        const textHeight = el.fontSize // Approximate height
        
        ctx.strokeRect(
          el.x - textWidth / 2 - 10,
          el.y - textHeight / 2 - 5,
          textWidth + 20,
          textHeight + 10
        )
        ctx.setLineDash([]) // Reset dash
      }
    })
  }

  // Trigger draw when dependencies change
  useEffect(() => {
    draw()
  }, [image, textElements, selectedId, canvasWidth, canvasHeight])

  // Mouse Handlers for Drag & Drop
  const getMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    // Calculate exact coordinates relative to canvas
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height
    return { x, y }
  }

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getMousePos(e)
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Find if clicked on any text
    let clickedId: string | null = null
    
    // Check in reverse order so top elements are selected first
    for (let i = textElements.length - 1; i >= 0; i--) {
      const el = textElements[i]
      ctx.font = `bold ${el.fontSize}px ${el.fontFamily}, sans-serif`
      const width = ctx.measureText(el.text).width
      const height = el.fontSize

      const minX = el.x - width / 2 - 10
      const maxX = el.x + width / 2 + 10
      const minY = el.y - height / 2 - 5
      const maxY = el.y + height / 2 + 5

      if (pos.x >= minX && pos.x <= maxX && pos.y >= minY && pos.y <= maxY) {
        clickedId = el.id
        setDragOffset({ x: pos.x - el.x, y: pos.y - el.y })
        setIsDragging(true)
        break
      }
    }

    setSelectedId(clickedId)
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging || !selectedId) return
    const pos = getMousePos(e)
    
    setTextElements(prev =>
      prev.map(el =>
        el.id === selectedId
          ? { ...el, x: Math.round(pos.x - dragOffset.x), y: Math.round(pos.y - dragOffset.y) }
          : el
      )
    )
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  // Text Elements Add / Remove
  const addTextElement = () => {
    const newEl: TextElement = {
      id: `text-${Date.now()}`,
      text: 'క్రొత్త టెక్స్ట్',
      x: canvasWidth / 2,
      y: canvasHeight / 2,
      fontSize: 28,
      color: '#ffffff',
      strokeColor: '#000000',
      strokeWidth: 4,
      fontFamily: 'var(--font-gidugu)'
    }
    setTextElements(prev => [...prev, newEl])
    setSelectedId(newEl.id)
  }

  const removeTextElement = (id: string) => {
    setTextElements(prev => prev.filter(el => el.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  const updateSelectedText = (key: keyof TextElement, value: any) => {
    if (!selectedId) return
    setTextElements(prev =>
      prev.map(el => (el.id === selectedId ? { ...el, [key]: value } : el))
    )
  }

  const activeElement = textElements.find(el => el.id === selectedId)

  // Handle Custom File Upload
  const handleCustomImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      const reader = new FileReader()
      reader.onload = (event) => {
        if (event.target?.result) {
          loadImage(event.target.result as string)
        }
      }
      reader.readAsDataURL(files[0])
    }
  }

  // Export & Download
  const downloadMeme = () => {
    const canvas = canvasRef.current
    if (!canvas || !image) return
    
    // De-select active outline before export
    const currentSelected = selectedId
    setSelectedId(null)
    
    // Tiny timeout to let canvas render without boundary box
    setTimeout(() => {
      const dataUrl = canvas.toDataURL('image/png')
      const link = document.createElement('a')
      link.download = `telugumeme_${Date.now()}.png`
      link.href = dataUrl
      link.click()
      setSelectedId(currentSelected) // Re-select
    }, 50)
  }

  // Upload & Share Community UGC
  const shareMeme = async () => {
    const canvas = canvasRef.current
    if (!canvas || !image) return
    setIsSharing(true)
    setShareUrl(null)

    // De-select active outline before export
    const currentSelected = selectedId
    setSelectedId(null)

    // Wait a brief frame to render without boundary box
    await new Promise(resolve => setTimeout(resolve, 50))

    try {
      // 1. Get Blob from Canvas
      const blob = await new Promise<Blob | null>(resolve => {
        canvas.toBlob(b => resolve(b), 'image/jpeg', 0.9)
      })

      if (!blob) throw new Error('Could not convert canvas to image blob')

      // 2. Initialize Supabase
      const supabase = createClient()
      const fileName = `export_${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`

      // 3. Upload to storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('user-exports')
        .upload(fileName, blob, {
          contentType: 'image/jpeg',
          cacheControl: '3600'
        })

      if (uploadError) throw new Error(`Storage upload failed: ${uploadError.message}`)

      // 4. Get Public URL
      const { data: { publicUrl } } = supabase.storage
        .from('user-exports')
        .getPublicUrl(fileName)

      // 5. Insert into community_memes table
      const { data: dbData, error: dbError } = await supabase
        .from('community_memes')
        .insert({
          template_id: initialTemplate?.id || null,
          image_url: publicUrl,
          title: initialTemplate ? `Meme on ${initialTemplate.title}` : 'Custom Meme Creation',
          upvotes: 0
        })
        .select('id')
        .single()

      if (dbError) throw new Error(`Database insert failed: ${dbError.message}`)

      // 6. Set Share URL
      const origin = typeof window !== 'undefined' ? window.location.origin : ''
      const finalUrl = `${origin}/trending?meme=${dbData.id}`
      setShareUrl(finalUrl)

    } catch (err: any) {
      console.error(err)
      alert(err.message || 'Something went wrong sharing the meme.')
    } finally {
      setIsSharing(false)
      setSelectedId(currentSelected)
    }
  }

  const copyShareLink = () => {
    if (!shareUrl) return
    navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full max-w-7xl mx-auto items-start">
      
      {/* LEFT COLUMN: CANVAS DISPLAY */}
      <div className="lg:col-span-7 flex flex-col items-center">
        
        {/* Canvas wrapper */}
        <div className="glass-panel p-4 rounded-2xl w-full flex items-center justify-center relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            className="rounded-lg shadow-2xl border border-white/5 cursor-crosshair max-w-full"
            style={{ maxHeight: '65vh' }}
          />
        </div>

        {/* Toolbar below canvas */}
        <div className="flex gap-4 mt-6 w-full justify-center">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/10 hover:border-white/20 hover:bg-white/5 text-zinc-300 hover:text-white transition-all text-xs font-semibold"
          >
            <FileImage className="h-4 w-4 text-accent" />
            Upload Custom Image
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleCustomImageUpload}
            accept="image/*"
            className="hidden"
          />

          <button
            onClick={addTextElement}
            disabled={!image}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white disabled:opacity-50 disabled:pointer-events-none transition-all text-xs font-bold shadow-lg shadow-primary/20"
          >
            <Plus className="h-4 w-4" />
            Add Text
          </button>
        </div>

        {/* Share Result Box */}
        {shareUrl && (
          <div className="w-full mt-6 p-4 rounded-2xl bg-accent/10 border border-accent/20 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-accent/20 flex items-center justify-center text-accent">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="text-left">
                <h4 className="text-sm font-bold text-white">Meme Shared Successfully!</h4>
                <p className="text-xs text-zinc-400">Your meme is now live on the community feed.</p>
              </div>
            </div>
            <div className="flex w-full sm:w-auto items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-grow sm:flex-initial text-xs bg-zinc-900 border border-white/10 px-3 py-2 rounded-lg text-zinc-300 focus:outline-none"
              />
              <button
                onClick={copyShareLink}
                className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-white transition-all flex items-center justify-center"
              >
                {copied ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>
        )}

      </div>

      {/* RIGHT COLUMN: CONTROL PANEL */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        
        {/* Header Properties Card */}
        <div className="glass-panel p-6 rounded-2xl text-left">
          <h2 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
            <Type className="h-5 w-5 text-primary" />
            Meme Customization
          </h2>
          <p className="text-xs text-zinc-400">
            {initialTemplate
              ? `Editing: ${initialTemplate.title}`
              : 'Add text boxes, customize sizes and fonts, then export or share.'}
          </p>

          {!image && (
            <div className="mt-4 p-8 border border-dashed border-white/15 rounded-xl text-center flex flex-col items-center bg-zinc-950/20">
              <FileImage className="h-8 w-8 text-zinc-600 mb-2" />
              <p className="text-sm text-zinc-400 font-semibold mb-3">No Template Selected</p>
              <Link
                href="/templates"
                className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-xs font-bold transition-all text-white"
              >
                Choose Template
              </Link>
            </div>
          )}
        </div>

        {/* Text Properties Editor */}
        {image && textElements.length > 0 && (
          <div className="glass-panel p-6 rounded-2xl text-left">
            <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider text-zinc-400">
              Text Layers
            </h3>

            {/* Elements list dropdown/tabs */}
            <div className="flex flex-wrap gap-2 mb-6">
              {textElements.map(el => (
                <button
                  key={el.id}
                  onClick={() => setSelectedId(el.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border flex items-center gap-1.5 ${
                    el.id === selectedId
                      ? 'bg-primary/20 border-primary text-primary'
                      : 'bg-white/5 border-white/5 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Type className="h-3 w-3" />
                  {el.text.slice(0, 8) || 'Layer'}...
                </button>
              ))}
            </div>

            {/* Active properties */}
            {activeElement ? (
              <div className="space-y-4">
                {/* Input Text */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                    Meme Text
                  </label>
                  <textarea
                    rows={2}
                    value={activeElement.text}
                    onChange={e => updateSelectedText('text', e.target.value)}
                    className="w-full text-sm bg-zinc-900 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary rounded-xl px-3 py-2 text-white focus:outline-none transition-all font-telugu"
                    placeholder="Enter meme text here..."
                  />
                </div>

                {/* Font Selector */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                    Font Family (Telugu Supported)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { name: 'Gidugu', value: 'var(--font-gidugu)' },
                      { name: 'Ramabhadra', value: 'var(--font-ramabhadra)' },
                      { name: 'Sans', value: 'var(--font-inter)' }
                    ].map(f => (
                      <button
                        key={f.name}
                        onClick={() => updateSelectedText('fontFamily', f.value)}
                        className={`py-1.5 rounded-lg border text-xs font-medium transition-all ${
                          activeElement.fontFamily === f.value
                            ? 'bg-primary/10 border-primary text-primary'
                            : 'bg-zinc-900 border-white/5 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Size Slider */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-zinc-400">
                      Font Size
                    </label>
                    <span className="text-xs text-zinc-500">{activeElement.fontSize}px</span>
                  </div>
                  <input
                    type="range"
                    min="12"
                    max="80"
                    value={activeElement.fontSize}
                    onChange={e => updateSelectedText('fontSize', parseInt(e.target.value))}
                    className="w-full accent-primary bg-zinc-900 h-1.5 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                {/* Colors row */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Fill Color */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">
                      Text Color
                    </label>
                    <div className="flex gap-2 items-center bg-zinc-900 border border-white/10 p-1.5 rounded-xl">
                      <input
                        type="color"
                        value={activeElement.color}
                        onChange={e => updateSelectedText('color', e.target.value)}
                        className="h-8 w-8 rounded-lg border-0 bg-transparent cursor-pointer"
                      />
                      <span className="text-xs font-mono text-zinc-400 uppercase">
                        {activeElement.color}
                      </span>
                    </div>
                  </div>

                  {/* Stroke Color */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">
                      Stroke Color
                    </label>
                    <div className="flex gap-2 items-center bg-zinc-900 border border-white/10 p-1.5 rounded-xl">
                      <input
                        type="color"
                        value={activeElement.strokeColor}
                        onChange={e => updateSelectedText('strokeColor', e.target.value)}
                        className="h-8 w-8 rounded-lg border-0 bg-transparent cursor-pointer"
                      />
                      <span className="text-xs font-mono text-zinc-400 uppercase">
                        {activeElement.strokeColor}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Stroke Width */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-zinc-400">
                      Stroke Width
                    </label>
                    <span className="text-xs text-zinc-500">{activeElement.strokeWidth}px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={activeElement.strokeWidth}
                    onChange={e => updateSelectedText('strokeWidth', parseInt(e.target.value))}
                    className="w-full accent-primary bg-zinc-900 h-1.5 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                {/* Layer Control Buttons */}
                <div className="flex pt-4 justify-between border-t border-white/5">
                  <button
                    onClick={() => removeTextElement(activeElement.id)}
                    className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300 font-semibold transition-all"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Layer
                  </button>
                  
                  <span className="text-[10px] text-zinc-500 self-center">
                    Drag text on the image to position
                  </span>
                </div>

              </div>
            ) : (
              <p className="text-xs text-zinc-500 italic py-2">Select a text layer to customize properties</p>
            )}
          </div>
        )}

        {/* EXPORT CARD */}
        {image && (
          <div className="glass-panel p-6 rounded-2xl text-left space-y-4">
            <h3 className="text-sm font-bold text-white mb-2 uppercase tracking-wider text-zinc-400">
              Export Meme
            </h3>
            
            <div className="flex flex-col gap-3">
              <button
                onClick={downloadMeme}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 hover:border-white/20 font-bold text-sm transition-all"
              >
                <Download className="h-4.5 w-4.5 text-primary" />
                Download PNG (HD)
              </button>

              <button
                onClick={shareMeme}
                disabled={isSharing}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-accent to-pink-600 hover:from-pink-600 hover:to-primary text-white font-bold text-sm shadow-lg shadow-accent/20 hover:shadow-primary/20 disabled:opacity-50 disabled:pointer-events-none transition-all"
              >
                {isSharing ? (
                  <>
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Share2 className="h-4.5 w-4.5" />
                    Publish & Share Link
                  </>
                )}
              </button>
            </div>
          </div>
        )}

      </div>

    </div>
  )
}
