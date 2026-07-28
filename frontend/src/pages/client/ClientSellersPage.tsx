import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Plus, Eye, Trash2, Pencil, Store, CheckCircle2, Clock, ShieldCheck, Star } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface Seller {
  id: number
  business_name: string
  owner_name: string
  email: string
  phone: string
  gst_number?: string
  pan_number?: string
  address_line1?: string
  address_line2?: string
  city?: string
  state?: string
  postal_code?: string
  country?: string
  company_logo?: string
  business_registration_number?: string
  business_category?: string
  website?: string
  business_description?: string
  bank_account_number?: string
  bank_ifsc?: string
  bank_holder_name?: string
  bank_name?: string
  upi_id?: string
  rating?: number
  total_products?: number
  is_verified?: boolean
  status?: string
  profile_status?: string
  profile_rejection_reason?: string
  approved_at?: string
  created_at: string
}

interface SellerStats {
  total: number
  verified: number
  active: number
  pendingVerification: number
  pendingProfile: number
  approvedProfile: number
  rejectedProfile: number
}

const EMPTY_FORM: Record<string, string> = {
  businessName: "", ownerName: "", email: "", phone: "",
  gstNumber: "", panNumber: "",
  businessRegistrationNumber: "", businessCategory: "",
  website: "", businessDescription: "",
  addressLine1: "", addressLine2: "", city: "", state: "", postalCode: "", country: "India",
  bankAccountNumber: "", bankIfsc: "", bankHolderName: "", bankName: "",
  upiId: "",
}

function normalizeSeller(s: any): Seller {
  return {
    id: s.id,
    business_name: s.business_name || s.businessName || "",
    owner_name: s.owner_name || s.ownerName || "",
    email: s.email || "",
    phone: s.phone || "",
    gst_number: s.gst_number || s.gstNumber || "",
    pan_number: s.pan_number || s.panNumber || "",
    address_line1: s.address_line1 || s.address || "",
    address_line2: s.address_line2 || "",
    city: s.city || "",
    state: s.state || "",
    postal_code: s.postal_code || s.postalCode || s.pincode || "",
    country: s.country || "India",
    company_logo: s.company_logo || "",
    business_registration_number: s.business_registration_number || s.businessRegistrationNumber || "",
    business_category: s.business_category || s.businessCategory || "",
    website: s.website || "",
    business_description: s.business_description || s.businessDescription || "",
    bank_account_number: s.bank_account_number || "",
    bank_ifsc: s.bank_ifsc || "",
    bank_holder_name: s.bank_holder_name || "",
    bank_name: s.bank_name || "",
    upi_id: s.upi_id || "",
    rating: s.rating || 0,
    total_products: s.total_products || s.totalProducts || 0,
    is_verified: s.is_verified ?? false,
    status: s.status || "active",
    profile_status: s.profile_status || "pending",
    profile_rejection_reason: s.profile_rejection_reason || "",
    approved_at: s.approved_at || "",
    created_at: s.created_at || "",
  }
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between rounded-xl border border-gray-100 p-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="text-right text-sm font-medium max-w-[60%] text-right">{value || "-"}</div>
    </div>
  )
}

function StarRating({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star key={s} className={`size-3 ${s <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-gray-300"}`} />
      ))}
    </div>
  )
}

