import { useEffect, useState, useCallback } from "react"
import { useSearchParams } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import StatusBadge, { formatDate } from "@/components/dashboard/StatusBadge"
import StatCard from "@/components/dashboard/StatCard"
import Modal from "@/components/dashboard/Modal"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import {
  RotateCcw, RefreshCcw, ArrowLeftRight, DollarSign, Clock,
  Package, CheckCircle2, XCircle, Plus, Eye, ShieldCheck, Info,
  Truck, MapPin, Search, Trash2,
} from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1.5"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"

const RETURN_WINDOW_DAYS = 7

interface ReturnPolicyItem {
  id: number
  product_id: number
  is_return_available: boolean | number
  return_window_days: number
  replacement_available: boolean | number
  exchange_available: boolean | number
  pickup_available: boolean | number
  refundable: boolean | number
  return_conditions?: string[] | string
  created_at: string
  updated_at?: string
}

interface OrderProduct {
  productId: number
  name: string
  sku?: string
  orderId: number
  orderNumber: string
  price: number
  quantity: number
  deliveredAt?: string
}

function parseJsonField<T>(val: unknown, fallback: T): T {
  if (!val) return fallback
  if (Array.isArray(val)) return val as T
  if (typeof val === "string") { try { return JSON.parse(val) as T } catch { return fallback } }
  return fallback
}

function toBool(v: boolean | number | undefined): boolean {
  if (typeof v === "boolean") return v
  return v === 1
}

const TOGGLE_OPTIONS = [
  { key: "replacementAvailable" as const, label: "Replacement", desc: "Get a replacement item for defective products", icon: RefreshCcw, color: "from-blue-500 to-indigo-600" },
  { key: "exchangeAvailable" as const, label: "Exchange", desc: "Exchange with a different product of same value", icon: ArrowLeftRight, color: "from-violet-500 to-purple-600" },
  { key: "refundable" as const, label: "Refund", desc: "Full refund to original payment method", icon: DollarSign, color: "from-emerald-500 to-teal-600" },
  { key: "pickupAvailable" as const, label: "Free Pickup", desc: "We'll pick up the item from your address", icon: Truck, color: "from-amber-500 to-orange-600" },
]

const DEFAULT_CONDITIONS = [
  "Product must be in original packaging",
  "No physical damage or water damage",
  "All accessories and tags must be included",
  "Return request within 7 days of delivery",
]

export default function CustomerReturnPoliciesPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === "super_admin" || user?.role === "admin"
  const [searchParams, setSearchParams] = useSearchParams()
  const [policies, setPolicies] = useState<ReturnPolicyItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [viewItem, setViewItem] = useState<ReturnPolicyItem | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({
    productId: "",
    isReturnAvailable: true,
    replacementAvailable: false,
    exchangeAvailable: false,
    pickupAvailable: false,
    refundable: false,
    returnConditions: "",
  })
  const [submitting, setSubmitting] = useState(false)
  const [orderedProducts, setOrderedProducts] = useState<OrderProduct[]>([])
  const [productSearch, setProductSearch] = useState("")
  const [deleteId, setDeleteId] = useState<number | null>(null)

  const fetchPolicies = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.getReturnPolicies("limit=50") as any
      setPolicies(res?.data || [])
      setTotal(res?.total || 0)
    } catch {
      setPolicies([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchOrderedProducts = useCallback(async () => {
    try {
      const res = await api.getMyOrders("limit=50") as any
      const orders = res?.data || []
      const products: OrderProduct[] = []
      for (const order of orders) {
        for (const item of order.items || []) {
          products.push({
            productId: item.product_id,
            name: item.name,
            sku: item.sku,
            orderId: order.id,
            orderNumber: order.orderNumber,
            price: item.price,
            quantity: item.quantity,
            deliveredAt: order.deliveredAt,
          })
        }
      }
      const unique = products.filter((p, i, arr) => arr.findIndex(x => x.productId === p.productId) === i)
      setOrderedProducts(unique)
    } catch {
      setOrderedProducts([])
    }
  }, [])

  useEffect(() => { fetchPolicies() }, [fetchPolicies])
  useEffect(() => { if (!isAdmin) fetchOrderedProducts() }, [fetchOrderedProducts, isAdmin])

  useEffect(() => {
    const pid = searchParams.get("productId")
    if (pid) {
      setForm(prev => ({ ...prev, productId: pid }))
      setShowCreate(true)
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  function openCreate() {
    setForm({
      productId: "",
      isReturnAvailable: true,
      replacementAvailable: false,
      exchangeAvailable: false,
      pickupAvailable: false,
      refundable: false,
      returnConditions: DEFAULT_CONDITIONS.join(", "),
    })
    setProductSearch("")
    setShowCreate(true)
  }

  function buildPayload() {
    const conditions = form.returnConditions.split(",").map(s => s.trim()).filter(Boolean)
    return {
      productId: Number(form.productId),
      isReturnAvailable: form.isReturnAvailable,
      returnWindowDays: RETURN_WINDOW_DAYS,
      replacementAvailable: form.replacementAvailable,
      exchangeAvailable: form.exchangeAvailable,
      pickupAvailable: form.pickupAvailable,
      refundable: form.refundable,
      returnConditions: conditions.length ? conditions : DEFAULT_CONDITIONS,
    }
  }

  async function handleCreate() {
    if (!form.productId) { toast("Please enter a product ID", "error"); return }
    const numId = Number(form.productId)
    if (!numId || numId > 2147483647) { toast("Invalid product ID", "error"); return }
    setSubmitting(true)
    try {
      await api.createReturnPolicy(buildPayload())
      toast("Return policy created", "success")
      setShowCreate(false)
      fetchPolicies()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to create policy", "error")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    if (!deleteId) return
    try {
      await api.deleteReturnPolicy(deleteId)
      toast("Policy deleted", "success")
      setDeleteId(null)
      fetchPolicies()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to delete", "error")
    }
  }

  const filteredProducts = orderedProducts.filter(p =>
    p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    p.sku?.toLowerCase().includes(productSearch.toLowerCase()) ||
    String(p.productId).includes(productSearch)
  )

  const selectedProduct = orderedProducts.find(p => String(p.productId) === form.productId)

  const returnableCount = policies.filter(p => toBool(p.is_return_available)).length
  const refundableCount = policies.filter(p => toBool(p.refundable)).length
  const exchangeCount = policies.filter(p => toBool(p.exchange_available)).length

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Gradient Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 p-6 text-white shadow-lg sm:p-8">
        <div className="absolute -right-8 -top-8 size-32 rounded-full bg-white/10" />
        <div className="absolute -bottom-6 -left-6 size-24 rounded-full bg-white/5" />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Return Policies</h1>
            <p className="mt-1 text-sm text-emerald-100">
              {isAdmin ? "Manage return, refund & exchange policies for all products" : "View return, refund & exchange policies for your ordered products"}
            </p>
          </div>
          <Button size="sm" onClick={openCreate} className="gap-1.5 bg-white/20 hover:bg-white/30 text-white border border-white/30 w-full sm:w-auto backdrop-blur-sm">
            <Plus className="size-4" /> Add Return Policy
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard title="Total Policies" value={total} icon={ShieldCheck} iconBg="bg-emerald-100" />
        <StatCard title="Returnable" value={returnableCount} icon={RotateCcw} iconBg="bg-blue-100" />
        <StatCard title="Refundable" value={refundableCount} icon={DollarSign} iconBg="bg-violet-100" />
        <StatCard title="Exchangeable" value={exchangeCount} icon={ArrowLeftRight} iconBg="bg-amber-100" />
      </div>

      {/* Policy Sections - Return / Refund / Exchange */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Return Policy Section */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <div className="flex size-7 items-center justify-center rounded-lg bg-emerald-100">
                <RotateCcw className="size-3.5 text-emerald-600" />
              </div>
              Return Policy
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2.5">
            <div className="rounded-xl bg-emerald-50/50 p-3">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="size-3.5 text-emerald-600" />
                <span className="text-xs font-semibold text-emerald-700">Return Window: {RETURN_WINDOW_DAYS} Days</span>
              </div>
              <p className="text-[10px] text-emerald-600">Returns must be initiated within {RETURN_WINDOW_DAYS} days from the date of delivery.</p>
            </div>
            {policies.filter(p => toBool(p.is_return_available)).length > 0 ? (
              policies.filter(p => toBool(p.is_return_available)).slice(0, 3).map((p) => {
                const conditions = parseJsonField<string[]>(p.return_conditions, [])
                return (
                  <div key={p.id} className="rounded-xl border border-gray-100 p-3 cursor-pointer hover:bg-gray-50/50 transition-colors" onClick={() => setViewItem(p)}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">Product #{p.product_id}</span>
                      <StatusBadge status="active" />
                    </div>
                    {conditions.length > 0 && (
                      <p className="text-[10px] text-muted-foreground line-clamp-1">{conditions[0]}</p>
                    )}
                  </div>
                )
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <RotateCcw className="mb-2 size-6 text-muted-foreground/30" />
                <p className="text-xs text-muted-foreground">No return policies set</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Refund Policy Section */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <div className="flex size-7 items-center justify-center rounded-lg bg-blue-100">
                <DollarSign className="size-3.5 text-blue-600" />
              </div>
              Refund Policy
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2.5">
            <div className="rounded-xl bg-blue-50/50 p-3">
              <div className="flex items-center gap-2 mb-1">
                <Info className="size-3.5 text-blue-600" />
                <span className="text-xs font-semibold text-blue-700">Refund Process</span>
              </div>
              <p className="text-[10px] text-blue-600">Refunds are processed within 5-7 business days after return approval. Amount is credited to the original payment method.</p>
            </div>
            {policies.filter(p => toBool(p.refundable)).length > 0 ? (
              policies.filter(p => toBool(p.refundable)).slice(0, 3).map((p) => (
                <div key={p.id} className="rounded-xl border border-gray-100 p-3 cursor-pointer hover:bg-gray-50/50 transition-colors" onClick={() => setViewItem(p)}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium">Product #{p.product_id}</span>
                    <StatusBadge status="active" />
                  </div>
                  <p className="text-[10px] text-muted-foreground">Full refund available</p>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <DollarSign className="mb-2 size-6 text-muted-foreground/30" />
                <p className="text-xs text-muted-foreground">No refundable policies</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Exchange Policy Section */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <div className="flex size-7 items-center justify-center rounded-lg bg-violet-100">
                <ArrowLeftRight className="size-3.5 text-violet-600" />
              </div>
              Exchange Policy
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2.5">
            <div className="rounded-xl bg-violet-50/50 p-3">
              <div className="flex items-center gap-2 mb-1">
                <RefreshCcw className="size-3.5 text-violet-600" />
                <span className="text-xs font-semibold text-violet-700">Exchange Rules</span>
              </div>
              <p className="text-[10px] text-violet-600">Exchange available within {RETURN_WINDOW_DAYS} days. Item must be unused, in original packaging. Price difference applies for higher-value exchanges.</p>
            </div>
            {policies.filter(p => toBool(p.exchange_available)).length > 0 ? (
              policies.filter(p => toBool(p.exchange_available)).slice(0, 3).map((p) => (
                <div key={p.id} className="rounded-xl border border-gray-100 p-3 cursor-pointer hover:bg-gray-50/50 transition-colors" onClick={() => setViewItem(p)}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium">Product #{p.product_id}</span>
                    <StatusBadge status="active" />
                  </div>
                  <p className="text-[10px] text-muted-foreground">Exchange available</p>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <ArrowLeftRight className="mb-2 size-6 text-muted-foreground/30" />
                <p className="text-xs text-muted-foreground">No exchange policies</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* All Policies Table */}
      {policies.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Package className="size-4 text-primary" />
              All Policies ({total})
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-sm" style={{ minWidth: "600px" }}>
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/50">
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Product</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Capabilities</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Window</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Created</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {policies.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xs font-bold text-gray-600">
                            #{p.product_id}
                          </div>
                          <span className="text-sm font-medium">Product #{p.product_id}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {toBool(p.is_return_available) && <span className="text-[10px] font-medium text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">Return</span>}
                          {toBool(p.refundable) && <span className="text-[10px] font-medium text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">Refund</span>}
                          {toBool(p.exchange_available) && <span className="text-[10px] font-medium text-violet-600 bg-violet-50 px-1.5 py-0.5 rounded">Exchange</span>}
                          {toBool(p.replacement_available) && <span className="text-[10px] font-medium text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">Replacement</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="size-3" />
                          {p.return_window_days || RETURN_WINDOW_DAYS} days
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(p.created_at)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => setViewItem(p)}><Eye className="size-4" /></Button>
                          {isAdmin && (
                            <Button variant="ghost" size="icon" onClick={() => setDeleteId(p.id)} className="text-red-500 hover:text-red-600 hover:bg-red-50">
                              <Trash2 className="size-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* How It Works */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Info className="size-4 text-primary" />
            How It Works
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            {[
              { step: "1", title: "Request", desc: "Initiate return within 7 days of delivery", icon: Package, color: "bg-blue-100 text-blue-600" },
              { step: "2", title: "Review", desc: "We review your request within 24 hours", icon: Eye, color: "bg-amber-100 text-amber-600" },
              { step: "3", title: "Pickup", desc: "Free pickup from your doorstep", icon: MapPin, color: "bg-violet-100 text-violet-600" },
              { step: "4", title: "Resolution", desc: "Refund / Exchange / Replacement", icon: CheckCircle2, color: "bg-emerald-100 text-emerald-600" },
            ].map((s) => {
              const Icon = s.icon
              return (
                <div key={s.step} className="flex flex-col items-center text-center p-3">
                  <div className={`flex size-10 items-center justify-center rounded-xl ${s.color} mb-2`}>
                    <Icon className="size-5" />
                  </div>
                  <p className="text-xs font-bold mb-0.5">Step {s.step}: {s.title}</p>
                  <p className="text-[10px] text-muted-foreground">{s.desc}</p>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* View Policy Modal */}
      <Modal open={!!viewItem} onClose={() => setViewItem(null)} title="Return Policy Details" size="lg">
        {viewItem && (
          <div className="space-y-4">
            <div className="rounded-xl bg-gradient-to-r from-emerald-500/10 to-teal-500/10 p-4">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-100">
                  <ShieldCheck className="size-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-lg font-bold">Policy for Product #{viewItem.product_id}</p>
                  <p className="text-xs text-muted-foreground">Created {formatDate(viewItem.created_at)}</p>
                </div>
              </div>
            </div>

            {/* Return Window */}
            <div className="rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 p-4 text-center">
              <p className="text-xs font-medium text-blue-600 mb-1">Return Window</p>
              <p className="text-3xl font-extrabold text-blue-800">{viewItem.return_window_days || RETURN_WINDOW_DAYS} Days</p>
              <p className="text-[10px] text-blue-600 mt-1">All returns must be initiated within this window</p>
            </div>

            {/* Status Grid */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Return", val: toBool(viewItem.is_return_available), color: "emerald" },
                { label: "Refund", val: toBool(viewItem.refundable), color: "blue" },
                { label: "Exchange", val: toBool(viewItem.exchange_available), color: "violet" },
                { label: "Replacement", val: toBool(viewItem.replacement_available), color: "amber" },
              ].map((s) => (
                <div key={s.label} className={`flex items-center gap-2 rounded-xl p-3 ${s.val ? `bg-${s.color}-50` : "bg-gray-50"}`}>
                  {s.val ? <CheckCircle2 className={`size-4 text-${s.color}-500`} /> : <XCircle className="size-4 text-gray-400" />}
                  <span className="text-sm font-medium">{s.label}</span>
                </div>
              ))}
            </div>

            {toBool(viewItem.pickup_available) && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3">
                <Truck className="size-4 text-emerald-500" />
                <span className="text-sm font-medium text-emerald-700">Free Pickup Available</span>
              </div>
            )}

            {/* Conditions */}
            {(() => {
              const conditions = parseJsonField<string[]>(viewItem.return_conditions, [])
              if (!conditions.length) return null
              return (
                <div className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs font-medium text-gray-500 mb-2">Return Conditions</p>
                  <ul className="space-y-1.5">
                    {conditions.map((c, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                        <CheckCircle2 className="size-3.5 mt-0.5 text-emerald-500 shrink-0" />
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })()}

            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3 text-sm border-t border-gray-100">
              <span className="text-muted-foreground">Created</span>
              <span className="font-medium">{formatDate(viewItem.created_at)}</span>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Policy Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add Return Policy" size="lg">
        <div className="space-y-5">
          {/* Product Selection */}
          <div>
            <label className={LABEL}>Product ID *</label>
            {isAdmin ? (
              <Input className={INPUT} type="number" placeholder="Enter product ID" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} />
            ) : orderedProducts.length > 0 ? (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                  <input
                    className={INPUT + " pl-9"}
                    placeholder="Search products from your orders..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                  />
                </div>
                {selectedProduct && (
                  <div className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-xs font-bold">
                      #{selectedProduct.productId}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{selectedProduct.name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {selectedProduct.sku && `${selectedProduct.sku} · `}₹{selectedProduct.price.toLocaleString()} · Order #{selectedProduct.orderNumber}
                      </p>
                    </div>
                    <button onClick={() => setForm({ ...form, productId: "" })} className="text-gray-400 hover:text-gray-600">
                      <XCircle className="size-4" />
                    </button>
                  </div>
                )}
                {productSearch && !form.productId && (
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-sm">
                    {filteredProducts.length === 0 ? (
                      <p className="px-4 py-3 text-xs text-muted-foreground">No products found</p>
                    ) : (
                      filteredProducts.map((p) => (
                        <button
                          key={p.productId}
                          onClick={() => { setForm({ ...form, productId: String(p.productId) }); setProductSearch("") }}
                          className="flex w-full items-center gap-3 border-b border-gray-50 px-4 py-3 text-left transition-colors hover:bg-gray-50 last:border-0"
                        >
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-[10px] font-bold text-gray-600">
                            #{p.productId}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium truncate">{p.name}</p>
                            <p className="text-[10px] text-muted-foreground">
                              {p.sku && `${p.sku} · `}₹{p.price.toLocaleString()} · {p.orderNumber}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <Input className={INPUT} type="number" placeholder="Enter product ID" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} />
                <p className="text-[10px] text-amber-600 mt-1">No orders found. Enter a product ID manually.</p>
              </div>
            )}
          </div>

          {/* Return Window - Fixed */}
          <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-blue-100">
                <Clock className="size-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-blue-800">Return Window: {RETURN_WINDOW_DAYS} Days (Fixed)</p>
                <p className="text-[10px] text-blue-600">This is a platform-wide fixed policy and cannot be changed.</p>
              </div>
            </div>
          </div>

          {/* Toggle Options */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2.5 block">Policy Options</label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {TOGGLE_OPTIONS.map((opt) => {
                const Icon = opt.icon
                const isEnabled = form[opt.key]
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setForm({ ...form, [opt.key]: !isEnabled })}
                    className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                      isEnabled
                        ? "border-primary/30 bg-primary/5 shadow-sm"
                        : "border-gray-200 bg-white hover:bg-gray-50"
                    }`}
                  >
                    <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${isEnabled ? opt.color : "from-gray-200 to-gray-300"} text-white`}>
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{opt.label}</span>
                        <div className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${isEnabled ? "bg-primary" : "bg-gray-200"}`}>
                          <span className={`pointer-events-none inline-block size-4 rounded-full bg-white shadow transition-transform ${isEnabled ? "translate-x-4" : "translate-x-0"}`} />
                        </div>
                      </div>
                      <p className="text-[10px] text-muted-foreground">{opt.desc}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Return Conditions */}
          <div>
            <label className={LABEL}>Return Conditions</label>
            <textarea
              className={INPUT + " min-h-[80px] resize-y"}
              placeholder="Comma-separated conditions..."
              value={form.returnConditions}
              onChange={(e) => setForm({ ...form, returnConditions: e.target.value })}
            />
            <p className="text-[10px] text-muted-foreground mt-1">Separate conditions with commas</p>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2 border-t border-gray-100">
            <Button variant="outline" className="flex-1" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button
              className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white"
              onClick={handleCreate}
              disabled={submitting}
            >
              {submitting ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : "Create Policy"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal open={deleteId !== null} onClose={() => setDeleteId(null)} title="Delete Policy" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Are you sure you want to delete this return policy? This action cannot be undone.</p>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
