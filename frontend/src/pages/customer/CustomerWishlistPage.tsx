import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import StatusBadge, { formatCurrency } from "@/components/dashboard/StatusBadge"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { Heart, ShoppingCart, Trash2, Package } from "lucide-react"

interface WishlistItem {
  id: number
  product_id: number
  name: string
  price: number
  images?: any
  stock?: number
  addedAt: string
}

const FALLBACK: WishlistItem[] = [
  { id: 1, product_id: 1, name: "Bluetooth Speaker Mini", price: 2499, stock: 10, addedAt: "2026-07-20" },
  { id: 2, product_id: 2, name: "Laptop Stand Ergonomic", price: 3299, stock: 5, addedAt: "2026-07-18" },
  { id: 3, product_id: 3, name: "Wireless Mouse Pro", price: 1799, stock: 0, addedAt: "2026-07-15" },
  { id: 4, product_id: 4, name: "Mechanical Keyboard RGB", price: 5499, stock: 8, addedAt: "2026-07-12" },
  { id: 5, product_id: 5, name: "USB-C Hub 7-in-1", price: 1999, stock: 15, addedAt: "2026-07-10" },
]

export default function CustomerWishlistPage() {
  const [items, setItems] = useState<WishlistItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchWishlist() {
      try {
        const res = await api.get<{ data: WishlistItem[] }>("/customer/wishlist")
        setItems(res.data as any)
      } catch {
        setItems(FALLBACK)
      } finally {
        setLoading(false)
      }
    }
    fetchWishlist()
  }, [])

  const handleRemove = async (productId: number) => {
    try {
      await api.delete(`/customer/wishlist/${productId}`)
      setItems((prev) => prev.filter((item) => item.product_id !== productId))
    } catch {
      setItems((prev) => prev.filter((item) => item.product_id !== productId))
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
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My Wishlist</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{items.length} items saved</p>
        </div>
        <Link to="/shop">
          <Button size="sm" className="w-full sm:w-auto">
            <ShoppingCart className="size-4" /> Browse Shop
          </Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Heart className="mb-3 size-10 text-gray-300" />
            <p className="text-sm text-muted-foreground">Your wishlist is empty</p>
            <Link to="/shop" className="mt-3">
              <Button size="sm" variant="outline">Start Shopping</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item.id} className="border-0 shadow-sm">
              <CardContent className="p-3.5 sm:p-4">
                <div className="flex gap-3">
                  <Link to={`/product/${item.product_id}`} className="shrink-0">
                    <div className="flex size-16 items-center justify-center rounded-xl bg-gray-100 sm:size-20">
                      <Package className="size-6 text-gray-400 sm:size-8" />
                    </div>
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link to={`/product/${item.product_id}`}>
                      <p className="text-sm font-medium truncate hover:text-primary transition-colors">{item.name}</p>
                    </Link>
                    <p className="text-base font-bold sm:text-lg">{formatCurrency(item.price)}</p>
                    {(item.stock ?? 0) <= 0 ? (
                      <StatusBadge status="out_of_stock" className="mt-1" />
                    ) : (
                      <p className="mt-1 text-[10px] text-emerald-600 sm:text-xs">In Stock</p>
                    )}
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <Link to={`/product/${item.product_id}`} className="flex-1">
                    <Button size="sm" className="w-full text-xs" disabled={(item.stock ?? 0) <= 0}>
                      <ShoppingCart className="size-3" /> Add to Cart
                    </Button>
                  </Link>
                  <Button size="sm" variant="outline" className="shrink-0 px-2.5" onClick={() => handleRemove(item.product_id)}>
                    <Trash2 className="size-3.5 text-red-500" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
