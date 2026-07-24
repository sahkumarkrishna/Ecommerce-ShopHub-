import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Plus, Eye, Pencil, Trash2, Search } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface UserData {
  id: number
  name: string
  email: string
  phone?: string
  role: string
  isActive?: boolean
  commissionRate?: number
  department?: string
  employeeId?: string
  created_at?: string
}

const FALLBACK: UserData[] = [
  { id: 1, name: "Rajesh Kumar", email: "rajesh@techsolutions.com", phone: "+91 9876543210", role: "client", isActive: true, commissionRate: 5, created_at: "2026-01-15" },
  { id: 2, name: "Priya Singh", email: "priya@global.com", phone: "+91 9876543211", role: "field_sales_officer", isActive: true, created_at: "2026-02-20" },
  { id: 3, name: "Amit Patel", email: "amit@retail.com", phone: "+91 9876543212", role: "client", isActive: true, commissionRate: 3, created_at: "2026-03-10" },
  { id: 4, name: "Neha Sharma", email: "neha@admin.com", phone: "+91 9876543213", role: "admin", isActive: true, created_at: "2026-01-01" },
  { id: 5, name: "Vikram Mehta", email: "vikram@metro.com", phone: "+91 9876543214", role: "client", isActive: false, commissionRate: 4, created_at: "2026-04-05" },
]

export default function UsersPage() {
  const [users, setUsers] = useState<UserData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [showCreate, setShowCreate] = useState(false)
  const [viewUser, setViewUser] = useState<UserData | null>(null)
  const [editUser, setEditUser] = useState<UserData | null>(null)
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", role: "client", commissionRate: "0" })

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (roleFilter) params.set("role", roleFilter)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: UserData[]; total: number; totalPages: number }>(`/admin/users?${params.toString()}`)
      setUsers(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setUsers(FALLBACK)
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, roleFilter, statusFilter])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  const handleCreate = async () => {
    try {
      await api.post("/admin/users", { ...form, commissionRate: Number(form.commissionRate) })
      toast("User created successfully", "success")
      setShowCreate(false)
      setForm({ name: "", email: "", password: "", phone: "", role: "client", commissionRate: "0" })
      fetchUsers()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to create user", "error")
    }
  }

  const handleEdit = async () => {
    if (!editUser) return
    try {
      await api.put(`/admin/users/${editUser.id}`, { name: editUser.name, email: editUser.email, phone: editUser.phone, role: editUser.role, commissionRate: editUser.commissionRate })
      toast("User updated", "success")
      setEditUser(null)
      fetchUsers()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to update user", "error")
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this user?")) return
    try {
      await api.delete(`/admin/users/${id}`)
      toast("User deleted", "success")
      fetchUsers()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to delete user", "error")
    }
  }

  const columns: Column<UserData>[] = [
    { key: "name", label: "Name", render: (u) => (
      <div className="flex items-center gap-2">
        <div className="flex size-8 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-600">
          {u.name?.charAt(0).toUpperCase()}
        </div>
        <span className="font-medium">{u.name}</span>
      </div>
    )},
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "role", label: "Role", render: (u) => <StatusBadge status={u.role} /> },
    { key: "isActive", label: "Status", render: (u) => <StatusBadge status={u.isActive ? "active" : "inactive"} /> },
    { key: "created_at", label: "Joined", render: (u) => formatDate(u.created_at || "") },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">User Management</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Manage all platform users, roles and permissions</p>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)} className="w-full sm:w-auto">
          <Plus className="size-4" /> Create User
        </Button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search users..." className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setPage(1)} />
        </div>
        <div className="flex gap-2 sm:gap-3">
          <select className={INPUT + " flex-1 sm:flex-none sm:w-auto"} value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1) }}>
            <option value="">All Roles</option>
            <option value="client">Client</option>
            <option value="field_sales_officer">Field Sales Officer</option>
            <option value="admin">Admin</option>
            <option value="customer">Customer</option>
          </select>
          <select className={INPUT + " flex-1 sm:flex-none sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      <DataTable columns={columns} data={users} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(u) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setViewUser(u as unknown as UserData)}><Eye className="size-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => setEditUser(u as unknown as UserData)}><Pencil className="size-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete((u as unknown as UserData).id)}><Trash2 className="size-4 text-red-500" /></Button>
          </div>
        )}
      />

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create New User">
        <div className="space-y-4">
          <div><label className={LABEL}>Name *</label><Input placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className={LABEL}>Email *</label><Input type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className={LABEL}>Password *</label><Input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <div><label className={LABEL}>Phone</label><Input placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className={LABEL}>Role</label><select className={INPUT} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="client">Client</option><option value="field_sales_officer">Field Sales Officer</option><option value="admin">Admin</option><option value="customer">Customer</option></select></div>
            <div><label className={LABEL}>Commission Rate (%)</label><Input type="number" value={form.commissionRate} onChange={(e) => setForm({ ...form, commissionRate: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Create User</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!viewUser} onClose={() => setViewUser(null)} title="User Details">
        {viewUser && (
          <div className="space-y-3">
            {[["Name", viewUser.name], ["Email", viewUser.email], ["Phone", viewUser.phone || "-"], ["Role", viewUser.role], ["Status", viewUser.isActive ? "Active" : "Inactive"], ["Commission Rate", viewUser.commissionRate ? `${viewUser.commissionRate}%` : "-"], ["Employee ID", viewUser.employeeId || "-"], ["Department", viewUser.department || "-"], ["Joined", formatDate(viewUser.created_at || "")]].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50"><span className="text-sm text-muted-foreground">{label}</span><span className="text-sm font-medium">{value}</span></div>
            ))}
          </div>
        )}
      </Modal>

      <Modal open={!!editUser} onClose={() => setEditUser(null)} title="Edit User">
        {editUser && (
          <div className="space-y-4">
            <div><label className={LABEL}>Name</label><Input value={editUser.name} onChange={(e) => setEditUser({ ...editUser, name: e.target.value })} /></div>
            <div><label className={LABEL}>Email</label><Input value={editUser.email} onChange={(e) => setEditUser({ ...editUser, email: e.target.value })} /></div>
            <div><label className={LABEL}>Phone</label><Input value={editUser.phone || ""} onChange={(e) => setEditUser({ ...editUser, phone: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className={LABEL}>Role</label><select className={INPUT} value={editUser.role} onChange={(e) => setEditUser({ ...editUser, role: e.target.value })}><option value="client">Client</option><option value="field_sales_officer">Field Sales Officer</option><option value="admin">Admin</option><option value="customer">Customer</option></select></div>
              <div><label className={LABEL}>Commission Rate (%)</label><Input type="number" value={String(editUser.commissionRate || 0)} onChange={(e) => setEditUser({ ...editUser, commissionRate: Number(e.target.value) })} /></div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditUser(null)}>Cancel</Button>
              <Button onClick={handleEdit}>Save Changes</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
