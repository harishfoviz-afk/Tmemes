import { createClient } from './supabase/server'
import manifest from '@/data/bulk_templates.json'

export async function getActors() {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('actors')
      .select('*')
      .eq('status', 'approved')
      .order('popularity_score', { ascending: false })

    if (error || !data || data.length === 0) {
      return manifest.actors.map((actor, idx) => ({
        id: `mock-actor-${idx}`,
        ...actor,
      }))
    }
    return data
  } catch {
    return manifest.actors.map((actor, idx) => ({
      id: `mock-actor-${idx}`,
      ...actor,
    }))
  }
}

export async function getEmotions() {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('emotions')
      .select('*')
      .order('name')

    if (error || !data || data.length === 0) {
      return manifest.emotions.map((emotion, idx) => ({
        id: `mock-emotion-${idx}`,
        ...emotion,
      }))
    }
    return data
  } catch {
    return manifest.emotions.map((emotion, idx) => ({
      id: `mock-emotion-${idx}`,
      ...emotion,
    }))
  }
}

export async function getTemplates(searchParams?: {
  actor?: string
  emotion?: string
  search?: string
}) {
  try {
    const supabase = await createClient()
    let query = supabase.from('templates').select(`
      *,
      template_actors(actor_id, actors(name, slug)),
      template_emotions(emotion_id, emotions(name, slug))
    `).eq('status', 'approved')

    if (searchParams?.search) {
      query = query.textSearch('fts', searchParams.search)
    }

    const { data, error } = await query.order('popularity_score', { ascending: false })

    if (error || !data || data.length === 0) {
      // Filter mock templates client-side/server-side
      let filtered = manifest.templates.map((temp, idx) => ({
        id: `mock-temp-${idx}`,
        ...temp,
        template_actors: temp.actors.map(name => ({
          actors: { name, slug: name.toLowerCase().replace(/\s+/g, '-') }
        })),
        template_emotions: temp.emotions.map(name => ({
          emotions: { name, slug: name.toLowerCase().replace(/\s+/g, '-') }
        }))
      }))

      if (searchParams?.actor) {
        filtered = filtered.filter(t => t.actors.includes(searchParams.actor!))
      }
      if (searchParams?.emotion) {
        filtered = filtered.filter(t => t.emotions.includes(searchParams.emotion!))
      }
      if (searchParams?.search) {
        const searchLower = searchParams.search.toLowerCase()
        filtered = filtered.filter(
          t =>
            t.title.toLowerCase().includes(searchLower) ||
            t.movie_name.toLowerCase().includes(searchLower) ||
            t.dialogue.toLowerCase().includes(searchLower) ||
            t.tags.some(tag => tag.toLowerCase().includes(searchLower))
        )
      }

      return filtered
    }

    // Format output to match query structure or standard structure
    const formatted = data.map((t: any) => ({
      ...t,
      actors: t.template_actors.map((ta: any) => ta.actors?.name).filter(Boolean),
      emotions: t.template_emotions.map((te: any) => te.emotions?.name).filter(Boolean),
    }))

    // Filter by actors/emotions if relational query wasn't fully filtered in supabase
    let results = formatted
    if (searchParams?.actor) {
      results = results.filter((t: any) => t.actors.includes(searchParams.actor))
    }
    if (searchParams?.emotion) {
      results = results.filter((t: any) => t.emotions.includes(searchParams.emotion))
    }

    return results
  } catch {
    // Fallback to mock filtering
    let filtered = manifest.templates.map((temp, idx) => ({
      id: `mock-temp-${idx}`,
      ...temp,
      template_actors: temp.actors.map(name => ({
        actors: { name, slug: name.toLowerCase().replace(/\s+/g, '-') }
      })),
      template_emotions: temp.emotions.map(name => ({
        emotions: { name, slug: name.toLowerCase().replace(/\s+/g, '-') }
      }))
    }))

    if (searchParams?.actor) {
      filtered = filtered.filter(t => t.actors.includes(searchParams.actor!))
    }
    if (searchParams?.emotion) {
      filtered = filtered.filter(t => t.emotions.includes(searchParams.emotion!))
    }
    if (searchParams?.search) {
      const searchLower = searchParams.search.toLowerCase()
      filtered = filtered.filter(
        t =>
          t.title.toLowerCase().includes(searchLower) ||
          t.movie_name.toLowerCase().includes(searchLower) ||
          t.dialogue.toLowerCase().includes(searchLower) ||
          t.tags.some(tag => tag.toLowerCase().includes(searchLower))
      )
    }

    return filtered
  }
}

export async function getSoundboardClips(search?: string) {
  try {
    const supabase = await createClient()
    let query = supabase.from('soundboard_clips').select('*, actors(name)').eq('status', 'approved')

    if (search) {
      query = query.textSearch('fts', search)
    }

    const { data, error } = await query.order('popularity_score', { ascending: false })

    if (error || !data || data.length === 0) {
      let filtered = manifest.soundboard_clips.map((clip, idx) => ({
        id: `mock-clip-${idx}`,
        ...clip,
        actor_name: clip.actor,
      }))

      if (search) {
        const searchLower = search.toLowerCase()
        filtered = filtered.filter(
          c =>
            c.title.toLowerCase().includes(searchLower) ||
            c.movie_name.toLowerCase().includes(searchLower) ||
            c.dialogue.toLowerCase().includes(searchLower) ||
            c.tags.some(tag => tag.toLowerCase().includes(searchLower))
        )
      }
      return filtered
    }

    return data.map((d: any) => ({
      ...d,
      actor_name: d.actors?.name || 'Unknown Actor',
    }))
  } catch {
    let filtered = manifest.soundboard_clips.map((clip, idx) => ({
      id: `mock-clip-${idx}`,
      ...clip,
      actor_name: clip.actor,
    }))

    if (search) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(
        c =>
          c.title.toLowerCase().includes(searchLower) ||
          c.movie_name.toLowerCase().includes(searchLower) ||
          c.dialogue.toLowerCase().includes(searchLower) ||
          c.tags.some(tag => tag.toLowerCase().includes(searchLower))
      )
    }
    return filtered
  }
}

export async function getTrendingMemes() {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('community_memes')
      .select('*')
      .order('upvotes', { ascending: false })
      .limit(10)

    if (error || !data || data.length === 0) {
      return getMockTrendingMemes()
    }
    return data
  } catch {
    return getMockTrendingMemes()
  }
}

function getMockTrendingMemes() {
  return [
    {
      id: 'mock-ugc-1',
      title: 'Monday Morning Status',
      image_url: 'https://images.unsplash.com/photo-1594744803329-e58b31de215f?w=800&auto=format&fit=crop&q=80',
      upvotes: 42,
      created_at: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: 'mock-ugc-2',
      title: 'When code compiles on first try',
      image_url: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=800&auto=format&fit=crop&q=80',
      upvotes: 35,
      created_at: new Date(Date.now() - 7200000).toISOString(),
    },
    {
      id: 'mock-ugc-3',
      title: 'Me explaining Next.js to my friend',
      image_url: 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=800&auto=format&fit=crop&q=80',
      upvotes: 28,
      created_at: new Date(Date.now() - 86400000).toISOString(),
    }
  ]
}
