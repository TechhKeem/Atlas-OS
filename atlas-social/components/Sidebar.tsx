'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { signOut } from '@/app/login/actions'

const NAV = [
  { name: 'Compose', href: '/compose' },
  { name: 'Calendar', href: '/calendar' },
  { name: 'Queue', href: '/queue' },
  { name: 'Media', href: '/media' },
  { name: 'Analytics', href: '/analytics' },
  { name: 'Accounts', href: '/accounts' },
]

export function Sidebar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <>
      <div className="lg:hidden fixed top-0 inset-x-0 h-14 bg-white border-b border-platinum z-50 flex items-center justify-between px-4">
        <span className="font-semibold">Atlas Social</span>
        <button onClick={() => setOpen(!open)} className="p-2" aria-label="Toggle menu">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeWidth={2} d={open ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
          </svg>
        </button>
      </div>
      {open && <div className="lg:hidden fixed inset-0 bg-black/20 z-40" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed left-0 top-0 h-full w-56 bg-white border-r border-platinum z-40 flex flex-col transition-transform ${
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-14 flex items-center px-4 border-b border-platinum font-semibold">Atlas Social</div>
        <nav className="flex-1 py-4 px-2 space-y-1">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`block px-3 py-2 rounded text-sm ${active ? 'bg-sage/10 text-sage font-medium' : 'hover:bg-softwhite'}`}
              >
                {item.name}
              </Link>
            )
          })}
        </nav>
        <form action={signOut} className="p-2 border-t border-platinum">
          <button className="w-full text-left px-3 py-2 rounded text-sm hover:bg-softwhite">Sign out</button>
        </form>
      </aside>
    </>
  )
}
