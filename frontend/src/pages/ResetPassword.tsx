import { Link, useParams, useNavigate } from "react-router-dom"
import { FiLock, FiEye, FiEyeOff, FiChevronRight, FiArrowLeft, FiCheckCircle, FiAlertCircle } from "react-icons/fi"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"

export default function ResetPassword() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string }>({})

  function validate() {
    const errs: typeof errors = {}
    if (!password) {
      errs.password = "Password is required"
    } else if (password.length < 6) {
      errs.password = "Password must be at least 6 characters"
    }
    if (!confirmPassword) {
      errs.confirmPassword = "Please confirm your password"
    } else if (password !== confirmPassword) {
      errs.confirmPassword = "Passwords do not match"
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    if (!token) return

    setLoading(true)
    try {
      await api.resetPassword(token, password)
      setSuccess(true)
      toast("Password reset successful!", "success")
    } catch (err: unknown) {
      const apiErr = err as { message?: string }
      toast(apiErr.message || "Failed to reset password. The link may have expired.", "error")
    } finally {
      setLoading(false)
    }
  }

  function fieldClass(hasError: boolean) {
    return hasError ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : "border-gray-200 focus-visible:border-gray-400"
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-100">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
          <Link to="/" className="hover:text-[#2874F0] transition-colors">Home</Link>
          <FiChevronRight className="size-3" />
          <Link to="/login" className="hover:text-[#2874F0] transition-colors">Login</Link>
          <FiChevronRight className="size-3" />
          <span className="font-medium text-gray-800">Reset Password</span>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-5xl px-4 sm:mt-12">
        <Card className="overflow-hidden border-0 shadow-2xl shadow-gray-200/60">
          <div className="grid md:grid-cols-2">
            {/* Left - Branding Panel */}
            <div className="hidden bg-gradient-to-br from-[#2874F0] to-blue-600 p-10 text-white md:flex md:flex-col md:justify-between">
              <div>
                <div className="mb-8 flex items-center gap-3">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                    <FiLock className="size-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Create New Password</h2>
                    <p className="text-sm text-white/70">Almost there</p>
                  </div>
                </div>
                <p className="mb-8 text-sm leading-relaxed text-white/80">
                  Create a strong password to secure your account.
                </p>
                <div className="space-y-5">
                  {[
                    "Minimum 6 characters",
                    "Use a mix of letters and numbers",
                    "Don't reuse old passwords",
                  ].map((text) => (
                    <div key={text} className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                        <FiCheckCircle className="size-5" />
                      </div>
                      <span className="text-sm text-white/90">{text}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-10 rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
                <p className="text-xs text-white/60">For your security</p>
                <p className="mt-1 text-sm font-medium">This link expires in 15 minutes</p>
              </div>
            </div>

            {/* Right - Form */}
            <div className="p-6 sm:p-8 md:p-10">
              <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-900">Reset Password</h3>
                <p className="mt-1 text-sm text-gray-500">Enter your new password below</p>
              </div>

              {success ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-100 p-4">
                    <FiCheckCircle className="size-5 shrink-0 text-emerald-600" />
                    <p className="text-sm text-emerald-700">
                      Your password has been reset successfully!
                    </p>
                  </div>
                  <p className="text-xs text-gray-500">
                    You can now sign in with your new password.
                  </p>
                  <Button
                    onClick={() => navigate("/login")}
                    className="h-11 w-full rounded-xl bg-[#2874F0] text-white hover:bg-[#2463d1] font-semibold text-sm shadow-lg shadow-[#2874F0]/20 transition-all active:scale-[0.98]"
                  >
                    Go to Sign In
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      New Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <FiLock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter new password"
                        className={`h-11 rounded-xl pl-10 pr-10 ${fieldClass(!!errors.password)}`}
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); setErrors((p) => ({ ...p, password: undefined })) }}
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

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Confirm Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <FiLock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                      <Input
                        type={showConfirm ? "text" : "password"}
                        placeholder="Re-enter new password"
                        className={`h-11 rounded-xl pl-10 pr-10 ${fieldClass(!!errors.confirmPassword)}`}
                        value={confirmPassword}
                        onChange={(e) => { setConfirmPassword(e.target.value); setErrors((p) => ({ ...p, confirmPassword: undefined })) }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm(!showConfirm)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showConfirm ? <FiEyeOff className="size-4" /> : <FiEye className="size-4" />}
                      </button>
                    </div>
                    {errors.confirmPassword && <p className="mt-1 text-xs text-red-500">{errors.confirmPassword}</p>}
                  </div>

                  {!token && (
                    <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-100 p-3 text-sm text-amber-700">
                      <FiAlertCircle className="size-4 shrink-0" />
                      Invalid reset link. Please request a new one.
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="h-11 w-full rounded-xl bg-[#2874F0] text-white hover:bg-[#2463d1] font-semibold text-sm shadow-lg shadow-[#2874F0]/20 transition-all active:scale-[0.98]"
                    disabled={loading || !token}
                  >
                    {loading ? "Resetting..." : "Reset Password"}
                  </Button>

                  <Link to="/login">
                    <Button variant="ghost" className="w-full gap-2 text-gray-600 hover:text-gray-900">
                      <FiArrowLeft className="size-4" />
                      Back to Sign In
                    </Button>
                  </Link>
                </form>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
