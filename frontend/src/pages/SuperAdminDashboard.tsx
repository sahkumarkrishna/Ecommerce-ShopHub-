import { useEffect, useState, useCallback } from "react"
import StatCard from "@/components/dashboard/StatCard"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency, formatDate, formatDateTime } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import {
  Users,
  Briefcase,
  Truck,
  ShoppingCart,
  Package,
  DollarSign,
  TrendingUp,
  Plus,
  Eye,
  Pencil,
  Trash2,
  Ban,
  Check,
  X,
  CreditCard,
  Settings,
  Bell,
  BarChart3,
  Search,
  Download,
  AlertCircle,
  Activity,
} from "lucide-react"

type Tab = "overview" | "users" | "orders" | "products" | "returns" | "commissions" | "payments" | "customers" | "reports" | "settings" | "notifications"

const TABS: { key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "overview", label: "Overview", icon: BarChart3 },
  { key: "users", label: "Users", icon: Users },
  { key: "orders", label: "Orders", icon: ShoppingCart },
  { key: "products", label: "Products", icon: Package },
  { key: "returns", label: "Returns", icon: RotateCcwIcon },
  { key: "commissions", label: "Commissions", icon: CreditCard },
  { key: "payments", label: "Payments", icon: DollarSign },
  { key: "customers", label: "Customers", icon: Briefcase },
  { key: "reports", label: "Reports", icon: BarChart3 },
  { key: "settings", label: "Settings", icon: Settings },
  { key: "notifications", label: "Notifications", icon: Bell },
]

function RotateCcwIcon({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  )
}

interface OverviewData {
  overview: {
    totalUsers: number
    totalClients: number
    totalFSOs: number
    totalProducts: number
    totalOrders: number
    totalRevenue: number
    pendingCommissions: number
  }
  monthly: {
    orders: number
    revenue: number
    lastMonthOrders: number
    lastMonthRevenue: number
  }
  recentOrders: Array<{
    id: number
    orderNumber: string
    total: number
    status: string
    paymentStatus: string
    created_at: string
    customer?: { name: string } | null
    client?: { name: string; company?: string } | null
  }>
  ordersByStatus: Array<{ status: string; count: number }>
  usersByRole: Array<{ role: string; count: number }>
}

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

interface OrderData {
  id: number
  orderNumber: string
  total: number
  status: string
  paymentStatus: string
  created_at: string
  customer?: { name: string; phone?: string; email?: string } | null
  client?: { name: string; email?: string; company?: string } | null
  fieldSalesOfficer?: { name: string; email?: string } | null
}

interface ProductData {
  id: number
  name: string
  sku: string
  price: number
  stock: number
  status: string
  category: string
  owner?: { name: string; company?: string } | null
}

interface ReturnData {
  id: number
  returnNumber: string
  order_id: number
  type: string
  status: string
  reason: string
  totalRefundAmount: number
  created_at: string
  customer?: { name: string } | null
  order?: { orderNumber: string } | null
  items?: Array<{ name: string; quantity: number; price: number; reason?: string }> | null
}

interface CommissionData {
  id: number
  commissionAmount: number
  status: string
  created_at: string
  fieldSalesOfficer?: { name: string; employeeId?: string } | null
  client?: { name: string; company?: string } | null
  order?: { orderNumber: string; total?: number } | null
  customer?: { name: string } | null
}

interface PaymentData {
  id: number
  amount: number
  method: string
  status: string
  created_at: string
  order?: { orderNumber: string; total?: number } | null
  user?: { name: string } | null
  client?: { name: string; company?: string } | null
}

interface CustomerData {
  id: number
  name: string
  email: string
  phone?: string
  type?: string
  tier?: string
  status: string
  totalSpent?: number
  client?: { name: string; company?: string } | null
  fieldSalesOfficer?: { name: string } | null
}

interface NotificationData {
  id: number
  title: string
  message: string
  type: string
  isRead?: boolean
  created_at: string
  recipient?: { name: string; role?: string } | null
  sender?: { name: string } | null
}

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

interface CommissionStats {
  overview: Array<{ status: string; count: number; totalAmount: number }>
  byFSO: Array<{
    _id: number
    fso_name: string
    totalCommission: number
    pendingCommission: number
    paidCommission: number
    orderCount: number
  }>
  monthly: Array<{ year: number; month: number; totalCommission: number; count: number }>
}

const EMPTY_FORM_STYLES = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
const LABEL_STYLES = "block text-sm font-medium text-gray-700 mb-1"

export default function SuperAdminDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>("overview")

  return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Super Admin Dashboard</h1>
          <p className="text-sm text-muted-foreground">Manage your entire platform from one place</p>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
          {TABS.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                  activeTab === tab.key
                    ? "bg-white text-primary shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <Icon className="size-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            )
          })}
        </div>

        <div>
          {activeTab === "overview" && <OverviewTab />}
          {activeTab === "users" && <UsersTab />}
          {activeTab === "orders" && <OrdersTab />}
          {activeTab === "products" && <ProductsTab />}
          {activeTab === "returns" && <ReturnsTab />}
          {activeTab === "commissions" && <CommissionsTab />}
          {activeTab === "payments" && <PaymentsTab />}
          {activeTab === "customers" && <CustomersTab />}
          {activeTab === "reports" && <ReportsTab />}
          {activeTab === "settings" && <SettingsTab />}
          {activeTab === "notifications" && <NotificationsTab />}
        </div>
      </div>
  )
}

function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  )
}

function EmptyState({ message = "No data found" }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <AlertCircle className="mb-3 size-10 text-gray-300" />
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  )
}

