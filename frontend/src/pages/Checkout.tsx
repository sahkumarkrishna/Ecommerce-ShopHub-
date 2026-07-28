import { useState, useEffect, useCallback } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import {
  FiChevronRight, FiPlus, FiEdit2, FiTrash2, FiCheck,
  FiMapPin, FiPackage, FiTag, FiArrowRight, FiHome, FiBriefcase, FiAlertCircle, FiX,
} from "react-icons/fi"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { useCart } from "@/hooks/use-cart"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "@/hooks/use-toast"
import { api } from "@/lib/api"

interface Address {
  id: string
  name: string
  phone: string
  pincode: string
  address: string
  city: string
  state: string
  type: "home" | "work"
  isDefault: boolean
}

const emptyAddr = { name: "", phone: "", pincode: "", city: "", state: "", addressLine: "", type: "home" as "home" | "work" }

export default function Checkout() {
  const { items, cartTotal } = useCart()
  const navigate = useNavigate()
  const { id: productId } = useParams<{ id: string }>()
  const { user } = useAuth()
  const [selectedAddress, setSelectedAddress] = useState<string>("")
  const [showNewAddress, setShowNewAddress] = useState(false)
  const [editingAddress, setEditingAddress] = useState<string | null>(null)
  const [couponCode, setCouponCode] = useState("")
  const [couponApplied, setCouponApplied] = useState(false)
  const [couponDiscount, setCouponDiscount] = useState(0)
  const [couponLoading, setCouponLoading] = useState(false)
  const [addresses, setAddresses] = useState<Address[]>([])
  const [addressesLoading, setAddressesLoading] = useState(true)
  const [newAddr, setNewAddr] = useState(emptyAddr)
  const [addrErrors, setAddrErrors] = useState<Record<string, string>>({})
  const [addressSaving, setAddressSaving] = useState(false)

  useEffect(() => {
    if (!user) return
    let cancelled = false
    async function loadAddresses() {
      try {
        const res = await api.getMyAddresses() as any
        if (!cancelled && res?.data) {
          const addrs = res.data.map((a: any) => ({
            id: String(a.id),
            name: a.name || user?.name || "",
            phone: a.phone || user?.phone || "",
            pincode: a.postalCode || "",
            address: a.addressLine1 || "",
            city: a.city || "",
            state: a.state || "",
            type: (a.type || "home") as "home" | "work",
            isDefault: a.isDefault || false,
          }))
          setAddresses(addrs)
          if (addrs.length > 0) {
            const def = addrs.find((a: Address) => a.isDefault) || addrs[0]
            setSelectedAddress(def.id)
          }
        }
      } catch { setAddresses([]) }
      finally { setAddressesLoading(false) }
    }
    loadAddresses()
    return () => { cancelled = true }
  }, [user])

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0)
  const delivery = cartTotal > 499 ? 0 : 49
  const packagingFee = 69
  const discount = couponApplied ? couponDiscount : 0
  const totalAmount = cartTotal + delivery + packagingFee - discount

  const refreshAddresses = useCallback(async () => {
    try {
      const res = await api.getMyAddresses() as any
      if (res?.data) {
        const addrs = res.data.map((a: any) => ({
          id: String(a.id),
          name: a.name || user?.name || "",
          phone: a.phone || user?.phone || "",
          pincode: a.postalCode || "",
          address: a.addressLine1 || "",
          city: a.city || "",
          state: a.state || "",
          type: (a.type || "home") as "home" | "work",
          isDefault: a.isDefault || false,
        }))
        setAddresses(addrs)
        if (addrs.length > 0 && !selectedAddress) {
          const def = addrs.find((a: Address) => a.isDefault) || addrs[0]
          setSelectedAddress(def.id)
        }
      }
    } catch {}
  }, [user, selectedAddress])

  function validateAddress(): boolean {
    const errors: Record<string, string> = {}
    if (!newAddr.name.trim()) errors.name = "Name is required"
    if (!newAddr.phone.trim()) errors.phone = "Phone is required"
    else if (!/^\+?[1-9]\d{9,14}$/.test(newAddr.phone.trim())) errors.phone = "Enter a valid phone number"
    if (!newAddr.pincode.trim()) errors.pincode = "Pincode is required"
    else if (!/^\d{6}$/.test(newAddr.pincode.trim())) errors.pincode = "Enter a valid 6-digit pincode"
    if (!newAddr.city.trim()) errors.city = "City is required"
    if (!newAddr.state.trim()) errors.state = "State is required"
    if (!newAddr.addressLine.trim()) errors.addressLine = "Address is required"
    setAddrErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleAddAddress() {
    if (!validateAddress()) return
    setAddressSaving(true)
    try {
      const payload: Record<string, unknown> = {
        name: newAddr.name.trim(), phone: newAddr.phone.trim(), pincode: newAddr.pincode.trim(),
        addressLine: newAddr.addressLine.trim(), city: newAddr.city.trim(), state: newAddr.state.trim(),
        type: newAddr.type, country: "India",
      }
      if (editingAddress) {
        await api.updateMyAddress(parseInt(editingAddress), payload)
        toast("Address updated successfully")
      } else {
        payload.isDefault = addresses.length === 0
        await api.addMyAddress(payload)
        toast("Address saved successfully")
      }
      await refreshAddresses()
      setShowNewAddress(false); setEditingAddress(null); setNewAddr(emptyAddr); setAddrErrors({})
    } catch (err: any) { toast(err?.message || "Failed to save address", "error") }
    finally { setAddressSaving(false) }
  }

  function handleEditAddress(addr: Address) {
    setEditingAddress(addr.id)
    setNewAddr({ name: addr.name, phone: addr.phone, pincode: addr.pincode, addressLine: addr.address, city: addr.city, state: addr.state, type: addr.type })
    setAddrErrors({}); setShowNewAddress(true)
  }

  async function handleDeleteAddress(id: string) {
    try {
      await api.deleteMyAddress(parseInt(id))
      await refreshAddresses()
      if (selectedAddress === id) setSelectedAddress("")
      toast("Address deleted")
    } catch (err: any) { toast(err?.message || "Failed to delete address", "error") }
  }

  function handleApplyCoupon() {
    if (!couponCode.trim()) return
    setCouponLoading(true)
    setTimeout(() => {
      const code = couponCode.trim().toUpperCase()
      if (code === "FIRST100") { setCouponDiscount(100); setCouponApplied(true); toast("Coupon applied! ₹100 off") }
      else if (code === "FLAT10") { const d = Math.round(cartTotal * 0.10); setCouponDiscount(d); setCouponApplied(true); toast(`Coupon applied! ₹${d} off`) }
      else if (code === "FREESHIP") { setCouponDiscount(delivery); setCouponApplied(true); toast("Coupon applied! Free shipping") }
      else { toast("Invalid coupon code", "error"); setCouponApplied(false); setCouponDiscount(0) }
      setCouponLoading(false)
    }, 400)
  }

  function handleContinueToPayment() {
    if (!selectedAddress) { toast("Please select a delivery address", "error"); return }
    if (!user) { toast("Please login to continue", "error"); navigate("/login"); return }
    const addr = addresses.find(a => a.id === selectedAddress)
    sessionStorage.setItem("checkout_address", JSON.stringify(addr))
    sessionStorage.setItem("checkout_coupon", JSON.stringify({ code: couponCode, applied: couponApplied, discount: couponDiscount }))
    if (productId) {
      navigate(`/product/${productId}/checkout/payment`)
    } else {
      navigate("/checkout/payment")
    }
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
          <Link to="/" className="hover:text-[#2874F0]">Home</Link>
          <FiChevronRight className="size-3" />
          <span className="font-medium text-gray-800">Checkout</span>
        </div>
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-24">
          <div className="mb-6 flex size-20 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-50 to-indigo-50 shadow-sm">
            <FiPackage className="size-10 text-[#2874F0]" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Your cart is empty</h2>
          <p className="mt-2 text-sm text-gray-500">Add some products to get started</p>
          <Link to="/"><Button className="mt-8 rounded-xl bg-[#2874F0] px-8 text-white shadow-lg shadow-blue-500/20 hover:bg-[#1a5dc8] font-semibold">Shop Now</Button></Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
      <div className="border-b border-gray-100 bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-400">
          <Link to="/" className="transition-colors hover:text-[#2874F0]">Home</Link>
          <FiChevronRight className="size-3" />
          <Link to="/customer/dashboard/cart" className="transition-colors hover:text-[#2874F0]">Cart</Link>
          <FiChevronRight className="size-3" />
          <span className="font-semibold text-gray-800">Checkout</span>
          <span className="ml-auto rounded-full bg-[#2874F0]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#2874F0]">{totalItems} items</span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-6 flex items-center justify-center gap-0">
          {["Address", "Payment", "Confirm"].map((step, i) => (
            <div key={step} className="flex items-center">
              <div className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all ${i === 0 ? "bg-[#2874F0] text-white shadow-lg shadow-blue-500/20" : "bg-gray-100 text-gray-400"}`}>
                <span className="flex size-5 items-center justify-center rounded-full bg-white/20 text-[10px] font-bold">{i + 1}</span>
                <span className="hidden sm:inline">{step}</span>
              </div>
              {i < 2 && <div className={`mx-1 h-0.5 w-8 sm:w-16 ${i === 0 ? "bg-[#2874F0]" : "bg-gray-200"}`} />}
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
          <div className="space-y-5">
            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all hover:shadow-md">
              <div className="flex items-center gap-3 border-b border-gray-50 px-6 py-4">
                <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#2874F0] to-blue-600 text-white shadow-lg shadow-blue-500/25">
                  <FiMapPin className="size-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">Delivery Address</h2>
                  <p className="text-[11px] text-gray-400">Where should we deliver?</p>
                </div>
                {selectedAddress && (
                  <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-bold text-green-600">
                    <FiCheck className="size-3" /> Selected
                  </span>
                )}
              </div>

              <div className="p-5">
                {addressesLoading ? (
                  <div className="space-y-3">
                    {[1, 2].map((i) => (
                      <div key={i} className="animate-pulse rounded-xl border border-gray-100 p-4">
                        <div className="h-4 w-32 rounded-full bg-gray-100" />
                        <div className="mt-3 h-3 w-48 rounded-full bg-gray-50" />
                        <div className="mt-2 h-3 w-40 rounded-full bg-gray-50" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className={`group relative rounded-xl border-2 p-4 transition-all ${
                          selectedAddress === addr.id
                            ? "border-[#2874F0] bg-[#2874F0]/[0.03] shadow-sm shadow-blue-500/10"
                            : "border-gray-100 hover:border-gray-200 hover:bg-gray-50/50"
                        }`}
                      >
                        <label className="flex cursor-pointer gap-3">
                          <input
                            type="radio"
                            name="address"
                            checked={selectedAddress === addr.id}
                            onChange={() => setSelectedAddress(addr.id)}
                            className="mt-0.5 size-4 accent-[#2874F0]"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-gray-900">{addr.name}</span>
                              <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${addr.type === "home" ? "bg-amber-50 text-amber-600" : "bg-purple-50 text-purple-600"}`}>
                                {addr.type === "home" ? <FiHome className="size-2.5" /> : <FiBriefcase className="size-2.5" />}
                                {addr.type.toUpperCase()}
                              </span>
                              {addr.isDefault && <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600">DEFAULT</span>}
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-gray-500">{addr.address}, {addr.city}, {addr.state} - {addr.pincode}</p>
                            <p className="mt-1 text-[11px] text-gray-400">Phone: {addr.phone}</p>
                          </div>
                        </label>
                        <div className="ml-7 mt-2.5 flex gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                          <button onClick={(e) => { e.stopPropagation(); handleEditAddress(addr) }} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-gray-500 shadow-sm transition-all hover:border-[#2874F0] hover:text-[#2874F0]">
                            <FiEdit2 className="size-2.5" /> Edit
                          </button>
                          <button onClick={(e) => { e.stopPropagation(); handleDeleteAddress(addr.id) }} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-gray-500 shadow-sm transition-all hover:border-red-300 hover:text-red-500">
                            <FiTrash2 className="size-2.5" /> Delete
                          </button>
                        </div>
                      </div>
                    ))}

                    {addresses.length === 0 && !addressesLoading && (
                      <div className="rounded-xl border-2 border-dashed border-gray-200 py-8 text-center">
                        <FiMapPin className="mx-auto mb-2 size-8 text-gray-300" />
                        <p className="text-sm font-medium text-gray-400">No addresses saved yet</p>
                        <p className="mt-1 text-xs text-gray-300">Add your first delivery address below</p>
                      </div>
                    )}

                    <button
                      onClick={() => { setShowNewAddress(!showNewAddress); setEditingAddress(null); setNewAddr(emptyAddr); setAddrErrors({}) }}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#2874F0]/30 bg-[#2874F0]/[0.02] py-3 text-sm font-semibold text-[#2874F0] transition-all hover:border-[#2874F0]/60 hover:bg-[#2874F0]/[0.05]"
                    >
                      {showNewAddress ? <FiX className="size-4" /> : <FiPlus className="size-4" />}
                      {showNewAddress ? "Cancel" : "Add New Address"}
                    </button>

                    {showNewAddress && (
                      <div className="overflow-hidden rounded-xl border border-gray-100 bg-gradient-to-br from-gray-50/80 to-white p-5 shadow-inner">
                        <div className="mb-4 flex items-center gap-2">
                          <div className="size-6 rounded-md bg-[#2874F0]/10" />
                          <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">{editingAddress ? "Edit Address" : "New Address"}</h4>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[10px] font-bold text-gray-500 uppercase tracking-wider">Full Name *</label>
                            <input type="text" placeholder="John Doe" value={newAddr.name} onChange={(e) => setNewAddr({ ...newAddr, name: e.target.value })} className={`h-10 w-full rounded-xl border bg-white px-3.5 text-sm transition-all focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-[#2874F0]/10 ${addrErrors.name ? "border-red-300 bg-red-50/50" : "border-gray-200"}`} />
                            {addrErrors.name && <p className="mt-1 flex items-center gap-1 text-[11px] text-red-500"><FiAlertCircle className="size-3 shrink-0" /> {addrErrors.name}</p>}
                          </div>
                          <div>
                            <label className="mb-1 block text-[10px] font-bold text-gray-500 uppercase tracking-wider">Phone *</label>
                            <input type="tel" placeholder="+91 98765 43210" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} className={`h-10 w-full rounded-xl border bg-white px-3.5 text-sm transition-all focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-[#2874F0]/10 ${addrErrors.phone ? "border-red-300 bg-red-50/50" : "border-gray-200"}`} />
                            {addrErrors.phone && <p className="mt-1 flex items-center gap-1 text-[11px] text-red-500"><FiAlertCircle className="size-3 shrink-0" /> {addrErrors.phone}</p>}
                          </div>
                          <div>
                            <label className="mb-1 block text-[10px] font-bold text-gray-500 uppercase tracking-wider">Pincode *</label>
                            <input type="text" placeholder="110001" value={newAddr.pincode} onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })} className={`h-10 w-full rounded-xl border bg-white px-3.5 text-sm transition-all focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-[#2874F0]/10 ${addrErrors.pincode ? "border-red-300 bg-red-50/50" : "border-gray-200"}`} />
                            {addrErrors.pincode && <p className="mt-1 flex items-center gap-1 text-[11px] text-red-500"><FiAlertCircle className="size-3 shrink-0" /> {addrErrors.pincode}</p>}
                          </div>
                          <div>
                            <label className="mb-1 block text-[10px] font-bold text-gray-500 uppercase tracking-wider">City *</label>
                            <input type="text" placeholder="New Delhi" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} className={`h-10 w-full rounded-xl border bg-white px-3.5 text-sm transition-all focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-[#2874F0]/10 ${addrErrors.city ? "border-red-300 bg-red-50/50" : "border-gray-200"}`} />
                            {addrErrors.city && <p className="mt-1 flex items-center gap-1 text-[11px] text-red-500"><FiAlertCircle className="size-3 shrink-0" /> {addrErrors.city}</p>}
                          </div>
                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-[10px] font-bold text-gray-500 uppercase tracking-wider">State *</label>
                            <input type="text" placeholder="Delhi" value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} className={`h-10 w-full rounded-xl border bg-white px-3.5 text-sm transition-all focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-[#2874F0]/10 ${addrErrors.state ? "border-red-300 bg-red-50/50" : "border-gray-200"}`} />
                            {addrErrors.state && <p className="mt-1 flex items-center gap-1 text-[11px] text-red-500"><FiAlertCircle className="size-3 shrink-0" /> {addrErrors.state}</p>}
                          </div>
                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-[10px] font-bold text-gray-500 uppercase tracking-wider">Full Address *</label>
                            <textarea placeholder="House no., Building, Street, Landmark..." value={newAddr.addressLine} onChange={(e) => setNewAddr({ ...newAddr, addressLine: e.target.value })} rows={2} className={`w-full resize-none rounded-xl border bg-white px-3.5 py-2.5 text-sm transition-all focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-[#2874F0]/10 ${addrErrors.addressLine ? "border-red-300 bg-red-50/50" : "border-gray-200"}`} />
                            {addrErrors.addressLine && <p className="mt-1 flex items-center gap-1 text-[11px] text-red-500"><FiAlertCircle className="size-3 shrink-0" /> {addrErrors.addressLine}</p>}
                          </div>
                          <div className="flex gap-2 sm:col-span-2">
                            <button onClick={() => setNewAddr({ ...newAddr, type: "home" })} className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-4 py-2 text-xs font-bold transition-all ${newAddr.type === "home" ? "border-[#2874F0] bg-[#2874F0]/5 text-[#2874F0] shadow-sm" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                              <FiHome className="size-3.5" /> Home
                            </button>
                            <button onClick={() => setNewAddr({ ...newAddr, type: "work" })} className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-4 py-2 text-xs font-bold transition-all ${newAddr.type === "work" ? "border-[#2874F0] bg-[#2874F0]/5 text-[#2874F0] shadow-sm" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                              <FiBriefcase className="size-3.5" /> Work
                            </button>
                          </div>
                        </div>
                        <div className="mt-4 flex gap-2">
                          <Button className="rounded-xl bg-[#2874F0] px-6 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 hover:bg-[#1a5dc8]" onClick={handleAddAddress} disabled={addressSaving}>
                            {addressSaving ? <span className="flex items-center gap-2"><span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> Saving...</span> : editingAddress ? "Update Address" : "Save Address"}
                          </Button>
                          <Button variant="ghost" className="rounded-xl text-sm text-gray-500" onClick={() => { setShowNewAddress(false); setEditingAddress(null); setNewAddr(emptyAddr); setAddrErrors({}) }}>Cancel</Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm lg:sticky lg:top-20">
              <div className="flex items-center gap-3 border-b border-gray-50 px-5 py-4">
                <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#2874F0] to-blue-600 text-white shadow-lg shadow-blue-500/25">
                  <FiPackage className="size-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Order Summary</h3>
                  <p className="text-[11px] text-gray-400">{totalItems} item{totalItems > 1 ? "s" : ""} in cart</p>
                </div>
              </div>

              <div className="p-5">
                <div className="max-h-52 space-y-3 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-3">
                      <div className="relative shrink-0">
                        <img src={item.image || "https://placehold.co/56x56/f5f5f5/999999?text=P"} alt="" className="size-14 rounded-xl bg-gray-50 object-contain p-1 ring-1 ring-gray-100" />
                        <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-[#2874F0] text-[9px] font-bold text-white shadow-sm">{item.quantity}</span>
                      </div>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="truncate text-xs font-semibold text-gray-800">{item.name}</p>
                        <p className="mt-0.5 text-[11px] text-gray-400">Qty: {item.quantity}</p>
                      </div>
                      <span className="shrink-0 pt-1 text-xs font-bold text-gray-900">₹{(item.price * item.quantity).toLocaleString()}</span>
                    </div>
                  ))}
                </div>

                <Separator className="my-4" />

                <div className="mb-4">
                  {couponApplied ? (
                    <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <FiTag className="size-3.5 text-green-500" />
                        <div>
                          <span className="text-xs font-bold text-green-700">{couponCode.toUpperCase()}</span>
                          <span className="ml-1.5 text-[11px] text-green-600">- ₹{couponDiscount}</span>
                        </div>
                      </div>
                      <button onClick={() => { setCouponCode(""); setCouponApplied(false); setCouponDiscount(0); toast("Coupon removed", "info") }} className="rounded-lg p-1 text-green-400 transition-colors hover:bg-green-100 hover:text-green-600">
                        <FiX className="size-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <FiTag className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-gray-300" />
                        <input type="text" placeholder="Coupon code" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} className="h-10 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-xs font-medium transition-all focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-[#2874F0]/10" />
                      </div>
                      <Button variant="outline" className="shrink-0 rounded-xl border-[#2874F0] px-4 text-xs font-bold text-[#2874F0] hover:bg-[#2874F0]/5" onClick={handleApplyCoupon} disabled={couponLoading || !couponCode.trim()}>
                        {couponLoading ? <span className="size-4 animate-spin rounded-full border-2 border-[#2874F0] border-t-transparent" /> : "Apply"}
                      </Button>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5 rounded-xl bg-gray-50/80 p-3.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Item Total ({totalItems})</span>
                    <span className="font-semibold text-gray-800">₹{cartTotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Delivery</span>
                    <span className={`font-semibold ${delivery === 0 ? "text-green-600" : "text-gray-800"}`}>
                      {delivery === 0 ? <span className="inline-flex items-center gap-1"><FiCheck className="size-3" /> FREE</span> : `₹${delivery}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Packaging Fee</span>
                    <span className="font-semibold text-gray-800">₹{packagingFee}</span>
                  </div>
                  {couponApplied && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Coupon Discount</span>
                      <span className="font-semibold text-green-600">-₹{couponDiscount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="h-px bg-gray-200" />
                  <div className="flex justify-between">
                    <span className="text-sm font-bold text-gray-900">Total</span>
                    <span className="text-lg font-extrabold text-gray-900">₹{totalAmount.toLocaleString()}</span>
                  </div>
                </div>

                {discount > 0 && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-gradient-to-r from-green-50 to-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-green-700">
                    <FiCheck className="size-3.5 shrink-0" />
                    You&apos;ll save ₹{discount.toLocaleString()} on this order
                  </div>
                )}

                <button
                  onClick={handleContinueToPayment}
                  disabled={!selectedAddress}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2874F0] to-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition-all hover:from-[#1a5dc8] hover:to-blue-700 hover:shadow-xl disabled:opacity-50 disabled:shadow-none"
                >
                  Continue to Payment
                  <FiArrowRight className="size-4" />
                </button>

                <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-gray-400">
                  <FiCheck className="size-3.5" />
                  <span>Secure checkout · 256-bit SSL</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-100 bg-white/95 backdrop-blur-md p-3 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-medium text-gray-400">Total ({totalItems} item{totalItems > 1 ? "s" : ""})</p>
            <p className="text-xl font-extrabold text-gray-900">₹{totalAmount.toLocaleString()}</p>
          </div>
          <button
            onClick={handleContinueToPayment}
            disabled={!selectedAddress}
            className="flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#2874F0] to-blue-600 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition-all hover:from-[#1a5dc8] hover:to-blue-700 disabled:opacity-50"
          >
            Continue <FiArrowRight className="size-4" />
          </button>
        </div>
      </div>
      <div className="h-24 lg:hidden" />
    </div>
  )
}
