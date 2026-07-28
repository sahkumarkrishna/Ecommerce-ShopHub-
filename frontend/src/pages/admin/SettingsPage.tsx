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
  siteName?: string
  siteDescription?: string
  contactEmail?: string
  contactPhone?: string
  address?: string
  currency?: string
  taxRate?: number
  shippingCost?: number
  freeShippingThreshold?: number
  minOrderAmount?: number
  maxOrderAmount?: number
  defaultCommissionRate?: number
  minPayoutAmount?: number
  payoutSchedule?: string
  emailNotifications?: boolean
  smsNotifications?: boolean
  maintenanceMode?: boolean
  maintenanceMessage?: string
  logo?: string
  favicon?: string
}

const FALLBACK: SettingsData = {
  siteName: "Sales Connect Portal", contactEmail: "admin@saleshub.com", contactPhone: "+91 1800-123-4567",
  defaultCommissionRate: 5, minOrderAmount: 500, maxOrderAmount: 100000, currency: "INR", taxRate: 18,
  shippingCost: 99, freeShippingThreshold: 2000, maintenanceMode: false,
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
            <div><label className={LABEL}>Platform Name</label><Input value={settings.siteName || ""} onChange={(e) => setSettings({ ...settings, siteName: e.target.value })} /></div>
            <div><label className={LABEL}>Currency</label><Input value={settings.currency || "INR"} onChange={(e) => setSettings({ ...settings, currency: e.target.value })} /></div>
            <div><label className={LABEL}>Contact Email</label><Input type="email" value={settings.contactEmail || ""} onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })} /></div>
            <div><label className={LABEL}>Contact Phone</label><Input value={settings.contactPhone || ""} onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className={LABEL}>Address</label><Input value={settings.address || ""} onChange={(e) => setSettings({ ...settings, address: e.target.value })} /></div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader><CardTitle className="flex items-center gap-2"><CreditCard className="size-4 text-primary" /> Financial Settings</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div><label className={LABEL}>Default Commission Rate (%)</label><Input type="number" value={String(settings.defaultCommissionRate || 0)} onChange={(e) => setSettings({ ...settings, defaultCommissionRate: Number(e.target.value) })} /></div>
            <div><label className={LABEL}>Min Order Amount</label><Input type="number" value={String(settings.minOrderAmount || 0)} onChange={(e) => setSettings({ ...settings, minOrderAmount: Number(e.target.value) })} /></div>
            <div><label className={LABEL}>Max Order Amount</label><Input type="number" value={String(settings.maxOrderAmount || 0)} onChange={(e) => setSettings({ ...settings, maxOrderAmount: Number(e.target.value) })} /></div>
            <div><label className={LABEL}>Tax Rate (%)</label><Input type="number" value={String(settings.taxRate || 0)} onChange={(e) => setSettings({ ...settings, taxRate: Number(e.target.value) })} /></div>
            <div><label className={LABEL}>Shipping Cost</label><Input type="number" value={String(settings.shippingCost || 0)} onChange={(e) => setSettings({ ...settings, shippingCost: Number(e.target.value) })} /></div>
            <div><label className={LABEL}>Free Shipping Threshold</label><Input type="number" value={String(settings.freeShippingThreshold || 0)} onChange={(e) => setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })} /></div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader><CardTitle className="flex items-center gap-2"><Bell className="size-4 text-primary" /> Notification & Access Settings</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-4">
            {([
              ["maintenanceMode", "Maintenance Mode", "Temporarily disable public access"],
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
