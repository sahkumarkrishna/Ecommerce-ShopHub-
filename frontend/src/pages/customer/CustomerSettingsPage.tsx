import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/AuthContext"
import {
  User, Shield, CreditCard, MapPin, Save, Camera, Trash2, Star, Check,
  Lock, Mail, Phone, Calendar, Users, Building2, Plus, X,
} from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
const SELECT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface PaymentMethod {
  id: string
  type: "card" | "upi" | "netbanking" | "wallet"
  last4?: string
  brand?: string
  upiId?: string
  label?: string
  isDefault?: boolean
}

interface Address {
  id: number
  name: string
  addressLine1: string
  addressLine2?: string
  city: string
  state: string
  postalCode: string
  country: string
  type: string
  isDefault: boolean
}

export default function CustomerSettingsPage() {
  const { user } = useAuth()
  const [profile, setProfile] = useState({
    name: "", email: "", phone: "", avatar: "",
    dateOfBirth: "", gender: "" as "male" | "female" | "other" | "",
  })
  const [joinedDate, setJoinedDate] = useState("")
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [addresses, setAddresses] = useState<Address[]>([])
  const [defaultAddrId, setDefaultAddrId] = useState<number | null>(null)
  const [password, setPassword] = useState({ current: "", newPassword: "", confirm: "" })
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<"profile" | "password" | "payments" | "addresses">("profile")
  const [showAddPayment, setShowAddPayment] = useState(false)
  const [newPayment, setNewPayment] = useState({ type: "card" as PaymentMethod["type"], cardNumber: "", upiId: "", label: "" })

  useEffect(() => {
    async function load() {
      try {
        const [profileRes, addrRes] = await Promise.allSettled([
          api.get<{ data: any }>("/customer/profile"),
          api.get<{ data: Address[] }>("/customer/addresses"),
        ])
        if (profileRes.status === "fulfilled") {
          const d = (profileRes.value as any).data || profileRes.value
          setProfile({
            name: d.name || "",
            email: d.email || "",
            phone: d.phone || "",
            avatar: d.avatar || "",
            dateOfBirth: d.dateOfBirth ? d.dateOfBirth.split("T")[0] : "",
            gender: (d.gender as any) || "",
          })
          setJoinedDate(d.created_at || d.createdAt || "")
          const methods = Array.isArray(d.savedPaymentMethods) ? d.savedPaymentMethods : []
          setPaymentMethods(methods)
          if (d.defaultShippingAddress?.id) setDefaultAddrId(d.defaultShippingAddress.id)
          const addrList = Array.isArray(d.addresses) ? d.addresses : []
          setAddresses(addrList)
          if (addrList.length && !d.defaultShippingAddress?.id) {
            const def = addrList.find((a: any) => a.isDefault)
            if (def) setDefaultAddrId(def.id)
          }
        }
        if (addrRes.status === "fulfilled") {
          const raw = (addrRes.value as any).data || addrRes.value
          setAddresses(Array.isArray(raw) ? raw : [])
        }
      } catch {
        if (user) {
          setProfile({ name: user.name, email: user.email, phone: (user as any).phone || "", avatar: "", dateOfBirth: "", gender: "" })
        }
      }
    }
    load()
  }, [user])

  const handleSaveProfile = async () => {
    setSaving(true)
    try {
      const payload: Record<string, unknown> = {
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
      }
      if (profile.dateOfBirth) payload.dateOfBirth = profile.dateOfBirth
      if (profile.gender) payload.gender = profile.gender
      await api.updateCustomerProfile(payload)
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
      await api.changeCustomerPassword({ currentPassword: password.current, newPassword: password.newPassword })
      toast("Password changed successfully", "success")
      setPassword({ current: "", newPassword: "", confirm: "" })
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to change password", "error")
    } finally {
      setSaving(false)
    }
  }

  const handleAddPayment = async () => {
    if (newPayment.type === "card" && (!newPayment.cardNumber || newPayment.cardNumber.length < 4)) {
      toast("Enter a valid card number", "error")
      return
    }
    if (newPayment.type === "upi" && !newPayment.upiId) {
      toast("Enter a valid UPI ID", "error")
      return
    }
    setSaving(true)
    try {
      const payload: Record<string, unknown> = { type: newPayment.type, label: newPayment.label }
      if (newPayment.type === "card") {
        payload.last4 = newPayment.cardNumber.slice(-4)
        payload.brand = "Visa"
      } else if (newPayment.type === "upi") {
        payload.upiId = newPayment.upiId
      }
      const res = await api.addSavedPaymentMethod(payload)
      const data = (res as any).data?.data || (res as any).data
      if (Array.isArray(data)) setPaymentMethods(data)
      setShowAddPayment(false)
      setNewPayment({ type: "card", cardNumber: "", upiId: "", label: "" })
      toast("Payment method added", "success")
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to add payment method", "error")
    } finally {
      setSaving(false)
    }
  }

  const handleDeletePayment = async (id: string) => {
    try {
      const res = await api.deleteSavedPaymentMethod(id)
      const data = (res as any).data?.data || (res as any).data
      if (Array.isArray(data)) setPaymentMethods(data)
      toast("Payment method removed", "success")
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to remove", "error")
    }
  }

  const handleSetDefaultPayment = async (id: string) => {
    try {
      const res = await api.setDefaultPaymentMethod(id)
      const data = (res as any).data?.data || (res as any).data
      if (Array.isArray(data)) setPaymentMethods(data)
      toast("Default payment method updated", "success")
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to update", "error")
    }
  }

  const handleSetDefaultAddress = async (id: number) => {
    try {
      await api.setDefaultShippingAddress(id)
      setDefaultAddrId(id)
      const updated = addresses.map(a => ({ ...a, isDefault: a.id === id }))
      setAddresses(updated)
      toast("Default shipping address updated", "success")
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to update", "error")
    }
  }

  const tabs = [
    { key: "profile" as const, label: "Profile", icon: User },
    { key: "payments" as const, label: "Payments", icon: CreditCard },
    { key: "addresses" as const, label: "Addresses", icon: MapPin },
    { key: "password" as const, label: "Password", icon: Lock },
  ]

  const paymentTypeLabel: Record<string, string> = { card: "Credit/Debit Card", upi: "UPI", netbanking: "Net Banking", wallet: "Wallet" }
  const genderOptions = [
    { value: "", label: "Select gender" },
    { value: "male", label: "Male" },
    { value: "female", label: "Female" },
    { value: "other", label: "Other" },
  ]

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Settings</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Manage your profile, payment methods, and addresses</p>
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

      {/* PROFILE TAB */}
      {activeTab === "profile" && (
        <div className="space-y-4">
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <User className="size-4 text-primary" />
                Profile Photo
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 flex justify-center sm:justify-start">
              <div className="relative group">
                <div className="flex size-24 items-center justify-center rounded-full bg-gradient-to-br from-primary/10 to-primary/5 text-3xl font-bold text-primary overflow-hidden border-2 border-white shadow-lg">
                  {profile.avatar ? (
                    <img src={profile.avatar} alt={profile.name} className="size-full object-cover" />
                  ) : (
                    profile.name?.charAt(0)?.toUpperCase() || "?"
                  )}
                </div>
                <button className="absolute bottom-0 right-0 flex size-8 items-center justify-center rounded-full bg-primary text-white shadow-lg opacity-80 group-hover:opacity-100 transition-opacity">
                  <Camera className="size-4" />
                </button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <User className="size-4 text-primary" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL}>Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                    <Input className={INPUT + " pl-9"} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className={LABEL}>Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                    <Input className={INPUT + " pl-9"} type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL}>Mobile Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                    <Input className={INPUT + " pl-9"} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className={LABEL}>Date of Birth</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                    <Input className={INPUT + " pl-9"} type="date" value={profile.dateOfBirth} onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL}>Gender</label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                    <select className={SELECT + " pl-9"} value={profile.gender} onChange={(e) => setProfile({ ...profile, gender: e.target.value as any })}>
                      {genderOptions.map(g => (
                        <option key={g.value} value={g.value}>{g.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className={LABEL}>Joined Date</label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                    <Input className={INPUT + " pl-9"} value={joinedDate ? new Date(joinedDate).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" }) : "N/A"} disabled />
                  </div>
                </div>
              </div>
              <Button onClick={handleSaveProfile} disabled={saving} className="w-full sm:w-auto">
                <Save className="size-4" /> {saving ? "Saving..." : "Save Changes"}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* PASSWORD TAB */}
      {activeTab === "password" && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Shield className="size-4 text-primary" />
              Change Password
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-4">
            <div>
              <label className={LABEL}>Current Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                <Input className={INPUT + " pl-9"} type="password" placeholder="Enter current password" value={password.current} onChange={(e) => setPassword({ ...password, current: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL}>New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                  <Input className={INPUT + " pl-9"} type="password" placeholder="Min 6 characters" value={password.newPassword} onChange={(e) => setPassword({ ...password, newPassword: e.target.value })} />
                </div>
              </div>
              <div>
                <label className={LABEL}>Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                  <Input className={INPUT + " pl-9"} type="password" placeholder="Confirm new password" value={password.confirm} onChange={(e) => setPassword({ ...password, confirm: e.target.value })} />
                </div>
              </div>
            </div>
            <Button onClick={handleChangePassword} disabled={saving || !password.current} variant="outline" className="w-full sm:w-auto">
              <Shield className="size-4" /> Change Password
            </Button>
          </CardContent>
        </Card>
      )}

      {/* PAYMENT METHODS TAB */}
      {activeTab === "payments" && (
        <div className="space-y-4">
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3 sm:pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <CreditCard className="size-4 text-primary" />
                  Saved Payment Methods
                </CardTitle>
                <Button size="sm" onClick={() => setShowAddPayment(!showAddPayment)} className="h-8">
                  <Plus className="size-3.5" /> Add New
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              {showAddPayment && (
                <div className="rounded-xl border border-dashed border-primary/30 bg-primary/5 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">Add Payment Method</p>
                    <button onClick={() => setShowAddPayment(false)} className="text-gray-400 hover:text-gray-600">
                      <X className="size-4" />
                    </button>
                  </div>
                  <div>
                    <label className={LABEL}>Type</label>
                    <select className={SELECT} value={newPayment.type} onChange={(e) => setNewPayment({ ...newPayment, type: e.target.value as PaymentMethod["type"] })}>
                      <option value="card">Credit/Debit Card</option>
                      <option value="upi">UPI</option>
                    </select>
                  </div>
                  {newPayment.type === "card" && (
                    <div>
                      <label className={LABEL}>Card Number (last 4 digits)</label>
                      <Input className={INPUT} placeholder="1234" maxLength={16} value={newPayment.cardNumber} onChange={(e) => setNewPayment({ ...newPayment, cardNumber: e.target.value })} />
                    </div>
                  )}
                  {newPayment.type === "upi" && (
                    <div>
                      <label className={LABEL}>UPI ID</label>
                      <Input className={INPUT} placeholder="name@upi" value={newPayment.upiId} onChange={(e) => setNewPayment({ ...newPayment, upiId: e.target.value })} />
                    </div>
                  )}
                  <div>
                    <label className={LABEL}>Label (optional)</label>
                    <Input className={INPUT} placeholder="e.g. My SBI Card" value={newPayment.label} onChange={(e) => setNewPayment({ ...newPayment, label: e.target.value })} />
                  </div>
                  <Button onClick={handleAddPayment} disabled={saving} className="w-full sm:w-auto" size="sm">
                    <Save className="size-3.5" /> {saving ? "Saving..." : "Save Method"}
                  </Button>
                </div>
              )}

              {paymentMethods.length === 0 && !showAddPayment && (
                <div className="py-8 text-center text-sm text-gray-500">
                  <CreditCard className="mx-auto mb-2 size-8 text-gray-300" />
                  No payment methods saved yet.
                </div>
              )}

              {paymentMethods.map((pm) => (
                <div key={pm.id} className={`flex items-center justify-between rounded-xl border p-3 transition-colors ${pm.isDefault ? "border-primary/30 bg-primary/5" : "border-gray-100 hover:bg-gray-50/50"}`}>
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-gray-100 text-xs font-bold text-gray-600 uppercase">
                      {pm.type === "card" ? "💳" : pm.type === "upi" ? "📱" : pm.type.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium">
                        {pm.type === "card" ? `${pm.brand || "Card"} ending ${pm.last4 || "****"}` : pm.type === "upi" ? pm.upiId : paymentTypeLabel[pm.type] || pm.type}
                      </p>
                      {pm.label && <p className="text-xs text-muted-foreground">{pm.label}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {pm.isDefault && (
                      <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        <Star className="size-3" /> Default
                      </span>
                    )}
                    {!pm.isDefault && (
                      <button onClick={() => handleSetDefaultPayment(pm.id)} className="rounded-full px-2 py-0.5 text-xs text-gray-500 hover:bg-gray-100 hover:text-gray-700">
                        Set default
                      </button>
                    )}
                    <button onClick={() => handleDeletePayment(pm.id)} className="rounded-full p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ADDRESSES TAB */}
      {activeTab === "addresses" && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <MapPin className="size-4 text-primary" />
              Default Shipping Address
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-3">
            {addresses.length === 0 && (
              <div className="py-8 text-center text-sm text-gray-500">
                <MapPin className="mx-auto mb-2 size-8 text-gray-300" />
                No addresses saved. Add an address in the Addresses section.
              </div>
            )}
            {addresses.map((addr) => (
              <div
                key={addr.id}
                onClick={() => handleSetDefaultAddress(addr.id)}
                className={`flex items-start justify-between rounded-xl border p-3 cursor-pointer transition-colors ${addr.id === defaultAddrId ? "border-primary/30 bg-primary/5" : "border-gray-100 hover:bg-gray-50/50"}`}
              >
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${addr.id === defaultAddrId ? "border-primary bg-primary" : "border-gray-300"}`}>
                    {addr.id === defaultAddrId && <Check className="size-3 text-white" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{addr.name || "Address"}</p>
                      <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500 uppercase">{addr.type}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-gray-600">{addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ""}</p>
                    <p className="text-xs text-gray-600">{[addr.city, addr.state, addr.postalCode].filter(Boolean).join(", ")}</p>
                    {addr.country && <p className="text-xs text-muted-foreground">{addr.country}</p>}
                  </div>
                </div>
                {addr.id === defaultAddrId && (
                  <span className="shrink-0 flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    <MapPin className="size-3" /> Default
                  </span>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
