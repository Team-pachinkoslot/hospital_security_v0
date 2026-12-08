'use client'

import { useEffect, useRef, useState } from 'react'

export const REDUCE_MOTION_KEY = 'hp-reduce-motion'

// True when the OS asks for reduced motion or the in-app switch is on (VN-06).
export function shouldReduceMotion(): boolean {
  if (typeof window === 'undefined') return false
  if (document.documentElement.dataset.reduceMotion === 'true') return true
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Counts from the previous value to the new one (AN-08, AN-12).
export function useCountUp(target: number, durationMs = 400): number {
  const [display, setDisplay] = useState(target)
  const currentRef = useRef(target)

  useEffect(() => {
    const from = currentRef.current
    if (from === target) return
    if (shouldReduceMotion()) {
      currentRef.current = target
      setDisplay(target)
      return
    }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs)
      const eased = 1 - (1 - t) ** 3
      const value = Math.round(from + (target - from) * eased)
      currentRef.current = value
      setDisplay(value)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, durationMs])

  return display
}

// Increments each time `value` changes after the first render. Use the count as
// a React key to replay a one-shot animation exactly once per change (AN-02).
export function useChangeCount<T>(value: T): number {
  const previous = useRef(value)
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (Object.is(previous.current, value)) return
    previous.current = value
    setCount((c) => c + 1)
  }, [value])
  return count
}

// Like useChangeCount, but also reports the direction of a numeric change.
export function useDelta(value: number): { key: number; direction: 'up' | 'down' | null } {
  const previous = useRef(value)
  const [state, setState] = useState<{ key: number; direction: 'up' | 'down' | null }>({
    key: 0,
    direction: null,
  })
  useEffect(() => {
    if (previous.current === value) return
    const direction = value > previous.current ? 'up' : 'down'
    previous.current = value
    setState((s) => ({ key: s.key + 1, direction }))
  }, [value])
  return state
}
