import { useState, useEffect, useCallback } from "react"
import { Link } from "react-router-dom"
import { FiChevronRight, FiChevronLeft, FiStar } from "react-icons/fi"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { type Product, mapApiProduct } from "@/data/products"
import { api } from "@/lib/api"

const homeBanners = [
  {
    id: 1,
    title: "Mega Electronics Sale",
    subtitle: "Up to 80% Off",
    description: "Smartphones, Laptops, Headphones & more | Bank Offer: 10% Extra Discount",
    gradient: "from-[#1a237e] via-[#283593] to-[#2874F0]",
    cta: "Shop Electronics",
    link: "/?category=electronics",
    emoji: "\ud83d\udcf1",
    badge: "BEST SELLER",
  },
  {
    id: 2,
    title: "Fashion Fest",
    subtitle: "Min 50-80% Off",
    description: "Top Brands for Men & Women | Extra 15% Off with SuperCoins",
    gradient: "from-[#FF6161] via-[#ef4444] to-[#dc2626]",
    cta: "Shop Fashion",
    link: "/?category=fashion",
    emoji: "\ud83d\udc57",
    badge: "TRENDING",
  },
  {
    id: 3,
    title: "Home & Kitchen",
    subtitle: "Starting \u20b9149",
    description: "Premium Appliances, Cookware, Furniture & Decor | No Cost EMI Available",
    gradient: "from-[#059669] via-[#10b981] to-[#06b6d4]",
    cta: "Explore Deals",
    link: "/?category=home-living",
    emoji: "\ud83c\udfe1",
    badge: "NEW ARRIVALS",
  },
  {
    id: 4,
    title: "Sports & Fitness",
    subtitle: "Min 40% Off",
    description: "Cricket Bats, Running Shoes, Yoga Mats & Gym Essentials | Free Delivery",
    gradient: "from-[#7c3aed] via-[#a855f7] to-[#c084fc]",
    cta: "Shop Sports",
    link: "/?category=sports",
    emoji: "\ud83c\udfd0",
    badge: "HOT DEAL",
  },
  {
    id: 5,
    title: "Books & More",
    subtitle: "Up to 70% Off",
    description: "Bestsellers, Novels, Exam Prep Books | Buy 2 Get 1 Free Offer",
    gradient: "from-[#ea580c] via-[#f97316] to-[#fb923c]",
    cta: "Browse Books",
    link: "/?category=books",
    emoji: "\ud83d\udcda",
    badge: "LIMITED TIME",
  },
]

function ProductCardSkeleton() {
  return (
    <Card className="overflow-hidden border-gray-200">
      <div className="bg-gray-50 p-4 animate-pulse">
        <div className="h-36 w-full rounded bg-gray-200" />
      </div>
      <CardContent className="p-3 space-y-2">
        <div className="h-3 w-16 rounded bg-gray-200 animate-pulse" />
        <div className="h-3 w-full rounded bg-gray-200 animate-pulse" />
        <div className="h-4 w-20 rounded bg-gray-200 animate-pulse" />
      </CardContent>
    </Card>
  )
}


