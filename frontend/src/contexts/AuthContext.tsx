import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react"
import { api, type User } from "@/lib/api"

type LoginRole = "customer" | "client" | "fso" | "super_admin"

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (email: string, password: string, role: LoginRole, rememberMe?: boolean) => Promise<User>
  register: (data: {
    name: string
    email: string
    password: string
    phone: string
    role?: "customer" | "client" | "field_sales_officer"
    company?: { name: string }
    employeeId?: string
    skills?: string
    preferredArea?: string
  }) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchUser = useCallback(async () => {
    const token = localStorage.getItem("token")
    if (!token) {
      setLoading(false)
      return
    }
    try {
      const res = await api.getMe()
      setUser(res.user)
    } catch {
      localStorage.removeItem("token")
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchUser()
  }, [fetchUser])

  const login = async (email: string, password: string, role: LoginRole, rememberMe?: boolean): Promise<User> => {
    let res
    if (role === "customer") {
      res = await api.customerLogin(email, password, rememberMe)
    } else {
      res = await api.login(email, password, rememberMe)
    }
    localStorage.setItem("token", res.token)
    setUser(res.user)
    return res.user
  }

  const register = async (data: {
    name: string
    email: string
    password: string
    phone: string
    role?: "customer" | "client" | "field_sales_officer"
    company?: { name: string }
    employeeId?: string
    skills?: string
    preferredArea?: string
  }) => {
    const res =
      data.role === "customer"
        ? await api.customerRegister({
            name: data.name,
            email: data.email,
            phone: data.phone,
            password: data.password,
          })
        : await api.register(data)
    localStorage.setItem("token", res.token)
    setUser(res.user)
  }

  const logout = async () => {
    try {
      await api.logout()
    } catch {
      // ignore
    }
    localStorage.removeItem("token")
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