export default function ClientSellersPage() {
  const [data, setData] = useState<Seller[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [viewItem, setViewItem] = useState<Seller | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [editItem, setEditItem] = useState<Seller | null>(null)
  const [form, setForm] = useState<Record<string, string>>(EMPTY_FORM)
  const [stats, setStats] = useState<SellerStats>({ total: 0, verified: 0, active: 0, pendingVerification: 0, pendingProfile: 0, approvedProfile: 0, rejectedProfile: 0 })
  const [submitting, setSubmitting] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.getSellers(params.toString()) as any
      setData((res.data || res).map(normalizeSeller))
      setTotal(res.total || 0)
      setTotalPages(res.totalPages || 1)
    } catch {
      setData([]); setTotal(0); setTotalPages(1)
    } finally { setLoading(false) }
  }, [page, search, statusFilter])

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.getSellerStats() as any
      setStats(res.data || res)
    } catch { /* fallback */ }
  }, [])

  useEffect(() => { fetchData(); fetchStats() }, [fetchData, fetchStats])

  function openCreate() { setForm(EMPTY_FORM); setEditItem(null); setShowCreate(true) }

  function openEdit(item: Seller) {
    setForm({
      businessName: item.business_name, ownerName: item.owner_name, email: item.email, phone: item.phone,
      gstNumber: item.gst_number || "", panNumber: item.pan_number || "",
      businessRegistrationNumber: item.business_registration_number || "", businessCategory: item.business_category || "",
      website: item.website || "", businessDescription: item.business_description || "",
      addressLine1: item.address_line1 || "", addressLine2: item.address_line2 || "",
      city: item.city || "", state: item.state || "", postalCode: item.postal_code || "", country: item.country || "India",
      bankAccountNumber: item.bank_account_number || "", bankIfsc: item.bank_ifsc || "",
      bankHolderName: item.bank_holder_name || "", bankName: item.bank_name || "",
      upiId: item.upi_id || "",
    })
    setEditItem(item); setShowCreate(true)
  }

  function buildPayload() {
    const p: Record<string, any> = {}
    Object.keys(EMPTY_FORM).forEach(k => { if (form[k]) p[k] = form[k] })
    return p
  }

  async function handleSubmit() {
    if (!form.businessName || !form.ownerName) { toast("Business name and owner name are required", "error"); return }
    setSubmitting(true)
    try {
      if (editItem) { await api.updateSeller(editItem.id, buildPayload()); toast("Updated", "success") }
      else { await api.createSeller(buildPayload()); toast("Created", "success") }
      setShowCreate(false); setEditItem(null); fetchData(); fetchStats()
    } catch (e: unknown) { toast(e instanceof Error ? e.message : "Failed", "error") }
    finally { setSubmitting(false) }
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this seller?")) return
    try { await api.deleteSeller(id); toast("Deleted", "success"); fetchData(); fetchStats() }
    catch (e: unknown) { toast(e instanceof Error ? e.message : "Failed", "error") }
  }

  async function handleVerify(id: number) {
    try { await api.verifySeller(id); toast("Verified", "success"); fetchData(); fetchStats() }
    catch (e: unknown) { toast(e instanceof Error ? e.message : "Failed", "error") }
  }

  const columns: Column<Seller>[] = [
    { key: "business_name", label: "Business Name", render: (s) => <span className="font-medium truncate max-w-[180px]">{s.business_name}</span> },
    { key: "owner_name", label: "Owner", render: (s) => s.owner_name || "-" },
    { key: "email", label: "Email", render: (s) => <span className="text-xs truncate max-w-[160px] block">{s.email}</span> },
    { key: "phone", label: "Phone", render: (s) => s.phone || "-" },
    { key: "rating", label: "Rating", render: (s) => s.rating && s.rating > 0 ? <div className="flex items-center gap-1"><StarRating value={s.rating} /><span className="text-xs">{s.rating}</span></div> : "-" },
    { key: "profile_status", label: "Profile", render: (s) => <StatusBadge status={s.profile_status || "pending"} /> },
    { key: "status", label: "Status", render: (s) => <StatusBadge status={s.status || "active"} /> },
  ]

  const f = form

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-xl font-bold tracking-tight sm:text-2xl">Sellers</h1><p className="text-xs text-muted-foreground sm:text-sm">{total} sellers</p></div>
        <Button size="sm" onClick={openCreate} className="w-full sm:w-auto"><Plus className="size-4" /> Add Seller</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard title="Total Sellers" value={stats.total} icon={Store} iconBg="bg-blue-100" />
        <StatCard title="Verified" value={stats.verified} icon={ShieldCheck} iconBg="bg-emerald-100" />
        <StatCard title="Active" value={stats.active} icon={CheckCircle2} iconBg="bg-violet-100" />
        <StatCard title="Pending Approval" value={stats.pendingProfile} icon={Clock} iconBg="bg-amber-100" />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input className={INPUT + " max-w-sm"} placeholder="Search sellers..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        <select className={INPUT + " sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <DataTable columns={columns} data={data} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setViewItem(r as unknown as Seller)}><Eye className="size-4" /></Button>
            {!r.is_verified && <Button variant="ghost" size="icon" onClick={() => handleVerify(r.id)} title="Verify"><ShieldCheck className="size-4 text-emerald-500" /></Button>}
            <Button variant="ghost" size="icon" onClick={() => openEdit(r as unknown as Seller)}><Pencil className="size-4 text-blue-500" /></Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete((r as unknown as Seller).id)}><Trash2 className="size-4 text-red-500" /></Button>
          </div>
        )}
      />

      {/* View Seller Modal */}
      <Modal open={!!viewItem} onClose={() => setViewItem(null)} title="Seller Profile" size="lg">
        {viewItem && (
          <div className="space-y-4 max-h-[70vh] overflow-y-auto">
            <div className="flex items-center gap-3">
              {viewItem.company_logo ? <img src={viewItem.company_logo} alt="Logo" className="size-14 rounded-xl object-cover border" /> : <div className="flex size-14 items-center justify-center rounded-xl bg-blue-100"><Store className="size-7 text-blue-600" /></div>}
              <div>
                <p className="text-lg font-bold">{viewItem.business_name}</p>
                <p className="text-xs text-muted-foreground">{viewItem.owner_name}</p>
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              <StatusBadge status={viewItem.profile_status || "pending"} />
              <StatusBadge status={viewItem.status || "active"} />
              {viewItem.is_verified && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700"><CheckCircle2 className="size-3" /> Verified</span>}
            </div>

            {viewItem.profile_status === "rejected" && viewItem.profile_rejection_reason && (
              <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">Rejection Reason: {viewItem.profile_rejection_reason}</div>
            )}

            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Business Information</p>
              <div className="space-y-1">
                <Row label="Owner Name" value={viewItem.owner_name} />
                <Row label="Business Email" value={viewItem.email} />
                <Row label="Mobile Number" value={viewItem.phone} />
                <Row label="GST Number" value={viewItem.gst_number} />
                <Row label="PAN Number" value={viewItem.pan_number} />
                <Row label="Registration #" value={viewItem.business_registration_number} />
                <Row label="Business Category" value={viewItem.business_category} />
                <Row label="Website" value={viewItem.website ? <a href={viewItem.website} target="_blank" rel="noreferrer" className="text-primary underline">{viewItem.website}</a> : "-"} />
                <Row label="Description" value={viewItem.business_description} />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Address</p>
              <div className="space-y-1">
                <Row label="Address" value={<>{viewItem.address_line1}{viewItem.address_line2 ? <>, {viewItem.address_line2}</> : ""}</>} />
                <Row label="City" value={viewItem.city} />
                <Row label="State" value={viewItem.state} />
                <Row label="Pincode" value={viewItem.postal_code} />
                <Row label="Country" value={viewItem.country} />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Bank Details</p>
              <div className="space-y-1">
                <Row label="Bank Name" value={viewItem.bank_name} />
                <Row label="Account Holder" value={viewItem.bank_holder_name} />
                <Row label="Account Number" value={viewItem.bank_account_number ? "****" + viewItem.bank_account_number.slice(-4) : "-"} />
                <Row label="IFSC" value={viewItem.bank_ifsc} />
                <Row label="UPI ID" value={viewItem.upi_id} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-gray-50 p-3 text-center"><p className="text-2xl font-bold">{viewItem.total_products ?? 0}</p><p className="text-[10px] text-muted-foreground">Products</p></div>
              <div className="rounded-xl bg-gray-50 p-3 text-center"><p className="text-2xl font-bold">{viewItem.rating && viewItem.rating > 0 ? viewItem.rating : "-"}</p><p className="text-[10px] text-muted-foreground">Rating</p></div>
            </div>

            <Row label="Joined" value={formatDate(viewItem.created_at)} />
            {viewItem.approved_at && <Row label="Approved" value={formatDate(viewItem.approved_at)} />}
          </div>
        )}
      </Modal>

      {/* Create/Edit Modal */}
      <Modal open={showCreate} onClose={() => { setShowCreate(false); setEditItem(null) }} title={editItem ? "Edit Seller" : "Add Seller"} size="xl">
        <div className="space-y-4 max-h-[70vh] overflow-y-auto">
          <Section title="Business Information">
            <div className="grid grid-cols-2 gap-3">
              <div><label className={LABEL}>Business Name *</label><input className={INPUT} value={f.businessName} onChange={(e) => setForm({ ...f, businessName: e.target.value })} /></div>
              <div><label className={LABEL}>Owner Name *</label><input className={INPUT} value={f.ownerName} onChange={(e) => setForm({ ...f, ownerName: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={LABEL}>Business Email</label><input className={INPUT} type="email" value={f.email} onChange={(e) => setForm({ ...f, email: e.target.value })} /></div>
              <div><label className={LABEL}>Mobile Number</label><input className={INPUT} value={f.phone} onChange={(e) => setForm({ ...f, phone: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={LABEL}>GST Number</label><input className={INPUT} value={f.gstNumber} onChange={(e) => setForm({ ...f, gstNumber: e.target.value })} /></div>
              <div><label className={LABEL}>PAN Number</label><input className={INPUT} value={f.panNumber} onChange={(e) => setForm({ ...f, panNumber: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={LABEL}>Business Registration #</label><input className={INPUT} value={f.businessRegistrationNumber} onChange={(e) => setForm({ ...f, businessRegistrationNumber: e.target.value })} /></div>
              <div><label className={LABEL}>Business Category</label><input className={INPUT} value={f.businessCategory} onChange={(e) => setForm({ ...f, businessCategory: e.target.value })} /></div>
            </div>
            <div><label className={LABEL}>Website</label><input className={INPUT} value={f.website} onChange={(e) => setForm({ ...f, website: e.target.value })} /></div>
            <div><label className={LABEL}>Business Description</label><textarea className={INPUT + " min-h-[80px]"} value={f.businessDescription} onChange={(e) => setForm({ ...f, businessDescription: e.target.value })} /></div>
          </Section>

          <Section title="Address">
            <div><label className={LABEL}>Address Line 1</label><input className={INPUT} value={f.addressLine1} onChange={(e) => setForm({ ...f, addressLine1: e.target.value })} /></div>
            <div><label className={LABEL}>Address Line 2</label><input className={INPUT} value={f.addressLine2} onChange={(e) => setForm({ ...f, addressLine2: e.target.value })} /></div>
            <div className="grid grid-cols-3 gap-3">
              <div><label className={LABEL}>City</label><input className={INPUT} value={f.city} onChange={(e) => setForm({ ...f, city: e.target.value })} /></div>
              <div><label className={LABEL}>State</label><input className={INPUT} value={f.state} onChange={(e) => setForm({ ...f, state: e.target.value })} /></div>
              <div><label className={LABEL}>Pincode</label><input className={INPUT} value={f.postalCode} onChange={(e) => setForm({ ...f, postalCode: e.target.value })} /></div>
            </div>
          </Section>

          <Section title="Bank Account Details">
            <div className="grid grid-cols-2 gap-3">
              <div><label className={LABEL}>Bank Name</label><input className={INPUT} value={f.bankName} onChange={(e) => setForm({ ...f, bankName: e.target.value })} /></div>
              <div><label className={LABEL}>Account Holder Name</label><input className={INPUT} value={f.bankHolderName} onChange={(e) => setForm({ ...f, bankHolderName: e.target.value })} /></div>
            </div>
            <div><label className={LABEL}>Account Number</label><input className={INPUT} value={f.bankAccountNumber} onChange={(e) => setForm({ ...f, bankAccountNumber: e.target.value })} /></div>
            <div><label className={LABEL}>IFSC Code</label><input className={INPUT} value={f.bankIfsc} onChange={(e) => setForm({ ...f, bankIfsc: e.target.value })} /></div>
            <div><label className={LABEL}>UPI ID</label><input className={INPUT} value={f.upiId} onChange={(e) => setForm({ ...f, upiId: e.target.value })} /></div>
          </Section>

          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => { setShowCreate(false); setEditItem(null) }}>Cancel</Button>
            <Button className="flex-1" onClick={handleSubmit} disabled={submitting}>{submitting ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : editItem ? "Update" : "Create"}</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase text-muted-foreground">{title}</p>
      {children}
    </div>
  )
}
