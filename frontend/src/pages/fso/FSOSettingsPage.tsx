import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/AuthContext"
import { User, Lock, Bell, Save } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface ProfileData {
  name: string
  email: string
  phone: string
  avatar?: string
  employeeId?: string
  department?: string
  commissionRate?: number
  skills?: string
  preferredArea?: string
}

interface NotificationPrefs {
  email: boolean
  sms: boolean
  push: boolean
  orderUpdates: boolean
  promotions: boolean
  chatMessages: boolean
}

export default function FSOSettingsPage() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<"profile" | "password" | "notifications">("profile")
  const [profile, setProfile] = useState<ProfileData>({ name: user?.name || "", email: user?.email || "", phone: user?.phone || "" })
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" })
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>({ email: true, sms: true, push: true, orderUpdates: true, promotions: false, chatMessages: true })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get<{ data: ProfileData }>("/fso/profile").then((res) => setProfile(res.data as any)).catch(() => {})
    api.get<{ data: NotificationPrefs }>("/auth/notification-preferences").then((res) => setNotifPrefs(res.data as any)).catch(() => {})
  }, [])

  const saveProfile = async () => {
    setSaving(true)
    try {
      await api.put("/fso/profile", { name: profile.name, email: profile.email, phone: profile.phone, skills: profile.skills, preferredArea: profile.preferredArea })
      toast("Profile updated", "success")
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
      await api.put("/auth/updatepassword", { currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword })
      toast("Password changed", "success")
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" })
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

  const tabs = [
    { key: "profile" as const, label: "Profile", icon: User },
    { key: "password" as const, label: "Password", icon: Lock },
    { key: "notifications" as const, label: "Notifications", icon: Bell },
  ]

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Settings</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Manage your account settings</p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 rounded-xl bg-gray-100 p-1">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                activeTab === tab.key ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Icon className="size-4" /> <span className="hidden sm:inline">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Profile tab */}
      {activeTab === "profile" && (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex size-16 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-700">
                {profile.name?.charAt(0) || "F"}
              </div>
              <div>
                <p className="text-lg font-bold">{profile.name}</p>
                <p className="text-sm text-muted-foreground">{profile.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL}>Name</label>
                <Input className={INPUT} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
              </div>
              <div>
                <label className={LABEL}>Phone</label>
                <Input className={INPUT} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              </div>
              <div>
                <label className={LABEL}>Email</label>
                <Input className={INPUT} type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
              </div>
              <div>
                <label className={LABEL}>Preferred Area</label>
                <Input className={INPUT} placeholder="e.g. Andheri, Bandra" value={profile.preferredArea || ""} onChange={(e) => setProfile({ ...profile, preferredArea: e.target.value })} />
              </div>
            </div>
            <div>
              <label className={LABEL}>Skills</label>
              <Input className={INPUT} placeholder="e.g. B2B sales, product demos" value={profile.skills || ""} onChange={(e) => setProfile({ ...profile, skills: e.target.value })} />
            </div>
            <Button onClick={saveProfile} disabled={saving} className="sm:w-auto"><Save className="size-4" /> Save Profile</Button>
          </CardContent>
        </Card>
      )}

      {/* Password tab */}
      {activeTab === "password" && (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div>
              <label className={LABEL}>Current Password</label>
              <Input className={INPUT} type="password" placeholder="Enter current password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} />
            </div>
            <div>
              <label className={LABEL}>New Password</label>
              <Input className={INPUT} type="password" placeholder="Min 6 characters" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} />
            </div>
            <div>
              <label className={LABEL}>Confirm New Password</label>
              <Input className={INPUT} type="password" placeholder="Confirm new password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} />
            </div>
            <Button onClick={changePassword} disabled={saving} className="sm:w-auto"><Lock className="size-4" /> Change Password</Button>
          </CardContent>
        </Card>
      )}

      {/* Notifications tab */}
      {activeTab === "notifications" && (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <p className="text-sm font-medium text-gray-900">Notification Channels</p>
            {([
              { key: "email" as const, label: "Email Notifications" },
              { key: "sms" as const, label: "SMS Notifications" },
              { key: "push" as const, label: "Push Notifications" },
            ]).map((item) => (
              <label key={item.key} className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
                <span className="text-sm font-medium">{item.label}</span>
                <button
                  onClick={() => setNotifPrefs({ ...notifPrefs, [item.key]: !notifPrefs[item.key] })}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    notifPrefs[item.key] ? "bg-primary" : "bg-gray-200"
                  }`}
                >
                  <span className={`pointer-events-none inline-block size-5 rounded-full bg-white shadow-lg transition-transform ${
                    notifPrefs[item.key] ? "translate-x-5" : "translate-x-0"
                  }`} />
                </button>
              </label>
            ))}
            <p className="pt-2 text-sm font-medium text-gray-900">Notification Types</p>
            {([
              { key: "orderUpdates" as const, label: "Order Updates" },
              { key: "chatMessages" as const, label: "Chat Messages" },
              { key: "promotions" as const, label: "Promotions & Offers" },
            ]).map((item) => (
              <label key={item.key} className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
                <span className="text-sm font-medium">{item.label}</span>
                <button
                  onClick={() => setNotifPrefs({ ...notifPrefs, [item.key]: !notifPrefs[item.key] })}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    notifPrefs[item.key] ? "bg-primary" : "bg-gray-200"
                  }`}
                >
                  <span className={`pointer-events-none inline-block size-5 rounded-full bg-white shadow-lg transition-transform ${
                    notifPrefs[item.key] ? "translate-x-5" : "translate-x-0"
                  }`} />
                </button>
              </label>
            ))}
            <Button onClick={saveNotifPrefs} disabled={saving} className="sm:w-auto"><Save className="size-4" /> Save Preferences</Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
