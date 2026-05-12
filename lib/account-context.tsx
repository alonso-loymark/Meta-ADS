'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { AdAccount } from '@/lib/meta-api'

interface AccountContextType {
  accounts: AdAccount[]
  selectedAccount: AdAccount | null
  setSelectedAccount: (account: AdAccount) => void
  loading: boolean
}

const AccountContext = createContext<AccountContextType>({
  accounts: [],
  selectedAccount: null,
  setSelectedAccount: () => {},
  loading: true,
})

export function AccountProvider({ children }: { children: ReactNode }) {
  const [accounts, setAccounts] = useState<AdAccount[]>([])
  const [selectedAccount, setSelectedAccount] = useState<AdAccount | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/meta/accounts')
      .then((r) => r.json())
      .then((data) => {
        if (data.data) {
          setAccounts(data.data)
          setSelectedAccount(data.data[0] || null)
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <AccountContext.Provider
      value={{ accounts, selectedAccount, setSelectedAccount, loading }}
    >
      {children}
    </AccountContext.Provider>
  )
}

export const useAccount = () => useContext(AccountContext)
