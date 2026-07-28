import { Link, useNavigate } from "react-router-dom"
import { FiEye, FiEyeOff, FiChevronRight, FiShoppingCart, FiBriefcase, FiShield, FiTruck } from "react-icons/fi"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { useAuth } from "@/contexts/AuthContext"
import { loginSchema, type LoginFormData } from "@/lib/validations"
import { toast } from "@/hooks/use-toast"

const roleConfig = {
  customer: {
    label: "Customer",
    icon: <FiShoppingCart className="size-4" />,
    color: "text-orange-600",
    bg: "bg-orange-600",
    hoverBg: "hover:bg-orange-700",
    shadow: "shadow-orange-600/20",
    panelFrom: "from-orange-600",
    panelTo: "to-amber-500",
  },
  client: {
    label: "Client",
    icon: <FiBriefcase className="size-4" />,
    color: "text-blue-600",
    bg: "bg-blue-600",
    hoverBg: "hover:bg-blue-700",
    shadow: "shadow-blue-600/20",
    panelFrom: "from-blue-600",
    panelTo: "to-indigo-500",
  },
  fso: {
    label: "Field Sales Officer",
    icon: <FiTruck className="size-4" />,
    color: "text-emerald-600",
    bg: "bg-emerald-600",
    hoverBg: "hover:bg-emerald-700",
    shadow: "shadow-emerald-600/20",
    panelFrom: "from-emerald-600",
    panelTo: "to-teal-500",
  },
  super_admin: {
    label: "Super Admin",
    icon: <FiShield className="size-4" />,
    color: "text-violet-600",
    bg: "bg-violet-600",
    hoverBg: "hover:bg-violet-700",
    shadow: "shadow-violet-600/20",
    panelFrom: "from-violet-600",
    panelTo: "to-purple-500",
  },
} as const

type LoginRole = "customer" | "client" | "fso" | "super_admin"

