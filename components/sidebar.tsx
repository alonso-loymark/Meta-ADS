'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut, useSession } from 'next-auth/react'
import {
  LayoutDashboard,
  Megaphone,
  Layers,
  Image,
  BarChart2,
  LogOut,
  ChevronDown,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useAccount } from '@/lib/account-context'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/campaigns', label: 'Campañas', icon: Megaphone },
  { href: '/dashboard/adsets', label: 'Conjuntos de anuncios', icon: Layers },
  { href: '/dashboard/ads', label: 'Anuncios', icon: Image },
  { href: '/dashboard/insights', label: 'Métricas', icon: BarChart2 },
]

export function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const { accounts, selectedAccount, setSelectedAccount, loading } = useAccount()

  return (
    <aside className="flex flex-col w-64 bg-gray-900 text-white min-h-screen shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2 px-6 py-5 border-b border-gray-700">
        <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center font-bold text-sm">
          M
        </div>
        <span className="font-semibold text-sm">Meta Ads Manager</span>
      </div>

      {/* Account Selector */}
      <div className="px-4 py-3 border-b border-gray-700">
        <p className="text-xs text-gray-400 mb-1">Cuenta publicitaria</p>
        {loading ? (
          <Skeleton className="h-8 w-full bg-gray-700" />
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger
              className="flex w-full items-center justify-between rounded-md border border-gray-600 bg-gray-800 px-3 py-1.5 text-xs text-white hover:bg-gray-700 transition-colors"
            >
              <span className="truncate">
                {selectedAccount?.name || 'Seleccionar cuenta'}
              </span>
              <ChevronDown className="w-3 h-3 shrink-0" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
              {accounts.map((acc) => (
                <DropdownMenuItem
                  key={acc.id}
                  onClick={() => setSelectedAccount(acc)}
                  className="text-xs"
                >
                  {acc.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                active
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* User */}
      <div className="px-4 py-4 border-t border-gray-700 flex items-center gap-3">
        {session?.user?.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={session.user.image}
            alt="avatar"
            className="w-8 h-8 rounded-full"
          />
        )}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium truncate">{session?.user?.name}</p>
          <p className="text-xs text-gray-400 truncate">{session?.user?.email}</p>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="text-gray-400 hover:text-white transition-colors"
          title="Cerrar sesión"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  )
}
