import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/AuthContext"
import {
  User, Lock, Bell, Save, Building2, Phone, Mail,
  Shield, Eye, EyeOff, CheckCircle2, AlertCircle,
} from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1.5"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
const CARD_STYLE = "border-0 shadow-sm"

interface NotificationPrefs {
  email: boolean
  sms: boolean
  push: boolean
  orderUpdates: boolean
  promotions: boolean
  chatMessages: boolean
  shippingAlerts?: boolean
  paymentReminders?: boolean
}

export default function ClientSettingsPage() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<"profile" | "password" | "notifications">("profile")

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    companyName: "",
    companyPhone: "",
    companyEmail: "",
    companyAddress: "",
    gstNumber: "",
  })
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" })
  const [showCurrentPw, setShowCurrentPw] = useState(false)
  const [showNewPw, setShowNewPw] = useState(false)
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>({
    email: true, sms: true, push: true, orderUpdates: true, promotions: false, chatMessages: true,
  })
  const [saving, setSaving] = useState(false)
  const [pwStrength, setPwStrength] = useState<{ score: number; label: string; color: string }>({ score: 0, label: "", color: "" })

  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        companyName: user.company?.name || "",
        companyPhone: user.company?.phone || "",
        companyEmail: user.company?.email || "",
        companyAddress: user.company?.address || "",
        gstNumber: user.company?.gstNumber || "",
      })
    }
  }, [user])

  const fetchNotifPrefs = useCallback(async () => {
    try {
      const res = await api.get("/auth/notification-preferences") as any
      if (res?.data) setNotifPrefs(res.data)
    } catch { /* use defaults */ }
  }, [])

  useEffect(() => { fetchNotifPrefs() }, [fetchNotifPrefs])

  const evaluatePwStrength = (pw: string) => {
    let score = 0
    if (pw.length >= 6) score++
    if (pw.length >= 10) score++
    if (/[A-Z]/.test(pw)) score++
    if (/[0-9]/.test(pw)) score++
    if (/[^A-Za-z0-9]/.test(pw)) score++
    const labels = ["", "Weak", "Fair", "Good", "Strong", "Very Strong"]
    const colors = ["", "text-red-500", "text-orange-500", "text-amber-500", "text-blue-500", "text-emerald-500"]
    setPwStrength({ score, label: labels[score] || "", color: colors[score] || "" })
  }

  const saveProfile = async () => {
    setSaving(true)
    try {
      await api.put("/auth/updatedetails", {
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        company: {
          name: profile.companyName,
          phone: profile.companyPhone,
          email: profile.companyEmail,
          address: profile.companyAddress,
          gstNumber: profile.gstNumber,
        },
      })
      toast("Profile updated successfully", "success")
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to update profile", "error")
    } finally {
      setSaving(false)
    }
  }

  const changePassword = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast("Passwords don't match", "error")
      return
    }
    if (passwordForm.newPassword.length < 6) {
      toast("Password must be at least 6 characters", "error")
      return
    }
    setSaving(true)
    try {
      await api.put("/auth/updatepassword", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      })
      toast("Password changed successfully", "success")
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" })
      setPwStrength({ score: 0, label: "", color: "" })
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to change password", "error")
    } finally {
      setSaving(false)
    }
  }

  const saveNotifPrefs = async () => {
    setSaving(true)
    try {
      await api.put("/auth/notification-preferences", notifPrefs)
      toast("Preferences saved", "success")
    } catch {
      toast("Failed to save preferences", "error")
    } finally {
      setSaving(false)
    }
  }

  const toggleNotif = (key: keyof NotificationPrefs) => {
    setNotifPrefs((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const tabs = [
    { key: "profile" as const, label: "Profile", icon: User },
    { key: "password" as const, label: "Password", icon: Shield },
    { key: "notifications" as const, label: "Notifications", icon: Bell },
  ]

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Settings</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Manage your account and preferences</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 rounded-xl bg-gray-100 p-1">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                activeTab === tab.key
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              }`}
            >
              <Icon className="size-4" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Profile Tab */}
      {activeTab === "profile" && (
        <div className="space-y-4">
          {/* Avatar Card */}
          <Card className={CARD_STYLE}>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center gap-4">
                <div className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-2xl font-bold text-white shadow-lg">
                  {profile.name?.charAt(0)?.toUpperCase() || "C"}
                </div>
                <div className="min-w-0">
                  <p className="text-lg font-bold truncate">{profile.name || "Client"}</p>
                  <p className="text-sm text-muted-foreground truncate">{profile.email}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {profile.companyName ? profile.companyName : "No company set"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Personal Info */}
          <Card className={CARD_STYLE}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <User className="size-4 text-primary" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL}>Full Name</label>
                  <Input className={INPUT} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} placeholder="Your full name" />
                </div>
                <div>
                  <label className={LABEL}>Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                    <Input className={INPUT + " pl-9"} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="+91 9999999999" />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className={LABEL}>Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                    <Input className={INPUT + " pl-9"} type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} placeholder="your@email.com" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Company Info */}
          <Card className={CARD_STYLE}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Building2 className="size-4 text-primary" />
                Company Details
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL}>Company Name</label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                    <Input className={INPUT + " pl-9"} value={profile.companyName} onChange={(e) => setProfile({ ...profile, companyName: e.target.value })} placeholder="Your company" />
                  </div>
                </div>
                <div>
                  <label className={LABEL}>GST Number</label>
                  <Input className={INPUT} value={profile.gstNumber} onChange={(e) => setProfile({ ...profile, gstNumber: e.target.value })} placeholder="GST Number" />
                </div>
                <div>
                  <label className={LABEL}>Company Phone</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                    <Input className={INPUT + " pl-9"} value={profile.companyPhone} onChange={(e) => setProfile({ ...profile, companyPhone: e.target.value })} placeholder="+91 9999999999" />
                  </div>
                </div>
                <div>
                  <label className={LABEL}>Company Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                    <Input className={INPUT + " pl-9"} type="email" value={profile.companyEmail} onChange={(e) => setProfile({ ...profile, companyEmail: e.target.value })} placeholder="company@email.com" />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className={LABEL}>Company Address</label>
                  <Input className={INPUT} value={profile.companyAddress} onChange={(e) => setProfile({ ...profile, companyAddress: e.target.value })} placeholder="Full company address" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Button onClick={saveProfile} disabled={saving} className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white sm:w-auto">
            <Save className="size-4" /> {saving ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      )}

      {/* Password Tab */}
      {activeTab === "password" && (
        <div className="space-y-4">
          <Card className={CARD_STYLE}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Shield className="size-4 text-primary" />
                Change Password
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-4">
              <div>
                <label className={LABEL}>Current Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    className={INPUT + " pl-9 pr-10"}
                    type={showCurrentPw ? "text" : "password"}
                    placeholder="Enter current password"
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  />
                  <button type="button" onClick={() => setShowCurrentPw(!showCurrentPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showCurrentPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className={LABEL}>New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    className={INPUT + " pl-9 pr-10"}
                    type={showNewPw ? "text" : "password"}
                    placeholder="Min 6 characters"
                    value={passwordForm.newPassword}
                    onChange={(e) => {
                      setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                      evaluatePwStrength(e.target.value)
                    }}
                  />
                  <button type="button" onClick={() => setShowNewPw(!showNewPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showNewPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {passwordForm.newPassword && (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${
                          i < pwStrength.score ? "bg-emerald-500" : "bg-gray-200"
                        }`} />
                      ))}
                    </div>
                    {pwStrength.label && (
                      <p className={`text-[10px] font-medium ${pwStrength.color}`}>{pwStrength.label}</p>
                    )}
                  </div>
                )}
              </div>
              <div>
                <label className={LABEL}>Confirm New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    className={INPUT + " pl-9"}
                    type="password"
                    placeholder="Confirm new password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  />
                  {passwordForm.confirmPassword && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      {passwordForm.newPassword === passwordForm.confirmPassword ? (
                        <CheckCircle2 className="size-4 text-emerald-500" />
                      ) : (
                        <AlertCircle className="size-4 text-red-400" />
                      )}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Button onClick={changePassword} disabled={saving} className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white sm:w-auto">
            <Shield className="size-4" /> {saving ? "Changing..." : "Change Password"}
          </Button>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === "notifications" && (
        <div className="space-y-4">
          {/* Channel Preferences */}
          <Card className={CARD_STYLE}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Bell className="size-4 text-primary" />
                Notification Channels
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              {([
                { key: "email" as const, label: "Email Notifications", desc: "Receive notifications via email", icon: Mail },
                { key: "sms" as const, label: "SMS Notifications", desc: "Get text message alerts", icon: Phone },
                { key: "push" as const, label: "Push Notifications", desc: "Browser push notifications", icon: Bell },
              ]).map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.key}
                    onClick={() => toggleNotif(item.key)}
                    className="flex w-full items-center justify-between rounded-xl bg-gray-50 p-3.5 transition-colors hover:bg-gray-100/80"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`flex size-9 items-center justify-center rounded-lg ${notifPrefs[item.key] ? "bg-primary/10 text-primary" : "bg-gray-200 text-gray-500"}`}>
                        <Icon className="size-4" />
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-medium">{item.label}</p>
                        <p className="text-[10px] text-muted-foreground">{item.desc}</p>
                      </div>
                    </div>
                    <div
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        notifPrefs[item.key] ? "bg-primary" : "bg-gray-200"
                      }`}
                    >
                      <span className={`pointer-events-none inline-block size-5 rounded-full bg-white shadow-lg transition-transform ${
                        notifPrefs[item.key] ? "translate-x-5" : "translate-x-0"
                      }`} />
                    </div>
                  </button>
                )
              })}
            </CardContent>
          </Card>

          {/* Type Preferences */}
          <Card className={CARD_STYLE}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <CheckCircle2 className="size-4 text-primary" />
                Notification Types
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              {([
                { key: "orderUpdates" as const, label: "Order Updates", desc: "Status changes, shipping, delivery" },
                { key: "chatMessages" as const, label: "Chat Messages", desc: "Direct messages from FSOs and customers" },
                { key: "promotions" as const, label: "Promotions & Offers", desc: "Platform deals and seasonal offers" },
                { key: "shippingAlerts" as const, label: "Shipping Alerts", desc: "Real-time shipment tracking updates" },
                { key: "paymentReminders" as const, label: "Payment Reminders", desc: "Commission and payment due dates" },
              ]).map((item) => (
                <button
                  key={item.key}
                  onClick={() => toggleNotif(item.key)}
                  className="flex w-full items-center justify-between rounded-xl bg-gray-50 p-3.5 transition-colors hover:bg-gray-100/80"
                >
                  <div className="text-left">
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="text-[10px] text-muted-foreground">{item.desc}</p>
                  </div>
                  <div
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                      notifPrefs[item.key] ? "bg-primary" : "bg-gray-200"
                    }`}
                  >
                    <span className={`pointer-events-none inline-block size-5 rounded-full bg-white shadow-lg transition-transform ${
                      notifPrefs[item.key] ? "translate-x-5" : "translate-x-0"
                    }`} />
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>

          <Button onClick={saveNotifPrefs} disabled={saving} className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white sm:w-auto">
            <Save className="size-4" /> {saving ? "Saving..." : "Save Preferences"}
          </Button>
        </div>
      )}
    </div>
  )
}
