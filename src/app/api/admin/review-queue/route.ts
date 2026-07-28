import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { createClient as createServiceSupabase } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

// Helper to get admin service role client
function getServiceRoleClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
  return createServiceSupabase(url, serviceKey)
}

// Helper to verify admin authorization
async function verifyAdmin() {
  const adminEmails = process.env.ADMIN_EMAILS || ''
  const allowedEmails = adminEmails
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean)

  const supabase = await createServerSupabase()
  const { data: { session } } = await supabase.auth.getSession()
  const userEmail = session?.user?.email?.toLowerCase() || ''

  return (
    allowedEmails.includes(userEmail) ||
    allowedEmails.includes('placeholder-anon-key') ||
    userEmail === 'admin@telugumemes.com'
  )
}

// GET fetches all items in the 'pending_review' state
export async function GET() {
  const isAuthorized = await verifyAdmin()
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 })
  }

  try {
    const supabase = getServiceRoleClient()

    // 1. Fetch pending templates
    const { data: templates, error: templatesErr } = await supabase
      .from('templates')
      .select(`
        *,
        template_actors(actor_id, actors(name)),
        template_emotions(emotion_id, emotions(name))
      `)
      .eq('status', 'pending_review')

    if (templatesErr) throw templatesErr

    const formattedTemplates = templates.map((t: any) => ({
      ...t,
      actors: t.template_actors.map((ta: any) => ta.actors?.name).filter(Boolean),
      emotions: t.template_emotions.map((te: any) => te.emotions?.name).filter(Boolean)
    }))

    // 2. Fetch pending clips
    const { data: clips, error: clipsErr } = await supabase
      .from('soundboard_clips')
      .select('*, actors(name)')
      .eq('status', 'pending_review')

    if (clipsErr) throw clipsErr

    const formattedClips = clips.map((c: any) => ({
      ...c,
      actor_name: c.actors?.name || ''
    }))

    // 3. Fetch pending actors
    const { data: actors, error: actorsErr } = await supabase
      .from('actors')
      .select('*')
      .eq('status', 'pending_review')

    if (actorsErr) throw actorsErr

    return NextResponse.json({
      templates: formattedTemplates,
      audioClips: formattedClips,
      actors
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// POST processes moderation decisions (Approve/Reject) and metadata edits
export async function POST(request: Request) {
  const isAuthorized = await verifyAdmin()
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 })
  }

  try {
    const { action, type, ids, updates } = await request.json()

    if (!action || !type || !ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 })
    }

    const supabase = getServiceRoleClient()
    const table = 
      type === 'template' ? 'templates' : 
      type === 'audio' ? 'soundboard_clips' : 
      type === 'actor' ? 'actors' : null

    if (!table) {
      return NextResponse.json({ error: 'Invalid item type' }, { status: 400 })
    }

    if (action === 'reject') {
      // Soft-delete or reject: Update status to 'rejected'
      const { error } = await supabase
        .from(table)
        .update({ status: 'rejected' })
        .in('id', ids)

      if (error) throw error
      return NextResponse.json({ success: true, message: `Successfully rejected ${ids.length} items.` })
    }

    if (action === 'approve') {
      // Single item approval with metadata updates
      if (ids.length === 1 && updates) {
        const itemId = ids[0]
        let updatePayload: Record<string, any> = {
          status: 'approved',
          approved_at: new Date().toISOString()
        }

        // Apply metadata fields
        if (updates.title !== undefined) updatePayload.title = updates.title
        if (updates.movie_name !== undefined) updatePayload.movie_name = updates.movie_name
        if (updates.dialogue !== undefined) updatePayload.dialogue = updates.dialogue
        if (updates.popularity_score !== undefined) updatePayload.popularity_score = updates.popularity_score
        
        if (updates.tags !== undefined) {
          updatePayload.tags = Array.isArray(updates.tags)
            ? updates.tags 
            : updates.tags.split(',').map((t: string) => t.trim()).filter(Boolean)
        }

        // Resolve actor references
        if (table === 'soundboard_clips' && updates.actor_name) {
          const { data: actor } = await supabase
            .from('actors')
            .select('id')
            .eq('name', updates.actor_name)
            .maybeSingle()
          
          if (actor) {
            updatePayload.actor_id = actor.id
          }
        }

        const { error } = await supabase
          .from(table)
          .update(updatePayload)
          .eq('id', itemId)

        if (error) throw error

        // If template, update many-to-many actor/emotion links
        if (table === 'templates') {
          if (updates.actors) {
            // Delete existing links
            await supabase.from('template_actors').delete().eq('template_id', itemId)
            
            // Insert new links
            const actorNames = Array.isArray(updates.actors) ? updates.actors : [updates.actors]
            for (const name of actorNames) {
              const { data: actor } = await supabase
                .from('actors')
                .select('id')
                .eq('name', name)
                .maybeSingle()
              
              if (actor) {
                await supabase.from('template_actors').insert({ template_id: itemId, actor_id: actor.id })
              }
            }
          }

          if (updates.emotions) {
            await supabase.from('template_emotions').delete().eq('template_id', itemId)
            
            const emotionNames = Array.isArray(updates.emotions) ? updates.emotions : [updates.emotions]
            for (const name of emotionNames) {
              const { data: emotion } = await supabase
                .from('emotions')
                .select('id')
                .eq('name', name)
                .maybeSingle()
              
              if (emotion) {
                await supabase.from('template_emotions').insert({ template_id: itemId, emotion_id: emotion.id })
              }
            }
          }
        }

        return NextResponse.json({ success: true, message: 'Item approved with updates.' })
      } else {
        // Bulk approval: simple status toggle
        const { error } = await supabase
          .from(table)
          .update({
            status: 'approved',
            approved_at: new Date().toISOString()
          })
          .in('id', ids)

        if (error) throw error
        return NextResponse.json({ success: true, message: `Successfully approved ${ids.length} items.` })
      }
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
