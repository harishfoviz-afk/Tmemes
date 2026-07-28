import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'
import * as path from 'path'
import * as dotenv from 'dotenv'

// Load environment variables from .env.local first, then .env
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })
dotenv.config({ path: path.resolve(process.cwd(), '.env') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey || supabaseServiceKey.includes('placeholder')) {
  console.error('Error: Please configure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

interface ActorSeed {
  name: string
  slug: string
  profile_image_url: string
  popularity_score: number
}

interface EmotionSeed {
  name: string
  slug: string
}

interface TemplateSeed {
  title: string
  local_path: string
  fallback_url: string
  movie_name: string
  dialogue: string
  tags: string[]
  actors: string[]
  emotions: string[]
  popularity_score: number
}

interface SoundboardSeed {
  title: string
  local_path: string
  fallback_url: string
  dialogue: string
  movie_name: string
  actor: string
  tags: string[]
  popularity_score: number
}

interface Manifest {
  actors: ActorSeed[]
  emotions: EmotionSeed[]
  templates: TemplateSeed[]
  soundboard_clips: SoundboardSeed[]
}

async function uploadFileToStorage(
  bucket: string,
  localFilePath: string,
  fallbackUrl: string
): Promise<string> {
  const fileName = path.basename(localFilePath)
  const fullLocalPath = path.resolve(process.cwd(), 'public', localFilePath)

  // Try to upload local file if exists
  if (fs.existsSync(fullLocalPath)) {
    console.log(`Uploading ${fileName} to storage bucket: ${bucket}...`)
    const fileBuffer = fs.readFileSync(fullLocalPath)
    
    // Simple MIME determination
    const ext = path.extname(fileName).toLowerCase()
    let contentType = 'application/octet-stream'
    if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg'
    else if (ext === '.png') contentType = 'image/png'
    else if (ext === '.gif') contentType = 'image/gif'
    else if (ext === '.mp3') contentType = 'audio/mpeg'

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, fileBuffer, {
        contentType,
        upsert: true
      })

    if (error) {
      console.warn(`Warning: Failed to upload ${fileName} (${error.message}). Using fallback URL.`)
      return fallbackUrl
    }

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName)

    console.log(`Uploaded successfully! Public URL: ${publicUrl}`)
    return publicUrl
  } else {
    console.log(`Local file ${localFilePath} not found in public/. Using fallback URL: ${fallbackUrl}`)
    return fallbackUrl
  }
}

async function seed() {
  console.log('Starting Supabase Seeding Pipeline...')

  // Load manifest
  const manifestPath = path.resolve(process.cwd(), 'src/data/bulk_templates.json')
  if (!fs.existsSync(manifestPath)) {
    console.error(`Error: Manifest file not found at ${manifestPath}`)
    process.exit(1)
  }

  const manifest: Manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'))

  // 1. SEED ACTORS
  console.log('\n--- Seeding Actors ---')
  const actorMap: Record<string, string> = {}
  for (const act of manifest.actors) {
    const { data, error } = await supabase
      .from('actors')
      .upsert(
        {
          name: act.name,
          slug: act.slug,
          profile_image_url: act.profile_image_url,
          popularity_score: act.popularity_score,
          status: 'approved'
        },
        { onConflict: 'name' }
      )
      .select('id, name')

    if (error) {
      console.error(`Failed to seed actor ${act.name}:`, error.message)
      continue
    }

    if (data && data.length > 0) {
      actorMap[act.name] = data[0].id
      console.log(`Seeded actor: ${act.name} -> ID: ${data[0].id}`)
    }
  }

  // 2. SEED EMOTIONS
  console.log('\n--- Seeding Emotions ---')
  const emotionMap: Record<string, string> = {}
  for (const emo of manifest.emotions) {
    const { data, error } = await supabase
      .from('emotions')
      .upsert(
        {
          name: emo.name,
          slug: emo.slug
        },
        { onConflict: 'name' }
      )
      .select('id, name')

    if (error) {
      console.error(`Failed to seed emotion ${emo.name}:`, error.message)
      continue
    }

    if (data && data.length > 0) {
      emotionMap[emo.name] = data[0].id
      console.log(`Seeded emotion: ${emo.name} -> ID: ${data[0].id}`)
    }
  }

  // 3. SEED TEMPLATES & RELATIONSHIPS
  console.log('\n--- Seeding Meme Templates ---')
  for (const temp of manifest.templates) {
    // Determine image URL
    const imageUrl = await uploadFileToStorage('meme-templates', temp.local_path, temp.fallback_url)

    // Insert template
    const { data: templateData, error: templateError } = await supabase
      .from('templates')
      .insert({
        title: temp.title,
        image_url: imageUrl,
        movie_name: temp.movie_name,
        dialogue: temp.dialogue,
        tags: temp.tags,
        popularity_score: temp.popularity_score,
        status: 'approved'
      })
      .select('id')
      .single()

    if (templateError) {
      console.error(`Failed to seed template "${temp.title}":`, templateError.message)
      continue
    }

    const templateId = templateData.id
    console.log(`Seeded template: "${temp.title}" -> ID: ${templateId}`)

    // Link Actors
    for (const actorName of temp.actors) {
      const actorId = actorMap[actorName]
      if (actorId) {
        const { error: relError } = await supabase
          .from('template_actors')
          .insert({ template_id: templateId, actor_id: actorId })
        if (relError) {
          console.error(`Failed to link template ${templateId} with actor ${actorName}:`, relError.message)
        } else {
          console.log(`Linked template to actor: ${actorName}`)
        }
      }
    }

    // Link Emotions
    for (const emotionName of temp.emotions) {
      const emotionId = emotionMap[emotionName]
      if (emotionId) {
        const { error: relError } = await supabase
          .from('template_emotions')
          .insert({ template_id: templateId, emotion_id: emotionId })
        if (relError) {
          console.error(`Failed to link template ${templateId} with emotion ${emotionName}:`, relError.message)
        } else {
          console.log(`Linked template to emotion: ${emotionName}`)
        }
      }
    }
  }

  // 4. SEED SOUNDBOARD CLIPS
  console.log('\n--- Seeding Soundboard Clips ---')
  for (const clip of manifest.soundboard_clips) {
    // Determine audio URL
    const audioUrl = await uploadFileToStorage('meme-audio', clip.local_path, clip.fallback_url)
    const actorId = actorMap[clip.actor]

    const { error: clipError } = await supabase
      .from('soundboard_clips')
      .insert({
        title: clip.title,
        audio_url: audioUrl,
        dialogue: clip.dialogue,
        movie_name: clip.movie_name,
        actor_id: actorId || null,
        tags: clip.tags,
        popularity_score: clip.popularity_score,
        status: 'approved'
      })

    if (clipError) {
      console.error(`Failed to seed soundboard clip "${clip.title}":`, clipError.message)
    } else {
      console.log(`Seeded soundboard clip: "${clip.title}"`)
    }
  }

  console.log('\nSupabase Seeding Pipeline completed successfully!')
}

seed().catch((err) => {
  console.error('Seeding process encountered an error:', err)
  process.exit(1)
})
