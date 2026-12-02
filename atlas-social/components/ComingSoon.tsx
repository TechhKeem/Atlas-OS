export function ComingSoon({ title, phase, children }: { title: string; phase: number; children: React.ReactNode }) {
  return (
    <div>
      <h1 className="text-xl font-semibold">{title}</h1>
      <div className="mt-6 bg-white border border-platinum rounded-lg p-6 text-sm text-charcoal/80">
        <p className="text-xs uppercase tracking-wide text-sage font-medium">Phase {phase}</p>
        <div className="mt-2">{children}</div>
      </div>
    </div>
  )
}
