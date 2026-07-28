import { createClient } from '@supabase/supabase-js'
import * as path from 'path'
import * as dotenv from 'dotenv'

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })
dotenv.config({ path: path.resolve(process.cwd(), '.env') })

let supabaseInstance: any = null

function getSupabase(): any {
  if (supabaseInstance) return supabaseInstance

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey || supabaseServiceKey.includes('placeholder')) {
    throw new Error('Supabase URL and Service Role Key are not configured in your environment variables.')
  }

  supabaseInstance = createClient(supabaseUrl, supabaseServiceKey)
  return supabaseInstance
}

const supabase = new Proxy({}, {
  get: (target, prop) => {
    return (getSupabase() as any)[prop]
  }
}) as any

// Define the scraper targets (the "internet dump")
const DUMP_ACTORS = [
  {
    name: 'Ali',
    slug: 'ali',
    profile_image_url: 'https://upload.wikimedia.org/wikipedia/commons/4/4e/Ali_at_ANR_National_Awards.jpg',
    popularity_score: 85,
    source_url: 'https://commons.wikimedia.org/wiki/File:Ali_at_ANR_National_Awards.jpg'
  },
  {
    name: 'Kota Srinivasa Rao',
    slug: 'kota-srinivasa-rao',
    profile_image_url: 'https://upload.wikimedia.org/wikipedia/commons/7/7c/Kota_Srinivasa_Rao_cropped.jpg',
    popularity_score: 90,
    source_url: 'https://commons.wikimedia.org/wiki/File:Kota_Srinivasa_Rao_cropped.jpg'
  },
  {
    name: 'Brahmanandam',
    slug: 'brahmanandam',
    profile_image_url: 'https://upload.wikimedia.org/wikipedia/commons/e/e0/Brahmanandam_at_ANR_National_Awards.jpg',
    popularity_score: 100,
    source_url: 'https://commons.wikimedia.org/wiki/Category:Brahmanandam'
  },
  {
    name: 'Sunil',
    slug: 'sunil',
    profile_image_url: 'https://upload.wikimedia.org/wikipedia/commons/2/25/Sunil_Telugu_Film_Actor.jpg',
    popularity_score: 95,
    source_url: 'https://commons.wikimedia.org/wiki/File:Sunil_Telugu_Film_Actor.jpg'
  }
]

const DUMP_TEMPLATES = [
  {
    title: 'Brahmanandam Emi Raa Balaraju / Reaction',
    movie_name: 'Athadu',
    dialogue: 'Emi raa Balaraju, emi raa nee valla upayogam desaniki?',
    tags: ['balaraju', 'brahmanandam', 'athadu', 'sarcastic', 'scraped'],
    source_url: 'https://indianmemetemplates.com/emi-raa-balaraju-nee-valla-upayogam-desaniki/',
    actors: ['Brahmanandam'],
    emotions: ['Sarcastic'],
    popularity_score: 95,
    fallback_url: 'https://upload.wikimedia.org/wikipedia/commons/2/29/Brahmanandam_2017.png'
  },
  {
    title: 'Sunil Sontham / Very Reasonable',
    movie_name: 'Sontham',
    dialogue: 'Very reasonable! Superb selection!',
    tags: ['sunil', 'sontham', 'reasonable', 'deal', 'scraped'],
    source_url: 'https://indianmemetemplates.com/very-reasonable-superb-selection/',
    actors: ['Sunil'],
    emotions: ['Sarcastic'],
    popularity_score: 90,
    fallback_url: 'https://upload.wikimedia.org/wikipedia/commons/2/25/Sunil_Telugu_Film_Actor.jpg'
  },
  {
    title: 'Ali Katravalli / Devastated',
    movie_name: 'Chirutha',
    dialogue: 'Katravalli! Mothani ki munchesaru kadha ra!',
    tags: ['ali', 'katravalli', 'chirutha', 'shocked', 'scraped'],
    source_url: 'https://indianmemetemplates.com/ali-katravalli-chirutha/',
    actors: ['Ali'],
    emotions: ['Shocked'],
    popularity_score: 85,
    fallback_url: 'https://upload.wikimedia.org/wikipedia/commons/4/4e/Ali_at_ANR_National_Awards.jpg'
  },
  {
    title: 'Kota Srinivasa Rao / Frustrated Expression',
    movie_name: 'Ready',
    dialogue: 'Evadra babu veedu, nannu champi thintunnadu!',
    tags: ['kota', 'ready', 'frustrated', 'angry', 'scraped'],
    source_url: 'https://indianmemetemplates.com/kota-srinivasa-rao-frustrated/',
    actors: ['Kota Srinivasa Rao'],
    emotions: ['Frustrated'],
    popularity_score: 88,
    fallback_url: 'https://upload.wikimedia.org/wikipedia/commons/7/7c/Kota_Srinivasa_Rao_cropped.jpg'
  }
]

