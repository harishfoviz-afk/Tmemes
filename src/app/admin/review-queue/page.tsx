import { getActors, getEmotions } from '@/lib/data-fetcher'
import ReviewQueueClient from './ReviewQueueClient'

export const metadata = {
  title: 'Moderation Review Queue - TeluguMemes.com',
  description: 'Moderate, edit, and publish scraped meme templates and audio clips.',
}

export default async function ReviewQueuePage() {
  // Fetch lists for editing dropdowns
  const [actors, emotions] = await Promise.all([
    getActors(),
    getEmotions()
  ])

  // Fetch admin authorized list from server
  const adminEmails = process.env.ADMIN_EMAILS || ''

  return (
    <div className="py-12 md:py-16 bg-background relative flex-grow min-h-[85vh]">
      {/* Background neon glows */}
      <div className="absolute top-1/4 left-1/4 w-[40%] h-[40%] rounded-full bg-primary/5 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[40%] h-[40%] rounded-full bg-accent/5 blur-[130px] pointer-events-none" />

      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ReviewQueueClient 
          actors={actors} 
          emotions={emotions} 
          adminEmails={adminEmails} 
        />
      </div>
    </div>
  )
}
