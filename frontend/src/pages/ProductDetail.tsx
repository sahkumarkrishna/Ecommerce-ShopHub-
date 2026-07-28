import { useState, useEffect } from "react"
import { useParams, Link, useNavigate } from "react-router-dom"
import {
  FiStar, FiHeart, FiShoppingCart, FiTruck, FiRefreshCcw,
  FiChevronRight, FiMinus, FiPlus, FiMapPin, FiCreditCard,
  FiCheck, FiZoomIn, FiSend, FiShield,
} from "react-icons/fi"
import { Button } from "@/components/ui/button"
import { type Product, mapApiProduct, PLACEHOLDER_IMG } from "@/data/products"
import { useCart } from "@/hooks/use-cart"
import { useWishlist } from "@/hooks/use-wishlist"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "@/hooks/use-toast"
import { api } from "@/lib/api"

interface Review {
  id: number
  rating: number
  title: string
  comment: string
  userName: string
  userAvatar?: string
  created_at: string
  helpful?: number
  isVerifiedPurchase?: boolean
  sellerReply?: { comment: string; repliedBy?: number; repliedAt?: string } | string | null
}

function StarRating({ rating, size = "size-3.5" }: { rating: number; size?: string }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <FiStar key={s} className={`${size} ${s <= rating ? "fill-amber-400 text-amber-400" : "text-gray-300"}`} />
      ))}
    </div>
  )
}

