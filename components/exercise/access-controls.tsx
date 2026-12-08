'use client'

import { Button } from '@/components/ui/button'
import type { AccountView } from '@/lib/exercise/types'
import { useChangeCount } from '@/lib/motion'
import { cn } from '@/lib/utils'

function StaffIdCard({
  account,
  disabled,
  onDisable,
}: {
  account: AccountView
  disabled: boolean
  onDisable: () => void
}) {
  // Stamp only animates when the account is disabled during this session (AN-06).
  const changes = useChangeCount(account.disabled)
  return (
    <li className="relative overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between bg-hp-primary px-3 py-1 text-[11px] font-bold tracking-widest text-white">
        <span>職員証</span>
        <span className="font-normal tracking-normal opacity-90">演習用</span>
      </div>
      <div className={cn('flex items-center gap-3 p-3', account.disabled && 'opacity-60')}>
        <svg viewBox="0 0 32 36" className="h-10 w-9 shrink-0 rounded bg-muted" aria-hidden="true">
          <circle cx="16" cy="13" r="6" fill="var(--hp-dept-admin)" opacity="0.6" />
          <path d="M5 34c1-7 5.5-10 11-10s10 3 11 10Z" fill="var(--hp-dept-admin)" opacity="0.6" />
        </svg>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{account.label}</p>
          <p className="font-mono text-xs text-muted-foreground">ID: {account.id.toUpperCase()}</p>
        </div>
        {account.disabled ? (
          <span className="text-xs text-muted-foreground">無効化済み</span>
        ) : (
          <Button
            size="sm"
            variant="outline"
            aria-label={`${account.label}を無効化`}
            disabled={disabled || !account.canDisable}
            onClick={onDisable}
          >
            無効化
          </Button>
        )}
      </div>
      {account.disabled && (
        <span
          key={changes}
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-7 right-24 rounded-md border-[3px] border-hp-down-ink px-2 py-0.5 text-lg font-black tracking-widest text-hp-down-ink',
            changes > 0 ? 'hp-stamp' : 'rotate-[-14deg]',
          )}
        >
          無効
        </span>
      )}
    </li>
  )
}

export function AccessControls({
  accounts,
  remoteAccessBlocked,
  disabled,
  onDisableAccount,
  onBlockRemoteAccess,
}: {
  accounts: AccountView[]
  remoteAccessBlocked: boolean
  disabled: boolean
  onDisableAccount: (accountId: string) => void
  onBlockRemoteAccess: () => void
}) {
  return (
    <section aria-labelledby="access-heading" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <h2 id="access-heading" className="text-lg font-bold">アカウントと外部接続</h2>

      <div
        className={cn(
          'flex items-center justify-between gap-3 rounded-md border p-3',
          remoteAccessBlocked ? 'border-hp-isolated/50 bg-hp-isolated/5' : 'border-border',
        )}
      >
        <div className="flex items-center gap-2.5">
          <svg viewBox="0 0 20 20" className="size-5 shrink-0" aria-hidden="true">
            <path
              d="M7 3v4M13 3v4M5 7h10v3a5 5 0 0 1-10 0ZM10 15v3"
              fill="none"
              stroke={remoteAccessBlocked ? 'var(--hp-status-isolated)' : 'var(--hp-dept-admin)'}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {remoteAccessBlocked && <path d="M3 17 17 3" stroke="var(--hp-status-down)" strokeWidth="1.8" />}
          </svg>
          <div>
            <p className="text-sm font-medium">リモート接続（保守VPN・委託先）</p>
            <p className={cn('text-xs', remoteAccessBlocked ? 'font-medium text-hp-isolated-ink' : 'text-muted-foreground')}>
              {remoteAccessBlocked ? '遮断中' : '接続可能'}
            </p>
          </div>
        </div>
        <Button size="sm" variant="outline" disabled={disabled || remoteAccessBlocked} onClick={onBlockRemoteAccess}>
          遮断する
        </Button>
      </div>

      <ul className="flex flex-col gap-2.5">
        {accounts.map((account) => (
          <StaffIdCard
            key={account.id}
            account={account}
            disabled={disabled}
            onDisable={() => onDisableAccount(account.id)}
          />
        ))}
      </ul>
    </section>
  )
}
