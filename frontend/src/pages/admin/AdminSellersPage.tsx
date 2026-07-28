import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Eye, CheckCircle2, XCircle, Clock, ShieldCheck, Store, Check, Ban } from "lucide-react"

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

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between rounded-xl border border-gray-100 p-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="text-sm font-medium max-w-[60%] text-right">{value || "-"}</div>
    </div>
  )
}

export default function AdminSellersPage() {
  const [data, setData] = useState<Seller[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [profileFilter, setProfileFilter] = useState("")
  const [viewItem, setViewItem] = useState<Seller | null>(null)
  const [stats, setStats] = useState<SellerStats>({ total: 0, verified: 0, active: 0, pendingVerification: 0, pendingProfile: 0, approvedProfile: 0, rejectedProfile: 0 })
  const [rejectModal, setRejectModal] = useState<Seller | null>(null)
  const [rejectReason, setRejectReason] = useState("")

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      if (profileFilter) params.set("profile_status", profileFilter)
      const res = await api.getAdminSellers(params.toString()) as any
      setData(res.data || [])
      setTotal(res.total || 0)
      setTotalPages(res.totalPages || 1)
    } catch {
      setData([]); setTotal(0); setTotalPages(1)
    } finally { setLoading(false) }
  }, [page, search, statusFilter, profileFilter])

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.getAdminSellerStats() as any
      setStats(res.data || res)
    } catch { /* fallback */ }
  }, [])

  useEffect(() => { fetchData(); fetchStats() }, [fetchData, fetchStats])

  async function handleApprove(id: number) {
    try { await api.approveAdminSellerProfile(id); toast("Seller approved", "success"); fetchData(); fetchStats(); setViewItem(null) }
    catch (e: unknown) { toast(e instanceof Error ? e.message : "Failed", "error") }
  }

  async function handleReject() {
    if (!rejectModal) return
    try { await api.rejectAdminSellerProfile(rejectModal.id, { reason: rejectReason }); toast("Seller rejected", "success"); fetchData(); fetchStats(); setRejectModal(null); setRejectReason(""); setViewItem(null) }
    catch (e: unknown) { toast(e instanceof Error ? e.message : "Failed", "error") }
  }

  async function handlePending(id: number) {
    try { await api.pendingAdminSellerProfile(id); toast("Seller set to pending", "success"); fetchData(); fetchStats(); setViewItem(null) }
    catch (e: unknown) { toast(e instanceof Error ? e.message : "Failed", "error") }
  }

  async function handleVerify(id: number) {
    try { await api.verifySeller(id); toast("Verified", "success"); fetchData(); fetchStats() }
    catch (e: unknown) { toast(e instanceof Error ? e.message : "Failed", "error") }
  }

  const columns: Column<Seller>[] = [
    { key: "business_name", label: "Business Name", render: (s) => <span className="font-medium truncate max-w-[180px]">{s.business_name}</span> },
    { key: "owner_name", label: "Owner", render: (s) => s.owner_name || "-" },
    { key: "email", label: "Email", render: (s) => <span className="text-xs truncate max-w-[150px] block">{s.email}</span> },
    { key: "phone", label: "Phone", render: (s) => s.phone || "-" },
    { key: "profile_status", label: "Profile Status", render: (s) => <StatusBadge status={s.profile_status || "pending"} /> },
    { key: "is_verified", label: "Verified", render: (s) => s.is_verified ? <CheckCircle2 className="size-4 text-emerald-500" /> : <XCircle className="size-4 text-gray-300" /> },
    { key: "status", label: "Status", render: (s) => <StatusBadge status={s.status || "active"} /> },
    { key: "created_at", label: "Joined", render: (s) => formatDate(s.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Sellers Management</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">{total} sellers total</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard title="Total Sellers" value={stats.total} icon={Store} iconBg="bg-blue-100" />
        <StatCard title="Pending Approval" value={stats.pendingProfile} icon={Clock} iconBg="bg-amber-100" />
        <StatCard title="Approved" value={stats.approvedProfile} icon={CheckCircle2} iconBg="bg-emerald-100" />
        <StatCard title="Rejected" value={stats.rejectedProfile} icon={XCircle} iconBg="bg-red-100" />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input className={INPUT + " max-w-sm"} placeholder="Search sellers..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        <select className={INPUT + " sm:w-auto"} value={profileFilter} onChange={(e) => { setProfileFilter(e.target.value); setPage(1) }}>
          <option value="">All Profiles</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select className={INPUT + " sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <DataTable columns={columns} data={data} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => {
          const s = r as unknown as Seller
          const ps = s.profile_status || "pending"
          return (
            <div className="flex items-center justify-end gap-1.5">
              <Button variant="ghost" size="icon" onClick={() => setViewItem(s)} title="View Details"><Eye className="size-4" /></Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePending(s.id)}
                disabled={ps === "pending"}
                title="Set to Pending"
                className={`gap-1 h-8 text-xs ${ps === "pending" ? "border-amber-200 bg-amber-50 text-amber-500 cursor-default" : "border-amber-300 text-amber-600 hover:bg-amber-50 hover:text-amber-700"}`}
              >
                <Clock className="size-3.5" /> {ps === "pending" ? "Pending" : "Pending"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleApprove(s.id)}
                disabled={ps === "approved"}
                title="Approve"
                className={`gap-1 h-8 text-xs ${ps === "approved" ? "border-emerald-200 bg-emerald-50 text-emerald-500 cursor-default" : "border-emerald-300 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"}`}
              >
                <Check className="size-3.5" /> {ps === "approved" ? "Approved" : "Approve"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setRejectModal(s); setRejectReason("") }}
                disabled={ps === "rejected"}
                title="Reject"
                className={`gap-1 h-8 text-xs ${ps === "rejected" ? "border-red-200 bg-red-50 text-red-500 cursor-default" : "border-red-300 text-red-500 hover:bg-red-50 hover:text-red-600"}`}
              >
                <Ban className="size-3.5" /> {ps === "rejected" ? "Rejected" : "Reject"}
              </Button>
              {!r.is_verified && <Button variant="ghost" size="icon" onClick={() => handleVerify(s.id)} title="Verify"><ShieldCheck className="size-4 text-blue-500" /></Button>}
            </div>
          )
        }}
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

            {/* Quick Actions */}
            <div className="rounded-xl border border-gray-200 bg-gray-50/50 p-4">
              <p className="text-sm font-semibold text-gray-800 mb-3">Quick Actions</p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1 gap-1 border-amber-300 text-amber-600 hover:bg-amber-50"
                  onClick={() => handlePending(viewItem.id)}
                  disabled={viewItem.profile_status === "pending"}
                >
                  <Clock className="size-4" /> Set Pending
                </Button>
                <Button
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white gap-1"
                  onClick={() => handleApprove(viewItem.id)}
                  disabled={viewItem.profile_status === "approved"}
                >
                  <Check className="size-4" /> Approve
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1 gap-1"
                  onClick={() => { setRejectModal(viewItem); setRejectReason("") }}
                  disabled={viewItem.profile_status === "rejected"}
                >
                  <Ban className="size-4" /> Reject
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal open={!!rejectModal} onClose={() => { setRejectModal(null); setRejectReason("") }} title="Reject Seller" size="sm">
        {rejectModal && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Are you sure you want to reject <strong>{rejectModal.business_name}</strong>?</p>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Reason (optional)</label><textarea className={INPUT + " min-h-[80px]"} placeholder="Enter rejection reason..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} /></div>
            <div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={() => { setRejectModal(null); setRejectReason("") }}>Cancel</Button><Button variant="destructive" className="flex-1" onClick={handleReject}>Reject</Button></div>
          </div>
        )}
      </Modal>
    </div>
  )
}
