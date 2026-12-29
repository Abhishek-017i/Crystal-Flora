'use client'

import { useEffect } from 'react'
import { SessionProvider, useSession } from 'next-auth/react'

function TokenSync() {
  const { data: session } = useSession()

  useEffect(() => {
    const accessToken = (session as any)?.accessToken as string | undefined
    if (!accessToken) return

    const existing = localStorage.getItem('token')
    if (existing !== accessToken) {
      localStorage.setItem('token', accessToken)
      document.cookie = `token=${accessToken}; path=/; max-age=86400; SameSite=Lax`
    }

    if (session?.user) {
      localStorage.setItem('user', JSON.stringify(session.user))
    }
  }, [session])

  return null
}

export function NextAuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <TokenSync />
      {children}
    </SessionProvider>
  )
}
