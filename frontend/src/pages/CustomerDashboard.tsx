import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import StatCard from "@/components/dashboard/StatCard"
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
} from "lucide-react"

interface DashboardData {
  totalOrders: number
  activeOrders: number
  wishlistItems: number
  totalSpent: number
  recentOrders: Array<{
    id: number
    product: string
    amount: number
    status: string
    date: string
    image?: string
  }>
  recommendedProducts: Array<{
    id: number
    name: string
    price: number
    rating: number
    image?: string
  }>
}

export default function CustomerDashboard() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const res = await api.get<{ data: DashboardData }>("/customer/dashboard")
        setData(res.data)
      } catch {
        setData({
          totalOrders: 24,
          activeOrders: 3,
          wishlistItems: 12,
          totalSpent: 48500,
          recentOrders: [
            { id: 4001, product: "Wireless Earbuds Pro", amount: 4999, status: "delivered", date: "2026-07-20" },
            { id: 4002, product: "Smart Watch X1", amount: 14999, status: "shipped", date: "2026-07-18" },
            { id: 4003, product: "USB-C Hub Adapter", amount: 1999, status: "processing", date: "2026-07-16" },
          ],
          recommendedProducts: [
            { id: 1, name: "Bluetooth Speaker Mini", price: 2499, rating: 4.5 },
            { id: 2, name: "Laptop Stand Ergonomic", price: 3299, rating: 4.3 },
            { id: 3, name: "Wireless Mouse Pro", price: 1799, rating: 4.7 },
          ],
        })
      } finally {
        setLoading(false)
      }
    }
    fetchDashboard()
  }, [])

  if (loading) {
    return (
        <div className="flex items-center justify-center py-20">
          <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
    )
  }

  return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Dashboard</h1>
          <p className="text-sm text-muted-foreground">Track your orders and discover new products</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Orders" value={data?.totalOrders ?? 0} change="All time" changeType="neutral" icon={ShoppingCart} iconBg="bg-orange-100" />
          <StatCard title="Active Orders" value={data?.activeOrders ?? 0} change="In transit" changeType="positive" icon={Truck} iconBg="bg-blue-100" />
          <StatCard title="Wishlist" value={data?.wishlistItems ?? 0} change="Items saved" changeType="neutral" icon={Heart} iconBg="bg-pink-100" />
          <StatCard title="Total Spent" value={`₹${((data?.totalSpent ?? 0) / 1000).toFixed(1)}K`} change="Lifetime" changeType="neutral" icon={Package} iconBg="bg-violet-100" />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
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
            <CardContent>
              <div className="space-y-3">
                {data?.recentOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
                    <div>
                      <p className="text-sm font-medium">{order.product}</p>
                      <p className="text-xs text-muted-foreground">Order #{order.id} - {order.date}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">₹{order.amount.toLocaleString()}</p>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          order.status === "delivered"
                            ? "bg-emerald-50 text-emerald-700"
                            : order.status === "shipped"
                              ? "bg-blue-50 text-blue-700"
                              : order.status === "processing"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-gray-50 text-gray-700"
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Star className="size-4 text-primary" />
                  Recommended For You
                </span>
                <Link to="/shop">
                  <Button variant="ghost" size="sm" className="text-xs gap-1">
                    Browse Shop <ArrowRight className="size-3" />
                  </Button>
                </Link>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {data?.recommendedProducts.map((product) => (
                  <Link
                    key={product.id}
                    to={`/product/${product.id}`}
                    className="flex items-center justify-between rounded-lg border border-gray-100 p-3 transition-colors hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-lg bg-gray-100">
                        <Package className="size-5 text-gray-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{product.name}</p>
                        <div className="flex items-center gap-1">
                          <Star className="size-3 fill-amber-400 text-amber-400" />
                          <span className="text-xs text-muted-foreground">{product.rating}</span>
                        </div>
                      </div>
                    </div>
                    <p className="text-sm font-semibold">₹{product.price.toLocaleString()}</p>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="border-0 bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <h3 className="text-lg font-bold">Explore New Deals</h3>
              <p className="text-sm text-white/80">Check out our latest offers and discounts</p>
            </div>
            <Link to="/deals">
              <Button className="bg-white text-orange-600 hover:bg-white/90 font-semibold">
                View Deals <ArrowRight className="ml-2 size-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
  )
}