export default function Home() {
  const [currentBanner, setCurrentBanner] = useState(0)
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    api.getPublicProducts("limit=50").then((res: any) => {
      if (!cancelled && res?.data) {
        setProducts(res.data.map(mapApiProduct))
      }
    }).catch(() => {}).finally(() => { if (!cancelled) setLoading(false) })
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

  const electronicsProducts = products.filter(p => p.category === "electronics").slice(0, 5)
  const fashionProducts = products.filter(p => p.category === "fashion").slice(0, 4)
  const homeLivingProducts = products.filter(p => p.category === "home-living" || p.category === "sports").slice(0, 5)

  function renderProductGrid(items: Product[]) {
    if (loading) {
      return (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      )
    }
    if (items.length === 0) return null
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {items.map((product) => (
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
                <h3 className="line-clamp-2 text-[13px] font-medium text-gray-800 leading-tight">{product.name}</h3>
                <div className="mt-1.5 flex items-center gap-1">
                  <div className="flex items-center gap-0.5 rounded-sm bg-green-50 px-1.5 py-0.5 text-[11px] font-semibold text-green-700">
                    <FiStar className="size-3 fill-green-500 text-green-500" />
                    {product.rating}
                  </div>
                  <span className="text-[11px] text-gray-400">({product.reviews.toLocaleString()})</span>
                </div>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-[15px] font-bold text-gray-900">{'\u20b9'}{product.price.toLocaleString()}</span>
                  {product.originalPrice > product.price && (
                    <span className="text-[12px] text-gray-400 line-through">{'\u20b9'}{product.originalPrice.toLocaleString()}</span>
                  )}
                  <span className="text-[11px] font-semibold text-green-600">{product.discount}% off</span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">

      {/* Banner Carousel */}
      <section className="relative overflow-hidden">
        <div
          className={`flex min-h-[220px] items-center bg-gradient-to-r ${homeBanners[currentBanner].gradient} transition-all duration-500 md:min-h-[300px]`}
        >
          <div className="pointer-events-none absolute -left-16 -top-16 size-72 rounded-full bg-white/5" />
          <div className="pointer-events-none absolute -right-12 -bottom-12 size-56 rounded-full bg-white/5" />

          <div className="relative mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-10 md:px-12 md:py-14">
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
            <div className="hidden flex-shrink-0 md:block">
              <span className="text-7xl lg:text-8xl">{homeBanners[currentBanner].emoji}</span>
            </div>
          </div>
        </div>

        <button onClick={prevBanner} className="absolute left-0 top-0 flex h-full w-10 items-center justify-center bg-black/5 text-white transition-colors hover:bg-black/15">
          <FiChevronLeft className="size-5" />
        </button>
        <button onClick={nextBanner} className="absolute right-0 top-0 flex h-full w-10 items-center justify-center bg-black/5 text-white transition-colors hover:bg-black/15">
          <FiChevronRight className="size-5" />
        </button>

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

      {/* All Approved Products */}
      {loading || products.length > 0 ? (
        <section className="bg-white mt-2">
          <div className="mx-auto max-w-7xl px-4 py-5">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3 mb-4">
              <h2 className="text-base font-bold text-gray-900">All Products</h2>
              <Link to="/shop" className="flex items-center text-[13px] font-semibold text-[#2874F0] hover:underline">
                View All <FiChevronRight className="size-4" />
              </Link>
            </div>
            {renderProductGrid(products)}
          </div>
        </section>
      ) : null}

      {/* Best of Electronics */}
      {loading || electronicsProducts.length > 0 ? (
        <section className="bg-white mt-2">
          <div className="mx-auto max-w-7xl px-4 py-5">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3 mb-4">
              <h2 className="text-base font-bold text-gray-900">Best of Electronics</h2>
              <Link to="/shop?category=electronics" className="flex items-center text-[13px] font-semibold text-[#2874F0] hover:underline">
                View All <FiChevronRight className="size-4" />
              </Link>
            </div>
            {renderProductGrid(electronicsProducts)}
          </div>
        </section>
      ) : null}

      {/* Best of Fashion */}
      {loading || fashionProducts.length > 0 ? (
        <section className="bg-white mt-2">
          <div className="mx-auto max-w-7xl px-4 py-5">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3 mb-4">
              <h2 className="text-base font-bold text-gray-900">Best of Fashion</h2>
              <Link to="/shop?category=fashion" className="flex items-center text-[13px] font-semibold text-[#2874F0] hover:underline">
                View All <FiChevronRight className="size-4" />
              </Link>
            </div>
            {renderProductGrid(fashionProducts)}
          </div>
        </section>
      ) : null}

      {/* Home & Kitchen Essentials */}
      {loading || homeLivingProducts.length > 0 ? (
        <section className="bg-white mt-2 mb-2">
          <div className="mx-auto max-w-7xl px-4 py-5">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3 mb-4">
              <h2 className="text-base font-bold text-gray-900">Home & Kitchen Essentials</h2>
              <Link to="/shop?category=home-living" className="flex items-center text-[13px] font-semibold text-[#2874F0] hover:underline">
                View All <FiChevronRight className="size-4" />
              </Link>
            </div>
            {renderProductGrid(homeLivingProducts)}
          </div>
        </section>
      ) : null}

    </div>
  )
}
