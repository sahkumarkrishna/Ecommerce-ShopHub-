import { Link, useNavigate } from "react-router-dom"
import { FiUser, FiMail, FiLock, FiPhone, FiEye, FiEyeOff, FiChevronRight, FiBriefcase, FiHash, FiShoppingCart, FiTruck, FiCheck } from "react-icons/fi"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { useAuth } from "@/contexts/AuthContext"
import {
  customerRegisterSchema,
  clientRegisterSchema,
  fsoRegisterSchema,
} from "@/lib/validations"
import { toast } from "@/hooks/use-toast"

type RegisterRole = "customer" | "client" | "field_sales_officer"
type RegisterFields = "name" | "email" | "phone" | "password" | "confirmPassword" | "companyName" | "agreeTerms"

const roleConfig = {
  customer: {
    label: "Customer",
    icon: <FiShoppingCart className="size-4" />,
    color: "text-orange-600",
    bg: "bg-orange-600",
    hoverBg: "hover:bg-orange-700",
    panelFrom: "from-orange-600",
    panelTo: "to-amber-500",
  },
  client: {
    label: "Client",
    icon: <FiBriefcase className="size-4" />,
    color: "text-blue-600",
    bg: "bg-blue-600",
    hoverBg: "hover:bg-blue-700",
    panelFrom: "from-blue-600",
    panelTo: "to-indigo-500",
  },
  field_sales_officer: {
    label: "FSO",
    icon: <FiTruck className="size-4" />,
    color: "text-emerald-600",
    bg: "bg-emerald-600",
    hoverBg: "hover:bg-emerald-700",
    panelFrom: "from-emerald-600",
    panelTo: "to-teal-500",
  },
} as const

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-red-500">{message}</p>
}

function fieldClass(hasError: boolean) {
  return hasError ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : "border-gray-200 focus-visible:border-gray-400"
}

