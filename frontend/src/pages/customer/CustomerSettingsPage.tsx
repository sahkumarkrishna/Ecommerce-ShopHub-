import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/AuthContext"
import { User, Shield, Bell, Save, Camera } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

export default function CustomerSettingsPage() {
  const { user } = useAuth()
  const [profile, setProfile] = useState({ name: "", email: "", phone: "", avatar: "" })
  const [password, setPassword] = useState({ current: "", newPassword: "", confirm: "" })
  const [prefs, setPrefs] = useState({ orderUpdates: true, shippingAlerts: true, promotions: true, paymentReminders: true })
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<"profile" | "password" | "notifications">("profile")

  useEffect(() => {
    async function fetchAll() {
      try {
        const [profileRes, prefsRes] = await Promise.allSettled([
          api.get<{ data: any }>("/customer/profile"),
          api.get<{ data: Record<string, boolean> }>("/auth/notification-preferences"),
        ])
        if (profileRes.status === "fulfilled") {
          const d = profileRes.value.data
          setProfile({ name: d.name || "", email: d.email || "", phone: d.phone || "", avatar: d.avatar || "" })
        }
        if (prefsRes.status === "fulfilled") {
          setPrefs((prev) => ({ ...prev, ...(prefsRes.value.data as any) }))
        }
      } catch {
        if (user) setProfile({ name: user.name, email: user.email, phone: (user as any).phone || "", avatar: "" })
      }
    }
    fetchAll()
  }, [user])

  const handleSaveProfile = async () => {
    setSaving(true)
    try {
      await api.put("/customer/profile", { name: profile.name, email: profile.email, phone: profile.phone })
      toast("Profile updated successfully", "success")
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to update profile", "error")
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async () => {
    if (password.newPassword !== password.confirm) {
      toast("Passwords do not match", "error")
      return
    }
    if (password.newPassword.length < 6) {
      toast("Password must be at least 6 characters", "error")
      return
    }
    setSaving(true)
    try {
      await api.put("/auth/updatepassword", { currentPassword: password.current, newPassword: password.newPassword })
      toast("Password changed successfully", "success")
      setPassword({ current: "", newPassword: "", confirm: "" })
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to change password", "error")
    } finally {
      setSaving(false)
    }
  }

  const handleSavePrefs = async () => {
    setSaving(true)
    try {
      await api.put("/auth/notification-preferences", prefs)
      toast("Notification preferences saved", "success")
    } catch {
      toast("Failed to save preferences", "error")
    } finally {
      setSaving(false)
    }
  }

  const tabs = [
    { key: "profile" as const, label: "Profile", icon: User },
    { key: "password" as const, label: "Password", icon: Shield },
    { key: "notifications" as const, label: "Notifications", icon: Bell },
  ]

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Settings</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Manage your account settings and preferences</p>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-all sm:text-sm ${
              activeTab === tab.key ? "bg-white text-primary shadow-sm" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <tab.icon className="size-3.5 sm:size-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "profile" && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <User className="size-4 text-primary" />
              Profile Information
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-3">
            <div className="flex justify-center sm:justify-start">
              <div className="relative">
                <div className="flex size-20 items-center justify-center rounded-full bg-gray-100 text-2xl font-bold text-gray-400">
                  {profile.name?.charAt(0)?.toUpperCase() || "?"}
                </div>
                <button className="absolute bottom-0 right-0 flex size-7 items-center justify-center rounded-full bg-primary text-white shadow">
                  <Camera className="size-3.5" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL}>Full Name</label>
                <Input className={INPUT} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
              </div>
              <div>
                <label className={LABEL}>Email</label>
                <Input className={INPUT} type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
              </div>
            </div>
            <div>
              <label className={LABEL}>Phone</label>
              <Input className={INPUT} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            </div>
            <Button onClick={handleSaveProfile} disabled={saving} className="w-full sm:w-auto">
              <Save className="size-4" /> {saving ? "Saving..." : "Save Changes"}
            </Button>
          </CardContent>
        </Card>
      )}

      {activeTab === "password" && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Shield className="size-4 text-primary" />
              Change Password
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-3">
            <div>
              <label className={LABEL}>Current Password</label>
              <Input className={INPUT} type="password" placeholder="Enter current password" value={password.current} onChange={(e) => setPassword({ ...password, current: e.target.value })} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL}>New Password</label>
                <Input className={INPUT} type="password" placeholder="Min 6 characters" value={password.newPassword} onChange={(e) => setPassword({ ...password, newPassword: e.target.value })} />
              </div>
              <div>
                <label className={LABEL}>Confirm Password</label>
                <Input className={INPUT} type="password" placeholder="Confirm new password" value={password.confirm} onChange={(e) => setPassword({ ...password, confirm: e.target.value })} />
              </div>
            </div>
            <Button onClick={handleChangePassword} disabled={saving || !password.current} variant="outline" className="w-full sm:w-auto">
              <Shield className="size-4" /> Change Password
            </Button>
          </CardContent>
        </Card>
      )}

      {activeTab === "notifications" && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Bell className="size-4 text-primary" />
              Notification Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2.5">
            {[
              { key: "orderUpdates" as const, label: "Order updates", desc: "Get notified about order status changes" },
              { key: "shippingAlerts" as const, label: "Shipping alerts", desc: "Tracking and delivery notifications" },
              { key: "promotions" as const, label: "Promotions", desc: "Deals, offers, and new arrivals" },
              { key: "paymentReminders" as const, label: "Payment reminders", desc: "Pending payment and refund updates" },
            ].map((pref) => (
              <label key={pref.key} className="flex items-center justify-between rounded-xl border border-gray-100 p-3 cursor-pointer hover:bg-gray-50/50">
                <div>
                  <p className="text-sm font-medium">{pref.label}</p>
                  <p className="text-xs text-muted-foreground">{pref.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPrefs({ ...prefs, [pref.key]: !prefs[pref.key] })}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors ${prefs[pref.key] ? "bg-primary" : "bg-gray-200"}`}
                >
                  <span className={`inline-block size-4 translate-y-0.5 rounded-full bg-white shadow transition-transform ${prefs[pref.key] ? "translate-x-4" : "translate-x-0.5"}`} />
                </button>
              </label>
            ))}
            <Button onClick={handleSavePrefs} disabled={saving} className="mt-2 w-full sm:w-auto">
              <Save className="size-4" /> {saving ? "Saving..." : "Save Preferences"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
