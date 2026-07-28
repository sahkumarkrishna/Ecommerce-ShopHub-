import { useEffect, useState, useCallback } from "react"
import { Link } from "react-router-dom"
import StatusBadge, { formatCurrency } from "@/components/dashboard/StatusBadge"
import { CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { useCart } from "@/hooks/use-cart"
import { Heart, ShoppingCart, Trash2, Package, ArrowRight, Sparkles, Tag, TrendingUp } from "lucide-react"

function extractImage(item: any): string {
  if (!item) return ""
  const images = item.images
  if (Array.isArray(images) && images.length > 0) {
    const first = images[0]
    if (typeof first === "string") return first
    if (first && typeof first === "object" && first.url) return first.url
  }
  if (typeof images === "string") {
    try {
      const parsed = JSON.parse(images)
      if (Array.isArray(parsed) && parsed.length > 0) {
        const first = parsed[0]
        if (typeof first === "string") return first
        if (first && typeof first === "object" && first.url) return first.url
      }
    } catch {}
  }
  return ""
}

interface WishlistItem {
  id: number
  product_id: number
  name: string
  price: number
  compareAtPrice?: number
  image: string
  stock: number
  sku?: string
  inStock: boolean
}

function normalizeItems(raw: any[]): WishlistItem[] {
  return raw.map((item: any) => ({
    id: item.id,
    product_id: item.product_id,
    name: item.name || "Product",
    price: Number(item.price || 0),
    compareAtPrice: item.compareAtPrice ? Number(item.compareAtPrice) : undefined,
    image: extractImage(item),
    stock: Number(item.stock ?? 0),
    sku: item.sku,
    inStock: item.stock === null || item.stock === undefined ? true : Number(item.stock) > 0,
  }))
}

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl border-0 bg-white shadow-sm dark:bg-gray-900">
      <div className="relative aspect-[4/3] rounded-t-2xl bg-gray-200 dark:bg-gray-800" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 rounded-lg bg-gray-200 dark:bg-gray-800" />
        <div className="h-6 w-1/3 rounded-lg bg-gray-200 dark:bg-gray-800" />
        <div className="flex gap-2">
          <div className="h-9 flex-1 rounded-lg bg-gray-200 dark:bg-gray-800" />
          <div className="h-9 w-9 rounded-lg bg-gray-200 dark:bg-gray-800" />
        </div>
      </div>
    </div>
  )
}

