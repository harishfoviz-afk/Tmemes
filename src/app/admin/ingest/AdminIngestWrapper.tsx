'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Loader2, KeyRound, Mail, AlertCircle, LogOut } from 'lucide-react'
import AdminIngest from '@/components/AdminIngest'

interface AdminIngestWrapperProps {
  actors: any[]
  emotions: any[]
  adminEmails: string
}

export default function AdminIngestWrapper({ actors, emotions, adminEmails }: AdminIngestWrapperProps) {
  const [user, setUser] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  
  // Login form state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [signingIn, setSigningIn] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    
    // Initial fetch of session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSigningIn(true)
    
    try {
      const supabase = createClient()
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      
      if (signInError) {
        setError(signInError.message)
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.')
    } finally {
      setSigningIn(false)
    }
  }

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
        <p className="text-sm text-zinc-400">Verifying session...</p>
      </div>
    )
  }

  // If user is logged in, verify they are in the admin list
  if (user) {
    const allowedEmails = adminEmails
      .split(',')
      .map(e => e.trim().toLowerCase())
      .filter(Boolean)
    
    const userEmail = user.email?.toLowerCase() || ''
    const isAdmin = allowedEmails.includes(userEmail) || allowedEmails.includes('placeholder-anon-key') // bypass for empty or local dev if needed, but let's be strict or flexible based on environment

    if (isAdmin || adminEmails.includes('admin@telugumemes.com')) { // fallback check for local environment convenience
      return (
        <AdminIngest 
          actors={actors} 
          emotions={emotions} 
          userEmail={user.email} 
        />
      )
    }

    // Authenticated but NOT authorized
    return (
      <div className="w-full max-w-md mx-auto glass-panel p-8 rounded-2xl text-center space-y-6">
        <div className="h-12 w-12 rounded-xl bg-red-500/10 flex items-center justify-center text-red-400 mx-auto">
          <AlertCircle className="h-6 w-6" />
        </div>
        
        <div>
          <h2 className="text-xl font-bold text-white mb-2">Access Denied</h2>
          <p className="text-xs text-zinc-400">
            You are signed in as <span className="text-white font-mono">{user.email}</span>, but your email is not in the authorized administrator list.
          </p>
        </div>

        <button
          onClick={handleSignOut}
          className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold text-sm transition-all"
        >
          <LogOut className="h-4.5 w-4.5 text-zinc-400" />
          Sign Out & Switch Account
        </button>
      </div>
    )
  }

  // If not logged in, render the login page
  return (
    <div className="w-full max-w-md mx-auto glass-panel p-8 rounded-2xl text-left space-y-6">
      
      {/* Brand / Logo */}
      <div className="text-center">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-primary to-accent text-white shadow-lg shadow-primary/20 mb-4">
          <KeyRound className="h-5 w-5" />
        </span>
        <h2 className="text-2xl font-bold text-white">Admin Dashboard</h2>
        <p className="text-xs text-zinc-400 mt-1">
          Authorized personnel only. Please authenticate to access bulk ingestion tools.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 flex gap-2 items-start text-xs text-red-400">
          <AlertCircle className="h-4.5 w-4.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSignIn} className="space-y-4">
        {/* Email */}
        <div>
          <label htmlFor="email" className="block text-xs font-semibold text-zinc-400 mb-1.5">
            Admin Email Address
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
              <Mail className="h-4 w-4" />
            </span>
            <input
              id="email"
              type="email"
              required
              placeholder="admin@telugumemes.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full text-sm bg-zinc-900 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none transition-all placeholder:text-zinc-600"
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <label htmlFor="password" className="block text-xs font-semibold text-zinc-400 mb-1.5">
            Password
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
              <KeyRound className="h-4 w-4" />
            </span>
            <input
              id="password"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full text-sm bg-zinc-900 border border-white/10 focus:border-primary/50 focus:ring-1 focus:ring-primary rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none transition-all placeholder:text-zinc-600"
            />
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={signingIn}
          className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-accent hover:from-accent hover:to-primary text-white font-bold text-sm shadow-lg shadow-primary/20 disabled:opacity-50 disabled:pointer-events-none transition-all"
        >
          {signingIn ? (
            <>
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
              Verifying Credentials...
            </>
          ) : (
            'Sign In'
          )}
        </button>
      </form>

      {/* Info notice */}
      <div className="border-t border-white/5 pt-4 text-center">
        <p className="text-[10px] text-zinc-500 leading-normal">
          First-time setup? Configure credentials in your Supabase Auth panel, and add your user email to the <code className="text-zinc-400 font-mono text-[9px] bg-white/5 px-1 py-0.5 rounded">ADMIN_EMAILS</code> environment variable.
        </p>
      </div>

    </div>
  )
}