export default function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<keyof LoginFormData, string>>>({})
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<LoginRole>("customer")
  const { login } = useAuth()
  const navigate = useNavigate()

  const rc = roleConfig[activeTab]

  function clearErrors() {
    setErrors({})
  }

  async function handleSubmit(e: React.FormEvent, role: LoginRole) {
    e.preventDefault()
    clearErrors()

    const result = loginSchema.safeParse({ email, password })
    if (!result.success) {
      const fieldErrors: Partial<Record<keyof LoginFormData, string>> = {}
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof LoginFormData
        if (field && !fieldErrors[field]) {
          fieldErrors[field] = issue.message
        }
      }
      setErrors(fieldErrors)
      return
    }

    setLoading(true)
    try {
      const routeMap: Record<string, string> = { client: "client", field_sales_officer: "field_sales_officer", super_admin: "super_admin", admin: "admin" }
      const user = await login(email, password, role, rememberMe)
      toast("Login successful! Welcome back.", "success")
      if (user.role === "customer") {
        navigate("/")
      } else {
        const route = routeMap[user.role] || "customer"
        navigate(`/${route}/dashboard`)
      }
    } catch (err: unknown) {
      const apiErr = err as { message?: string }
      const msg = apiErr.message || "Login failed. Please try again."
      toast(msg, "error")
    } finally {
      setLoading(false)
    }
  }

  function loginForm(role: LoginRole) {
    const cfg = roleConfig[role]
    return (
      <form onSubmit={(e) => handleSubmit(e, role)} className="space-y-4" noValidate>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Email <span className="text-red-500">*</span></label>
          <Input
            type="email"
            placeholder="Enter your email"
            className={`h-11 rounded-xl ${errors.email ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : "border-gray-200 focus-visible:border-gray-400"}`}
            value={email}
            onChange={(e) => { setEmail(e.target.value); clearErrors() }}
          />
          {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Password <span className="text-red-500">*</span></label>
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              className={`h-11 rounded-xl pr-10 ${errors.password ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : "border-gray-200 focus-visible:border-gray-400"}`}
              value={password}
              onChange={(e) => { setPassword(e.target.value); clearErrors() }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <FiEyeOff className="size-4" /> : <FiEye className="size-4" />}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password}</p>}
        </div>
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-gray-600">
            <input
              type="checkbox"
              className="size-3.5 rounded accent-[#2874F0]"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            Remember me
          </label>
          <Link to="/forgot-password" className={`font-medium ${cfg.color} hover:underline`}>
            Forgot Password?
          </Link>
        </div>
        <Button
          type="submit"
          className={`h-11 w-full rounded-xl ${cfg.bg} text-white ${cfg.hoverBg} font-semibold text-sm shadow-lg ${cfg.shadow} transition-all active:scale-[0.98]`}
          disabled={loading}
        >
          {loading ? "Signing in..." : "Sign In"}
        </Button>
      </form>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-100">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
          <Link to="/" className="hover:text-[#2874F0] transition-colors">Home</Link>
          <FiChevronRight className="size-3" />
          <span className="font-medium text-gray-800">Login</span>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-5xl px-4 sm:mt-12">
        <Card className="overflow-hidden border-0 shadow-2xl shadow-gray-200/60">
          <div className="grid md:grid-cols-2">
            {/* Left - Branding Panel */}
            <div className={`hidden bg-gradient-to-br ${rc.panelFrom} ${rc.panelTo} p-10 text-white md:flex md:flex-col md:justify-between transition-all duration-500`}>
              <div>
                <div className="mb-8 flex items-center gap-3">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                    {rc.icon}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{rc.label}</h2>
                    <p className="text-sm text-white/70">Welcome back</p>
                  </div>
                </div>
                <p className="mb-8 text-sm leading-relaxed text-white/80">
                  Access your dashboard and manage everything from one place.
                </p>
                <div className="space-y-5">
                  {[
                    { icon: <FiShoppingCart className="size-5" />, text: "Track orders in real time" },
                    { icon: <FiBriefcase className="size-5" />, text: "Manage your business dashboard" },
                    { icon: <FiShield className="size-5" />, text: "Enterprise-grade security" },
                  ].map((item) => (
                    <div key={item.text} className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                        {item.icon}
                      </div>
                      <span className="text-sm text-white/90">{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-10 rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
                <p className="text-xs text-white/60">Secure & encrypted</p>
                <p className="mt-1 text-sm font-medium">256-bit SSL Protection</p>
              </div>
            </div>

            {/* Right - Login Form */}
            <div className="p-6 sm:p-8 md:p-10">
              <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-900">Sign In</h3>
                <p className="mt-1 text-sm text-gray-500">Choose your role and enter credentials</p>
              </div>

              <Tabs defaultValue="customer" onValueChange={(v) => { setActiveTab(v as LoginRole); clearErrors(); setEmail(""); setPassword("") }}>
                <TabsList className="mb-6 w-full bg-gray-100/80 p-1 grid grid-cols-4">
                  <TabsTrigger value="customer" className="gap-1 rounded-lg text-[11px] font-medium data-active:bg-orange-600 data-active:text-white">
                    <FiShoppingCart className="size-3.5" />
                    Customer
                  </TabsTrigger>
                  <TabsTrigger value="client" className="gap-1 rounded-lg text-[11px] font-medium data-active:bg-blue-600 data-active:text-white">
                    <FiBriefcase className="size-3.5" />
                    Client
                  </TabsTrigger>
                  <TabsTrigger value="fso" className="gap-1 rounded-lg text-[11px] font-medium data-active:bg-emerald-600 data-active:text-white">
                    <FiTruck className="size-3.5" />
                    FSO
                  </TabsTrigger>
                  <TabsTrigger value="super_admin" className="gap-1 rounded-lg text-[11px] font-medium data-active:bg-violet-600 data-active:text-white">
                    <FiShield className="size-3.5" />
                    Admin
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="customer">{loginForm("customer")}</TabsContent>
                <TabsContent value="client">{loginForm("client")}</TabsContent>
                <TabsContent value="fso">{loginForm("fso")}</TabsContent>
                <TabsContent value="super_admin">{loginForm("super_admin")}</TabsContent>
              </Tabs>

              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-gray-200" />
                <span className="text-xs font-medium text-gray-400">OR</span>
                <div className="h-px flex-1 bg-gray-200" />
              </div>

              <Link to="/register">
                <Button
                  variant="outline"
                  className="h-11 w-full rounded-xl border-gray-200 font-semibold text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-all"
                >
                  Create New Account
                </Button>
              </Link>

              <p className="mt-6 text-center text-xs text-gray-400">
                By continuing, you agree to our{" "}
                <Link to="/terms" className={`${rc.color} hover:underline`}>Terms</Link>
                {" "}and{" "}
                <Link to="/privacy" className={`${rc.color} hover:underline`}>Privacy Policy</Link>
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
