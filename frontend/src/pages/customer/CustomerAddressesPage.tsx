import { useEffect, useState } from "react"
import Modal from "@/components/dashboard/Modal"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { MapPin, Plus, Pencil, Trash2, Home, Building2, Briefcase, Globe, Phone, User, Star } from "lucide-react"

interface Address {
  id: number
  name: string
  phone: string
  addressLine1: string
  addressLine2?: string
  city: string
  state: string
  postalCode: string
  country: string
  type: string
  isDefault: boolean
}

const EMPTY_FORM = { name: "", phone: "", addressLine1: "", addressLine2: "", city: "", state: "", postalCode: "", country: "India", type: "shipping", isDefault: false }

const FALLBACK: Address[] = [
  { id: 1, name: "Home", phone: "+91 9876543210", addressLine1: "123 MG Road", addressLine2: "Near City Mall", city: "Mumbai", state: "Maharashtra", postalCode: "400001", country: "India", type: "shipping", isDefault: true },
  { id: 2, name: "Office", phone: "+91 9876543210", addressLine1: "456 Business Park", city: "Mumbai", state: "Maharashtra", postalCode: "400051", country: "India", type: "billing", isDefault: false },
]

const TYPE_OPTIONS: { value: string; label: string; icon: typeof Home }[] = [
  { value: "shipping", label: "Shipping", icon: Home },
  { value: "billing", label: "Billing", icon: Briefcase },
  { value: "both", label: "Both", icon: Building2 },
]

function typeIcon(type: string) {
  switch (type) {
    case "shipping": return Home
    case "billing": return Briefcase
    default: return Building2
  }
}

function countryFlag(country: string) {
  const code = country?.toLowerCase() === "india" ? "in" : country?.toLowerCase().slice(0, 2) || "un"
  return `https://flagcdn.com/24x18/${code}.png`
}

const FIELD_ICON = "size-3.5 text-gray-400 mr-1 inline-block"

