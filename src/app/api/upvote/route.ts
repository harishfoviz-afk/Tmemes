import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import * as crypto from 'crypto'

export async function POST(request: Request) {
  try {
    const { memeId } = await request.json()
    if (!memeId) {
      return NextResponse.json({ error: 'Meme ID is required' }, { status: 400 })
    }

    // 1. Get client IP address
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               '127.0.0.1'

    // 2. Hash IP for privacy and unique tracking
    const identifier = crypto.createHash('sha256').update(ip).digest('hex')

    const supabase = await createClient()

    // Check if user has already upvoted this meme
    const { data: existing, error: checkError } = await supabase
      .from('upvotes')
      .select('id')
      .eq('meme_id', memeId)
      .eq('identifier', identifier)
      .maybeSingle()

    if (checkError) {
      return NextResponse.json({ error: checkError.message }, { status: 500 })
    }

    if (existing) {
      // Toggle off: Delete upvote
      const { error: deleteError } = await supabase
        .from('upvotes')
        .delete()
        .eq('id', existing.id)

      if (deleteError) {
        return NextResponse.json({ error: deleteError.message }, { status: 500 })
      }

      // Decrement upvotes count in community_memes (Trigger in DB should handle this,
      // but we do a fallback query in case trigger isn't applied yet)
      const { data: currentMeme } = await supabase
        .from('community_memes')
        .select('upvotes')
        .eq('id', memeId)
        .single()
      
      const currentVal = currentMeme?.upvotes || 0
      
      await supabase
        .from('community_memes')
        .update({ upvotes: Math.max(0, currentVal - 1) })
        .eq('id', memeId)

      return NextResponse.json({ active: false, upvotes: Math.max(0, currentVal - 1) })
    } else {
      // Toggle on: Insert upvote
      const { error: insertError } = await supabase
        .from('upvotes')
        .insert({ meme_id: memeId, identifier })

      if (insertError) {
        return NextResponse.json({ error: insertError.message }, { status: 500 })
      }

      // Increment upvotes count
      const { data: currentMeme } = await supabase
        .from('community_memes')
        .select('upvotes')
        .eq('id', memeId)
        .single()
      
      const currentVal = currentMeme?.upvotes || 0

      await supabase
        .from('community_memes')
        .update({ upvotes: currentVal + 1 })
        .eq('id', memeId)

      return NextResponse.json({ active: true, upvotes: currentVal + 1 })
    }
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
