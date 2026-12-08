'use client'

import { useEffect, useState } from 'react'
import { REDUCE_MOTION_KEY } from '@/lib/motion'
import { cn } from '@/lib/utils'

function readStored(): boolean {
  try {
    return window.localStorage.getItem(REDUCE_MOTION_KEY) === 'true'
  } catch {
    return false
  }
}

function apply(reduce: boolean) {
  document.documentElement.dataset.reduceMotion = reduce ? 'true' : 'false'
}

// Mounted once in the root layout: restores the in-app reduce-motion switch and
// pauses looping animations while the tab is hidden (VN-02, VN-06).
export function MotionPreferences() {
  useEffect(() => {
    apply(readStored())
    const onVisibility = () => {
      document.documentElement.dataset.pageHidden = document.hidden ? 'true' : 'false'
    }
    onVisibility()
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])
  return null
}

export function MotionToggle({ className }: { className?: string }) {
  const [reduce, setReduce] = useState(false)

  useEffect(() => {
    setReduce(readStored())
  }, [])

  const toggle = () => {
    const next = !reduce
    setReduce(next)
    apply(next)
    try {
      window.localStorage.setItem(REDUCE_MOTION_KEY, String(next))
    } catch {
      // Storage may be unavailable; the switch still applies to this page.
    }
  }

  return (
    <button
      type="button"
      aria-pressed={reduce}
      onClick={toggle}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground',
        reduce && 'border-hp-primary text-foreground',
        className,
      )}
    >
      <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
        <path
          d="M1 8c2-4 4-4 6 0s4 4 6 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {reduce && <path d="M2 14 14 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
      </svg>
      アニメーションを減らす{reduce ? '：オン' : ''}
    </button>
  )
}
