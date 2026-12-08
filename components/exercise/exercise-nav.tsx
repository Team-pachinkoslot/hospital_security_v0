'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const tabs = [
  { segment: 'blue', label: 'Blue 対応' },
  { segment: 'control', label: 'White 進行' },
  { segment: 'hospital', label: '病院の業務画面' },
  { segment: 'scoreboard', label: '採点' },
] as const

export function ExerciseNav({ exerciseId }: { exerciseId: string }) {
  const pathname = usePathname()

  return (
    <nav aria-label="演習画面の切り替え" className="border-b border-border bg-card">
      <ul className="mx-auto flex w-full max-w-7xl gap-1 overflow-x-auto px-4 md:px-6">
        {tabs.map((tab) => {
          const href = `/exercises/${exerciseId}/${tab.segment}`
          const active = pathname === href
          return (
            <li key={tab.segment}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'block border-b-2 px-3 py-3 text-sm font-medium whitespace-nowrap transition-colors',
                  active
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
