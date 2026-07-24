import { useState, useEffect, useCallback } from "react"
import { Link } from "react-router-dom"
import { FiChevronRight, FiChevronLeft, FiStar, FiTruck, FiShield, FiRefreshCcw, FiHeadphones, FiZap } from "react-icons/fi"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { products as fallbackProducts, type Product } from "@/data/products"
import { api } from "@/lib/api"

const homeBanners = [
  {
    id: 1,
    title: "Mega Electronics Sale",
    subtitle: "Up to 80% Off",
    description: "Smartphones, Laptops, Headphones & more | Bank Offer: 10% Extra Discount",
    gradient: "from-[#1a237e] via-[#283593] to-[#2874F0]",
    cta: "Shop Electronics",
    link: "/shop?category=electronics",
    emoji: "📱",
    badge: "BEST SELLER",
  },
  {
    id: 2,
    title: "Fashion Fest",
    subtitle: "Min 50-80% Off",
    description: "Top Brands for Men & Women | Extra 15% Off with SuperCoins",
    gradient: "from-[#FF6161] via-[#ef4444] to-[#dc2626]",
    cta: "Shop Fashion",
    link: "/shop?category=fashion",
    emoji: "👗",
    badge: "TRENDING",
  },
  {
    id: 3,
    title: "Home & Kitchen",
    subtitle: "Starting ₹149",
    description: "Premium Appliances, Cookware, Furniture & Decor | No Cost EMI Available",
    gradient: "from-[#059669] via-[#10b981] to-[#06b6d4]",
    cta: "Explore Deals",
    link: "/shop?category=home-living",
    emoji: "🏡",
    badge: "NEW ARRIVALS",
  },
  {
    id: 4,
    title: "Sports & Fitness",
    subtitle: "Min 40% Off",
    description: "Cricket Bats, Running Shoes, Yoga Mats & Gym Essentials | Free Delivery",
    gradient: "from-[#7c3aed] via-[#a855f7] to-[#c084fc]",
    cta: "Shop Sports",
    link: "/shop?category=sports",
    emoji: "🏏",
    badge: "HOT DEAL",
  },
  {
    id: 5,
    title: "Books & More",
    subtitle: "Up to 70% Off",
    description: "Bestsellers, Novels, Exam Prep Books | Buy 2 Get 1 Free Offer",
    gradient: "from-[#ea580c] via-[#f97316] to-[#fb923c]",
    cta: "Browse Books",
    link: "/shop?category=books",
    emoji: "📚",
    badge: "LIMITED TIME",
  },
]

