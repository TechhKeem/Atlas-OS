import { Sidebar } from '@/components/Sidebar'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <Sidebar />
      <main className="lg:pl-56 pt-14 lg:pt-0">
        <div className="max-w-6xl mx-auto px-4 py-6 lg:px-8">{children}</div>
      </main>
    </div>
  )
}
