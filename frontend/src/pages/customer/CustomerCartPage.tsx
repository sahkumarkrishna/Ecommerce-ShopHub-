import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  ShoppingCart,
  Trash2,
  Minus,
  Plus,
  Package,
  ArrowRight,
  Truck,
  Shield,
  Tag,
  Check,
  TagIcon,
  Percent,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { formatCurrency } from "@/components/dashboard/StatusBadge"
import { useCart } from "@/hooks/use-cart"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"

const FREE_DELIVERY_THRESHOLD = 499
const DELIVERY_FEE = 49

const COUPONS: Record<string, { type: "flat" | "percent"; value: number; label: string }> = {
  FREESHIP: { type: "flat", value: DELIVERY_FEE, label: "Free delivery" },
  FIRST100: { type: "percent", value: 100, label: "₹100 off on first order" },
}

function extractImage(product: any): string {
  if (!product) return ""
  const images = product.images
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
    } catch {
      /* ignore */
    }
  }
  return ""
}

export default function CustomerCartPage() {
  const { items: hookItems, removeItem, updateQuantity } = useCart()
  const [serverItems, setServerItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [couponCode, setCouponCode] = useState("")
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null)
  const [couponError, setCouponError] = useState("")

  useEffect(() => {
    let cancelled = false
    async function fetchCart() {
      try {
        const res: any = await api.getCart()
        if (!cancelled) {
          const cartData = res?.data
          const rawItems =
            cartData?.items ?? (Array.isArray(cartData) ? cartData : [])
          setServerItems(rawItems)
        }
      } catch {
        if (!cancelled) setServerItems([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchCart()
    return () => {
      cancelled = true
    }
  }, [])

  const normalizedServer = serverItems.map((item: any) => {
    const p = item.product || {}
    return {
      id: String(item.product_id || item.id),
      serverId: item.id,
      name: p.name || item.name || "Product",
      price: Number(item.price || p.price || 0),
      compareAtPrice: Number(p.compareAtPrice || p.compare_at_price || 0),
      image: extractImage(p),
      quantity: item.quantity || 1,
      stock: p.stock ?? item.stock ?? 0,
      inStock: p.trackInventory ? (p.stock ?? 0) > 0 : true,
    }
  })

  const hookItemMap = new Map(hookItems.map((hi) => [hi.id, hi]))

  const mergedItems = (
    normalizedServer.length > 0
      ? normalizedServer.map((sv) => {
          const hi = hookItemMap.get(sv.id)
          return {
            id: sv.id,
            serverId: sv.serverId,
            name: sv.name,
            price: sv.price,
            compareAtPrice: sv.compareAtPrice,
            image: sv.image,
            quantity: hi?.quantity ?? sv.quantity,
            stock: sv.stock,
            inStock: sv.inStock,
          }
        })
      : hookItems.map((hi) => ({
          id: hi.id,
          name: hi.name,
          price: hi.price,
          compareAtPrice: 0,
          image: hi.image,
          quantity: hi.quantity,
          inStock: true,
        }))
  ) as Array<{
    id: string
    serverId?: number
    name: string
    price: number
    compareAtPrice: number
    image: string
    quantity: number
    stock?: number
    inStock: boolean
  }>

  const handleQuantityChange = async (
    item: (typeof mergedItems)[0],
    newQty: number,
  ) => {
    if (newQty < 1) {
      handleRemove(item)
      return
    }
    updateQuantity(item.id, newQty)
    if (item.serverId) {
      try {
        await api.updateCartItem(item.serverId, { quantity: newQty })
      } catch {
        toast("Failed to sync quantity", "error")
      }
    }
  }

  const handleRemove = async (item: (typeof mergedItems)[0]) => {
    removeItem(item.id)
    if (item.serverId) {
      try {
        await api.removeFromCart(item.serverId)
      } catch {
        /* noop */
      }
    }
  }

  const subtotal = mergedItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  )
  const totalItems = mergedItems.reduce((sum, item) => sum + item.quantity, 0)
  const totalSavings = mergedItems.reduce(
    (sum, item) =>
      sum +
      (item.compareAtPrice > item.price
        ? (item.compareAtPrice - item.price) * item.quantity
        : 0),
    0,
  )

  const delivery = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE

  let discount = 0
  let couponApplied = false
  if (appliedCoupon && COUPONS[appliedCoupon]) {
    const c = COUPONS[appliedCoupon]
    if (c.type === "flat") {
      discount = Math.min(c.value, subtotal)
    } else {
      discount = Math.min(Math.round((subtotal * c.value) / 100), subtotal)
    }
    couponApplied = true
  }

  const total = subtotal + delivery - discount

  const freeDeliveryRemaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal)
  const freeDeliveryProgress = Math.min(
    (subtotal / FREE_DELIVERY_THRESHOLD) * 100,
    100,
  )

  const handleApplyCoupon = () => {
    const code = couponCode.trim().toUpperCase()
    if (!code) {
      setCouponError("Enter a coupon code")
      return
    }
    if (COUPONS[code]) {
      setAppliedCoupon(code)
      setCouponError("")
      toast(`Coupon "${code}" applied!`, "success")
    } else {
      setCouponError("Invalid coupon code")
      setAppliedCoupon(null)
    }
  }

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null)
    setCouponCode("")
    setCouponError("")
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
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            My Cart
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {totalItems} item{totalItems !== 1 ? "s" : ""}
          </p>
        </div>
        <Link to="/">
          <Button size="sm" className="w-full sm:w-auto">
            <ShoppingCart className="size-4" /> Continue Shopping
          </Button>
        </Link>
      </div>

      {mergedItems.length === 0 ? (
        /* ── Empty State ── */
        <Card className="border-0 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-4 flex size-24 items-center justify-center rounded-full bg-gray-100">
              <ShoppingCart className="size-12 text-gray-300" />
            </div>
            <h2 className="text-lg font-semibold text-gray-700">
              Your cart is empty
            </h2>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              Looks like you haven't added anything to your cart yet. Explore
              our shop and find something you love!
            </p>
            <Link to="/" className="mt-5">
              <Button className="rounded-full px-6">
                Browse Shop <ArrowRight className="ml-1.5 size-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* ── Free Delivery Progress Bar ── */}
          {freeDeliveryRemaining > 0 ? (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Truck className="size-4 text-primary" />
                  <p className="text-sm text-muted-foreground">
                    Add{" "}
                    <span className="font-semibold text-foreground">
                      {formatCurrency(freeDeliveryRemaining)}
                    </span>{" "}
                    more for{" "}
                    <span className="font-semibold text-emerald-600">
                      free delivery
                    </span>
                  </p>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: `${freeDeliveryProgress}%`,
                      background:
                        "linear-gradient(90deg, #f59e0b, #10b981, #6366f1)",
                      backgroundSize: "200% 100%",
                      animation: "shimmer 2s linear infinite",
                    }}
                  />
                </div>
                <style>{`
                  @keyframes shimmer {
                    0% { background-position: 200% 0; }
                    100% { background-position: -200% 0; }
                  }
                `}</style>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-0 shadow-sm border-emerald-200 bg-emerald-50">
              <CardContent className="flex items-center gap-2 p-4">
                <Truck className="size-4 text-emerald-600" />
                <p className="text-sm font-medium text-emerald-700">
                  You've unlocked free delivery on this order!
                </p>
              </CardContent>
            </Card>
          )}

          {/* ── Stats Row ── */}
          <div className="grid grid-cols-3 gap-3">
            <Card className="border-0 shadow-sm">
              <CardContent className="flex flex-col items-center p-3 text-center">
                <Package className="mb-1 size-4 text-muted-foreground" />
                <span className="text-lg font-bold">{totalItems}</span>
                <span className="text-[11px] text-muted-foreground">
                  Items
                </span>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardContent className="flex flex-col items-center p-3 text-center">
                <Tag className="mb-1 size-4 text-muted-foreground" />
                <span className="text-lg font-bold">
                  {formatCurrency(subtotal)}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Subtotal
                </span>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardContent className="flex flex-col items-center p-3 text-center">
                <Percent className="mb-1 size-4 text-muted-foreground" />
                <span className="text-lg font-bold">
                  {totalSavings > 0 ? formatCurrency(totalSavings) : "—"}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Savings
                </span>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
            {/* ── Cart Items ── */}
            <div className="space-y-3">
              {mergedItems.map((item) => (
                <Card key={item.id} className="border-0 shadow-sm">
                  <CardContent className="flex gap-3 p-3.5 sm:p-4">
                    <Link
                      to={`/product/${item.id}`}
                      className="shrink-0"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="size-16 rounded-xl bg-gray-100 object-contain sm:size-20"
                        />
                      ) : (
                        <div className="flex size-16 items-center justify-center rounded-xl bg-gray-100 sm:size-20">
                          <Package className="size-6 text-gray-400 sm:size-8" />
                        </div>
                      )}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/product/${item.id}`}>
                          <p className="text-sm font-medium truncate hover:text-primary transition-colors">
                            {item.name}
                          </p>
                        </Link>
                        <button
                          onClick={() => handleRemove(item)}
                          className="group shrink-0 rounded-md p-1 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                          title="Remove item"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>

                      <div className="mt-0.5 flex items-baseline gap-2">
                        <p className="text-base font-bold sm:text-lg">
                          {formatCurrency(item.price)}
                        </p>
                        {item.compareAtPrice > item.price && (
                          <p className="text-xs text-muted-foreground line-through">
                            {formatCurrency(item.compareAtPrice)}
                          </p>
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        {/* Quantity Stepper – pill style */}
                        <div className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50/50">
                          <button
                            onClick={() =>
                              handleQuantityChange(item, item.quantity - 1)
                            }
                            className="flex size-8 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-200/70"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="size-3.5" />
                          </button>
                          <span className="min-w-[2rem] text-center text-sm font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              handleQuantityChange(item, item.quantity + 1)
                            }
                            className="flex size-8 items-center justify-full rounded-full text-gray-600 transition-colors hover:bg-gray-200/70"
                            aria-label="Increase quantity"
                          >
                            <Plus className="size-3.5" />
                          </button>
                        </div>

                        <p className="text-sm font-semibold text-gray-900">
                          {formatCurrency(item.price * item.quantity)}
                        </p>
                      </div>

                      {(item.stock ?? 0) <= 0 && (
                        <p className="mt-1.5 text-[10px] font-medium text-red-500">
                          Out of stock
                        </p>
                      )}

                      {/* Swipe-to-delete hint */}
                      <p className="mt-1.5 text-[10px] text-muted-foreground sm:hidden">
                        Swipe left to delete
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* ── Summary Sidebar ── */}
            <div className="space-y-3">
              {/* Price Details */}
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-gray-500">
                    Price Details
                  </h3>
                  <div className="space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Price ({totalItems} item{totalItems !== 1 ? "s" : ""})
                      </span>
                      <span className="font-medium">
                        {formatCurrency(subtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Delivery</span>
                      <span
                        className={`font-medium ${delivery === 0 ? "text-emerald-600" : ""}`}
                      >
                        {delivery === 0
                          ? "FREE"
                          : formatCurrency(delivery)}
                      </span>
                    </div>

                    {couponApplied && (
                      <div className="flex justify-between text-emerald-600">
                        <span className="flex items-center gap-1">
                          <TagIcon className="size-3" />
                          {appliedCoupon}
                        </span>
                        <span className="font-medium">
                          -{formatCurrency(discount)}
                        </span>
                      </div>
                    )}

                    {totalSavings > 0 && (
                      <div className="flex justify-between text-emerald-600">
                        <span>Price savings</span>
                        <span className="font-medium">
                          -{formatCurrency(totalSavings)}
                        </span>
                      </div>
                    )}

                    <Separator />

                    <div className="flex justify-between text-base">
                      <span className="font-bold">Total</span>
                      <span className="font-bold">{formatCurrency(total)}</span>
                    </div>
                  </div>

                  {totalSavings > 0 && (
                    <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                      You're saving {formatCurrency(totalSavings)} on this order!
                    </p>
                  )}

                  <Link
                    to={
                      mergedItems.length > 0
                        ? `/product/${mergedItems[0].id}/checkout`
                        : "/checkout"
                    }
                    className="mt-4 block"
                  >
                    <Button
                      className="w-full rounded-lg font-semibold"
                      size="lg"
                    >
                      Place Order <ArrowRight className="ml-1 size-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              {/* Coupon Input */}
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-gray-500">
                    <Tag className="size-3.5" /> Apply Coupon
                  </h3>
                  {couponApplied ? (
                    <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <Check className="size-4 text-emerald-600" />
                        <span className="text-sm font-semibold text-emerald-700">
                          {appliedCoupon}
                        </span>
                      </div>
                      <button
                        onClick={handleRemoveCoupon}
                        className="text-xs font-medium text-red-500 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Enter coupon code"
                          value={couponCode}
                          onChange={(e) => {
                            setCouponCode(e.target.value)
                            setCouponError("")
                          }}
                          className="uppercase"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleApplyCoupon}
                          className="shrink-0"
                        >
                          Apply
                        </Button>
                      </div>
                      {couponError && (
                        <p className="mt-1.5 text-xs text-red-500">
                          {couponError}
                        </p>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Trust Badges */}
              <Card className="border-0 shadow-sm">
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="flex size-8 items-center justify-center rounded-full bg-blue-50">
                    <Shield className="size-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold">Secure Checkout</p>
                    <p className="text-[10px] text-muted-foreground">
                      100% payment protection
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
