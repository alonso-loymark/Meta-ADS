'use client'

import { SessionProvider } from 'next-auth/react'
import { AccountProvider } from '@/lib/account-context'
import { Toaster } from '@/components/ui/sonner'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AccountProvider>
        {children}
        <Toaster richColors position="top-right" />
      </AccountProvider>
    </SessionProvider>
  )
}
