import { Outlet } from 'react-router-dom'
import { Footer } from './Footer'
import { Header } from './Header'
import { VisitorBeacon } from './VisitorBeacon'

export function AppLayout() {
  return (
    <div className="flex min-h-svh max-w-[100vw] flex-col overflow-x-hidden bg-naall-mist">
      <VisitorBeacon />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