export default function Home() {
  const [currentBanner, setCurrentBanner] = useState(0)
  const [products, setProducts] = useState<Product[]>(fallbackProducts)

  useEffect(() => {
    let cancelled = false
    api.getPublicProducts("limit=50&isFeatured=false").then((res: any) => {
      if (!cancelled && res?.data) {
        setProducts(res.data.map((p: any) => {
          const price = Number(p.price)
          const compareAt = Number(p.compareAtPrice) || price
          const discount = compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : 0
          let imgs: string[] = []
          try { imgs = typeof p.images === "string" ? JSON.parse(p.images) : Array.isArray(p.images) ? p.images : [] } catch { imgs = [] }
          if (imgs.length === 0) imgs = ["https://placehold.co/400x400/f5f5f5/999999?text=Product"]
          return {
            id: String(p.id), name: p.name, brand: p.brand || "",
            category: (p.category || "").toLowerCase().replace(/\s+/g, "-"),
            price, originalPrice: compareAt, discount,
            rating: Number(p.rating) || 4.0, reviews: Number(p.totalSold) || 0,
            image: imgs[0], images: imgs,
            inStock: p.trackInventory ? (p.stock || 0) > 0 : true,
            description: p.description || "", features: [], colors: [],
          }
        }))
      }
    }).catch(() => {})
    return () => { cancelled = true }
  }, [])

  const nextBanner = useCallback(() => {
    setCurrentBanner((prev) => (prev + 1) % homeBanners.length)
  }, [])

  const prevBanner = useCallback(() => {
    setCurrentBanner((prev) => (prev - 1 + homeBanners.length) % homeBanners.length)
  }, [])

  useEffect(() => {
    const timer = setInterval(nextBanner, 2000)
    return () => clearInterval(timer)
  }, [nextBanner])

  return (
    <div className="min-h-screen bg-gray-100">

      {/* ── Banner Carousel ── */}
      <section className="relative overflow-hidden">
        <div
          className={`flex min-h-[220px] items-center bg-gradient-to-r ${homeBanners[currentBanner].gradient} transition-all duration-500 md:min-h-[300px]`}
        >
          {/* Decorative circles */}
          <div className="pointer-events-none absolute -left-16 -top-16 size-72 rounded-full bg-white/5" />
          <div className="pointer-events-none absolute -right-12 -bottom-12 size-56 rounded-full bg-white/5" />

          <div className="relative mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-10 md:px-12 md:py-14">
            {/* Text */}
            <div className="flex-1 text-white">
              <Badge className="mb-3 bg-[#FFE11B] text-gray-900 text-[10px] font-bold rounded-sm border-0 px-2.5 py-0.5">
                {homeBanners[currentBanner].badge}
              </Badge>
              <h2 className="text-2xl font-extrabold md:text-4xl">
                {homeBanners[currentBanner].title}
              </h2>
              <p className="mt-1 text-base font-semibold text-white/90 md:text-xl">
                {homeBanners[currentBanner].subtitle}
              </p>
              <p className="mt-2 max-w-xs text-xs text-white/70 md:max-w-md md:text-sm">
                {homeBanners[currentBanner].description}
              </p>
              <Link
                to={homeBanners[currentBanner].link}
                className="mt-4 inline-flex h-10 items-center rounded-sm bg-[#FFE11B] px-6 text-sm font-bold text-gray-900 transition hover:bg-[#f5d710]"
              >
                {homeBanners[currentBanner].cta}
              </Link>
            </div>

            {/* Emoji */}
            <div className="hidden flex-shrink-0 md:block">
              <span className="text-7xl lg:text-8xl">{homeBanners[currentBanner].emoji}</span>
            </div>
          </div>
        </div>

        {/* Arrows */}
        <button
          onClick={prevBanner}
          className="absolute left-0 top-0 flex h-full w-10 items-center justify-center bg-black/5 text-white transition-colors hover:bg-black/15"
        >
          <FiChevronLeft className="size-5" />
        </button>
        <button
          onClick={nextBanner}
          className="absolute right-0 top-0 flex h-full w-10 items-center justify-center bg-black/5 text-white transition-colors hover:bg-black/15"
        >
          <FiChevronRight className="size-5" />
        </button>

        {/* Dots */}
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
          {homeBanners.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentBanner(i)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === currentBanner ? "w-6 bg-[#FFE11B]" : "w-1.5 bg-white/50"
              }`}
            />
          ))}
        </div>
      </section>

 

      {/* ── Features Strip ── */}
      <section className="border-b border-gray-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-0 md:grid-cols-4">
          {[
            { icon: <FiTruck className="size-5" />, text: "Free Delivery", sub: "On orders above ₹499" },
            { icon: <FiShield className="size-5" />, text: "Secure Payment", sub: "100% Protected" },
            { icon: <FiRefreshCcw className="size-5" />, text: "Easy Returns", sub: "7-Day Policy" },
            { icon: <FiHeadphones className="size-5" />, text: "24/7 Support", sub: "Call: 1800-XXX-XXXX" },
          ].map((item) => (
            <div key={item.text} className="flex items-center gap-3 border-r border-gray-100 px-5 py-3 last:border-r-0">
              <div className="text-[#2874F0]">{item.icon}</div>
              <div>
                <p className="text-[13px] font-semibold text-gray-800">{item.text}</p>
                <p className="text-[11px] text-gray-500">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Promo Grid Banner (Flipkart Style) ── */}
      <section className="mt-2">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:grid-rows-2">
            {/* Large card 1 */}
            <Link to="/shop?category=electronics" className="group col-span-2 row-span-1 overflow-hidden rounded-md bg-gradient-to-r from-[#1a237e] to-[#2874F0] p-6 transition-shadow hover:shadow-lg md:row-span-2 md:flex md:items-center md:justify-between">
              <div>
                <p className="text-xs font-semibold text-white/60 uppercase tracking-wider">Electronics</p>
                <h3 className="mt-1 text-xl font-extrabold text-white md:text-2xl">Smartphones &<br />Accessories</h3>
                <p className="mt-1 text-sm text-white/70">Starting from ₹499</p>
                <span className="mt-3 inline-flex h-8 items-center rounded-sm bg-[#FFE11B] px-4 text-xs font-bold text-gray-900 transition group-hover:bg-[#f5d710]">
                  Explore →
                </span>
              </div>
              <div className="pointer-events-none hidden md:block">
                <svg width="160" height="160" viewBox="0 0 160 160" fill="none"><rect x="40" y="10" width="80" height="140" rx="12" fill="white" fillOpacity="0.15"/><rect x="48" y="22" width="64" height="110" rx="6" fill="#FFE11B" fillOpacity="0.25"/><circle cx="80" cy="138" r="5" fill="white" fillOpacity="0.2"/></svg>
              </div>
            </Link>

            {/* Small card 1 */}
            <Link to="/shop?category=fashion" className="group overflow-hidden rounded-md bg-gradient-to-br from-[#FF6161] to-[#ef4444] p-5 transition-shadow hover:shadow-lg">
              <p className="text-[10px] font-semibold text-white/60 uppercase">Fashion</p>
              <h3 className="mt-0.5 text-base font-extrabold text-white">Min 50% Off</h3>
              <p className="mt-0.5 text-xs text-white/70">Top brands for men & women</p>
              <span className="mt-2 inline-flex h-7 items-center rounded-sm bg-white px-3 text-[10px] font-bold text-[#FF6161] transition group-hover:bg-white/90">
                Shop Now
              </span>
            </Link>

            {/* Small card 2 */}
            <Link to="/shop?category=home-living" className="group overflow-hidden rounded-md bg-gradient-to-br from-[#059669] to-[#10b981] p-5 transition-shadow hover:shadow-lg">
              <p className="text-[10px] font-semibold text-white/60 uppercase">Home & Living</p>
              <h3 className="mt-0.5 text-base font-extrabold text-white">Kitchen Deals</h3>
              <p className="mt-0.5 text-xs text-white/70">Starting from ₹149</p>
              <span className="mt-2 inline-flex h-7 items-center rounded-sm bg-white px-3 text-[10px] font-bold text-[#059669] transition group-hover:bg-white/90">
                Explore
              </span>
            </Link>

            {/* Small card 3 */}
            <Link to="/shop?category=electronics" className="group overflow-hidden rounded-md bg-gradient-to-br from-[#7c3aed] to-[#a855f7] p-5 transition-shadow hover:shadow-lg">
              <p className="text-[10px] font-semibold text-white/60 uppercase">Deals of Day</p>
              <h3 className="mt-0.5 text-base font-extrabold text-white">Audio Deals</h3>
              <p className="mt-0.5 text-xs text-white/70">Earbuds, Headphones & more</p>
              <span className="mt-2 inline-flex h-7 items-center rounded-sm bg-[#FFE11B] px-3 text-[10px] font-bold text-gray-900 transition group-hover:bg-[#f5d710]">
                <FiZap className="mr-1 size-3" /> Grab Now
              </span>
            </Link>

            {/* Small card 4 */}
            <Link to="/shop?category=fashion" className="group overflow-hidden rounded-md bg-gradient-to-br from-[#ea580c] to-[#f97316] p-5 transition-shadow hover:shadow-lg">
              <p className="text-[10px] font-semibold text-white/60 uppercase">New Arrivals</p>
              <h3 className="mt-0.5 text-base font-extrabold text-white">Sneakers</h3>
              <p className="mt-0.5 text-xs text-white/70">From top sports brands</p>
              <span className="mt-2 inline-flex h-7 items-center rounded-sm bg-white px-3 text-[10px] font-bold text-[#ea580c] transition group-hover:bg-white/90">
                View All
              </span>
            </Link>
          </div>
        </div>
      </section>


      {/* Best of Electronics - Flipkart Style Deal Section */}
      <section className="bg-white mt-2">
        <div className="mx-auto max-w-7xl px-4 py-5">
          <div className="flex items-center justify-between border-b border-gray-200 pb-3 mb-4">
            <h2 className="text-base font-bold text-gray-900">Best of Electronics</h2>
            <Link to="/shop?category=electronics" className="flex items-center text-[13px] font-semibold text-[#2874F0] hover:underline">
              View All <FiChevronRight className="size-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {products.filter(p => p.category === "electronics").slice(0, 5).map((product) => (
              <Link key={product.id} to={`/product/${product.id}`}>
                <Card className="group overflow-hidden border-gray-200 transition-all hover:shadow-md cursor-pointer">
                  <div className="relative bg-gray-50 p-4">
                    <Badge className="absolute left-2 top-2 z-10 bg-[#FF6161] text-white text-[10px] rounded-sm">
                      -{product.discount}%
                    </Badge>
                    <img
                      src={product.image}
                      alt={product.name}
                      className="mx-auto h-36 w-full object-contain transition-transform group-hover:scale-105"
                    />
                  </div>
                  <CardContent className="p-3">
                    <h3 className="line-clamp-2 text-[13px] font-medium text-gray-800 leading-tight">{product.name}</h3>
                    <div className="mt-1.5 flex items-center gap-1">
                      <div className="flex items-center gap-0.5 rounded-sm bg-green-50 px-1.5 py-0.5 text-[11px] font-semibold text-green-700">
                        <FiStar className="size-3 fill-green-500 text-green-500" />
                        {product.rating}
                      </div>
                      <span className="text-[11px] text-gray-400">({product.reviews.toLocaleString()})</span>
                    </div>
                    <div className="mt-1.5 flex items-baseline gap-1.5">
                      <span className="text-[15px] font-bold text-gray-900">₹{product.price}</span>
                      <span className="text-[12px] text-gray-400 line-through">₹{product.originalPrice}</span>
                      <span className="text-[11px] font-semibold text-green-600">{product.discount}% off</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

  

   

      {/* Best of Fashion */}
      <section className="bg-white mt-2">
        <div className="mx-auto max-w-7xl px-4 py-5">
          <div className="flex items-center justify-between border-b border-gray-200 pb-3 mb-4">
            <h2 className="text-base font-bold text-gray-900">Best of Fashion</h2>
            <Link to="/shop?category=fashion" className="flex items-center text-[13px] font-semibold text-[#2874F0] hover:underline">
              View All <FiChevronRight className="size-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {products.filter(p => p.category === "fashion").slice(0, 4).map((product) => (
              <Link key={product.id} to={`/product/${product.id}`}>
                <Card className="group overflow-hidden border-gray-200 transition-all hover:shadow-md cursor-pointer">
                  <div className="relative bg-gray-50 p-4">
                    <Badge className="absolute left-2 top-2 z-10 bg-[#FF6161] text-white text-[10px] rounded-sm">
                      -{product.discount}%
                    </Badge>
                    <img
                      src={product.image}
                      alt={product.name}
                      className="mx-auto h-36 w-full object-contain transition-transform group-hover:scale-105"
                    />
                  </div>
                  <CardContent className="p-3">
                    <p className="text-[11px] font-medium text-gray-500">{product.brand}</p>
                    <h3 className="line-clamp-2 text-[13px] font-medium text-gray-800 leading-tight mt-0.5">{product.name}</h3>
                    <div className="mt-1.5 flex items-center gap-1">
                      <div className="flex items-center gap-0.5 rounded-sm bg-green-50 px-1.5 py-0.5 text-[11px] font-semibold text-green-700">
                        <FiStar className="size-3 fill-green-500 text-green-500" />
                        {product.rating}
                      </div>
                      <span className="text-[11px] text-gray-400">({product.reviews.toLocaleString()})</span>
                    </div>
                    <div className="mt-1.5 flex items-baseline gap-1.5">
                      <span className="text-[15px] font-bold text-gray-900">₹{product.price}</span>
                      <span className="text-[12px] text-gray-400 line-through">₹{product.originalPrice}</span>
                      <span className="text-[11px] font-semibold text-green-600">{product.discount}% off</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Home & Kitchen Essentials */}
      <section className="bg-white mt-2 mb-2">
        <div className="mx-auto max-w-7xl px-4 py-5">
          <div className="flex items-center justify-between border-b border-gray-200 pb-3 mb-4">
            <h2 className="text-base font-bold text-gray-900">Home & Kitchen Essentials</h2>
            <Link to="/shop?category=home-living" className="flex items-center text-[13px] font-semibold text-[#2874F0] hover:underline">
              View All <FiChevronRight className="size-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {products.filter(p => p.category === "home-living" || p.category === "sports").slice(0, 5).map((product) => (
              <Link key={product.id} to={`/product/${product.id}`}>
                <Card className="group overflow-hidden border-gray-200 transition-all hover:shadow-md cursor-pointer">
                  <div className="relative bg-gray-50 p-4">
                    <Badge className="absolute left-2 top-2 z-10 bg-[#FF6161] text-white text-[10px] rounded-sm">
                      -{product.discount}%
                    </Badge>
                    <img
                      src={product.image}
                      alt={product.name}
                      className="mx-auto h-36 w-full object-contain transition-transform group-hover:scale-105"
                    />
                  </div>
                  <CardContent className="p-3">
                    <p className="text-[11px] font-medium text-gray-500">{product.brand}</p>
                    <h3 className="line-clamp-2 text-[13px] font-medium text-gray-800 leading-tight mt-0.5">{product.name}</h3>
                    <div className="mt-1.5 flex items-baseline gap-1.5">
                      <span className="text-[15px] font-bold text-gray-900">₹{product.price}</span>
                      <span className="text-[12px] text-gray-400 line-through">₹{product.originalPrice}</span>
                      <span className="text-[11px] font-semibold text-green-600">{product.discount}% off</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
