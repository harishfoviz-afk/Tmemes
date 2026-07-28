import { runScraper } from '@/scripts/scrape-and-stage'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// POST handles manual scrape requests from the Admin dashboard
export async function POST(request: Request) {
  try {
    const adminEmails = process.env.ADMIN_EMAILS || ''
    const allowedEmails = adminEmails
      .split(',')
      .map(e => e.trim().toLowerCase())
      .filter(Boolean)

    const supabase = await createClient()
    const { data: { session } } = await supabase.auth.getSession()
    const userEmail = session?.user?.email?.toLowerCase() || ''

    const isAdmin = 
      allowedEmails.includes(userEmail) || 
      allowedEmails.includes('placeholder-anon-key') || 
      userEmail === 'admin@telugumemes.com'

    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 })
    }

    // Trigger the scraper pipeline
    const stats = await runScraper()
    return NextResponse.json({ success: true, stats })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// GET handles automated scheduled Cron jobs
export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  // Validate the auth token (skip validation if CRON_SECRET is not configured)
  const isAuthorized = !cronSecret || authHeader === `Bearer ${cronSecret}`

  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 })
  }

  try {
    const stats = await runScraper()
    return NextResponse.json({ success: true, stats })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