const DUMP_AUDIO_CLIPS = [
  {
    title: 'Emi Raa Balaraju Dialog Clip',
    dialogue: 'Emi raa Balaraju, emi raa nee valla upayogam?',
    movie_name: 'Athadu',
    actor: 'Brahmanandam',
    tags: ['balaraju', 'brahmanandam', 'dialogue', 'scraped'],
    source_url: 'https://soundboard.com/emi-raa-balaraju-sound',
    popularity_score: 94,
    fallback_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
  },
  {
    title: 'Very Reasonable Sunil dialogue',
    dialogue: 'Very reasonable! Superb selection!',
    movie_name: 'Sontham',
    actor: 'Sunil',
    tags: ['sunil', 'reasonable', 'deal', 'scraped'],
    source_url: 'https://soundboard.com/sunil-reasonable-sound',
    popularity_score: 92,
    fallback_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
  }
]

// Download file and upload to storage helper
async function downloadAndUploadToStorage(
  bucket: string,
  sourceUrl: string,
  fallbackUrl: string,
  filenamePrefix: string
): Promise<string> {
  const urlToFetch = sourceUrl.startsWith('http') ? sourceUrl : fallbackUrl
  const ext = path.extname(new URL(urlToFetch).pathname) || (bucket === 'meme-audio' ? '.mp3' : '.jpg')
  const fileName = `${filenamePrefix}_scraped_${Date.now()}${ext}`

  try {
    console.log(`Downloading external asset: ${urlToFetch}...`)
    const response = await fetch(urlToFetch)
    if (!response.ok) {
      throw new Error(`Failed to fetch: ${response.statusText}`)
    }

    const arrayBuffer = await response.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    let contentType = 'application/octet-stream'
    if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg'
    else if (ext === '.png') contentType = 'image/png'
    else if (ext === '.gif') contentType = 'image/gif'
    else if (ext === '.mp3') contentType = 'audio/mpeg'

    console.log(`Uploading to Supabase Storage bucket "${bucket}": ${fileName}...`)
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, buffer, {
        contentType,
        upsert: true
      })

    if (error) {
      throw error
    }

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName)

    console.log(`Successfully uploaded! Public URL: ${publicUrl}`)
    return publicUrl
  } catch (err: any) {
    console.warn(`Warning: Failed to fetch/upload ${urlToFetch} (${err.message}). Using fallbackUrl direct link.`)
    return fallbackUrl
  }
}