export default function Register() {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<RegisterFields, string>>>({})
  const [activeTab, setActiveTab] = useState<RegisterRole>("customer")
  const { register } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [agreeTerms, setAgreeTerms] = useState(false)

  const [companyName, setCompanyName] = useState("")
  const [employeeId, setEmployeeId] = useState("")
  const [skills, setSkills] = useState("")
  const [preferredArea, setPreferredArea] = useState("")

  const rc = roleConfig[activeTab]

  function clearField(key: RegisterFields) {
    setErrors((p) => ({ ...p, [key]: undefined }))
  }

  function resetFields() {
    setName("")
    setEmail("")
    setPhone("")
    setPassword("")
    setConfirmPassword("")
    setCompanyName("")
    setEmployeeId("")
    setSkills("")
    setPreferredArea("")
    setErrors({})
    setAgreeTerms(false)
    setShowPassword(false)
    setShowConfirm(false)
  }

  async function handleSubmit(e: React.FormEvent, role: RegisterRole) {
    e.preventDefault()
    setErrors({})

    const base = { name, email, phone, password, confirmPassword, agreeTerms: (agreeTerms ? true : undefined) as true | undefined }

    let result
    if (role === "customer") {
      result = customerRegisterSchema.safeParse(base)
    } else if (role === "client") {
      result = clientRegisterSchema.safeParse({ ...base, companyName })
    } else {
      result = fsoRegisterSchema.safeParse({ ...base, employeeId, skills, preferredArea })
    }

    if (!result.success) {
      const fieldErrors: Partial<Record<RegisterFields, string>> = {}
      for (const issue of result.error.issues) {
        const field = issue.path[0] as RegisterFields
        if (field && !fieldErrors[field]) {
          fieldErrors[field] = issue.message
        }
      }
      setErrors(fieldErrors)
      return
    }

    setLoading(true)
    try {
      await register({
        name,
        email,
        password,
        phone,
        role,
        ...(role === "client" && { company: { name: companyName } }),
        ...(role === "field_sales_officer" && { employeeId, skills, preferredArea }),
      })
      toast("Account created successfully!", "success")
      navigate(`/${role || "customer"}/dashboard`)
    } catch (err: unknown) {
      const apiErr = err as { message?: string }
      const msg = apiErr.message || "Registration failed. Please try again."
      toast(msg, "error")
    } finally {
      setLoading(false)
    }
  }

  function sharedFields() {
    return (
      <>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Full Name <span className="text-red-500">*</span></label>
          <div className="relative">
            <FiUser className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            <Input
              type="text"
              placeholder="Enter your full name"
              className={`h-11 rounded-xl pl-10 ${fieldClass(!!errors.name)}`}
              value={name}
              onChange={(e) => { setName(e.target.value); clearField("name") }}
            />
          </div>
          <FieldError message={errors.name} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Email <span className="text-red-500">*</span></label>
          <div className="relative">
            <FiMail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            <Input
              type="email"
              placeholder="Enter your email"
              className={`h-11 rounded-xl pl-10 ${fieldClass(!!errors.email)}`}
              value={email}
              onChange={(e) => { setEmail(e.target.value); clearField("email") }}
            />
          </div>
          <FieldError message={errors.email} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Phone <span className="text-red-500">*</span></label>
          <div className="relative">
            <FiPhone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            <Input
              type="tel"
              placeholder="Enter your phone number"
              className={`h-11 rounded-xl pl-10 ${fieldClass(!!errors.phone)}`}
              value={phone}
              onChange={(e) => { setPhone(e.target.value); clearField("phone") }}
            />
          </div>
          <FieldError message={errors.phone} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Password <span className="text-red-500">*</span></label>
          <div className="relative">
            <FiLock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            <Input
              type={showPassword ? "text" : "password"}
              placeholder="Create a password"
              className={`h-11 rounded-xl pl-10 pr-10 ${fieldClass(!!errors.password)}`}
              value={password}
              onChange={(e) => { setPassword(e.target.value); clearField("password") }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <FiEyeOff className="size-4" /> : <FiEye className="size-4" />}
            </button>
          </div>
          <FieldError message={errors.password} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Confirm Password <span className="text-red-500">*</span></label>
          <div className="relative">
            <FiCheck className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            <Input
              type={showConfirm ? "text" : "password"}
              placeholder="Re-enter your password"
              className={`h-11 rounded-xl pl-10 pr-10 ${fieldClass(!!errors.confirmPassword)}`}
              value={confirmPassword}
              onChange={(e) => { setConfirmPassword(e.target.value); clearField("confirmPassword") }}
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showConfirm ? <FiEyeOff className="size-4" /> : <FiEye className="size-4" />}
            </button>
          </div>
          <FieldError message={errors.confirmPassword} />
        </div>
      </>
    )
  }

  function termsCheckbox() {
    return (
      <div>
        <label className="flex items-start gap-2 text-xs text-gray-600">
          <input
            type="checkbox"
            className="mt-0.5 size-3.5 rounded accent-[#2874F0]"
            checked={agreeTerms}
            onChange={(e) => { setAgreeTerms(e.target.checked); clearField("agreeTerms") }}
          />
          <span>
            I agree to the{" "}
            <Link to="/terms" className={`${rc.color} hover:underline font-medium`}>Terms</Link>
            {" "}and{" "}
            <Link to="/privacy" className={`${rc.color} hover:underline font-medium`}>Privacy Policy</Link>
          </span>
        </label>
        <FieldError message={errors.agreeTerms} />
      </div>
    )
  }

  function registerForm(role: RegisterRole) {
    const cfg = roleConfig[role]
    return (
      <form onSubmit={(e) => handleSubmit(e, role)} className="space-y-4" noValidate>
        {sharedFields()}
        {role === "client" && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Company Name <span className="text-red-500">*</span></label>
            <div className="relative">
              <FiBriefcase className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
              <Input
                type="text"
                placeholder="Enter your company name"
                className={`h-11 rounded-xl pl-10 ${fieldClass(!!errors.companyName)}`}
                value={companyName}
                onChange={(e) => { setCompanyName(e.target.value); clearField("companyName") }}
              />
            </div>
            <FieldError message={errors.companyName} />
          </div>
        )}
        {role === "field_sales_officer" && (
          <>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Employee ID</label>
              <div className="relative">
                <FiHash className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Enter your employee ID"
                  className="h-11 rounded-xl pl-10 border-gray-200 focus-visible:border-gray-400"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Skills</label>
              <div className="relative">
                <FiUser className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                <Input
                  type="text"
                  placeholder="e.g. Sales, Negotiation"
                  className="h-11 rounded-xl pl-10 border-gray-200 focus-visible:border-gray-400"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Preferred Area</label>
              <div className="relative">
                <FiTruck className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                <Input
                  type="text"
                  placeholder="e.g. Mumbai, Delhi"
                  className="h-11 rounded-xl pl-10 border-gray-200 focus-visible:border-gray-400"
                  value={preferredArea}
                  onChange={(e) => setPreferredArea(e.target.value)}
                />
              </div>
            </div>
          </>
        )}
        {termsCheckbox()}
        <Button
          type="submit"
          className={`h-11 w-full rounded-xl ${cfg.bg} text-white ${cfg.hoverBg} font-semibold text-sm shadow-lg transition-all active:scale-[0.98]`}
          disabled={loading}
        >
          {loading ? "Creating Account..." : `Create ${cfg.label} Account`}
        </Button>
      </form>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-100">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
          <Link to="/login" className="hover:text-[#2874F0] transition-colors">Home</Link>
          <FiChevronRight className="size-3" />
          <span className="font-medium text-gray-800">Register</span>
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
                    <h2 className="text-xl font-bold">Join as {rc.label}</h2>
                    <p className="text-sm text-white/70">Create your account</p>
                  </div>
                </div>
                <p className="mb-8 text-sm leading-relaxed text-white/80">
                  Get started with your {rc.label.toLowerCase()} account and explore all features.
                </p>
                <div className="space-y-5">
                  {[
                    { icon: <FiShoppingCart className="size-5" />, text: "Track orders in real time" },
                    { icon: <FiBriefcase className="size-5" />, text: "Manage your dashboard" },
                    { icon: <FiLock className="size-5" />, text: "Secure & encrypted" },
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
                <p className="text-xs text-white/60">Already registered?</p>
                <Link to="/login" className="mt-1 inline-block text-sm font-semibold hover:underline">
                  Sign in to your account
                </Link>
              </div>
            </div>

            {/* Right - Register Form */}
            <div className="p-6 sm:p-8 md:p-10">
              <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-900">Create Account</h3>
                <p className="mt-1 text-sm text-gray-500">Select your role and fill in the details</p>
              </div>

              <Tabs defaultValue="customer" onValueChange={(v) => { setActiveTab(v as RegisterRole); resetFields() }}>
                <TabsList className="mb-6 w-full bg-gray-100/80 p-1">
                  <TabsTrigger value="customer" className="flex-1 gap-1.5 rounded-lg text-xs font-medium data-active:bg-orange-600 data-active:text-white">
                    <FiShoppingCart className="size-3.5" />
                    Customer
                  </TabsTrigger>
                  <TabsTrigger value="client" className="flex-1 gap-1.5 rounded-lg text-xs font-medium data-active:bg-blue-600 data-active:text-white">
                    <FiBriefcase className="size-3.5" />
                    Client
                  </TabsTrigger>
                  <TabsTrigger value="field_sales_officer" className="flex-1 gap-1.5 rounded-lg text-xs font-medium data-active:bg-emerald-600 data-active:text-white">
                    <FiTruck className="size-3.5" />
                    FSO
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="customer">{registerForm("customer")}</TabsContent>
                <TabsContent value="client">{registerForm("client")}</TabsContent>
                <TabsContent value="field_sales_officer">{registerForm("field_sales_officer")}</TabsContent>
              </Tabs>

              <div className="mt-6 text-center text-sm text-gray-500">
                Already have an account?{" "}
                <Link to="/login" className={`font-semibold ${rc.color} hover:underline`}>
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
