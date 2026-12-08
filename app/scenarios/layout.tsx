import { HospitalHeader } from '@/components/hospital/hospital-header'

export default function ScenariosLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <HospitalHeader />
      {children}
    </div>
  )
}
