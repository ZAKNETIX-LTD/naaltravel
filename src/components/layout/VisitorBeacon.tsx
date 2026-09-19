import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { api } from '../../lib/api'
import type { VisitorSector } from '../../admin/types'
import { useSessionStore } from '../../store/sessionStore'

function sectorFor(path: string): VisitorSector {
  if (path.startsWith('/umrah')) return 'umrah'
  if (path.startsWith('/hold-and-fly')) return 'holidays'
  if (path.startsWith('/flights') || path === '/') return 'flights'
  if (path.startsWith('/contact')) return 'visa'
  return 'site'
}

export function VisitorBeacon() {
  const { pathname } = useLocation()
  const user = useSessionStore((state) => state.user)

  useEffect(() => {
    if (pathname.startsWith('/admin') || pathname.startsWith('/login')) return
    void api('/api/visitors', {
      method: 'POST',
      body: JSON.stringify({
        channel: 'web',
        sector: sectorFor(pathname),
        page: pathname,
        identity: user ? 'user' : 'guest',
        name: user?.name ?? '',
        email: user?.email ?? '',
        country: 'NG',
      }),
    }).catch(() => undefined)
  }, [pathname, user])

  return null
}