export default function CustomerAddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editAddress, setEditAddress] = useState<Address | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)

  useEffect(() => {
    async function fetchAddresses() {
      try {
        const res = await api.get<{ data: Address[] }>("/customer/addresses")
        const list = (res as any)?.data || res || []
        setAddresses(Array.isArray(list) ? list : [])
      } catch {
        setAddresses(FALLBACK)
      } finally {
        setLoading(false)
      }
    }
    fetchAddresses()
  }, [])

  const openCreate = () => {
    setForm(EMPTY_FORM)
    setEditAddress(null)
    setShowForm(true)
  }

  const openEdit = (addr: Address) => {
    setForm({
      name: addr.name,
      phone: addr.phone,
      addressLine1: addr.addressLine1,
      addressLine2: addr.addressLine2 || "",
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country,
      type: addr.type,
      isDefault: addr.isDefault,
    })
    setEditAddress(addr)
    setShowForm(true)
  }

  const handleSave = async () => {
    try {
      if (editAddress) {
        await api.put(`/customer/addresses/${editAddress.id}`, form)
        toast("Address updated", "success")
      } else {
        await api.post("/customer/addresses", form)
        toast("Address added", "success")
      }
      setShowForm(false)
      const res = await api.get<{ data: Address[] }>("/customer/addresses")
      const list = (res as any)?.data || res || []
      setAddresses(Array.isArray(list) ? list : [])
    } catch {
      toast("Failed to save address", "error")
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this address?")) return
    try {
      await api.delete(`/customer/addresses/${id}`)
      setAddresses((prev) => prev.filter((a) => a.id !== id))
      toast("Address deleted", "success")
    } catch {
      toast("Failed to delete address", "error")
    }
  }

  const totalAddresses = addresses.length
  const defaultShipping = addresses.filter((a) => a.isDefault && a.type === "shipping").length || addresses.filter((a) => a.isDefault).length
  const billingCount = addresses.filter((a) => a.type === "billing").length

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My Addresses</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Manage your saved addresses</p>
        </div>
        <Button size="sm" onClick={openCreate} className="w-full sm:w-auto bg-gradient-to-r from-primary to-primary/80 shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30">
          <Plus className="size-4" /> Add Address
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="border-0 shadow-sm overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-blue-500 to-cyan-400" />
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-blue-50">
                <MapPin className="size-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{totalAddresses}</p>
                <p className="text-xs text-muted-foreground">Total Addresses</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-50">
                <Home className="size-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{defaultShipping}</p>
                <p className="text-xs text-muted-foreground">Default Shipping</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-violet-500 to-purple-400" />
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-violet-50">
                <Briefcase className="size-5 text-violet-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{billingCount}</p>
                <p className="text-xs text-muted-foreground">Billing Addresses</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {addresses.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-4 flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-primary/10 to-primary/5">
              <MapPin className="size-10 text-primary/40" />
            </div>
            <h3 className="text-base font-semibold text-gray-900">No saved addresses</h3>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              Add your first address to make checkout faster and easier.
            </p>
            <Button size="sm" className="mt-4 bg-gradient-to-r from-primary to-primary/80" onClick={openCreate}>
              <Plus className="size-4" /> Add Your First Address
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
          {addresses.map((addr) => {
            const Icon = typeIcon(addr.type)
            return (
              <Card key={addr.id} className="group relative overflow-hidden border-0 shadow-sm transition-shadow hover:shadow-md">
                {addr.isDefault && (
                  <div className="absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-primary to-primary/60" />
                )}
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg ${addr.isDefault ? "bg-primary/10 text-primary" : "bg-gray-100 text-gray-500"}`}>
                        <Icon className="size-4.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-gray-900">{addr.name}</p>
                          {addr.isDefault && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-50 to-teal-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                              <Star className="size-2.5 fill-emerald-500" /> Default
                            </span>
                          )}
                          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium capitalize text-gray-600">
                            {addr.type}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Phone className="size-3" /> {addr.phone}
                        </div>
                        <div className="mt-2 space-y-0.5">
                          <p className="flex items-start gap-1.5 text-sm text-gray-700">
                            <MapPin className="mt-0.5 size-3.5 shrink-0 text-gray-400" />
                            <span>
                              {addr.addressLine1}
                              {addr.addressLine2 && <>, {addr.addressLine2}</>}
                              <>, {addr.city}, {addr.state} {addr.postalCode}</>
                            </span>
                          </p>
                        </div>
                        <div className="mt-2 flex items-center gap-1.5">
                          <img src={countryFlag(addr.country)} alt={addr.country} className="h-3.5 rounded-sm" />
                          <span className="text-xs text-muted-foreground">{addr.country}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2 border-t border-gray-100 pt-3">
                    <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => openEdit(addr)}>
                      <Pencil className="size-3" /> Edit
                    </Button>
                    <Button size="sm" variant="outline" className="px-2.5 hover:border-red-300 hover:bg-red-50 hover:text-red-600" onClick={() => handleDelete(addr.id)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Modal open={showForm} onClose={() => setShowForm(false)} title={editAddress ? "Edit Address" : "Add Address"}>
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 flex items-center text-sm font-medium text-gray-700">
                <User className={FIELD_ICON} /> Name *
              </label>
              <Input placeholder="e.g. Home, Office" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 flex items-center text-sm font-medium text-gray-700">
                <Phone className={FIELD_ICON} /> Phone *
              </label>
              <Input placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="mb-1 flex items-center text-sm font-medium text-gray-700">
              <MapPin className={FIELD_ICON} /> Address Line 1 *
            </label>
            <Input placeholder="Street address" value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} />
          </div>

          <div>
            <label className="mb-1 flex items-center text-sm font-medium text-gray-700">
              <MapPin className={FIELD_ICON} /> Address Line 2
            </label>
            <Input placeholder="Apartment, suite, etc. (optional)" value={form.addressLine2} onChange={(e) => setForm({ ...form, addressLine2: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 flex items-center text-sm font-medium text-gray-700">
                <MapPin className={FIELD_ICON} /> City *
              </label>
              <Input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 flex items-center text-sm font-medium text-gray-700">
                <MapPin className={FIELD_ICON} /> State *
              </label>
              <Input placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 flex items-center text-sm font-medium text-gray-700">
                <MapPin className={FIELD_ICON} /> Postal Code *
              </label>
              <Input placeholder="PIN code" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 flex items-center text-sm font-medium text-gray-700">
                <Globe className={FIELD_ICON} /> Country
              </label>
              <Input placeholder="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="mb-2 flex items-center text-sm font-medium text-gray-700">Address Type</label>
            <div className="flex gap-2">
              {TYPE_OPTIONS.map((opt) => {
                const ActiveIcon = opt.icon
                const selected = form.type === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setForm({ ...form, type: opt.value })}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg border-2 px-3 py-2.5 text-sm font-medium transition-all ${
                      selected
                        ? "border-primary bg-primary/5 text-primary shadow-sm"
                        : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    <ActiveIcon className="size-4" />
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
              className="size-4 rounded border-gray-300 text-primary focus:ring-primary"
            />
            <span className="flex items-center gap-1">
              <Star className="size-3.5 text-amber-400" /> Set as default address
            </span>
          </label>

          <Button className="w-full bg-gradient-to-r from-primary to-primary/80 shadow-md shadow-primary/20" onClick={handleSave}>
            {editAddress ? "Update Address" : "Add Address"}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