export default function CustomerWishlistPage() {
  const { addItem } = useCart()
  const [items, setItems] = useState<WishlistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [removing, setRemoving] = useState<number | null>(null)
  const [addingId, setAddingId] = useState<number | null>(null)

  const fetchWishlist = useCallback(async () => {
    setLoading(true)
    try {
      const raw: any = await api.getMyWishlist()
      const list = raw?.data ?? raw
      setItems(Array.isArray(list) ? normalizeItems(list) : [])
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchWishlist() }, [fetchWishlist])

  const handleRemove = async (productId: number) => {
    setRemoving(productId)
    try {
      await api.removeMyWishlist(productId)
      setItems((prev) => prev.filter((item) => item.product_id !== productId))
      toast("Removed from wishlist", "info")
    } catch {
      toast("Failed to remove", "error")
    } finally {
      setRemoving(null)
    }
  }

  const handleAddToCart = async (item: WishlistItem) => {
    setAddingId(item.product_id)
    try {
      await addItem({ id: String(item.product_id), name: item.name, price: item.price, image: item.image || "" })
      toast("Added to cart")
    } catch {
      toast("Failed to add to cart", "error")
    } finally {
      setAddingId(null)
    }
  }

  const totalValue = items.reduce((sum, item) => sum + item.price, 0)
  const inStockCount = items.filter((item) => item.inStock).length

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My Wishlist</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Your saved favorites</p>
        </div>
        <Link to="/">
          <Button size="sm" className="w-full rounded-xl bg-[#2874F0] text-white shadow-sm hover:bg-[#1a5dc8] sm:w-auto">
            <ShoppingCart className="size-4" /> Browse Shop <ArrowRight className="size-3.5" />
          </Button>
        </Link>
      </div>

      {/* Stats Row */}
      {!loading && items.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 p-4 text-white shadow-lg sm:p-5">
            <Heart className="absolute -right-2 -top-2 size-16 text-white/10" />
            <p className="text-xs font-medium text-pink-100">Total Items</p>
            <p className="mt-1 text-2xl font-bold sm:text-3xl">{items.length}</p>
            <p className="mt-1 text-[11px] text-pink-100">Saved for later</p>
          </div>
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 p-4 text-white shadow-lg sm:p-5">
            <TrendingUp className="absolute -right-2 -top-2 size-16 text-white/10" />
            <p className="text-xs font-medium text-violet-100">Total Value</p>
            <p className="mt-1 text-2xl font-bold sm:text-3xl">{formatCurrency(totalValue)}</p>
            <p className="mt-1 text-[11px] text-violet-100">Combined worth</p>
          </div>
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-4 text-white shadow-lg sm:p-5">
            <Sparkles className="absolute -right-2 -top-2 size-16 text-white/10" />
            <p className="text-xs font-medium text-emerald-100">In Stock</p>
            <p className="mt-1 text-2xl font-bold sm:text-3xl">{inStockCount}</p>
            <p className="mt-1 text-[11px] text-emerald-100">Available to buy</p>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        /* Empty State */
        <div className="relative overflow-hidden rounded-2xl border-0 shadow-sm">
          <div className="absolute inset-0 bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,rgba(236,72,153,0.08),transparent_50%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_60%,rgba(139,92,246,0.08),transparent_50%)]" />
          <CardContent className="relative flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-5 flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-pink-100 to-purple-100">
              <Heart className="size-10 text-pink-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-800">Your wishlist is empty</h3>
            <p className="mt-2 max-w-xs text-sm text-gray-500">
              Browse our collection and save items you love for later.
            </p>
            <Link to="/" className="mt-6">
              <Button className="rounded-xl bg-[#2874F0] text-white shadow-md hover:bg-[#1a5dc8]">
                <Sparkles className="size-4" /> Start Exploring <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          </CardContent>
        </div>
      ) : (
        /* Wishlist Grid */
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {items.map((item) => {
            const discount =
              item.compareAtPrice && item.compareAtPrice > item.price
                ? Math.round(((item.compareAtPrice - item.price) / item.compareAtPrice) * 100)
                : 0

            return (
              <div
                key={item.product_id}
                className="group relative overflow-hidden rounded-2xl border-0 bg-white shadow-sm transition-all duration-300 hover:shadow-lg dark:bg-gray-900"
              >
                {/* Image Area */}
                <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                  <Link to={`/product/${item.product_id}`} className="block h-full">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-contain p-4 transition-transform duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Package className="size-12 text-gray-300" />
                      </div>
                    )}
                  </Link>

                  {/* Heart Icon Overlay */}
                  <button
                    onClick={() => handleRemove(item.product_id)}
                    disabled={removing === item.product_id}
                    className="absolute left-3 top-3 flex size-9 items-center justify-center rounded-full bg-white/90 shadow-md backdrop-blur-sm transition-all hover:bg-red-50 hover:shadow-lg disabled:opacity-50"
                  >
                    <Heart
                      className={`size-4 transition-colors ${
                        removing === item.product_id
                          ? "text-gray-400"
                          : "fill-red-500 text-red-500"
                      }`}
                    />
                  </button>

                  {/* Discount Badge */}
                  {discount > 0 && (
                    <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-red-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-md">
                      <Tag className="size-3" />
                      {discount}% OFF
                    </div>
                  )}

                  {/* Out of Stock Overlay */}
                  {!item.inStock && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[1px]">
                      <span className="rounded-full bg-white/90 px-4 py-1.5 text-xs font-semibold text-gray-800 shadow-lg">
                        Out of Stock
                      </span>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-4">
                  <Link to={`/product/${item.product_id}`}>
                    <p className="line-clamp-2 text-sm font-semibold text-gray-800 transition-colors hover:text-[#2874F0] dark:text-gray-200">
                      {item.name}
                    </p>
                  </Link>

                  <div className="mt-2 flex items-baseline gap-2">
                    <p className="text-lg font-bold text-gray-900 dark:text-white">
                      {formatCurrency(item.price)}
                    </p>
                    {item.compareAtPrice && item.compareAtPrice > item.price && (
                      <p className="text-xs text-gray-400 line-through">
                        {formatCurrency(item.compareAtPrice)}
                      </p>
                    )}
                  </div>

                  {!item.inStock ? (
                    <StatusBadge status="out_of_stock" className="mt-2" />
                  ) : (
                    <p className="mt-2 text-[11px] font-medium text-emerald-600">In Stock</p>
                  )}

                  {/* Action Buttons */}
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1 rounded-xl bg-[#2874F0] text-xs font-semibold text-white shadow-sm hover:bg-[#1a5dc8]"
                      disabled={addingId === item.product_id || !item.inStock}
                      onClick={() => handleAddToCart(item)}
                    >
                      <ShoppingCart className="size-3.5" />
                      {addingId === item.product_id ? "Adding..." : "Add to Cart"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="shrink-0 rounded-xl px-2.5"
                      disabled={removing === item.product_id}
                      onClick={() => handleRemove(item.product_id)}
                    >
                      <Trash2 className="size-3.5 text-red-500" />
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
