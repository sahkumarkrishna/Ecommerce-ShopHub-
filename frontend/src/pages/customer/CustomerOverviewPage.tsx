import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import StatCard from "@/components/dashboard/StatCard"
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
  RotateCcw,
  MapPin,
} from "lucide-react"

interface OrderData {
  id: number
  orderNumber: string
  total: number
  status: string
  paymentStatus: string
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

export default function CustomerOverviewPage() {
  const [orders, setOrders] = useState<OrderData[]>([])
  const [totalOrders, setTotalOrders] = useState(0)
  const [wishlist, setWishlist] = useState<WishlistItem[]>([])
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchAll() {
      try {
        const [ordersRes, wishlistRes, profileRes] = await Promise.allSettled([
          api.get<{ data: OrderData[]; total: number }>("/customer/orders?limit=5&page=1"),
          api.get<{ data: WishlistItem[] }>("/customer/wishlist"),
          api.get<{ data: ProfileData }>("/customer/profile"),
        ])
        if (ordersRes.status === "fulfilled") {
          setOrders(ordersRes.value.data as any)
          setTotalOrders(ordersRes.value.total)
        }
        if (wishlistRes.status === "fulfilled") setWishlist(wishlistRes.value.data as any)
        if (profileRes.status === "fulfilled") setProfile(profileRes.value.data as any)
      } catch {
        // all failed, use empty state
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  const activeOrders = orders.filter((o) => ["pending", "processing", "shipped", "out_for_delivery"].includes(o.status)).length
  const totalSpent = profile?.customerProfile?.totalSpent ?? orders.reduce((sum, o) => sum + o.total, 0)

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

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard title="Total Orders" value={totalOrders} change="All time" changeType="neutral" icon={ShoppingCart} iconBg="bg-orange-100" />
        <StatCard title="Active Orders" value={activeOrders} change="In transit" changeType={activeOrders > 0 ? "positive" : "neutral"} icon={Truck} iconBg="bg-blue-100" />
        <StatCard title="Wishlist" value={wishlist.length} change="Items saved" changeType="neutral" icon={Heart} iconBg="bg-pink-100" />
        <StatCard title="Total Spent" value={formatCurrency(totalSpent)} change="Lifetime" changeType="neutral" icon={Package} iconBg="bg-violet-100" />
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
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
                <Link to="/shop"><Button size="sm" variant="outline" className="mt-2">Start Shopping</Button></Link>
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
                { label: "Browse Shop", icon: ShoppingCart, href: "/shop", color: "bg-orange-100 text-orange-600" },
                { label: "My Wishlist", icon: Heart, href: "/customer/dashboard/wishlist", color: "bg-pink-100 text-pink-600" },
                { label: "Track Orders", icon: Truck, href: "/customer/dashboard/orders", color: "bg-blue-100 text-blue-600" },
                { label: "My Addresses", icon: MapPin, href: "/customer/dashboard/addresses", color: "bg-emerald-100 text-emerald-600" },
                { label: "My Returns", icon: RotateCcw, href: "/customer/dashboard/returns", color: "bg-amber-100 text-amber-600" },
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
