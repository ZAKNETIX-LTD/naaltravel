import { Navigate, Outlet } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'

export function AdminGate() {
  const user = useSessionStore((state) => state.user)
  const token = useSessionStore((state) => state.token)
  if (!user || !token) return <Navigate to="/login" replace />
  if (user.role !== 'admin') return <Navigate to="/" replace />
  return <Outlet />
}
