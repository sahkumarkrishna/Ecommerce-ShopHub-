import { useState, useEffect } from "react"
import { useParams, Link, useNavigate } from "react-router-dom"
import {
  FiStar, FiHeart, FiShoppingCart, FiTruck, FiRefreshCcw,
  FiChevronRight, FiMinus, FiPlus, FiMapPin, FiCreditCard,
  FiCheck, FiZoomIn,
} from "react-icons/fi"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { products as fallbackProducts, type Product } from "@/data/products"
import { useCart } from "@/hooks/use-cart"
import { useWishlist } from "@/hooks/use-wishlist"
import { toast } from "@/hooks/use-toast"
import { api } from "@/lib/api"

function mapApiProduct(p: any): Product {
  const price = Number(p.price)
  const compareAt = Number(p.compareAtPrice) || price
  const discount = compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : 0
  let imgs: string[] = []
  try { imgs = typeof p.images === "string" ? JSON.parse(p.images) : Array.isArray(p.images) ? p.images : [] } catch { imgs = [] }
  if (imgs.length === 0) imgs = ["https://placehold.co/400x400/f5f5f5/999999?text=Product"]
  let colors: string[] = []
  try { colors = typeof p.availableColors === "string" ? JSON.parse(p.availableColors) : Array.isArray(p.availableColors) ? p.availableColors : [] } catch { colors = [] }
  let options: Array<{ label: string; values: string[] }> | undefined
  try {
    if (typeof p.availableSizes === "string") {
      const parsed = JSON.parse(p.availableSizes)
      if (Array.isArray(parsed) && parsed.length > 0) options = [{ label: "Size", values: parsed.map(String) }]
    } else if (Array.isArray(p.availableSizes) && p.availableSizes.length > 0) {
      options = [{ label: "Size", values: p.availableSizes.map(String) }]
    }
  } catch { /* skip */ }
  let features: string[] = []
  try { features = typeof p.tags === "string" ? JSON.parse(p.tags) : Array.isArray(p.tags) ? p.tags : [] } catch { features = [] }
  return {
    id: String(p.id), name: p.name, brand: p.brand || "",
    category: (p.category || "").toLowerCase().replace(/\s+/g, "-"),
    price, originalPrice: compareAt, discount,
    rating: Number(p.rating) || 4.0, reviews: Number(p.totalSold) || 0,
    image: imgs[0], images: imgs,
    inStock: p.trackInventory ? (p.stock || 0) > 0 : true,
    description: p.description || "", features, colors, options,
  }
}

