import { useState, useEffect, useCallback } from "react"
import { Link } from "react-router-dom"
import { FiStar, FiChevronRight, FiZap, FiGift, FiPercent, FiClock } from "react-icons/fi"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { products } from "@/data/products"

function useCountdown(hours: number, minutes: number, seconds: number) {
  const [total, setTotal] = useState(hours * 3600 + minutes * 60 + seconds)
  const tick = useCallback(() => setTotal((t) => (t > 0 ? t - 1 : 0)), [])

  useEffect(() => {
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [tick])

  return {
    hours: Math.floor(total / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  }
}

export default function Deals() {
  const { hours, minutes, seconds } = useCountdown(8, 23, 45)

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white border-b border-gray-200">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
          <Link to="/" className="hover:text-[#2874F0]">Home</Link>
          <FiChevronRight className="size-3" />
          <span className="font-medium text-gray-800">Deals</span>
        </div>
      </div>

      {/* Hero */}
      <div className="bg-gradient-to-r from-[#2874F0] via-[#3b82f6] to-[#1d4ed8] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-10 md:py-14">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <FiGift className="size-5" />
              <Badge className="bg-[#FFE11B] text-gray-900 border-0 text-xs font-bold">LIVE NOW</Badge>
            </div>
            <h1 className="text-3xl font-extrabold md:text-4xl">Today's Best Deals</h1>
            <p className="mt-2 text-sm text-white/80">Grab before they are gone!</p>
          </div>
          <div className="hidden items-center gap-1 md:flex">
            <FiClock className="size-5 mr-2 text-[#FFE11B]" />
            {[
              String(hours).padStart(2, "0"),
              String(minutes).padStart(2, "0"),
              String(seconds).padStart(2, "0"),
            ].map((t, i) => (
              <span key={i} className="flex items-center gap-1">
                <span className="flex size-10 items-center justify-center rounded-sm bg-white/20 text-lg font-bold">{t}</span>
                {i < 2 && <span className="text-xl font-bold text-[#FFE11B]">:</span>}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Flash Sale */}
      <section className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-4 flex items-center gap-2 border-b border-gray-200 pb-3">
          <FiZap className="size-5 text-[#FFE11B]" />
          <h2 className="text-base font-bold text-gray-900">Flash Sale</h2>
          <Badge className="bg-[#FF6161] text-white text-[10px] rounded-sm">HURRY!</Badge>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {products.slice(0, 5).map((product) => (
            <Link key={product.id} to={`/product/${product.id}`}>
              <Card className="group overflow-hidden border-gray-200 transition-all duration-200 hover:shadow-md cursor-pointer h-full">
                <div className="relative bg-gray-50 p-4">
                  <Badge className="absolute left-2 top-2 z-10 bg-[#FF6161] text-white text-[10px] rounded-sm">-{product.discount}%</Badge>
                  <img src={product.image} alt={product.name} className="mx-auto h-40 w-full object-contain transition-transform group-hover:scale-105" />
                </div>
                <CardContent className="p-3">
                  <p className="text-[11px] font-medium text-gray-500">{product.brand}</p>
                  <h3 className="mt-1 line-clamp-2 text-[13px] font-medium text-gray-800 leading-tight">{product.name}</h3>
                  <div className="mt-1.5 flex items-center gap-1">
                    <div className="flex items-center gap-0.5 rounded-sm bg-green-50 px-1.5 py-0.5 text-[11px] font-semibold text-green-700">
                      <FiStar className="size-3 fill-green-500 text-green-500" />{product.rating}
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
      </section>

      {/* Mega Deals */}
      <section className="bg-white mt-2">
        <div className="mx-auto max-w-7xl px-4 py-6">
          <div className="mb-4 flex items-center gap-2 border-b border-gray-200 pb-3">
            <FiPercent className="size-5 text-[#2874F0]" />
            <h2 className="text-base font-bold text-gray-900">Top Deals</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {products.slice(5, 12).map((product) => (
              <Link key={product.id} to={`/product/${product.id}`}>
                <Card className="group overflow-hidden border-gray-200 transition-all duration-200 hover:shadow-md cursor-pointer h-full">
                  <div className="relative bg-gray-50 p-4">
                    <Badge className="absolute left-2 top-2 z-10 bg-[#FF6161] text-white text-[10px] rounded-sm">-{product.discount}%</Badge>
                    <img src={product.image} alt={product.name} className="mx-auto h-40 w-full object-contain transition-transform group-hover:scale-105" />
                  </div>
                  <CardContent className="p-3">
                    <p className="text-[11px] font-medium text-gray-500">{product.brand}</p>
                    <h3 className="mt-1 line-clamp-2 text-[13px] font-medium text-gray-800 leading-tight">{product.name}</h3>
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
