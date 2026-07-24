import { Navigate } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import type { User } from "@/lib/api"

interface ProtectedRouteProps {
  children: React.ReactNode
  roles?: User["role"][]
}

export default function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-4 border-[#059669] border-t-transparent" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
