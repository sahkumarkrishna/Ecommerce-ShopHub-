import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Settings, CreditCard, Bell, Check } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"

interface SettingsData {
  id?: number
  platformName?: string
  contactEmail?: string
  contactPhone?: string
  defaultCommissionRate?: number
  minOrderAmount?: number
  maxDiscount?: number
  currency?: string
  taxRate?: number
  shippingCharge?: number
  freeShippingMin?: number
  maintenanceMode?: boolean
  allowRegistration?: boolean
  emailNotifications?: boolean
  smsNotifications?: boolean
}

const FALLBACK: SettingsData = {
  platformName: "SalesHub", contactEmail: "admin@saleshub.com", contactPhone: "+91 1800-123-4567",
  defaultCommissionRate: 5, minOrderAmount: 500, maxDiscount: 30, currency: "INR", taxRate: 18,
  shippingCharge: 99, freeShippingMin: 2000, maintenanceMode: false, allowRegistration: true,
  emailNotifications: true, smsNotifications: false,
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsData>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function fetch() {
      try {
        const res = await api.get<{ data: SettingsData }>("/admin/settings")
        setSettings(res.data as any)
      } catch {
        setSettings(FALLBACK)
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      await api.put("/admin/settings", settings)
      toast("Settings saved successfully", "success")
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to save settings", "error")
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex items-center justify-center py-20"><div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Configure platform settings and preferences</p>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader><CardTitle className="flex items-center gap-2"><Settings className="size-4 text-primary" /> Platform Settings</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className={LABEL}>Platform Name</label><Input value={settings.platformName || ""} onChange={(e) => setSettings({ ...settings, platformName: e.target.value })} /></div>
            <div><label className={LABEL}>Currency</label><Input value={settings.currency || "INR"} onChange={(e) => setSettings({ ...settings, currency: e.target.value })} /></div>
            <div><label className={LABEL}>Contact Email</label><Input type="email" value={settings.contactEmail || ""} onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })} /></div>
            <div><label className={LABEL}>Contact Phone</label><Input value={settings.contactPhone || ""} onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })} /></div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader><CardTitle className="flex items-center gap-2"><CreditCard className="size-4 text-primary" /> Financial Settings</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div><label className={LABEL}>Default Commission Rate (%)</label><Input type="number" value={String(settings.defaultCommissionRate || 0)} onChange={(e) => setSettings({ ...settings, defaultCommissionRate: Number(e.target.value) })} /></div>
            <div><label className={LABEL}>Min Order Amount</label><Input type="number" value={String(settings.minOrderAmount || 0)} onChange={(e) => setSettings({ ...settings, minOrderAmount: Number(e.target.value) })} /></div>
            <div><label className={LABEL}>Max Discount (%)</label><Input type="number" value={String(settings.maxDiscount || 0)} onChange={(e) => setSettings({ ...settings, maxDiscount: Number(e.target.value) })} /></div>
            <div><label className={LABEL}>Tax Rate (%)</label><Input type="number" value={String(settings.taxRate || 0)} onChange={(e) => setSettings({ ...settings, taxRate: Number(e.target.value) })} /></div>
            <div><label className={LABEL}>Shipping Charge</label><Input type="number" value={String(settings.shippingCharge || 0)} onChange={(e) => setSettings({ ...settings, shippingCharge: Number(e.target.value) })} /></div>
            <div><label className={LABEL}>Free Shipping Min</label><Input type="number" value={String(settings.freeShippingMin || 0)} onChange={(e) => setSettings({ ...settings, freeShippingMin: Number(e.target.value) })} /></div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader><CardTitle className="flex items-center gap-2"><Bell className="size-4 text-primary" /> Notification & Access Settings</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-4">
            {([
              ["maintenanceMode", "Maintenance Mode", "Temporarily disable public access"],
              ["allowRegistration", "Allow Registration", "Allow new user sign-ups"],
              ["emailNotifications", "Email Notifications", "Send email notifications for events"],
              ["smsNotifications", "SMS Notifications", "Send SMS notifications for events"],
            ] as const).map(([key, label, desc]) => (
              <div key={key} className="flex items-center justify-between rounded-lg border border-gray-100 p-4">
                <div><p className="text-sm font-medium">{label}</p><p className="text-xs text-muted-foreground">{desc}</p></div>
                <button onClick={() => setSettings({ ...settings, [key]: !settings[key] })} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings[key] ? "bg-primary" : "bg-gray-200"}`}>
                  <span className={`inline-block size-4 rounded-full bg-white transition-transform ${settings[key] ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <><div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> Saving...</> : <><Check className="size-4" /> Save Settings</>}
        </Button>
      </div>
    </div>
  )
}