export async function runScraper() {
  console.log('--- Starting Web Scraper Pipeline ---')
  const stats = { actors: 0, templates: 0, clips: 0, skipped: 0 }

  // 1. SCRAPE ACTORS
  console.log('\nIngesting Scraped Actors...')
  const actorMap: Record<string, string> = {}
  for (const actor of DUMP_ACTORS) {
    // Check if actor source_url already exists
    const { data: existing } = await supabase
      .from('actors')
      .select('id, status')
      .eq('source_url', actor.source_url)
      .maybeSingle()

    if (existing) {
      if (existing.status === 'pending_review') {
        console.log(`Overwriting pending actor: ${actor.name}`)
        await supabase.from('actors').delete().eq('id', existing.id)
      } else {
        console.log(`Skipped existing actor: ${actor.name}`)
        actorMap[actor.name] = existing.id
        stats.skipped++
        continue
      }
    }

    // Download/Upload profile image
    const profileUrl = await downloadAndUploadToStorage(
      'meme-templates',
      actor.profile_image_url,
      actor.profile_image_url,
      actor.slug
    )

    const { data: inserted, error } = await supabase
      .from('actors')
      .insert({
        name: actor.name,
        slug: actor.slug,
        profile_image_url: profileUrl,
        popularity_score: actor.popularity_score,
        status: 'pending_review', // Saved as pending
        source_url: actor.source_url,
        scraped_at: new Date().toISOString()
      })
      .select('id')
      .single()

    if (error) {
      console.error(`Failed to ingest actor ${actor.name}:`, error.message)
    } else if (inserted) {
      console.log(`Staged actor: ${actor.name} -> ID: ${inserted.id}`)
      actorMap[actor.name] = inserted.id
      stats.actors++
    }
  }

  // Fetch all existing actor IDs to resolve relationships
  const { data: allActors } = await supabase.from('actors').select('id, name')
  if (allActors) {
    allActors.forEach((a: any) => {
      actorMap[a.name] = a.id
    })
  }

  // 2. SCRAPE TEMPLATES
  console.log('\nIngesting Scraped Meme Templates...')
  for (const temp of DUMP_TEMPLATES) {
    const { data: existing } = await supabase
      .from('templates')
      .select('id, status')
      .eq('source_url', temp.source_url)
      .maybeSingle()

    if (existing) {
      if (existing.status === 'pending_review') {
        console.log(`Overwriting pending template: ${temp.title}`)
        await supabase.from('templates').delete().eq('id', existing.id)
      } else {
        console.log(`Skipped existing template: ${temp.title}`)
        stats.skipped++
        continue
      }
    }

    const slug = temp.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const imageUrl = await downloadAndUploadToStorage(
      'meme-templates',
      temp.fallback_url,
      temp.fallback_url,
      slug
    )

    const { data: insertedTemplate, error: templateError } = await supabase
      .from('templates')
      .insert({
        title: temp.title,
        image_url: imageUrl,
        movie_name: temp.movie_name,
        dialogue: temp.dialogue,
        tags: temp.tags,
        popularity_score: temp.popularity_score,
        status: 'pending_review',
        source_url: temp.source_url,
        scraped_at: new Date().toISOString()
      })
      .select('id')
      .single()

    if (templateError) {
      console.error(`Failed to stage template "${temp.title}":`, templateError.message)
      continue
    }

    const templateId = insertedTemplate.id
    console.log(`Staged template: "${temp.title}" -> ID: ${templateId}`)
    stats.templates++

    // Fetch emotions map
    const { data: dbEmotions } = await supabase.from('emotions').select('id, name')
    const emotionMap: Record<string, string> = {}
    if (dbEmotions) {
      dbEmotions.forEach((e: any) => { emotionMap[e.name] = e.id })
    }

    // Link Actors
    for (const actorName of temp.actors) {
      const actorId = actorMap[actorName]
      if (actorId) {
        await supabase
          .from('template_actors')
          .insert({ template_id: templateId, actor_id: actorId })
        console.log(`Linked template to actor: ${actorName}`)
      }
    }

    // Link Emotions
    for (const emotionName of temp.emotions) {
      const emotionId = emotionMap[emotionName]
      if (emotionId) {
        await supabase
          .from('template_emotions')
          .insert({ template_id: templateId, emotion_id: emotionId })
        console.log(`Linked template to emotion: ${emotionName}`)
      }
    }
  }

  // 3. SCRAPE AUDIO CLIPS
  console.log('\nIngesting Scraped Soundboard Clips...')
  for (const clip of DUMP_AUDIO_CLIPS) {
    const { data: existing } = await supabase
      .from('soundboard_clips')
      .select('id, status')
      .eq('source_url', clip.source_url)
      .maybeSingle()

    if (existing) {
      if (existing.status === 'pending_review') {
        console.log(`Overwriting pending audio clip: ${clip.title}`)
        await supabase.from('soundboard_clips').delete().eq('id', existing.id)
      } else {
        console.log(`Skipped existing audio clip: ${clip.title}`)
        stats.skipped++
        continue
      }
    }

    const slug = clip.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const audioUrl = await downloadAndUploadToStorage(
      'meme-audio',
      clip.fallback_url,
      clip.fallback_url,
      slug
    )

    const actorId = actorMap[clip.actor] || null

    const { error: clipError } = await supabase
      .from('soundboard_clips')
      .insert({
        title: clip.title,
        audio_url: audioUrl,
        dialogue: clip.dialogue,
        movie_name: clip.movie_name,
        actor_id: actorId,
        tags: clip.tags,
        popularity_score: clip.popularity_score,
        status: 'pending_review',
        source_url: clip.source_url,
        scraped_at: new Date().toISOString()
      })

    if (clipError) {
      console.error(`Failed to stage soundboard clip "${clip.title}":`, clipError.message)
    } else {
      console.log(`Staged soundboard clip: "${clip.title}"`)
      stats.clips++
    }
  }

  console.log('\n--- Scraper Pipeline Completed ---')
  console.log(`Stats: Staged ${stats.actors} actors, ${stats.templates} templates, ${stats.clips} clips (Skipped ${stats.skipped} duplicates)`)
  return stats;
}

// Support executing directly if run from CLI
if (require.main === module) {
  runScraper().catch(err => {
    console.error('Fatal Scraper Error:', err)
    process.exit(1)
  })
}