export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState<Product>(fallbackProducts[0])

  useEffect(() => {
    if (!id) return
    let cancelled = false
    api.getPublicProduct(Number(id)).then((res: any) => {
      if (!cancelled && res?.data) setProduct(mapApiProduct(res.data))
    }).catch(() => {
      if (!cancelled) {
        const found = fallbackProducts.find((p) => p.id === id)
        if (found) setProduct(found)
      }
    })
    return () => { cancelled = true }
  }, [id])
  const [quantity, setQuantity] = useState(1)
  const [selectedColor, setSelectedColor] = useState(0)
  const [selectedImage, setSelectedImage] = useState(0)
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    product.options?.forEach((opt) => {
      init[opt.label] = opt.values[0]
    })
    return init
  })
  const [pincode, setPincode] = useState("")
  const [addedToCart, setAddedToCart] = useState(false)
  const [zoomed, setZoomed] = useState(false)

  const { addItem } = useCart()
  const { toggleWishlist, isWishlisted } = useWishlist()
  const wishlisted = isWishlisted(product.id)

  const relatedProducts = fallbackProducts
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 5)

  const handleAddToCart = () => {
    for (let i = 0; i < quantity; i++) {
      addItem({ id: product.id, name: product.name, price: product.price, image: product.image })
    }
    setAddedToCart(true)
    toast(`"${product.name.slice(0, 30)}..." added to cart`)
    setTimeout(() => setAddedToCart(false), 2000)
  }

  const handleBuyNow = () => {
    for (let i = 0; i < quantity; i++) {
      addItem({ id: product.id, name: product.name, price: product.price, image: product.image })
    }
    navigate("/checkout")
  }

  const handleWishlist = () => {
    toggleWishlist(product.id)
    toast(
      wishlisted
        ? "Removed from Wishlist"
        : `"${product.name.slice(0, 30)}..." added to Wishlist`,
      wishlisted ? "info" : "success"
    )
  }

  const angleLabels = ["Front", "Side", "Detail", "Back"]

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 text-xs text-gray-500">
          <Link to="/" className="hover:text-[#2874F0]">Home</Link>
          <FiChevronRight className="size-3" />
          <Link to="/shop" className="hover:text-[#2874F0]">Shop</Link>
          <FiChevronRight className="size-3" />
          <Link to={`/shop?category=${product.category}`} className="hover:text-[#2874F0] capitalize">
            {product.category.replace("-", " ")}
          </Link>
          <FiChevronRight className="size-3" />
          <span className="font-medium text-gray-800 truncate max-w-[200px]">{product.name}</span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-4">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          {/* Product Images */}
          <div className="space-y-3">
            {/* Main Image */}
            <div
              className="relative bg-white p-6 cursor-zoom-in"
              onClick={() => setZoomed(!zoomed)}
            >
              <Badge className="absolute left-4 top-4 bg-[#FF6161] text-white text-[10px] rounded-sm z-10">
                -{product.discount}%
              </Badge>
              {zoomed && (
                <button
                  className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-1.5 shadow-md hover:bg-white"
                  onClick={(e) => { e.stopPropagation(); setZoomed(false) }}
                >
                  <FiZoomIn className="size-4 text-gray-600" />
                </button>
              )}
              <img
                src={product.images[selectedImage]}
                alt={product.name}
                className={`mx-auto w-full object-contain transition-all duration-300 ${
                  zoomed ? "h-[32rem] scale-110" : "h-72 md:h-96"
                }`}
              />
            </div>

            {/* Thumbnail Gallery */}
            <div className="grid grid-cols-4 gap-2">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => { setSelectedImage(i); setZoomed(false) }}
                  className={`relative cursor-pointer bg-white p-2 transition-all ${
                    selectedImage === i
                      ? "border-2 border-[#2874F0] shadow-sm"
                      : "border border-gray-200 hover:border-gray-400"
                  }`}
                >
                  <img src={img} alt={angleLabels[i]} className="h-16 w-full object-contain" />
                  <span className="absolute bottom-0.5 left-0 right-0 text-center text-[9px] text-gray-400">
                    {angleLabels[i]}
                  </span>
                </button>
              ))}
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                size="lg"
                className={`rounded-sm font-semibold text-white transition-all ${
                  addedToCart
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-[#FF6161] hover:bg-[#e55555]"
                }`}
                onClick={handleAddToCart}
              >
                {addedToCart ? (
                  <><FiCheck className="size-4 mr-1" /> ADDED</>
                ) : (
                  <><FiShoppingCart className="size-4 mr-1" /> ADD TO CART</>
                )}
              </Button>
              <Button
                size="lg"
                className="rounded-sm bg-[#2874F0] text-white hover:bg-[#1a5dc8] font-semibold"
                onClick={handleBuyNow}
              >
                BUY NOW
              </Button>
            </div>
          </div>

          {/* Product Info */}
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-gray-500">{product.brand}</p>
              <h1 className="mt-1 text-lg font-medium text-gray-900 md:text-xl">{product.name}</h1>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex items-center gap-0.5 rounded-sm bg-green-50 px-2 py-0.5">
                  <FiStar className="size-3.5 fill-green-500 text-green-500" />
                  <span className="text-sm font-bold text-green-700">{product.rating}</span>
                </div>
                <span className="text-xs text-gray-400">{product.reviews.toLocaleString()} ratings</span>
              </div>
            </div>

            <Separator />

            {/* Price */}
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-gray-900">₹{product.price}</span>
                <span className="text-sm text-gray-400 line-through">₹{product.originalPrice}</span>
                <span className="text-sm font-semibold text-green-600">{product.discount}% off</span>
              </div>
              <p className="mt-1 text-xs text-gray-500">+ ₹69 Secured Packaging Fee</p>
            </div>

            {/* Colors */}
            {product.colors.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-semibold text-gray-900">Color</p>
                <div className="flex gap-2">
                  {product.colors.map((color, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedColor(i)}
                      className={`size-9 rounded-full border-2 transition-all ${
                        selectedColor === i ? "border-[#2874F0] scale-110 ring-2 ring-[#2874F0]/20" : "border-gray-200 hover:border-gray-400"
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Product Options (Size, RAM, Storage etc.) */}
            {product.options && product.options.map((option) => (
              <div key={option.label}>
                <p className="mb-2 text-sm font-semibold text-gray-900">
                  {option.label}: <span className="font-normal text-gray-600">{selectedOptions[option.label]}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {option.values.map((val) => (
                    <button
                      key={val}
                      onClick={() => setSelectedOptions((prev) => ({ ...prev, [option.label]: val }))}
                      className={`rounded-sm border px-4 py-1.5 text-sm font-medium transition-all ${
                        selectedOptions[option.label] === val
                          ? "border-[#2874F0] bg-[#2874F0]/5 text-[#2874F0] ring-1 ring-[#2874F0]"
                          : "border-gray-200 text-gray-700 hover:border-gray-400"
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {/* Quantity */}
            <div>
              <p className="mb-2 text-sm font-semibold text-gray-900">Quantity</p>
              <div className="inline-flex items-center border border-gray-200">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="flex size-8 items-center justify-center text-gray-600 hover:bg-gray-50"
                >
                  <FiMinus className="size-3" />
                </button>
                <span className="w-10 text-center text-sm font-semibold">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(10, quantity + 1))}
                  className="flex size-8 items-center justify-center text-gray-600 hover:bg-gray-50"
                >
                  <FiPlus className="size-3" />
                </button>
              </div>
            </div>

            {/* Delivery */}
            <Card className="border-gray-200">
              <CardContent className="p-4">
                <p className="mb-3 text-sm font-semibold text-gray-900">Delivery Options</p>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <FiMapPin className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Enter Delivery Pincode"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      className="h-9 w-full rounded-sm border border-gray-200 pl-9 pr-3 text-xs focus:border-[#2874F0] focus:outline-none"
                    />
                  </div>
                  <Button variant="ghost" size="sm" className="rounded-sm text-[#2874F0] font-semibold text-xs">
                    Check
                  </Button>
                </div>
                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2 text-xs text-gray-600">
                    <FiTruck className="size-3.5 text-green-600" />
                    <span>Delivery by <span className="font-semibold">Tomorrow</span> | <span className="text-green-600 font-semibold">FREE</span></span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-600">
                    <FiCreditCard className="size-3.5" />
                    <span>Pay on delivery available</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-600">
                    <FiRefreshCcw className="size-3.5" />
                    <span>7 days replacement policy</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Separator />

            {/* Seller */}
            <div>
              <p className="mb-1 text-sm font-semibold text-gray-900">Seller</p>
              <div className="flex items-center gap-3">
                <Link to="#" className="text-sm font-medium text-[#2874F0] hover:underline">{product.brand}</Link>
                <div className="flex items-center gap-0.5 rounded-sm bg-green-50 px-1.5 py-0.5">
                  <FiStar className="size-3 fill-green-500 text-green-500" />
                  <span className="text-xs font-bold text-green-700">4.{Math.floor(Math.random() * 9) + 1}</span>
                </div>
              </div>
              <p className="mt-1 text-xs text-gray-500">GST invoice available</p>
            </div>

            <Separator />

            {/* Highlights */}
            <div>
              <p className="mb-2 text-sm font-semibold text-gray-900">Highlights</p>
              <ul className="space-y-1.5">
                {product.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm text-gray-600">
                    <div className="size-1 rounded-full bg-gray-400" />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>

            <Separator />

            {/* Description */}
            <div>
              <p className="mb-2 text-sm font-semibold text-gray-900">Description</p>
              <p className="text-sm leading-relaxed text-gray-600">{product.description}</p>
            </div>

            {/* Wishlist */}
            <Button
              variant="outline"
              className="w-full rounded-sm border-gray-200 text-gray-700 hover:bg-gray-50"
              onClick={handleWishlist}
            >
              <FiHeart className={`size-4 mr-2 ${wishlisted ? "fill-[#FF6161] text-[#FF6161]" : ""}`} />
              {wishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
            </Button>
          </div>
        </div>

        {/* Reviews */}
        <Card className="mt-6 border-gray-200">
          <CardContent className="p-5">
            <h3 className="mb-4 text-base font-bold text-gray-900">Ratings & Reviews</h3>
            <div className="flex items-center gap-6">
              <div className="text-center">
                <div className="flex items-center gap-1 rounded-sm bg-green-50 px-3 py-1.5">
                  <FiStar className="size-5 fill-green-500 text-green-500" />
                  <span className="text-2xl font-bold text-green-700">{product.rating}</span>
                </div>
                <p className="mt-1 text-xs text-gray-400">{product.reviews.toLocaleString()} ratings</p>
              </div>
              <div className="flex-1 space-y-1">
                {[
                  { stars: 5, pct: 65 },
                  { stars: 4, pct: 20 },
                  { stars: 3, pct: 8 },
                  { stars: 2, pct: 4 },
                  { stars: 1, pct: 3 },
                ].map((r) => (
                  <div key={r.stars} className="flex items-center gap-2 text-xs">
                    <span className="w-8 text-gray-500">{r.stars} ★</span>
                    <div className="h-1.5 flex-1 overflow-hidden bg-gray-200">
                      <div className="h-full bg-green-500" style={{ width: `${r.pct}%` }} />
                    </div>
                    <span className="w-8 text-right text-gray-400">{r.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Similar Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-6 mb-6">
            <h2 className="mb-4 text-base font-bold text-gray-900">Similar Products</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {relatedProducts.map((p) => (
                <Link key={p.id} to={`/product/${p.id}`}>
                  <Card className="group h-full cursor-pointer overflow-hidden border-gray-200 transition-all duration-200 hover:shadow-md">
                    <div className="relative bg-gray-50 p-4">
                      <img src={p.image} alt={p.name} className="mx-auto h-36 w-full object-contain transition-transform group-hover:scale-105" />
                    </div>
                    <CardContent className="p-3">
                      <p className="text-[11px] font-medium text-gray-500">{p.brand}</p>
                      <h3 className="mt-0.5 line-clamp-2 text-[13px] font-medium leading-tight text-gray-800">{p.name}</h3>
                      <div className="mt-1.5 flex items-center gap-1">
                        <div className="flex items-center gap-0.5 rounded-sm bg-green-50 px-1.5 py-0.5 text-[11px] font-semibold text-green-700">
                          <FiStar className="size-3 fill-green-500 text-green-500" />{p.rating}
                        </div>
                      </div>
                      <div className="mt-1.5 flex items-baseline gap-1.5">
                        <span className="text-[15px] font-bold text-gray-900">₹{p.price}</span>
                        <span className="text-[12px] text-gray-400 line-through">₹{p.originalPrice}</span>
                        <span className="text-[11px] font-semibold text-green-600">{p.discount}% off</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
