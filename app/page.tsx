import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Dashboard from '@/components/Dashboard'
import AuthButton from '@/components/AuthButton'

// Force dynamic rendering since we use Supabase server client
export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
      <nav className="border-b border-gray-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">Flex Tracker</h1>
          <AuthButton />
        </div>
      </nav>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Dashboard />
      </main>
    </div>
  )
}
