import {
  Archive,
  RadioTower,
  Shield,
  Siren,
  Workflow,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { ScreenId } from '../../types'
import { Badge } from '../ui/Badge'

const nav: Array<{ id: ScreenId; label: string; icon: typeof Workflow }> = [
  { id: 'mission', label: 'Mission Control', icon: Workflow },
  { id: 'vault', label: 'Knowledge Vault', icon: Archive },
  { id: 'blackout', label: 'Blackout Mode', icon: Siren },
  { id: 'recovery', label: 'Recovery Center', icon: RadioTower },
]

export function AppShell({
  screen,
  onNavigate,
  blackoutActive,
  children,
}: {
  screen: ScreenId
  onNavigate: (id: ScreenId) => void
  blackoutActive: boolean
  children: ReactNode
}) {
  return (
    <div className="relative min-h-screen scanlines">
      <header className="sticky top-0 z-20 border-b border-line/80 bg-graphite/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded border border-cyan/40 bg-cyan/10">
              <Shield className="h-5 w-5 text-cyan" aria-hidden />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cyan">
                FieldVault
              </p>
              <h1 className="text-lg font-semibold tracking-tight text-slate-100 md:text-xl">
                Blackout
              </h1>
            </div>
          </div>
          <p className="hidden max-w-md text-sm text-muted md:block">
            Intelligence That Survives the Blackout
          </p>
          <div className="flex items-center gap-2">
            {blackoutActive ? (
              <Badge tone="amber" pulse>
                Blackout Active
              </Badge>
            ) : (
              <Badge tone="cyan">Link Nominal</Badge>
            )}
          </div>
        </div>
        <nav
          aria-label="Primary"
          className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-3 md:px-6"
        >
          {nav.map((item) => {
            const Icon = item.icon
            const active = screen === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-md border px-3 py-2 text-sm transition ${
                  active
                    ? item.id === 'blackout'
                      ? 'border-amber/50 bg-amber/15 text-amber'
                      : 'border-cyan/40 bg-cyan/10 text-cyan'
                    : 'border-transparent text-muted hover:border-line hover:bg-panel hover:text-slate-100'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {item.label}
              </button>
            )
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-8">{children}</main>
    </div>
  )
}
