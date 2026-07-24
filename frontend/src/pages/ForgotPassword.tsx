import { Link } from "react-router-dom"
import { FiMail, FiChevronRight, FiArrowLeft, FiCheckCircle } from "react-icons/fi"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"

export default function ForgotPassword() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")

    if (!email.trim()) {
      setError("Email is required")
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email")
      return
    }

    setLoading(true)
    try {
      await api.forgotPassword(email)
      setSent(true)
      toast("Reset link sent to your email", "success")
    } catch (err: unknown) {
      const apiErr = err as { message?: string }
      const msg = apiErr.message || "Something went wrong. Please try again."
      setError(msg)
      toast(msg, "error")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-100">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
          <Link to="/" className="hover:text-[#2874F0] transition-colors">Home</Link>
          <FiChevronRight className="size-3" />
          <Link to="/login" className="hover:text-[#2874F0] transition-colors">Login</Link>
          <FiChevronRight className="size-3" />
          <span className="font-medium text-gray-800">Forgot Password</span>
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
                    <FiMail className="size-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Forgot Password?</h2>
                    <p className="text-sm text-white/70">No worries</p>
                  </div>
                </div>
                <p className="mb-8 text-sm leading-relaxed text-white/80">
                  Enter your email address and we'll send you a link to reset your password.
                </p>
                <div className="space-y-5">
                  {[
                    { text: "Check your email for the reset link" },
                    { text: "Click the link in the email" },
                    { text: "Create a new password" },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm text-sm font-bold">
                        {i + 1}
                      </div>
                      <span className="text-sm text-white/90">{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-10 rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
                <p className="text-xs text-white/60">Didn't receive the email?</p>
                <p className="mt-1 text-sm font-medium">Check your spam folder or try again</p>
              </div>
            </div>

            {/* Right - Form */}
            <div className="p-6 sm:p-8 md:p-10">
              <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-900">Reset Password</h3>
                <p className="mt-1 text-sm text-gray-500">Enter your email to receive a reset link</p>
              </div>

              {sent ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-100 p-4">
                    <FiCheckCircle className="size-5 shrink-0 text-emerald-600" />
                    <p className="text-sm text-emerald-700">
                      If an account exists with <strong>{email}</strong>, a password reset link has been sent to your email.
                    </p>
                  </div>
                  <p className="text-xs text-gray-500">
                    Didn't get the email? Check your spam folder, or{" "}
                    <button
                      onClick={() => { setSent(false); setEmail("") }}
                      className="font-medium text-[#2874F0] hover:underline"
                    >
                      try a different email
                    </button>.
                  </p>
                  <Link to="/login">
                    <Button variant="outline" className="h-11 w-full rounded-xl border-gray-200 font-semibold text-gray-700 hover:bg-gray-50 transition-all gap-2">
                      <FiArrowLeft className="size-4" />
                      Back to Sign In
                    </Button>
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  {error && (
                    <div className="rounded-xl bg-red-50 border border-red-100 p-3 text-sm text-red-600">
                      {error}
                    </div>
                  )}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <FiMail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                      <Input
                        type="email"
                        placeholder="Enter your registered email"
                        className={`h-11 rounded-xl pl-10 ${error ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : "border-gray-200 focus-visible:border-gray-400"}`}
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); setError("") }}
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="h-11 w-full rounded-xl bg-[#2874F0] text-white hover:bg-[#2463d1] font-semibold text-sm shadow-lg shadow-[#2874F0]/20 transition-all active:scale-[0.98]"
                    disabled={loading}
                  >
                    {loading ? "Sending..." : "Send Reset Link"}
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
