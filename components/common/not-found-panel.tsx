import Link from 'next/link'
import { HospitalHeader } from '@/components/hospital/hospital-header'
import { buttonVariants } from '@/components/ui/button'

export function NotFoundPanel({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <HospitalHeader />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start gap-4 px-4 py-16 md:px-6">
        <p className="font-mono text-sm text-muted-foreground">404</p>
        <h1 className="text-2xl font-bold tracking-tight text-balance">{title}</h1>
        <div className="flex flex-col gap-2 text-sm text-pretty text-muted-foreground">{children}</div>
        <Link href="/scenarios" className={buttonVariants({ size: 'lg', className: 'mt-2 px-4' })}>
          シナリオ一覧へ戻る
        </Link>
      </main>
    </div>
  )
}