export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [product, setProduct] = useState<Product>({
    id: "0", name: "", brand: "", category: "", price: 0, originalPrice: 0,
    discount: 0, rating: 0, reviews: 0, image: PLACEHOLDER_IMG, images: [],
    inStock: false, description: "", features: [], colors: [],
  })
  const [quantity, setQuantity] = useState(1)
  const [selectedColor, setSelectedColor] = useState(0)
  const [selectedImage, setSelectedImage] = useState(0)
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({})
  const [pincode, setPincode] = useState("")
  const [deliveryCheck, setDeliveryCheck] = useState<{ deliverable: boolean; estimate: string | null; codAvailable: boolean; message: string } | null>(null)
  const [checkingDelivery, setCheckingDelivery] = useState(false)
  const [zoomed, setZoomed] = useState(false)
  const [activeTab, setActiveTab] = useState<"description" | "specs">("description")

  const [reviews, setReviews] = useState<Review[]>([])
  const [reviewsLoading, setReviewsLoading] = useState(false)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewTitle, setReviewTitle] = useState("")
  const [reviewComment, setReviewComment] = useState("")
  const [submittingReview, setSubmittingReview] = useState(false)
  const [reviewStats, setReviewStats] = useState({ averageRating: 0, totalReviews: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } })
  const [showAllReviews, setShowAllReviews] = useState(false)
  const [reviewPage, setReviewPage] = useState(1)
  const [hasMoreReviews, setHasMoreReviews] = useState(false)

  const [relatedProducts, setRelatedProducts] = useState<Product[]>([])

  const { addItem, items: cartItems } = useCart()
  const { toggleWishlist, isWishlisted } = useWishlist()
  const { user } = useAuth()
  const wishlisted = isWishlisted(product.id)
  const alreadyInCart = cartItems.some((i) => i.id === product.id && product.id !== "0")

  useEffect(() => {
    if (!id) return
    let cancelled = false
    api.getPublicProduct(Number(id)).then((res: any) => {
      if (!cancelled && res?.data) {
        const p = mapApiProduct(res.data)
        setProduct(p)
        setSelectedOptions(() => {
          const init: Record<string, string> = {}
          p.options?.forEach((opt) => { init[opt.label] = opt.values[0] })
          return init
        })
      }
    }).catch(() => {})
    return () => { cancelled = true }
  }, [id])

  useEffect(() => {
    if (!id) return
    let cancelled = false
    async function loadReviews() {
      setReviewsLoading(true)
      try {
        const res = await api.getProductReviews(Number(id), `limit=${showAllReviews ? 50 : 5}&page=${reviewPage}`) as any
        if (!cancelled && res) {
          const reviewData = Array.isArray(res.data) ? res.data : []
          setReviews(reviewData.map((r: any) => ({
            id: r.id,
            rating: Number(r.rating) || 5,
            title: r.title || "",
            comment: r.comment || r.review || "",
            userName: r.userName || r.user_name || "Customer",
            userAvatar: r.userAvatar || r.user_avatar || "",
            created_at: r.created_at || r.createdAt || "",
            helpful: r.helpfulCount || r.helpful || 0,
            isVerifiedPurchase: r.isVerifiedPurchase || false,
            sellerReply: r.sellerReply || null,
          })))
          if (res.stats) {
            setReviewStats(res.stats)
          }
          setHasMoreReviews(res.totalPages > reviewPage)
        }
      } catch {}
      finally { if (!cancelled) setReviewsLoading(false) }
    }
    loadReviews()
    return () => { cancelled = true }
  }, [id, reviewPage, showAllReviews])

  useEffect(() => {
    if (!product.category || product.id === "0") return
    let cancelled = false
    api.getPublicProducts(`limit=10&category=${product.category}`).then((res: any) => {
      if (!cancelled && res?.data) {
        const mapped = res.data
          .filter((p: any) => String(p.id) !== product.id)
          .slice(0, 5)
          .map((p: any) => mapApiProduct(p))
        if (mapped.length > 0) setRelatedProducts(mapped)
      }
    }).catch(() => {})
    return () => { cancelled = true }
  }, [product.category, product.id])

  const handleAddToCart = async () => {
    if (!user) { toast("Please login to add items to cart", "error"); navigate("/login"); return }
    await addItem({ id: product.id, name: product.name, price: product.price, image: product.image }, quantity)
    toast(`Added to cart`)
  }

  const handleBuyNow = async () => {
    if (!user) { toast("Please login to continue", "error"); navigate("/login"); return }
    await addItem({ id: product.id, name: product.name, price: product.price, image: product.image }, quantity)
    navigate(`/product/${product.id}/checkout`)
  }

  const handleWishlist = async () => {
    if (!user) { toast("Please login to add to wishlist", "error"); navigate("/login"); return }
    await toggleWishlist(product.id)
    toast(wishlisted ? "Removed from Wishlist" : "Added to Wishlist", wishlisted ? "info" : "success")
  }

  const checkDelivery = async () => {
    if (pincode.length < 4) { toast("Enter a valid pincode", "error"); return }
    setCheckingDelivery(true)
    setDeliveryCheck(null)
    try {
      const res = await api.checkPincodeDelivery(pincode) as any
      setDeliveryCheck(res)
    } catch {
      setDeliveryCheck({ deliverable: false, estimate: null, codAvailable: false, message: "Could not check delivery" })
    } finally { setCheckingDelivery(false) }
  }

  async function handleSubmitReview() {
    if (!user) { toast("Please login to write a review", "error"); navigate("/login"); return }
    if (!reviewTitle.trim() || !reviewComment.trim()) { toast("Please fill all fields", "error"); return }
    setSubmittingReview(true)
    try {
      await api.createReview({
        productId: Number(product.id),
        rating: reviewRating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      })
      toast("Review submitted!")
      setReviews([{
        id: Date.now(), rating: reviewRating, title: reviewTitle, comment: reviewComment,
        userName: user.name, created_at: new Date().toISOString(),
      }, ...reviews])
      setReviewStats((prev) => {
        const newTotal = prev.totalReviews + 1
        const newDist = { ...prev.distribution }
        newDist[reviewRating as keyof typeof newDist] = (newDist[reviewRating as keyof typeof newDist] || 0) + 1
        const newAvg = ((prev.averageRating * prev.totalReviews) + reviewRating) / newTotal
        return { averageRating: Math.round(newAvg * 10) / 10, totalReviews: newTotal, distribution: newDist }
      })
      setShowReviewForm(false)
      setReviewTitle("")
      setReviewComment("")
      setReviewRating(5)
    } catch (err: any) {
      toast(err?.message || "Failed to submit review", "error")
    } finally { setSubmittingReview(false) }
  }

  const ratingBreakdown = [5, 4, 3, 2, 1].map((star) => ({
    stars: star,
    count: reviewStats.distribution[star as keyof typeof reviewStats.distribution] || 0,
    pct: reviewStats.totalReviews > 0
      ? Math.round(((reviewStats.distribution[star as keyof typeof reviewStats.distribution] || 0) / reviewStats.totalReviews) * 100)
      : 0,
  }))

  const savings = product.originalPrice - product.price
  const images = product.images.length > 0 ? product.images : [PLACEHOLDER_IMG]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-1.5 px-4 py-2.5 text-xs text-gray-500">
          <Link to="/" className="hover:text-[#2874F0] transition-colors">Home</Link>
          <FiChevronRight className="size-3 text-gray-300" />
          <Link to={`/shop?category=${product.category}`} className="hover:text-[#2874F0] capitalize transition-colors">
            {product.category.replace("-", " ")}
          </Link>
          <FiChevronRight className="size-3 text-gray-300" />
          <span className="font-medium text-gray-800 truncate max-w-[200px]">{product.name}</span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-5">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">

          {/* ============ LEFT: IMAGES ============ */}
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              {product.discount > 0 && (
                <span className="absolute left-3 top-3 z-10 rounded-md bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
                  -{product.discount}%
                </span>
              )}
              <button
                className="absolute right-3 top-3 z-10 rounded-full bg-white/80 p-2 shadow-sm backdrop-blur transition-colors hover:bg-white"
                onClick={() => setZoomed(!zoomed)}
              >
                <FiZoomIn className="size-4 text-gray-600" />
              </button>
              <div
                className={`flex cursor-zoom-in items-center justify-center p-8 transition-all duration-300 ${zoomed ? "cursor-zoom-out" : ""}`}
                onClick={() => setZoomed(!zoomed)}
              >
                <img
                  src={images[selectedImage] || PLACEHOLDER_IMG}
                  alt={product.name}
                  className={`object-contain transition-all duration-500 ${
                    zoomed ? "max-h-[30rem] scale-125" : "max-h-[28rem]"
                  }`}
                />
              </div>
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="grid grid-cols-5 gap-2">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => { setSelectedImage(i); setZoomed(false) }}
                    className={`relative overflow-hidden rounded-xl border-2 bg-white p-1.5 transition-all ${
                      selectedImage === i
                        ? "border-[#2874F0] shadow-sm"
                        : "border-gray-100 hover:border-gray-300"
                    }`}
                  >
                    <img src={img} alt="" className="h-14 w-full object-contain" />
                  </button>
                ))}
              </div>
            )}

            {/* Desktop: Add to Cart + Buy Now */}
            <div className="hidden gap-3 lg:grid lg:grid-cols-2">
              <Button
                size="lg"
                onClick={handleAddToCart}
                disabled={!product.inStock}
                className={`rounded-xl font-semibold text-white shadow-sm transition-all ${
                  alreadyInCart
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-rose-500 hover:bg-rose-600"
                }`}
              >
                {alreadyInCart ? (
                  <><FiCheck className="mr-2 size-4" />Added to Cart</>
                ) : (
                  <><FiShoppingCart className="mr-2 size-4" />Add to Cart</>
                )}
              </Button>
              <Button
                size="lg"
                onClick={handleBuyNow}
                disabled={!product.inStock}
                className="rounded-xl bg-[#2874F0] font-semibold text-white shadow-sm hover:bg-[#1a5dc8]"
              >
                Buy Now
              </Button>
            </div>
          </div>

          {/* ============ RIGHT: INFO ============ */}
          <div className="space-y-4">
            {/* Title & Rating */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wider text-gray-400">{product.brand}</p>
              <h1 className="mt-1 text-lg font-semibold leading-snug text-gray-900">{product.name}</h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5">
                  <FiStar className="size-3.5 fill-emerald-500 text-emerald-500" />
                  <span className="text-sm font-bold text-emerald-700">{product.rating}</span>
                </span>
                <span className="text-xs text-gray-400">{product.reviews.toLocaleString()} ratings</span>
                {product.inStock ? (
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-600">In Stock</span>
                ) : (
                  <span className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600">Out of Stock</span>
                )}
              </div>
            </div>

            {/* Price */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-extrabold text-gray-900">₹{product.price.toLocaleString("en-IN")}</span>
                {product.originalPrice > product.price && (
                  <>
                    <span className="text-sm text-gray-400 line-through">₹{product.originalPrice.toLocaleString("en-IN")}</span>
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-sm font-bold text-emerald-600">
                      {product.discount}% off
                    </span>
                  </>
                )}
              </div>
              {savings > 0 && (
                <p className="mt-1.5 text-xs font-medium text-emerald-600">You save ₹{savings.toLocaleString("en-IN")} on this item</p>
              )}
              <p className="mt-1 text-xs text-gray-400">Inclusive of all taxes · Free delivery above ₹499</p>
            </div>

            {/* Color */}
            {product.colors.length > 0 && (
              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gray-500">Color</p>
                <div className="flex flex-wrap gap-2.5">
                  {product.colors.map((color, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedColor(i)}
                      className={`flex items-center gap-2 rounded-lg border-2 px-3 py-1.5 text-sm transition-all ${
                        selectedColor === i
                          ? "border-[#2874F0] bg-[#2874F0]/5 font-semibold text-[#2874F0]"
                          : "border-gray-200 text-gray-600 hover:border-gray-300"
                      }`}
                      style={{ backgroundColor: selectedColor === i ? undefined : undefined }}
                    >
                      <span className="size-4 rounded-full border border-gray-200" style={{ backgroundColor: color }} />
                      <span className="text-xs">{color}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Options */}
            {product.options && product.options.map((option) => (
              <div key={option.label} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gray-500">{option.label}</p>
                <div className="flex flex-wrap gap-2">
                  {option.values.map((val) => (
                    <button
                      key={val}
                      onClick={() => setSelectedOptions((prev) => ({ ...prev, [option.label]: val }))}
                      className={`rounded-lg border-2 px-4 py-1.5 text-sm font-medium transition-all ${
                        selectedOptions[option.label] === val
                          ? "border-[#2874F0] bg-[#2874F0]/5 text-[#2874F0]"
                          : "border-gray-200 text-gray-600 hover:border-gray-300"
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {/* Quantity + Delivery */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Quantity</p>
                <div className="inline-flex items-center rounded-lg border border-gray-200">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="flex size-8 items-center justify-center rounded-l-lg text-gray-500 transition-colors hover:bg-gray-50"
                  >
                    <FiMinus className="size-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold">{quantity}</span>
                  <button
                    onClick={() => setQuantity(Math.min(10, quantity + 1))}
                    className="flex size-8 items-center justify-center rounded-r-lg text-gray-500 transition-colors hover:bg-gray-50"
                  >
                    <FiPlus className="size-3.5" />
                  </button>
                </div>
              </div>

              <div className="my-3 h-px bg-gray-100" />

              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gray-500">Delivery Options</p>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <FiMapPin className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Enter Pincode"
                    value={pincode}
                    onChange={(e) => { setPincode(e.target.value); setDeliveryCheck(null) }}
                    onKeyDown={(e) => e.key === "Enter" && checkDelivery()}
                    className="h-10 w-full rounded-lg border border-gray-200 pl-9 pr-3 text-sm focus:border-[#2874F0] focus:outline-none focus:ring-1 focus:ring-[#2874F0]/20"
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={checkDelivery}
                  disabled={checkingDelivery || pincode.length < 4}
                  className="rounded-lg border-[#2874F0] px-4 text-xs font-semibold text-[#2874F0] hover:bg-[#2874F0]/5"
                >
                  {checkingDelivery ? "..." : "Check"}
                </Button>
              </div>

              {deliveryCheck && (
                <div className={`mt-3 rounded-lg border p-3 ${
                  deliveryCheck.deliverable
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-red-200 bg-red-50"
                }`}>
                  <div className="flex items-center gap-2">
                    {deliveryCheck.deliverable
                      ? <FiCheck className="size-4 text-emerald-600" />
                      : <FiRefreshCcw className="size-4 text-red-500" />}
                    <p className={`text-sm font-semibold ${
                      deliveryCheck.deliverable ? "text-emerald-700" : "text-red-600"
                    }`}>
                      {deliveryCheck.message}
                    </p>
                  </div>
                  {deliveryCheck.deliverable && deliveryCheck.estimate && (
                    <p className="ml-6 mt-1 text-xs text-emerald-600">
                      Est. delivery: <strong>{deliveryCheck.estimate}</strong>
                    </p>
                  )}
                  {deliveryCheck.deliverable && deliveryCheck.codAvailable && (
                    <p className="ml-6 text-xs text-emerald-600">Cash on delivery available</p>
                  )}
                </div>
              )}

              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  { icon: <FiTruck />, label: "Free Delivery", sub: "Orders above ₹499", color: "text-emerald-500" },
                  { icon: <FiShield />, label: "Secure Payment", sub: "100% protected", color: "text-blue-500" },
                  { icon: <FiRefreshCcw />, label: "7-Day Returns", sub: "Easy policy", color: "text-amber-500" },
                ].map((item) => (
                  <div key={item.label} className="flex flex-col items-center gap-1 rounded-lg bg-gray-50 p-2.5 text-center">
                    <div className={`size-8 flex items-center justify-center rounded-full bg-white shadow-sm ${item.color}`}>
                      {item.icon}
                    </div>
                    <p className="text-[10px] font-bold text-gray-700 leading-tight">{item.label}</p>
                    <p className="text-[9px] text-gray-400 leading-tight">{item.sub}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Seller */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">Seller</p>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-[#2874F0]">{product.brand}</span>
                <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-2 py-0.5">
                  <FiStar className="size-3 fill-emerald-500 text-emerald-500" />
                  <span className="text-xs font-bold text-emerald-700">4.{Math.floor(Math.random() * 9) + 1}</span>
                </span>
              </div>
              <div className="mt-2 flex items-center gap-4 text-xs text-gray-400">
                <span className="flex items-center gap-1"><FiCreditCard className="size-3" /> GST invoice</span>
                <span className="flex items-center gap-1"><FiCreditCard className="size-3" /> Pay on delivery</span>
              </div>
            </div>

            {/* Highlights */}
            {product.features.length > 0 && (
              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gray-500">Highlights</p>
                <ul className="space-y-2">
                  {product.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-gray-600">
                      <div className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald-400" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Description / Specs Tabs */}
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              <div className="flex border-b border-gray-100">
                {(["description", "specs"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 py-3 text-sm font-semibold capitalize transition-all ${
                      activeTab === tab
                        ? "border-b-2 border-[#2874F0] text-[#2874F0]"
                        : "text-gray-400 hover:text-gray-600"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <div className="p-5">
                {activeTab === "description" ? (
                  <p className="text-sm leading-relaxed text-gray-600">
                    {product.description || "No description available."}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {product.specs && product.specs.length > 0 ? (
                      product.specs.map((s: { label: string; value: string }, i: number) => (
                        <div key={i} className={`flex py-2 text-sm ${i % 2 === 0 ? "bg-gray-50" : ""} px-3 rounded-lg`}>
                          <span className="w-40 shrink-0 font-medium text-gray-500">{s.label}</span>
                          <span className="text-gray-800">{s.value}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-gray-400">No specifications available.</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Wishlist */}
            <button
              onClick={handleWishlist}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl border-2 py-3 text-sm font-semibold transition-all ${
                wishlisted
                  ? "border-rose-200 bg-rose-50 text-rose-600"
                  : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              <FiHeart className={`size-4 ${wishlisted ? "fill-rose-500" : ""}`} />
              {wishlisted ? "Saved to Wishlist" : "Add to Wishlist"}
            </button>
          </div>
        </div>

        {/* ============ REVIEWS ============ */}
        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-gray-900">Ratings & Reviews</h3>
            <Button
              size="sm"
              variant="outline"
              className="rounded-lg border-[#2874F0] text-xs font-semibold text-[#2874F0] hover:bg-[#2874F0]/5"
              onClick={() => {
                if (!user) { toast("Please login to write a review", "error"); navigate("/login"); return }
                setShowReviewForm(!showReviewForm)
              }}
            >
              <FiSend className="mr-1 size-3" /> Write a Review
            </Button>
          </div>

          <div className="flex flex-col gap-5 sm:flex-row">
            {/* Summary */}
            <div className="flex flex-col items-center gap-1 rounded-xl bg-gray-50 px-6 py-4 sm:min-w-[140px]">
              <span className="text-4xl font-extrabold text-gray-900">{reviewStats.averageRating || product.rating}</span>
              <StarRating rating={Math.round(reviewStats.averageRating || product.rating)} size="size-4" />
              <p className="mt-1 text-xs text-gray-400">{reviewStats.totalReviews || product.reviews} ratings</p>
            </div>
            {/* Bars */}
            <div className="flex-1 space-y-1.5">
              {ratingBreakdown.map((r) => (
                <div key={r.stars} className="flex items-center gap-2.5 text-xs">
                  <span className="w-6 text-right font-medium text-gray-500">{r.stars}</span>
                  <FiStar className="size-3 fill-amber-400 text-amber-400" />
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${r.pct}%` }} />
                  </div>
                  <span className="w-12 text-right text-gray-400">{r.count} ({r.pct}%)</span>
                </div>
              ))}
            </div>
          </div>

          {/* Review Form */}
          {showReviewForm && (
            <div className="mt-5 rounded-xl border border-gray-200 bg-gray-50 p-4">
              <h4 className="mb-3 text-sm font-bold text-gray-900">Your Review</h4>
              <div className="mb-3">
                <p className="mb-1.5 text-xs font-medium text-gray-600">Rating</p>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button key={star} onClick={() => setReviewRating(star)}>
                      <FiStar className={`size-7 transition-colors ${
                        star <= reviewRating ? "fill-amber-400 text-amber-400" : "text-gray-300 hover:text-amber-200"
                      }`} />
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                placeholder="Review headline"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                className="mb-2 h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm focus:border-[#2874F0] focus:outline-none focus:ring-1 focus:ring-[#2874F0]/20"
              />
              <textarea
                placeholder="Write your experience..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                rows={3}
                className="mb-3 w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-[#2874F0] focus:outline-none focus:ring-1 focus:ring-[#2874F0]/20"
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  className="rounded-lg bg-[#2874F0] text-xs font-semibold text-white"
                  onClick={handleSubmitReview}
                  disabled={submittingReview}
                >
                  {submittingReview ? "Submitting..." : "Submit"}
                </Button>
                <Button size="sm" variant="ghost" className="text-xs text-gray-500" onClick={() => setShowReviewForm(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Individual Reviews */}
          {reviewsLoading && reviews.length === 0 ? (
            <div className="mt-5 space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-8 rounded bg-gray-200" />
                    <div className="h-4 w-32 rounded bg-gray-200" />
                  </div>
                  <div className="mt-2 h-3 w-full rounded bg-gray-100" />
                  <div className="mt-1 h-3 w-3/4 rounded bg-gray-100" />
                  <div className="mt-2 h-3 w-24 rounded bg-gray-100" />
                </div>
              ))}
            </div>
          ) : reviews.length > 0 ? (
            <div className="mt-5 divide-y divide-gray-100">
              {reviews.map((review) => (
                <div key={review.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5">
                      <FiStar className="size-3 fill-emerald-500 text-emerald-500" />
                      <span className="text-xs font-bold text-emerald-700">{review.rating}</span>
                    </span>
                    <span className="text-sm font-semibold text-gray-800">{review.title}</span>
                    {review.isVerifiedPurchase && (
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-600">
                        <FiCheck className="size-2.5" /> Verified
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{review.comment}</p>

                  {review.sellerReply && (
                    <div className="mt-2 ml-4 rounded-lg border-l-2 border-[#2874F0] bg-blue-50/50 px-3 py-2">
                      <p className="text-[11px] font-semibold text-[#2874F0]">Seller Reply</p>
                      <p className="mt-0.5 text-xs text-gray-600">{typeof review.sellerReply === 'string' ? review.sellerReply : review.sellerReply.comment}</p>
                    </div>
                  )}

                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <div className="size-5 rounded-full bg-gray-200 flex items-center justify-center text-[10px] font-bold text-gray-500">
                        {review.userAvatar ? (
                          <img src={review.userAvatar} alt="" className="size-5 rounded-full object-cover" />
                        ) : (
                          (review.userName || "C")[0].toUpperCase()
                        )}
                      </div>
                      <span className="text-[11px] text-gray-400">
                        {review.userName}
                      </span>
                    </div>
                    <span className="text-[11px] text-gray-300">·</span>
                    <span className="text-[11px] text-gray-400">
                      {new Date(review.created_at).toLocaleDateString("en-IN", {
                        day: "numeric", month: "short", year: "numeric",
                      })}
                    </span>
                    {(review.helpful ?? 0) > 0 && (
                      <>
                        <span className="text-[11px] text-gray-300">·</span>
                        <span className="text-[11px] text-gray-400">{review.helpful} found helpful</span>
                      </>
                    )}
                  </div>
                </div>
              ))}

              {hasMoreReviews && !showAllReviews && (
                <div className="pt-4 text-center">
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-lg border-gray-200 text-xs font-medium text-gray-500 hover:bg-gray-50"
                    onClick={() => { setShowAllReviews(true); setReviewPage(1) }}
                  >
                    Load More Reviews
                  </Button>
                </div>
              )}
            </div>
          ) : (
            !reviewsLoading && (
              <p className="mt-5 text-center text-sm text-gray-400">No reviews yet. Be the first to review!</p>
            )
          )}
        </div>

        {/* ============ SIMILAR PRODUCTS ============ */}
        {relatedProducts.length > 0 && (
          <section className="mt-6 mb-8">
            <h2 className="mb-4 text-base font-bold text-gray-900">Similar Products</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {relatedProducts.map((p) => (
                <Link key={p.id} to={`/product/${p.id}`}>
                  <div className="group h-full overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all hover:shadow-md">
                    <div className="relative bg-gray-50 p-4">
                      <img
                        src={p.image}
                        alt={p.name}
                        className="mx-auto h-36 w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-3">
                      <p className="text-[10px] font-medium text-gray-400">{p.brand}</p>
                      <h3 className="mt-0.5 line-clamp-2 text-[13px] font-semibold leading-tight text-gray-800">{p.name}</h3>
                      <div className="mt-1.5 flex items-center gap-0.5">
                        <FiStar className="size-3 fill-emerald-500 text-emerald-500" />
                        <span className="text-xs font-bold text-emerald-700">{p.rating}</span>
                      </div>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="text-[15px] font-bold text-gray-900">₹{p.price.toLocaleString("en-IN")}</span>
                        {p.originalPrice > p.price && (
                          <span className="text-[11px] text-gray-400 line-through">₹{p.originalPrice.toLocaleString("en-IN")}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* ============ MOBILE STICKY BAR ============ */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white p-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] lg:hidden">
        <div className="flex gap-3">
          <Button
            onClick={handleAddToCart}
            disabled={!product.inStock}
            className={`flex-1 rounded-xl font-semibold text-white ${
              alreadyInCart ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-500 hover:bg-rose-600"
            }`}
          >
            {alreadyInCart ? (
              <><FiCheck className="mr-1.5 size-4" />Added</>
            ) : (
              <><FiShoppingCart className="mr-1.5 size-4" />Add to Cart</>
            )}
          </Button>
          <Button
            onClick={handleBuyNow}
            disabled={!product.inStock}
            className="flex-1 rounded-xl bg-[#2874F0] font-semibold text-white hover:bg-[#1a5dc8]"
          >
            Buy Now
          </Button>
        </div>
      </div>

      {/* Bottom spacer for mobile sticky bar */}
      <div className="h-20 lg:hidden" />
    </div>
  )
}
