import { getActors, getEmotions } from '@/lib/data-fetcher'
import AdminIngestWrapper from './AdminIngestWrapper'

export const metadata = {
  title: 'Admin Bulk Ingest - TeluguMemes.com',
  description: 'Upload and tag meme templates and soundboard clips in bulk.',
}

export default async function AdminPage() {
  const [actors, emotions] = await Promise.all([
    getActors(),
    getEmotions()
  ])

  // Get list of authorized admin emails from server env
  const adminEmails = process.env.ADMIN_EMAILS || ''

  return (
    <div className="py-12 md:py-16 bg-background relative flex-grow min-h-[80vh] flex items-center justify-center">
      {/* Background neon glow */}
      <div className="absolute top-1/3 left-1/3 w-[50%] h-[50%] rounded-full bg-primary/5 blur-[120px] pointer-events-none" />

      <div className="w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <AdminIngestWrapper 
          actors={actors} 
          emotions={emotions} 
          adminEmails={adminEmails} 
        />
      </div>
    </div>
  )
}
