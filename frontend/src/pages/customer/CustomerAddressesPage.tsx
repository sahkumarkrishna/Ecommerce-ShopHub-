import { useEffect, useState } from "react"
import Modal from "@/components/dashboard/Modal"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { MapPin, Plus, Pencil, Trash2, Check } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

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
        setAddresses(res.data as any)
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
      setAddresses(res.data as any)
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My Addresses</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{addresses.length} saved addresses</p>
        </div>
        <Button size="sm" onClick={openCreate} className="w-full sm:w-auto">
          <Plus className="size-4" /> Add Address
        </Button>
      </div>

      {addresses.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <MapPin className="mb-3 size-10 text-gray-300" />
            <p className="text-sm text-muted-foreground">No saved addresses</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={openCreate}>Add Your First Address</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
          {addresses.map((addr) => (
            <Card key={addr.id} className="border-0 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{addr.name}</p>
                      {addr.isDefault && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                          <Check className="size-2.5" /> Default
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{addr.phone}</p>
                    <p className="mt-1.5 text-sm text-gray-700">{addr.addressLine1}</p>
                    {addr.addressLine2 && <p className="text-sm text-gray-700">{addr.addressLine2}</p>}
                    <p className="text-sm text-gray-700">{addr.city}, {addr.state} {addr.postalCode}</p>
                    <p className="text-xs text-muted-foreground">{addr.country}</p>
                    <span className="mt-2 inline-block rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium capitalize text-gray-600">
                      {addr.type}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => openEdit(addr)}>
                    <Pencil className="size-3" /> Edit
                  </Button>
                  <Button size="sm" variant="outline" className="px-2.5" onClick={() => handleDelete(addr.id)}>
                    <Trash2 className="size-3.5 text-red-500" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showForm} onClose={() => setShowForm(false)} title={editAddress ? "Edit Address" : "Add Address"}>
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><label className={LABEL}>Name *</label><Input placeholder="Label (e.g. Home, Office)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className={LABEL}>Phone *</label><Input placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          </div>
          <div><label className={LABEL}>Address Line 1 *</label><Input placeholder="Street address" value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} /></div>
          <div><label className={LABEL}>Address Line 2</label><Input placeholder="Apartment, suite, etc." value={form.addressLine2} onChange={(e) => setForm({ ...form, addressLine2: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={LABEL}>City *</label><Input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
            <div><label className={LABEL}>State *</label><Input placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={LABEL}>Postal Code *</label><Input placeholder="PIN code" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} /></div>
            <div><label className={LABEL}>Type</label><select className={INPUT} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="shipping">Shipping</option><option value="billing">Billing</option><option value="both">Both</option></select></div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} className="rounded" />
            Set as default address
          </label>
          <Button className="w-full" onClick={handleSave}>{editAddress ? "Update Address" : "Add Address"}</Button>
        </div>
      </Modal>
    </div>
  )
}
