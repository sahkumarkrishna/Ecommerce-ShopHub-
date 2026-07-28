import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import {
  ShoppingCart,
  Heart,
  Package,
  Star,
  Truck,
  Clock,
  ArrowRight,
  MapPin,
  DollarSign,
  CheckCircle,
} from "lucide-react"

interface OrderData {
  id: number
  orderNumber: string
  total: number
  status: string
  paymentStatus: string
  paymentMethod: string
  created_at: string
  items?: Array<{ name: string; quantity: number; price: number }>
  client?: { name: string } | null
}

interface WishlistItem {
  id: number
  product_id: number
  name: string
  price: number
}

interface ProfileData {
  name: string
  email: string
  phone: string
  customerProfile?: { totalOrders?: number; totalSpent?: number }
}

interface DashboardStats {
  totalPayments: { count: number; total: number }
  cancelledTotal: number
  codPayments: { count: number; total: number }
  cardPayments: { count: number; total: number }
  totalOrders: number
  activeOrders: number
}

export default function CustomerOverviewPage() {
  const [orders, setOrders] = useState<OrderData[]>([])
  const [totalOrders, setTotalOrders] = useState(0)
  const [wishlist, setWishlist] = useState<WishlistItem[]>([])
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchAll() {
      try {
        const [ordersRes, wishlistRes, profileRes, statsRes] = await Promise.allSettled([
          api.get<{ data: OrderData[]; total: number }>("/customer/orders?limit=5&page=1"),
          api.get<{ data: WishlistItem[] }>("/customer/wishlist"),
          api.get<{ data: ProfileData }>("/customer/profile"),
          api.getCustomerDashboardStats() as Promise<{ data: DashboardStats }>,
        ])
        if (ordersRes.status === "fulfilled") {
          setOrders(ordersRes.value.data as any)
          setTotalOrders(ordersRes.value.total)
        }
        if (wishlistRes.status === "fulfilled") setWishlist(wishlistRes.value.data as any)
        if (profileRes.status === "fulfilled") setProfile(profileRes.value.data as any)
        if (statsRes.status === "fulfilled") setStats((statsRes.value as any).data)
      } catch {
        // all failed
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  const activeOrders = stats?.activeOrders ?? orders.filter((o) => ["pending", "processing", "shipped", "out_for_delivery"].includes(o.status)).length
  const totalSpent = stats?.totalPayments.total ?? profile?.customerProfile?.totalSpent ?? orders.reduce((sum, o) => sum + o.total, 0)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          Welcome back, {profile?.name?.split(" ")[0] || "there"}!
        </h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Track your orders and manage your account</p>
      </div>

      {/* Primary Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 p-4 text-white shadow-lg sm:p-5">
          <ShoppingCart className="absolute -right-2 -top-2 size-16 text-white/10" />
          <p className="text-xs font-medium text-blue-100">Total Orders</p>
          <p className="mt-1 text-2xl font-bold sm:text-3xl">{(stats?.totalOrders ?? totalOrders).toLocaleString("en-IN")}</p>
          <p className="mt-1 text-[11px] text-blue-100">{activeOrders} active right now</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-4 text-white shadow-lg sm:p-5">
          <Heart className="absolute -right-2 -top-2 size-16 text-white/10" />
          <p className="text-xs font-medium text-emerald-100">Wishlist</p>
          <p className="mt-1 text-2xl font-bold sm:text-3xl">{wishlist.length}</p>
          <p className="mt-1 text-[11px] text-emerald-100">Items saved</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500 to-violet-600 p-4 text-white shadow-lg sm:p-5">
          <Truck className="absolute -right-2 -top-2 size-16 text-white/10" />
          <p className="text-xs font-medium text-violet-100">Active Orders</p>
          <p className="mt-1 text-2xl font-bold sm:text-3xl">{activeOrders}</p>
          <p className="mt-1 text-[11px] text-violet-100">In transit / processing</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 p-4 text-white shadow-lg sm:p-5">
          <DollarSign className="absolute -right-2 -top-2 size-16 text-white/10" />
          <p className="text-xs font-medium text-amber-100">Total Spent</p>
          <p className="mt-1 text-2xl font-bold sm:text-3xl">{formatCurrency(totalSpent)}</p>
          <p className="mt-1 text-[11px] text-amber-100">Lifetime value</p>
        </div>
      </div>

      {/* Payment Breakdown Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        {/* Total Payment */}
        <Card className="border-0 shadow-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="flex items-center gap-4 p-4 sm:p-5">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-emerald-50 sm:size-14">
                <CheckCircle className="size-6 text-emerald-600 sm:size-7" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-muted-foreground">Total Payment</p>
                <p className="text-xl font-bold tracking-tight sm:text-2xl">{formatCurrency(stats?.totalPayments.total ?? 0)}</p>
                <p className="text-[11px] text-muted-foreground">{(stats?.totalPayments.count ?? 0).toLocaleString("en-IN")} paid orders</p>
              </div>
              <div className="h-16 w-px bg-border" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-muted-foreground">Cancelled Value</p>
                <p className="text-xl font-bold tracking-tight text-rose-600 sm:text-2xl">{formatCurrency(stats?.cancelledTotal ?? 0)}</p>
                <p className="text-[11px] text-rose-400">Refunded / cancelled</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* COD vs Card */}
        <Card className="border-0 shadow-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="flex items-center gap-4 p-4 sm:p-5">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-50 sm:size-14">
                <Clock className="size-6 text-amber-600 sm:size-7" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-muted-foreground">COD Payments</p>
                <p className="text-xl font-bold tracking-tight sm:text-2xl">{formatCurrency(stats?.codPayments.total ?? 0)}</p>
                <p className="text-[11px] text-muted-foreground">{(stats?.codPayments.count ?? 0).toLocaleString("en-IN")} orders</p>
              </div>
              <div className="h-16 w-px bg-border" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-muted-foreground">Card Payments</p>
                <p className="text-xl font-bold tracking-tight sm:text-2xl">{formatCurrency(stats?.cardPayments.total ?? 0)}</p>
                <p className="text-[11px] text-muted-foreground">{(stats?.cardPayments.count ?? 0).toLocaleString("en-IN")} orders</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        {/* Recent Orders */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center justify-between text-base sm:text-lg">
              <span className="flex items-center gap-2">
                <Clock className="size-4 text-primary" />
                Recent Orders
              </span>
              <Link to="/customer/dashboard/orders">
                <Button variant="ghost" size="sm" className="text-xs gap-1">
                  View All <ArrowRight className="size-3" />
                </Button>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {orders.length === 0 ? (
              <div className="py-8 text-center">
                <ShoppingCart className="mx-auto mb-2 size-8 text-gray-300" />
                <p className="text-sm text-muted-foreground">No orders yet</p>
                <Link to="/"><Button size="sm" variant="outline" className="mt-2">Start Shopping</Button></Link>
              </div>
            ) : (
              <div className="space-y-2.5 sm:space-y-3">
                {orders.slice(0, 4).map((order) => (
                  <Link key={order.id} to="/customer/dashboard/orders" className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 p-2.5 transition-colors hover:bg-gray-50 sm:p-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{order.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">{order.client?.name || "Order"} · {formatDate(order.created_at)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold">{formatCurrency(order.total)}</p>
                      <StatusBadge status={order.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center justify-between text-base sm:text-lg">
              <span className="flex items-center gap-2">
                <Star className="size-4 text-primary" />
                Quick Actions
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: "Browse Shop", icon: ShoppingCart, href: "/", color: "bg-orange-100 text-orange-600" },
                { label: "My Wishlist", icon: Heart, href: "/customer/dashboard/wishlist", color: "bg-pink-100 text-pink-600" },
                { label: "Track Orders", icon: Truck, href: "/customer/dashboard/orders", color: "bg-blue-100 text-blue-600" },
                { label: "My Addresses", icon: MapPin, href: "/customer/dashboard/addresses", color: "bg-emerald-100 text-emerald-600" },
                { label: "Settings", icon: Package, href: "/customer/dashboard/settings", color: "bg-gray-100 text-gray-600" },
              ].map((action) => (
                <Link
                  key={action.label}
                  to={action.href}
                  className="flex items-center gap-2.5 rounded-xl border border-gray-100 p-3 transition-colors hover:bg-gray-50"
                >
                  <div className={`flex size-8 items-center justify-center rounded-lg ${action.color}`}>
                    <action.icon className="size-4" />
                  </div>
                  <span className="text-sm font-medium">{action.label}</span>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Wishlist */}
      {wishlist.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center justify-between text-base sm:text-lg">
              <span className="flex items-center gap-2">
                <Heart className="size-4 text-primary" />
                From Your Wishlist
              </span>
              <Link to="/customer/dashboard/wishlist">
                <Button variant="ghost" size="sm" className="text-xs gap-1">
                  View All <ArrowRight className="size-3" />
                </Button>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
              {wishlist.slice(0, 4).map((item) => (
                <Link key={item.id} to={`/product/${item.product_id}`} className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 p-2.5 transition-colors hover:bg-gray-50 sm:p-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-gray-100">
                      <Package className="size-4 text-gray-400" />
                    </div>
                    <p className="text-sm font-medium truncate max-w-[150px]">{item.name}</p>
                  </div>
                  <p className="text-sm font-semibold shrink-0">{formatCurrency(item.price)}</p>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