// ============================================================
// OVERVIEW TAB
// ============================================================
function OverviewTab() {
  const [data, setData] = useState<OverviewData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetch() {
      try {
        const res = await api.get<{ data: OverviewData }>("/admin/dashboard")
        setData(res.data as any)
      } catch {
        setData({
          overview: { totalUsers: 1248, totalClients: 86, totalFSOs: 142, totalProducts: 320, totalOrders: 3847, totalRevenue: 1245000, pendingCommissions: 7 },
          monthly: { orders: 240, revenue: 345000, lastMonthOrders: 210, lastMonthRevenue: 298000 },
          recentOrders: [
            { id: 1001, orderNumber: "ORD-1001", total: 45000, status: "completed", paymentStatus: "paid", created_at: "2026-07-23", customer: { name: "Acme Corp" }, client: { name: "Rajesh Kumar", company: "Tech Solutions" } },
            { id: 1002, orderNumber: "ORD-1002", total: 28500, status: "processing", paymentStatus: "paid", created_at: "2026-07-23", customer: { name: "Global Traders" }, client: { name: "Priya Singh" } },
            { id: 1003, orderNumber: "ORD-1003", total: 67200, status: "shipped", paymentStatus: "paid", created_at: "2026-07-22", customer: { name: "Retail Plus" }, client: { name: "Amit Patel" } },
            { id: 1004, orderNumber: "ORD-1004", total: 12800, status: "pending", paymentStatus: "unpaid", created_at: "2026-07-22", customer: { name: "Metro Supplies" }, client: { name: "Neha Sharma" } },
            { id: 1005, orderNumber: "ORD-1005", total: 33600, status: "completed", paymentStatus: "paid", created_at: "2026-07-21", customer: { name: "Bright Industries" }, client: { name: "Vikram Mehta" } },
          ],
          ordersByStatus: [
            { status: "completed", count: 1820 },
            { status: "processing", count: 340 },
            { status: "shipped", count: 280 },
            { status: "pending", count: 190 },
            { status: "cancelled", count: 95 },
            { status: "delivered", count: 1122 },
          ],
          usersByRole: [
            { role: "customer", count: 890 },
            { role: "client", count: 86 },
            { role: "field_sales_officer", count: 142 },
            { role: "admin", count: 5 },
            { role: "super_admin", count: 1 },
          ],
        })
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [])

  if (loading) return <Spinner />
  if (!data) return <EmptyState />

  const o = data.overview
  const m = data.monthly
  const orderGrowth = m.lastMonthOrders > 0 ? (((m.orders - m.lastMonthOrders) / m.lastMonthOrders) * 100).toFixed(1) : "0"
  const revenueGrowth = m.lastMonthRevenue > 0 ? (((m.revenue - m.lastMonthRevenue) / m.lastMonthRevenue) * 100).toFixed(1) : "0"
  const maxStatusCount = Math.max(...data.ordersByStatus.map((s) => s.count), 1)

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Users" value={o.totalUsers} change="+12% this month" changeType="positive" icon={Users} iconBg="bg-violet-100" />
        <StatCard title="Active Clients" value={o.totalClients} change="+5 new" changeType="positive" icon={Briefcase} iconBg="bg-blue-100" />
        <StatCard title="Field Officers" value={o.totalFSOs} change="+8 this week" changeType="positive" icon={Truck} iconBg="bg-emerald-100" />
        <StatCard title="Total Revenue" value={formatCurrency(o.totalRevenue)} change={`${revenueGrowth}% vs last month`} changeType="positive" icon={DollarSign} iconBg="bg-amber-100" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard title="Total Orders" value={o.totalOrders} change={`${orderGrowth}% this month`} changeType="positive" icon={ShoppingCart} iconBg="bg-orange-100" />
        <StatCard title="Active Products" value={o.totalProducts} change="Platform catalog" changeType="neutral" icon={Package} iconBg="bg-cyan-100" />
        <StatCard title="Pending Commissions" value={o.pendingCommissions} change="Needs attention" changeType="negative" icon={AlertCircle} iconBg="bg-red-100" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="size-4 text-primary" />
              Recent Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.recentOrders.length === 0 ? (
              <EmptyState message="No recent orders" />
            ) : (
              <div className="space-y-3">
                {data.recentOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
                    <div>
                      <p className="text-sm font-medium">#{order.orderNumber} - {order.customer?.name || "Unknown"}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(order.created_at)} · {order.client?.name || ""}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{formatCurrency(order.total)}</p>
                      <StatusBadge status={order.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="size-4 text-primary" />
              Orders by Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.ordersByStatus.length === 0 ? (
              <EmptyState message="No order data" />
            ) : (
              <div className="space-y-3">
                {data.ordersByStatus.map((s) => (
                  <div key={s.status} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="capitalize font-medium">{s.status.replace(/_/g, " ")}</span>
                      <span className="text-muted-foreground">{s.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${(s.count / maxStatusCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="size-4 text-primary" />
            Users by Role
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.usersByRole.length === 0 ? (
            <EmptyState message="No user data" />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {data.usersByRole.map((r) => (
                <div key={r.role} className="rounded-xl border border-gray-100 p-4 text-center">
                  <p className="text-2xl font-bold">{r.count}</p>
                  <p className="text-xs text-muted-foreground capitalize mt-1">{r.role.replace(/_/g, " ")}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// USERS TAB
// ============================================================
function UsersTab() {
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
      const res = await api.get<{ data: UserData[]; total: number; totalPages: number; currentPage: number }>(`/admin/users?${params.toString()}`)
      setUsers(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setUsers([
        { id: 1, name: "Rajesh Kumar", email: "rajesh@techsolutions.com", phone: "+91 9876543210", role: "client", isActive: true, commissionRate: 5, created_at: "2026-01-15" },
        { id: 2, name: "Priya Singh", email: "priya@global.com", phone: "+91 9876543211", role: "field_sales_officer", isActive: true, created_at: "2026-02-20" },
        { id: 3, name: "Amit Patel", email: "amit@retail.com", phone: "+91 9876543212", role: "client", isActive: true, commissionRate: 3, created_at: "2026-03-10" },
        { id: 4, name: "Neha Sharma", email: "neha@admin.com", phone: "+91 9876543213", role: "admin", isActive: true, created_at: "2026-01-01" },
        { id: 5, name: "Vikram Mehta", email: "vikram@metro.com", phone: "+91 9876543214", role: "client", isActive: false, commissionRate: 4, created_at: "2026-04-05" },
      ])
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
      const msg = e instanceof Error ? e.message : "Failed to create user"
      toast(msg, "error")
    }
  }

  const handleEdit = async () => {
    if (!editUser) return
    try {
      const updates: Record<string, unknown> = { name: editUser.name, email: editUser.email, phone: editUser.phone, role: editUser.role, commissionRate: editUser.commissionRate }
      await api.put(`/admin/users/${editUser.id}`, updates)
      toast("User updated", "success")
      setEditUser(null)
      fetchUsers()
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to update user"
      toast(msg, "error")
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this user?")) return
    try {
      await api.delete(`/admin/users/${id}`)
      toast("User deleted", "success")
      fetchUsers()
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to delete user"
      toast(msg, "error")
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
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search users..."
            className="pl-9 h-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && setPage(1)}
          />
        </div>
        <select className={EMPTY_FORM_STYLES + " w-auto"} value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1) }}>
          <option value="">All Roles</option>
          <option value="client">Client</option>
          <option value="field_sales_officer">Field Sales Officer</option>
          <option value="admin">Admin</option>
          <option value="customer">Customer</option>
        </select>
        <select className={EMPTY_FORM_STYLES + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <Button size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="size-4" /> Create User
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={users}
        total={total}
        totalPages={totalPages}
        currentPage={page}
        onPageChange={setPage}
        loading={loading}
        actions={(u) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setViewUser(u as unknown as UserData)}>
              <Eye className="size-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setEditUser(u as unknown as UserData)}>
              <Pencil className="size-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete((u as unknown as UserData).id)}>
              <Trash2 className="size-4 text-red-500" />
            </Button>
          </div>
        )}
      />

      {/* Create User Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create New User">
        <div className="space-y-4">
          <div>
            <label className={LABEL_STYLES}>Name *</label>
            <Input placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className={LABEL_STYLES}>Email *</label>
            <Input type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className={LABEL_STYLES}>Password *</label>
            <Input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div>
            <label className={LABEL_STYLES}>Phone</label>
            <Input placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LABEL_STYLES}>Role</label>
              <select className={EMPTY_FORM_STYLES} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="client">Client</option>
                <option value="field_sales_officer">Field Sales Officer</option>
                <option value="admin">Admin</option>
                <option value="customer">Customer</option>
              </select>
            </div>
            <div>
              <label className={LABEL_STYLES}>Commission Rate (%)</label>
              <Input type="number" value={form.commissionRate} onChange={(e) => setForm({ ...form, commissionRate: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Create User</Button>
          </div>
        </div>
      </Modal>

      {/* View User Modal */}
      <Modal open={!!viewUser} onClose={() => setViewUser(null)} title="User Details">
        {viewUser && (
          <div className="space-y-3">
            {[
              ["Name", viewUser.name],
              ["Email", viewUser.email],
              ["Phone", viewUser.phone || "-"],
              ["Role", viewUser.role],
              ["Status", viewUser.isActive ? "Active" : "Inactive"],
              ["Commission Rate", viewUser.commissionRate ? `${viewUser.commissionRate}%` : "-"],
              ["Employee ID", viewUser.employeeId || "-"],
              ["Department", viewUser.department || "-"],
              ["Joined", formatDate(viewUser.created_at || "")],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50">
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className="text-sm font-medium">{value}</span>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Edit User Modal */}
      <Modal open={!!editUser} onClose={() => setEditUser(null)} title="Edit User">
        {editUser && (
          <div className="space-y-4">
            <div>
              <label className={LABEL_STYLES}>Name</label>
              <Input value={editUser.name} onChange={(e) => setEditUser({ ...editUser, name: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_STYLES}>Email</label>
              <Input value={editUser.email} onChange={(e) => setEditUser({ ...editUser, email: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_STYLES}>Phone</label>
              <Input value={editUser.phone || ""} onChange={(e) => setEditUser({ ...editUser, phone: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={LABEL_STYLES}>Role</label>
                <select className={EMPTY_FORM_STYLES} value={editUser.role} onChange={(e) => setEditUser({ ...editUser, role: e.target.value })}>
                  <option value="client">Client</option>
                  <option value="field_sales_officer">Field Sales Officer</option>
                  <option value="admin">Admin</option>
                  <option value="customer">Customer</option>
                </select>
              </div>
              <div>
                <label className={LABEL_STYLES}>Commission Rate (%)</label>
                <Input type="number" value={String(editUser.commissionRate || 0)} onChange={(e) => setEditUser({ ...editUser, commissionRate: Number(e.target.value) })} />
              </div>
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

// ============================================================
// ORDERS TAB
// ============================================================
function OrdersTab() {
  const [orders, setOrders] = useState<OrderData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [paymentFilter, setPaymentFilter] = useState("")
  const [viewOrder, setViewOrder] = useState<OrderData | null>(null)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      if (paymentFilter) params.set("paymentStatus", paymentFilter)
      const res = await api.get<{ data: OrderData[]; total: number; totalPages: number }>(`/admin/orders?${params.toString()}`)
      setOrders(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setOrders([
        { id: 1001, orderNumber: "ORD-1001", total: 45000, status: "completed", paymentStatus: "paid", created_at: "2026-07-23", customer: { name: "Acme Corp" }, client: { name: "Rajesh Kumar" } },
        { id: 1002, orderNumber: "ORD-1002", total: 28500, status: "processing", paymentStatus: "paid", created_at: "2026-07-23", customer: { name: "Global Traders" }, client: { name: "Priya Singh" } },
        { id: 1003, orderNumber: "ORD-1003", total: 67200, status: "shipped", paymentStatus: "paid", created_at: "2026-07-22", customer: { name: "Retail Plus" }, client: { name: "Amit Patel" } },
        { id: 1004, orderNumber: "ORD-1004", total: 12800, status: "pending", paymentStatus: "unpaid", created_at: "2026-07-22", customer: { name: "Metro Supplies" }, client: { name: "Neha Sharma" } },
        { id: 1005, orderNumber: "ORD-1005", total: 33600, status: "cancelled", paymentStatus: "refunded", created_at: "2026-07-21", customer: { name: "Bright Industries" }, client: { name: "Vikram Mehta" } },
      ])
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, paymentFilter])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const columns: Column<OrderData>[] = [
    { key: "orderNumber", label: "Order #", render: (o) => <span className="font-medium">{o.orderNumber}</span> },
    { key: "customer", label: "Customer", render: (o) => o.customer?.name || "-" },
    { key: "client", label: "Client", render: (o) => o.client?.name || "-" },
    { key: "total", label: "Total", render: (o) => <span className="font-semibold">{formatCurrency(o.total)}</span> },
    { key: "status", label: "Status", render: (o) => <StatusBadge status={o.status} /> },
    { key: "paymentStatus", label: "Payment", render: (o) => <StatusBadge status={o.paymentStatus} /> },
    { key: "created_at", label: "Date", render: (o) => formatDate(o.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search by order number..."
            className="pl-9 h-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && setPage(1)}
          />
        </div>
        <select className={EMPTY_FORM_STYLES + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select className={EMPTY_FORM_STYLES + " w-auto"} value={paymentFilter} onChange={(e) => { setPaymentFilter(e.target.value); setPage(1) }}>
          <option value="">All Payments</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
          <option value="partially_paid">Partially Paid</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={orders}
        total={total}
        totalPages={totalPages}
        currentPage={page}
        onPageChange={setPage}
        loading={loading}
        actions={(o) => (
          <Button variant="ghost" size="icon" onClick={() => setViewOrder(o as unknown as OrderData)}>
            <Eye className="size-4" />
          </Button>
        )}
      />

      <Modal open={!!viewOrder} onClose={() => setViewOrder(null)} title="Order Details" size="lg">
        {viewOrder && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {[
                ["Order Number", viewOrder.orderNumber],
                ["Status", viewOrder.status],
                ["Payment Status", viewOrder.paymentStatus],
                ["Total", formatCurrency(viewOrder.total)],
                ["Customer", viewOrder.customer?.name || "-"],
                ["Client", viewOrder.client?.name || "-"],
                ["Client Company", viewOrder.client?.company || "-"],
                ["FSO", viewOrder.fieldSalesOfficer?.name || "-"],
                ["Date", formatDateTime(viewOrder.created_at)],
              ].map(([label, value]) => (
                <div key={label} className="space-y-1">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-sm font-medium">{value}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

// ============================================================
// PRODUCTS TAB
// ============================================================
function ProductsTab() {
  const [products, setProducts] = useState<ProductData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("")
  const [viewProduct, setViewProduct] = useState<ProductData | null>(null)
  const [statusModal, setStatusModal] = useState<ProductData | null>(null)
  const [statusAction, setStatusAction] = useState<"active" | "inactive" | "archived">("active")
  const [statusReason, setStatusReason] = useState("")

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      if (categoryFilter) params.set("category", categoryFilter)
      const res = await api.get<{ data: ProductData[]; total: number; totalPages: number }>(`/admin/products?${params.toString()}`)
      setProducts(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setProducts([
        { id: 1, name: "Industrial Widget A", sku: "IWA-001", price: 1250, stock: 150, status: "active", category: "Industrial", owner: { name: "Rajesh Kumar" } },
        { id: 2, name: "Premium Valve Set", sku: "PVS-002", price: 3400, stock: 45, status: "active", category: "Plumbing", owner: { name: "Amit Patel" } },
        { id: 3, name: "Copper Pipe 1inch", sku: "CP-003", price: 450, stock: 300, status: "active", category: "Plumbing", owner: { name: "Neha Sharma" } },
        { id: 4, name: "Safety Helmet Pro", sku: "SHP-004", price: 890, stock: 0, status: "inactive", category: "Safety", owner: { name: "Vikram Mehta" } },
        { id: 5, name: "LED Work Light", sku: "LWL-005", price: 2100, stock: 80, status: "pending", category: "Electrical", owner: { name: "Rajesh Kumar" } },
      ])
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, categoryFilter])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  const handleUpdateStatus = async () => {
    if (!statusModal) return
    try {
      await api.put(`/admin/products/${statusModal.id}/status`, { status: statusAction, reason: statusReason })
      toast(`Product ${statusAction === "active" ? "approved" : "updated"}`, "success")
      setStatusModal(null)
      setStatusReason("")
      fetchProducts()
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to update product status"
      toast(msg, "error")
    }
  }

  const columns: Column<ProductData>[] = [
    { key: "name", label: "Name", render: (p) => <span className="font-medium">{p.name}</span> },
    { key: "sku", label: "SKU", render: (p) => <span className="font-mono text-xs">{p.sku}</span> },
    { key: "price", label: "Price", render: (p) => formatCurrency(p.price) },
    { key: "stock", label: "Stock", render: (p) => (
      <span className={p.stock === 0 ? "text-red-500 font-medium" : p.stock < 20 ? "text-amber-500 font-medium" : ""}>
        {p.stock}
      </span>
    )},
    { key: "status", label: "Status", render: (p) => <StatusBadge status={p.status} /> },
    { key: "category", label: "Category" },
    { key: "owner", label: "Owner", render: (p) => p.owner?.name || "-" },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search products..."
            className="pl-9 h-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && setPage(1)}
          />
        </div>
        <select className={EMPTY_FORM_STYLES + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="pending">Pending</option>
          <option value="archived">Archived</option>
        </select>
        <select className={EMPTY_FORM_STYLES + " w-auto"} value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1) }}>
          <option value="">All Categories</option>
          <option value="Industrial">Industrial</option>
          <option value="Plumbing">Plumbing</option>
          <option value="Safety">Safety</option>
          <option value="Electrical">Electrical</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={products}
        total={total}
        totalPages={totalPages}
        currentPage={page}
        onPageChange={setPage}
        loading={loading}
        actions={(p) => {
          const prod = p as unknown as ProductData
          return (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => setViewProduct(prod)}>
                <Eye className="size-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => { setStatusModal(prod); setStatusAction("active") }}>
                <Check className="size-4 text-emerald-500" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => { setStatusModal(prod); setStatusAction("inactive") }}>
                <Ban className="size-4 text-red-500" />
              </Button>
            </div>
          )
        }}
      />

      {/* View Product Modal */}
      <Modal open={!!viewProduct} onClose={() => setViewProduct(null)} title="Product Details">
        {viewProduct && (
          <div className="space-y-3">
            {[
              ["Name", viewProduct.name],
              ["SKU", viewProduct.sku],
              ["Price", formatCurrency(viewProduct.price)],
              ["Stock", String(viewProduct.stock)],
              ["Status", viewProduct.status],
              ["Category", viewProduct.category || "-"],
              ["Owner", viewProduct.owner?.name || "-"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50">
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className="text-sm font-medium">{value}</span>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Update Status Modal */}
      <Modal open={!!statusModal} onClose={() => { setStatusModal(null); setStatusReason("") }} title={`Update Product Status`}>
        {statusModal && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Update status for <span className="font-medium text-foreground">{statusModal.name}</span>
            </p>
            <div>
              <label className={LABEL_STYLES}>New Status</label>
              <select className={EMPTY_FORM_STYLES} value={statusAction} onChange={(e) => setStatusAction(e.target.value as typeof statusAction)}>
                <option value="active">Active (Approve)</option>
                <option value="inactive">Inactive (Reject)</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label className={LABEL_STYLES}>Reason (optional)</label>
              <Input placeholder="Reason for status change..." value={statusReason} onChange={(e) => setStatusReason(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => { setStatusModal(null); setStatusReason("") }}>Cancel</Button>
              <Button onClick={handleUpdateStatus} variant={statusAction === "active" ? "default" : "destructive"}>
                {statusAction === "active" ? "Approve" : statusAction === "inactive" ? "Reject" : "Archive"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

// ============================================================
// RETURNS TAB
// ============================================================
function ReturnsTab() {
  const [returns, setReturns] = useState<ReturnData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [viewReturn, setViewReturn] = useState<ReturnData | null>(null)
  const [rejectModal, setRejectModal] = useState<ReturnData | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [refundAmount, setRefundAmount] = useState("")

  const fetchReturns = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: ReturnData[]; total: number; totalPages: number }>(`/returns?${params.toString()}`)
      setReturns(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setReturns([
        { id: 1, returnNumber: "RET-001", order_id: 1001, type: "return", status: "pending", reason: "Defective product", totalRefundAmount: 4500, created_at: "2026-07-22", customer: { name: "Acme Corp" }, order: { orderNumber: "ORD-1001" } },
        { id: 2, returnNumber: "RET-002", order_id: 1002, type: "refund", status: "approved", reason: "Wrong item delivered", totalRefundAmount: 8200, created_at: "2026-07-21", customer: { name: "Global Traders" }, order: { orderNumber: "ORD-1002" } },
        { id: 3, returnNumber: "RET-003", order_id: 1003, type: "return", status: "return_received", reason: "Damaged in transit", totalRefundAmount: 3100, created_at: "2026-07-20", customer: { name: "Retail Plus" }, order: { orderNumber: "ORD-1003" } },
        { id: 4, returnNumber: "RET-004", order_id: 1004, type: "return", status: "refund_processed", reason: "Quality issue", totalRefundAmount: 5600, created_at: "2026-07-19", customer: { name: "Metro Supplies" }, order: { orderNumber: "ORD-1004" } },
        { id: 5, returnNumber: "RET-005", order_id: 1005, type: "refund", status: "rejected", reason: "Change of mind", totalRefundAmount: 2200, created_at: "2026-07-18", customer: { name: "Bright Industries" }, order: { orderNumber: "ORD-1005" } },
      ])
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => { fetchReturns() }, [fetchReturns])

  const handleReturnAction = async (id: number, action: "approve" | "reject" | "receive" | "process-refund" | "complete", body?: Record<string, unknown>) => {
    try {
      const endpoint = `/returns/${id}/${action}`
      if (action === "reject") {
        await api.put(endpoint, body)
      } else {
        await api.put(endpoint, body || {})
      }
      toast(`Return ${action.replace(/-/g, " ")} successfully`, "success")
      fetchReturns()
      setViewReturn(null)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : `Failed to ${action}`
      toast(msg, "error")
    }
  }

  const getActionsForStatus = (ret: ReturnData) => {
    switch (ret.status) {
      case "pending":
        return (
          <>
            <Button size="xs" variant="outline" onClick={() => handleReturnAction(ret.id, "approve")}>
              <Check className="size-3" /> Approve
            </Button>
            <Button size="xs" variant="outline" onClick={() => { setRejectModal(ret); setRejectReason("") }}>
              <X className="size-3" /> Reject
            </Button>
          </>
        )
      case "approved":
      case "return_shipped":
        return (
          <Button size="xs" variant="outline" onClick={() => handleReturnAction(ret.id, "receive")}>
            <Package className="size-3" /> Receive
          </Button>
        )
      case "return_received":
        return (
          <Button size="xs" variant="outline" onClick={() => { setViewReturn(ret); setRefundAmount(String(ret.totalRefundAmount)) }}>
            <CreditCard className="size-3" /> Process Refund
          </Button>
        )
      case "refund_processed":
        return (
          <Button size="xs" variant="outline" onClick={() => handleReturnAction(ret.id, "complete")}>
            <Check className="size-3" /> Complete
          </Button>
        )
      default:
        return null
    }
  }

  const columns: Column<ReturnData>[] = [
    { key: "returnNumber", label: "Return #", render: (r) => <span className="font-medium">{r.returnNumber}</span> },
    { key: "order_id", label: "Order #", render: (r) => r.order?.orderNumber || `#${r.order_id}` },
    { key: "customer", label: "Customer", render: (r) => r.customer?.name || "-" },
    { key: "type", label: "Type", render: (r) => <StatusBadge status={r.type} /> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "totalRefundAmount", label: "Refund", render: (r) => formatCurrency(r.totalRefundAmount) },
    { key: "created_at", label: "Date", render: (r) => formatDate(r.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search returns..."
            className="pl-9 h-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && setPage(1)}
          />
        </div>
        <select className={EMPTY_FORM_STYLES + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="return_shipped">Return Shipped</option>
          <option value="return_received">Return Received</option>
          <option value="refund_processed">Refund Processed</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={returns}
        total={total}
        totalPages={totalPages}
        currentPage={page}
        onPageChange={setPage}
        loading={loading}
        actions={(r) => {
          const ret = r as unknown as ReturnData
          return (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => setViewReturn(ret)}>
                <Eye className="size-4" />
              </Button>
              {getActionsForStatus(ret)}
            </div>
          )
        }}
      />

      {/* View Return Modal */}
      <Modal open={!!viewReturn} onClose={() => { setViewReturn(null); setRefundAmount("") }} title="Return Details" size="lg">
        {viewReturn && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {[
                ["Return #", viewReturn.returnNumber],
                ["Order #", viewReturn.order?.orderNumber || `#${viewReturn.order_id}`],
                ["Customer", viewReturn.customer?.name || "-"],
                ["Type", viewReturn.type],
                ["Status", viewReturn.status],
                ["Reason", viewReturn.reason],
                ["Refund Amount", formatCurrency(viewReturn.totalRefundAmount)],
                ["Date", formatDateTime(viewReturn.created_at)],
              ].map(([label, value]) => (
                <div key={label} className="space-y-1">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-sm font-medium">{value}</p>
                </div>
              ))}
            </div>

            {viewReturn.status === "return_received" && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-medium text-amber-800 mb-2">Process Refund</p>
                <div className="flex items-end gap-3">
                  <div className="flex-1">
                    <label className={LABEL_STYLES}>Refund Amount</label>
                    <Input type="number" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} />
                  </div>
                  <Button onClick={() => {
                    handleReturnAction(viewReturn.id, "process-refund", { refundAmount: Number(refundAmount) })
                    setViewReturn(null)
                  }}>
                    Process Refund
                  </Button>
                </div>
              </div>
            )}

            {viewReturn.items && viewReturn.items.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2">Items</h4>
                <div className="space-y-2">
                  {viewReturn.items.map((item, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg bg-gray-50 p-3 text-sm">
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">Qty: {item.quantity} × {formatCurrency(item.price)}</p>
                      </div>
                      <p className="font-medium">{formatCurrency(item.price * item.quantity)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reject Return Modal */}
      <Modal open={!!rejectModal} onClose={() => { setRejectModal(null); setRejectReason("") }} title="Reject Return" size="sm">
        {rejectModal && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Reject return request <span className="font-medium text-foreground">{rejectModal.returnNumber}</span>?
            </p>
            <div>
              <label className={LABEL_STYLES}>Rejection Reason *</label>
              <Input placeholder="Enter rejection reason..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => { setRejectModal(null); setRejectReason("") }}>Cancel</Button>
              <Button
                variant="destructive"
                disabled={!rejectReason.trim()}
                onClick={() => {
                  handleReturnAction(rejectModal.id, "reject", { rejectionReason: rejectReason })
                  setRejectModal(null)
                }}
              >
                Reject Return
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

// ============================================================
// COMMISSIONS TAB
// ============================================================
function CommissionsTab() {
  const [commissions, setCommissions] = useState<CommissionData[]>([])
  const [stats, setStats] = useState<CommissionStats | null>(null)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState("")
  const [viewCommission, setViewCommission] = useState<CommissionData | null>(null)
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter) params.set("status", statusFilter)
      const [commRes, statsRes] = await Promise.all([
        api.get<{ data: CommissionData[]; total: number; totalPages: number }>(`/admin/commissions?${params.toString()}`),
        api.get<{ data: CommissionStats }>("/admin/commissions/stats"),
      ])
      setCommissions(commRes.data as any)
      setTotal(commRes.total)
      setTotalPages(commRes.totalPages)
      setStats(statsRes.data as any)
    } catch {
      setCommissions([
        { id: 1, commissionAmount: 2250, status: "pending", created_at: "2026-07-23", fieldSalesOfficer: { name: "Priya Singh", employeeId: "FSO-001" }, client: { name: "Rajesh Kumar" }, order: { orderNumber: "ORD-1001" }, customer: { name: "Acme Corp" } },
        { id: 2, commissionAmount: 1425, status: "approved", created_at: "2026-07-22", fieldSalesOfficer: { name: "Amit Verma", employeeId: "FSO-002" }, client: { name: "Amit Patel" }, order: { orderNumber: "ORD-1002" }, customer: { name: "Global Traders" } },
        { id: 3, commissionAmount: 3360, status: "paid", created_at: "2026-07-21", fieldSalesOfficer: { name: "Priya Singh", employeeId: "FSO-001" }, client: { name: "Neha Sharma" }, order: { orderNumber: "ORD-1003" }, customer: { name: "Retail Plus" } },
        { id: 4, commissionAmount: 640, status: "pending", created_at: "2026-07-20", fieldSalesOfficer: { name: "Sanjay Rao", employeeId: "FSO-003" }, client: { name: "Vikram Mehta" }, order: { orderNumber: "ORD-1004" }, customer: { name: "Metro Supplies" } },
        { id: 5, commissionAmount: 1680, status: "rejected", created_at: "2026-07-19", fieldSalesOfficer: { name: "Amit Verma", employeeId: "FSO-002" }, client: { name: "Rajesh Kumar" }, order: { orderNumber: "ORD-1005" }, customer: { name: "Bright Industries" } },
      ])
      setTotal(5)
      setTotalPages(1)
      setStats({
        overview: [
          { status: "pending", count: 2, totalAmount: 2890 },
          { status: "approved", count: 1, totalAmount: 1425 },
          { status: "paid", count: 3, totalAmount: 10080 },
          { status: "rejected", count: 1, totalAmount: 1680 },
        ],
        byFSO: [
          { _id: 1, fso_name: "Priya Singh", totalCommission: 5610, pendingCommission: 2250, paidCommission: 3360, orderCount: 8 },
          { _id: 2, fso_name: "Amit Verma", totalCommission: 3105, pendingCommission: 0, paidCommission: 1425, orderCount: 5 },
          { _id: 3, fso_name: "Sanjay Rao", totalCommission: 640, pendingCommission: 640, paidCommission: 0, orderCount: 2 },
        ],
        monthly: [
          { year: 2026, month: 5, totalCommission: 8200, count: 12 },
          { year: 2026, month: 6, totalCommission: 11400, count: 18 },
          { year: 2026, month: 7, totalCommission: 6095, count: 7 },
        ],
      })
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter])

  useEffect(() => { fetchData() }, [fetchData])

  const handleCommissionAction = async (id: number, action: "approve" | "reject" | "pay", body?: Record<string, unknown>) => {
    try {
      if (action === "approve") await api.put(`/admin/commissions/${id}/approve`, body || {})
      else if (action === "reject") await api.put(`/admin/commissions/${id}/reject`, body || {})
      else if (action === "pay") await api.put(`/admin/commissions/${id}/pay`, body || {})
      toast(`Commission ${action}d successfully`, "success")
      fetchData()
      setViewCommission(null)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : `Failed to ${action} commission`
      toast(msg, "error")
    }
  }

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
  }

  const columns: Column<CommissionData>[] = [
    { key: "fieldSalesOfficer", label: "FSO", render: (c) => c.fieldSalesOfficer?.name || "-" },
    { key: "order", label: "Order #", render: (c) => c.order?.orderNumber || "-" },
    { key: "customer", label: "Customer", render: (c) => c.customer?.name || "-" },
    { key: "commissionAmount", label: "Amount", render: (c) => <span className="font-semibold">{formatCurrency(c.commissionAmount)}</span> },
    { key: "status", label: "Status", render: (c) => <StatusBadge status={c.status} /> },
    { key: "created_at", label: "Date", render: (c) => formatDate(c.created_at) },
  ]

  const maxMonthly = stats ? Math.max(...stats.monthly.map((m) => m.totalCommission), 1) : 1

  return (
    <div className="space-y-6">
      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.overview.map((s) => (
            <StatCard
              key={s.status}
              title={s.status.charAt(0).toUpperCase() + s.status.slice(1)}
              value={formatCurrency(s.totalAmount)}
              change={`${s.count} entries`}
              changeType={s.status === "pending" ? "negative" : s.status === "paid" ? "positive" : "neutral"}
              icon={CreditCard}
              iconBg={s.status === "pending" ? "bg-amber-100" : s.status === "paid" ? "bg-emerald-100" : s.status === "approved" ? "bg-blue-100" : "bg-red-100"}
            />
          ))}
        </div>
      )}

      {stats && stats.monthly.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="size-4 text-primary" />
              Monthly Commissions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.monthly.map((m) => (
                <div key={`${m.year}-${m.month}`} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{new Date(m.year, m.month - 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
                    <span className="text-muted-foreground">{formatCurrency(m.totalCommission)} ({m.count} entries)</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${(m.totalCommission / maxMonthly) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <select className={EMPTY_FORM_STYLES + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="paid">Paid</option>
            <option value="rejected">Rejected</option>
          </select>
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{selectedIds.length} selected</span>
              <Button size="xs" variant="outline" onClick={async () => {
                try {
                  await api.put("/commissions/bulk-approve", { ids: selectedIds })
                    toast("Commissions approved", "success")
                  setSelectedIds([])
                  fetchData()
                } catch (e: unknown) {
                  const msg = e instanceof Error ? e.message : "Failed"
                  toast(msg, "error")
                }
              }}>
                <Check className="size-3" /> Bulk Approve
              </Button>
              <Button size="xs" variant="outline" onClick={async () => {
                try {
                  await api.put("/commissions/bulk-pay", { ids: selectedIds })
                    toast("Commissions paid", "success")
                  setSelectedIds([])
                  fetchData()
                } catch (e: unknown) {
                  const msg = e instanceof Error ? e.message : "Failed"
                  toast(msg, "error")
                }
              }}>
                <CreditCard className="size-3" /> Bulk Pay
              </Button>
            </div>
          )}
        </div>

        <DataTable
          columns={columns}
          data={commissions}
          total={total}
          totalPages={totalPages}
          currentPage={page}
          onPageChange={setPage}
          loading={loading}
          actions={(c) => {
            const comm = c as unknown as CommissionData
            return (
              <div className="flex items-center justify-end gap-1">
                {comm.status === "pending" && (
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(comm.id)}
                    onChange={() => toggleSelect(comm.id)}
                    className="size-3.5 rounded border-gray-300"
                  />
                )}
                <Button variant="ghost" size="icon" onClick={() => setViewCommission(comm)}>
                  <Eye className="size-4" />
                </Button>
                {comm.status === "pending" && (
                  <>
                    <Button variant="ghost" size="icon" onClick={() => handleCommissionAction(comm.id, "approve")}>
                      <Check className="size-4 text-emerald-500" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleCommissionAction(comm.id, "reject", { reason: "Rejected by admin" })}>
                      <Ban className="size-4 text-red-500" />
                    </Button>
                  </>
                )}
                {comm.status === "approved" && (
                  <Button variant="ghost" size="icon" onClick={() => handleCommissionAction(comm.id, "pay")}>
                    <CreditCard className="size-4 text-blue-500" />
                  </Button>
                )}
              </div>
            )
          }}
        />
      </div>

      <Modal open={!!viewCommission} onClose={() => setViewCommission(null)} title="Commission Details">
        {viewCommission && (
          <div className="space-y-3">
            {[
              ["FSO", viewCommission.fieldSalesOfficer?.name || "-"],
              ["FSO Employee ID", viewCommission.fieldSalesOfficer?.employeeId || "-"],
              ["Client", viewCommission.client?.name || "-"],
              ["Order #", viewCommission.order?.orderNumber || "-"],
              ["Customer", viewCommission.customer?.name || "-"],
              ["Amount", formatCurrency(viewCommission.commissionAmount)],
              ["Status", viewCommission.status],
              ["Date", formatDateTime(viewCommission.created_at)],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50">
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className="text-sm font-medium">{value}</span>
              </div>
            ))}
            <div className="flex justify-end gap-2 pt-2">
              {viewCommission.status === "pending" && (
                <>
                  <Button variant="outline" onClick={() => handleCommissionAction(viewCommission.id, "reject", { reason: "Rejected by admin" })}>
                    Reject
                  </Button>
                  <Button onClick={() => handleCommissionAction(viewCommission.id, "approve")}>
                    Approve
                  </Button>
                </>
              )}
              {viewCommission.status === "approved" && (
                <Button onClick={() => handleCommissionAction(viewCommission.id, "pay")}>
                  Mark as Paid
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

// ============================================================
// PAYMENTS TAB
// ============================================================
function PaymentsTab() {
  const [payments, setPayments] = useState<PaymentData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState("")

  const fetchPayments = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: PaymentData[]; total: number; totalPages: number }>(`/admin/payments?${params.toString()}`)
      setPayments(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setPayments([
        { id: 1, amount: 45000, method: "stripe", status: "completed", created_at: "2026-07-23", order: { orderNumber: "ORD-1001" }, user: { name: "Acme Corp" }, client: { name: "Rajesh Kumar" } },
        { id: 2, amount: 28500, method: "bank_transfer", status: "completed", created_at: "2026-07-22", order: { orderNumber: "ORD-1002" }, user: { name: "Global Traders" }, client: { name: "Priya Singh" } },
        { id: 3, amount: 67200, method: "stripe", status: "pending", created_at: "2026-07-21", order: { orderNumber: "ORD-1003" }, user: { name: "Retail Plus" }, client: { name: "Amit Patel" } },
        { id: 4, amount: 12800, method: "cod", status: "completed", created_at: "2026-07-20", order: { orderNumber: "ORD-1004" }, user: { name: "Metro Supplies" }, client: { name: "Neha Sharma" } },
        { id: 5, amount: 33600, method: "stripe", status: "refunded", created_at: "2026-07-19", order: { orderNumber: "ORD-1005" }, user: { name: "Bright Industries" }, client: { name: "Vikram Mehta" } },
      ])
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter])

  useEffect(() => { fetchPayments() }, [fetchPayments])

  const columns: Column<PaymentData>[] = [
    { key: "id", label: "Payment ID", render: (p) => <span className="font-mono text-xs">PAY-{String(p.id).padStart(4, "0")}</span> },
    { key: "order", label: "Order #", render: (p) => p.order?.orderNumber || "-" },
    { key: "amount", label: "Amount", render: (p) => <span className="font-semibold">{formatCurrency(p.amount)}</span> },
    { key: "method", label: "Method", render: (p) => (
      <span className="inline-flex items-center gap-1 text-sm capitalize">
        <CreditCard className="size-3 text-gray-400" />
        {String(p.method).replace(/_/g, " ")}
      </span>
    )},
    { key: "status", label: "Status", render: (p) => <StatusBadge status={p.status} /> },
    { key: "created_at", label: "Date", render: (p) => formatDate(p.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select className={EMPTY_FORM_STYLES + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
        <Button size="sm" variant="outline">
          <Download className="size-4" /> Export
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={payments}
        total={total}
        totalPages={totalPages}
        currentPage={page}
        onPageChange={setPage}
        loading={loading}
      />
    </div>
  )
}

// ============================================================
// CUSTOMERS TAB
// ============================================================
function CustomersTab() {
  const [customers, setCustomers] = useState<CustomerData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [viewCustomer, setViewCustomer] = useState<CustomerData | null>(null)

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: CustomerData[]; total: number; totalPages: number }>(`/admin/customers?${params.toString()}`)
      setCustomers(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setCustomers([
        { id: 1, name: "Acme Corp", email: "info@acme.com", phone: "+91 9876543220", type: "business", tier: "gold", status: "active", totalSpent: 450000, client: { name: "Rajesh Kumar", company: "Tech Solutions" } },
        { id: 2, name: "Global Traders", email: "contact@global.com", phone: "+91 9876543221", type: "business", tier: "platinum", status: "active", totalSpent: 890000, client: { name: "Priya Singh" } },
        { id: 3, name: "Retail Plus", email: "orders@retail.com", phone: "+91 9876543222", type: "retail", tier: "silver", status: "active", totalSpent: 210000, client: { name: "Amit Patel" } },
        { id: 4, name: "Metro Supplies", email: "hello@metro.com", phone: "+91 9876543223", type: "business", tier: "bronze", status: "inactive", totalSpent: 56000, client: { name: "Neha Sharma" } },
        { id: 5, name: "Bright Industries", email: "info@bright.com", phone: "+91 9876543224", type: "industrial", tier: "gold", status: "active", totalSpent: 340000, client: { name: "Vikram Mehta" } },
      ])
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => { fetchCustomers() }, [fetchCustomers])

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this customer?")) return
    try {
      await api.delete(`/admin/customers/${id}`)
      toast("Customer deleted", "success")
      fetchCustomers()
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to delete"
      toast(msg, "error")
    }
  }

  const columns: Column<CustomerData>[] = [
    { key: "name", label: "Name", render: (c) => (
      <div className="flex items-center gap-2">
        <div className="flex size-8 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-600">
          {c.name?.charAt(0).toUpperCase()}
        </div>
        <span className="font-medium">{c.name}</span>
      </div>
    )},
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "type", label: "Type", render: (c) => c.type ? <StatusBadge status={c.type} /> : "-" },
    { key: "tier", label: "Tier", render: (c) => c.tier ? <StatusBadge status={c.tier} /> : "-" },
    { key: "status", label: "Status", render: (c) => <StatusBadge status={c.status} /> },
    { key: "totalSpent", label: "Total Spent", render: (c) => <span className="font-semibold">{formatCurrency(c.totalSpent || 0)}</span> },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search customers..."
            className="pl-9 h-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && setPage(1)}
          />
        </div>
        <select className={EMPTY_FORM_STYLES + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={customers}
        total={total}
        totalPages={totalPages}
        currentPage={page}
        onPageChange={setPage}
        loading={loading}
        actions={(c) => {
          const cust = c as unknown as CustomerData
          return (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => setViewCustomer(cust)}>
                <Eye className="size-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => handleDelete(cust.id)}>
                <Trash2 className="size-4 text-red-500" />
              </Button>
            </div>
          )
        }}
      />

      <Modal open={!!viewCustomer} onClose={() => setViewCustomer(null)} title="Customer Details" size="lg">
        {viewCustomer && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {[
                ["Name", viewCustomer.name],
                ["Email", viewCustomer.email],
                ["Phone", viewCustomer.phone || "-"],
                ["Type", viewCustomer.type || "-"],
                ["Tier", viewCustomer.tier || "-"],
                ["Status", viewCustomer.status],
                ["Total Spent", formatCurrency(viewCustomer.totalSpent || 0)],
                ["Client", viewCustomer.client?.name || "-"],
                ["Client Company", viewCustomer.client?.company || "-"],
                ["Assigned FSO", viewCustomer.fieldSalesOfficer?.name || "-"],
              ].map(([label, value]) => (
                <div key={label} className="space-y-1">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-sm font-medium">{value}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

// ============================================================
// REPORTS TAB
// ============================================================
function ReportsTab() {
  const [loading, setLoading] = useState(true)
  const [salesByProduct, setSalesByProduct] = useState<Array<{ _id: number; product_name: string; product_sku: string; totalSold: number; totalRevenue: number }>>([])
  const [salesByCompany, setSalesByCompany] = useState<Array<{ _id: number; fso_name: string; orders: number; revenue: number }>>([])
  const [revenueByMonth, setRevenueByMonth] = useState<Array<{ year: number; month: number; orders: number; revenue: number; avgOrderValue: number }>>([])
  const [profitAnalysis, setProfitAnalysis] = useState<{ revenue: number; commissionTotal: number; profit: number } | null>(null)

  useEffect(() => {
    async function fetch() {
      setLoading(true)
      try {
        const [reportRes, _revenueRes] = await Promise.all([
          api.get<{ data: { salesReport: typeof revenueByMonth; topProducts: typeof salesByProduct; topFSOs: typeof salesByCompany; commissionReport: Array<{ status: string; totalAmount: number }>; revenueByCategory: Array<{ _id: string; revenue: number; orders: number }> } }>("/admin/reports"),
          api.get<{ data: { monthly: Array<{ totalCommission: number }> } }>("/admin/commissions/stats"),
        ])
        const rd = reportRes.data
        setSalesByProduct(rd.topProducts || [])
        setSalesByCompany(rd.topFSOs || [])
        setRevenueByMonth(rd.salesReport || [])

        const totalRevenue = (rd.salesReport || []).reduce((sum: number, r: { revenue: number }) => sum + (r.revenue || 0), 0)
        const commissionTotal = (rd.commissionReport || []).reduce((sum: number, r: { totalAmount: number }) => sum + (r.totalAmount || 0), 0)
        setProfitAnalysis({ revenue: totalRevenue, commissionTotal, profit: totalRevenue - commissionTotal })
      } catch {
        setSalesByProduct([
          { _id: 1, product_name: "Industrial Widget A", product_sku: "IWA-001", totalSold: 450, totalRevenue: 562500 },
          { _id: 2, product_name: "Premium Valve Set", product_sku: "PVS-002", totalSold: 230, totalRevenue: 782000 },
          { _id: 3, product_name: "Copper Pipe 1inch", product_sku: "CP-003", totalSold: 1200, totalRevenue: 540000 },
          { _id: 4, product_name: "Safety Helmet Pro", product_sku: "SHP-004", totalSold: 890, totalRevenue: 791000 },
          { _id: 5, product_name: "LED Work Light", product_sku: "LWL-005", totalSold: 340, totalRevenue: 714000 },
        ])
        setSalesByCompany([
          { _id: 1, fso_name: "Priya Singh", orders: 145, revenue: 2340000 },
          { _id: 2, fso_name: "Amit Verma", orders: 98, revenue: 1560000 },
          { _id: 3, fso_name: "Sanjay Rao", orders: 67, revenue: 890000 },
        ])
        setRevenueByMonth([
          { year: 2026, month: 1, orders: 180, revenue: 2100000, avgOrderValue: 11667 },
          { year: 2026, month: 2, orders: 210, revenue: 2450000, avgOrderValue: 11667 },
          { year: 2026, month: 3, orders: 245, revenue: 2890000, avgOrderValue: 11796 },
          { year: 2026, month: 4, orders: 198, revenue: 2340000, avgOrderValue: 11818 },
          { year: 2026, month: 5, orders: 270, revenue: 3120000, avgOrderValue: 11556 },
          { year: 2026, month: 6, orders: 310, revenue: 3650000, avgOrderValue: 11774 },
          { year: 2026, month: 7, orders: 240, revenue: 2890000, avgOrderValue: 12042 },
        ])
        setProfitAnalysis({ revenue: 19440000, commissionTotal: 2450000, profit: 16990000 })
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [])

  if (loading) return <Spinner />

  const maxProductRevenue = Math.max(...salesByProduct.map((p) => p.totalRevenue), 1)
  const maxFSORevenue = Math.max(...salesByCompany.map((f) => f.revenue), 1)
  const maxMonthRevenue = Math.max(...revenueByMonth.map((m) => m.revenue), 1)

  return (
    <div className="space-y-6">
      {profitAnalysis && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard title="Total Revenue" value={formatCurrency(profitAnalysis.revenue)} change="All time" changeType="neutral" icon={DollarSign} iconBg="bg-emerald-100" />
          <StatCard title="Total Commissions" value={formatCurrency(profitAnalysis.commissionTotal)} change="Paid + pending" changeType="neutral" icon={CreditCard} iconBg="bg-amber-100" />
          <StatCard title="Net Profit" value={formatCurrency(profitAnalysis.profit)} change="Revenue - Commissions" changeType="positive" icon={TrendingUp} iconBg="bg-blue-100" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="size-4 text-primary" />
              Sales by Product
            </CardTitle>
          </CardHeader>
          <CardContent>
            {salesByProduct.length === 0 ? (
              <EmptyState message="No product sales data" />
            ) : (
              <div className="space-y-3">
                {salesByProduct.map((p) => (
                  <div key={p._id} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{p.product_name}</span>
                      <span className="text-muted-foreground">{formatCurrency(p.totalRevenue)} ({p.totalSold} sold)</span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100">
                      <div className="h-full rounded-full bg-violet-500" style={{ width: `${(p.totalRevenue / maxProductRevenue) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="size-4 text-primary" />
              Sales by FSO
            </CardTitle>
          </CardHeader>
          <CardContent>
            {salesByCompany.length === 0 ? (
              <EmptyState message="No FSO sales data" />
            ) : (
              <div className="space-y-3">
                {salesByCompany.map((f) => (
                  <div key={f._id} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{f.fso_name}</span>
                      <span className="text-muted-foreground">{formatCurrency(f.revenue)} ({f.orders} orders)</span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100">
                      <div className="h-full rounded-full bg-blue-500" style={{ width: `${(f.revenue / maxFSORevenue) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="size-4 text-primary" />
            Revenue by Month
          </CardTitle>
        </CardHeader>
        <CardContent>
          {revenueByMonth.length === 0 ? (
            <EmptyState message="No monthly revenue data" />
          ) : (
            <div className="space-y-3">
              {revenueByMonth.map((m) => (
                <div key={`${m.year}-${m.month}`} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{new Date(m.year, m.month - 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
                    <span className="text-muted-foreground">{formatCurrency(m.revenue)} ({m.orders} orders, avg {formatCurrency(Math.round(m.avgOrderValue))})</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(m.revenue / maxMonthRevenue) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// SETTINGS TAB
// ============================================================
function SettingsTab() {
  const [settings, setSettings] = useState<SettingsData>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function fetch() {
      try {
        const res = await api.get<{ data: SettingsData }>("/admin/settings")
        setSettings(res.data as any)
      } catch {
        setSettings({
          platformName: "SalesHub",
          contactEmail: "admin@saleshub.com",
          contactPhone: "+91 1800-123-4567",
          defaultCommissionRate: 5,
          minOrderAmount: 500,
          maxDiscount: 30,
          currency: "INR",
          taxRate: 18,
          shippingCharge: 99,
          freeShippingMin: 2000,
          maintenanceMode: false,
          allowRegistration: true,
          emailNotifications: true,
          smsNotifications: false,
        })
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
      const msg = e instanceof Error ? e.message : "Failed to save settings"
      toast(msg, "error")
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Spinner />

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="size-4 text-primary" />
            Platform Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_STYLES}>Platform Name</label>
                <Input value={settings.platformName || ""} onChange={(e) => setSettings({ ...settings, platformName: e.target.value })} />
              </div>
              <div>
                <label className={LABEL_STYLES}>Currency</label>
                <Input value={settings.currency || "INR"} onChange={(e) => setSettings({ ...settings, currency: e.target.value })} />
              </div>
              <div>
                <label className={LABEL_STYLES}>Contact Email</label>
                <Input type="email" value={settings.contactEmail || ""} onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })} />
              </div>
              <div>
                <label className={LABEL_STYLES}>Contact Phone</label>
                <Input value={settings.contactPhone || ""} onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="size-4 text-primary" />
            Financial Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className={LABEL_STYLES}>Default Commission Rate (%)</label>
              <Input type="number" value={String(settings.defaultCommissionRate || 0)} onChange={(e) => setSettings({ ...settings, defaultCommissionRate: Number(e.target.value) })} />
            </div>
            <div>
              <label className={LABEL_STYLES}>Min Order Amount (₹)</label>
              <Input type="number" value={String(settings.minOrderAmount || 0)} onChange={(e) => setSettings({ ...settings, minOrderAmount: Number(e.target.value) })} />
            </div>
            <div>
              <label className={LABEL_STYLES}>Max Discount (%)</label>
              <Input type="number" value={String(settings.maxDiscount || 0)} onChange={(e) => setSettings({ ...settings, maxDiscount: Number(e.target.value) })} />
            </div>
            <div>
              <label className={LABEL_STYLES}>Tax Rate (%)</label>
              <Input type="number" value={String(settings.taxRate || 0)} onChange={(e) => setSettings({ ...settings, taxRate: Number(e.target.value) })} />
            </div>
            <div>
              <label className={LABEL_STYLES}>Shipping Charge (₹)</label>
              <Input type="number" value={String(settings.shippingCharge || 0)} onChange={(e) => setSettings({ ...settings, shippingCharge: Number(e.target.value) })} />
            </div>
            <div>
              <label className={LABEL_STYLES}>Free Shipping Min (₹)</label>
              <Input type="number" value={String(settings.freeShippingMin || 0)} onChange={(e) => setSettings({ ...settings, freeShippingMin: Number(e.target.value) })} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="size-4 text-primary" />
            Notification & Access Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[
              { key: "maintenanceMode" as const, label: "Maintenance Mode", desc: "Temporarily disable public access" },
              { key: "allowRegistration" as const, label: "Allow Registration", desc: "Allow new user sign-ups" },
              { key: "emailNotifications" as const, label: "Email Notifications", desc: "Send email notifications for events" },
              { key: "smsNotifications" as const, label: "SMS Notifications", desc: "Send SMS notifications for events" },
            ].map(({ key, label, desc }) => (
              <div key={key} className="flex items-center justify-between rounded-lg border border-gray-100 p-4">
                <div>
                  <p className="text-sm font-medium">{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
                <button
                  onClick={() => setSettings({ ...settings, [key]: !settings[key] })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings[key] ? "bg-primary" : "bg-gray-200"}`}
                >
                  <span className={`inline-block size-4 rounded-full bg-white transition-transform ${settings[key] ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? (
            <>
              <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Saving...
            </>
          ) : (
            <>
              <Check className="size-4" />
              Save Settings
            </>
          )}
        </Button>
      </div>
    </div>
  )
}

// ============================================================
// NOTIFICATIONS TAB
// ============================================================
function NotificationsTab() {
  const [notifications, setNotifications] = useState<NotificationData[]>([])
  const [_total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ title: "", message: "", type: "custom", recipientIds: "" })
  const [sending, setSending] = useState(false)

  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get<{ data: NotificationData[]; total: number; totalPages: number }>(`/admin/notifications?page=${page}&limit=20`)
      setNotifications(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setNotifications([
        { id: 1, title: "System Update", message: "Platform will undergo maintenance tonight from 2-4 AM.", type: "system", isRead: true, created_at: "2026-07-23", sender: { name: "Admin" } },
        { id: 2, title: "New Client Registration", message: "A new client 'Fresh Mart' has registered and is awaiting approval.", type: "info", isRead: false, created_at: "2026-07-22", sender: { name: "System" } },
        { id: 3, title: "Commission Payout Processed", message: "Monthly commission payouts for June have been processed.", type: "success", isRead: true, created_at: "2026-07-20", sender: { name: "Admin" } },
        { id: 4, title: "Low Stock Alert", message: "3 products are running low on stock and need restocking.", type: "warning", isRead: false, created_at: "2026-07-19", sender: { name: "System" } },
      ])
      setTotal(4)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { fetchNotifications() }, [fetchNotifications])

  const handleSend = async () => {
    if (!form.title.trim() || !form.message.trim()) {
      toast("Title and message are required", "error")
      return
    }
    if (!form.recipientIds.trim()) {
      toast("Recipient IDs are required", "error")
      return
    }
    setSending(true)
    try {
      const ids = form.recipientIds.split(",").map((id) => Number(id.trim())).filter(Boolean)
      await api.post("/admin/notifications", {
        title: form.title,
        message: form.message,
        type: form.type,
        recipients: ids,
      })
      toast("Notification sent successfully", "success")
      setForm({ title: "", message: "", type: "custom", recipientIds: "" })
      fetchNotifications()
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to send notification"
      toast(msg, "error")
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="size-4 text-primary" />
            Send Notification
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_STYLES}>Title *</label>
                <Input placeholder="Notification title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <label className={LABEL_STYLES}>Type</label>
                <select className={EMPTY_FORM_STYLES} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="custom">Custom</option>
                  <option value="info">Info</option>
                  <option value="warning">Warning</option>
                  <option value="success">Success</option>
                  <option value="system">System</option>
                </select>
              </div>
            </div>
            <div>
              <label className={LABEL_STYLES}>Message *</label>
              <textarea
                className={EMPTY_FORM_STYLES + " min-h-[80px] resize-y"}
                placeholder="Notification message..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_STYLES}>Recipient IDs (comma-separated) *</label>
              <Input placeholder="e.g. 1, 2, 3" value={form.recipientIds} onChange={(e) => setForm({ ...form, recipientIds: e.target.value })} />
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSend} disabled={sending}>
                {sending ? (
                  <>
                    <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Bell className="size-4" />
                    Send Notification
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="size-4 text-primary" />
            Sent Notifications
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Spinner />
          ) : notifications.length === 0 ? (
            <EmptyState message="No notifications sent yet" />
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div key={n.id} className={`rounded-lg border p-4 ${n.isRead ? "border-gray-100 bg-white" : "border-blue-100 bg-blue-50/30"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <StatusBadge status={n.type || "custom"} />
                        {!n.isRead && <span className="size-2 rounded-full bg-blue-500" />}
                      </div>
                      <h4 className="text-sm font-medium">{n.title}</h4>
                      <p className="text-sm text-muted-foreground mt-1">{n.message}</p>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">{formatDateTime(n.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    {n.sender && <span>From: {n.sender.name}</span>}
                    {n.recipient && <span>To: {n.recipient.name}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <Button variant="outline" size="sm" onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1}>
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
              <Button variant="outline" size="sm" onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page >= totalPages}>
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
