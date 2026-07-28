import { useState, useEffect, useMemo, useRef, useCallback } from "react"
import { Link, useSearchParams, useNavigate } from "react-router-dom"
import {
  FiStar,
  FiGrid,
  FiList,
  FiSliders,
  FiX,
  FiChevronDown,
  FiChevronRight,
  FiShoppingCart,
  FiHeart,
  FiCheck,
  FiSearch,
  FiRotateCcw,
  FiPackage,
  FiTag,
  FiPercent,
  FiLayers,
} from "react-icons/fi"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { type Product, type Category, mapApiProduct } from "@/data/products"
import { useCart } from "@/hooks/use-cart"
import { useWishlist } from "@/hooks/use-wishlist"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "@/hooks/use-toast"
import { api } from "@/lib/api"

const priceRanges = [
  { label: "Under ₹500", min: 0, max: 500 },
  { label: "₹500 - ₹1,000", min: 500, max: 1000 },
  { label: "₹1,000 - ₹2,000", min: 1000, max: 2000 },
  { label: "₹2,000 - ₹5,000", min: 2000, max: 5000 },
  { label: "₹5,000 - ₹10,000", min: 5000, max: 10000 },
  { label: "Above ₹10,000", min: 10000, max: Infinity },
]

const discountRanges = [
  { label: "10% or more", min: 10 },
  { label: "20% or more", min: 20 },
  { label: "30% or more", min: 30 },
  { label: "40% or more", min: 40 },
  { label: "50% or more", min: 50 },
  { label: "60% or more", min: 60 },
  { label: "70% or more", min: 70 },
]

const sortOptions = [
  { label: "Relevance", value: "relevance" },
  { label: "Popularity", value: "popularity" },
  { label: "Price: Low to High", value: "price-low" },
  { label: "Price: High to Low", value: "price-high" },
  { label: "Newest First", value: "newest" },
  { label: "Rating", value: "rating" },
  { label: "Discount", value: "discount" },
]

function FilterSection({
  title,
  icon,
  defaultOpen = true,
  badge,
  children,
}: {
  title: string
  icon?: React.ReactNode
  defaultOpen?: boolean
  badge?: number
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const contentRef = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<string>(defaultOpen ? "auto" : "0px")

  useEffect(() => {
    if (!contentRef.current) return
    if (open) {
      setHeight(`${contentRef.current.scrollHeight}px`)
      const timer = setTimeout(() => setHeight("auto"), 200)
      return () => clearTimeout(timer)
    } else {
      setHeight(`${contentRef.current.scrollHeight}px`)
      requestAnimationFrame(() => setHeight("0px"))
    }
  }, [open])

  return (
    <div className="border-b border-gray-100/80">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2.5 py-3.5 text-left"
      >
        {icon && <span className="text-gray-400">{icon}</span>}
        <span className="flex-1 text-[12px] font-bold uppercase tracking-[0.08em] text-gray-700">
          {title}
        </span>
        {badge !== undefined && badge > 0 && (
          <span className="flex size-5 items-center justify-center rounded-full bg-[#2874F0] text-[10px] font-bold text-white">
            {badge}
          </span>
        )}
        <FiChevronDown
          className={`size-4 text-gray-400 transition-transform duration-300 ease-out ${open ? "rotate-180" : ""}`}
        />
      </button>
      <div
        className="overflow-hidden transition-[height] duration-300 ease-out"
        style={{ height }}
      >
        <div ref={contentRef} className="pb-3">
          {children}
        </div>
      </div>
    </div>
  )
}

function CheckboxItem({
  isActive,
  onClick,
  label,
  count,
  color,
}: {
  isActive: boolean
  onClick: () => void
  label: React.ReactNode
  count?: number
  color?: string
}) {
  return (
    <button
      onClick={onClick}
      className={`group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] transition-all duration-200 ${
        isActive
          ? "bg-[#2874F0]/[0.06] font-medium text-[#2874F0] shadow-sm ring-1 ring-[#2874F0]/10"
          : "text-gray-600 hover:bg-gray-50/80 hover:text-gray-800"
      }`}
    >
      <span
        className={`flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] transition-all duration-200 ${
          isActive
            ? `border-[${color || "#2874F0"}] bg-[${color || "#2874F0"}] text-white scale-100`
            : "border-gray-300 group-hover:border-gray-400"
        }`}
        style={
          isActive
            ? { backgroundColor: color || "#2874F0", borderColor: color || "#2874F0" }
            : {}
        }
      >
        <FiCheck
          className={`size-3 transition-all duration-200 ${isActive ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
        />
      </span>
      <span className="flex-1 truncate">{label}</span>
      {count !== undefined && (
        <span
          className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
            isActive
              ? "bg-[#2874F0]/10 text-[#2874F0]"
              : "bg-gray-100 text-gray-400 group-hover:bg-gray-200/70"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  )
}

function PriceRangeSlider({
  min,
  max,
  onChange,
}: {
  min: number
  max: number
  onChange: (min: number, max: number) => void
}) {
  const [localMin, setLocalMin] = useState(min)
  const [localMax, setLocalMax] = useState(max)
  const trackRef = useRef<HTMLDivElement>(null)
  const dragging = useRef<"min" | "max" | null>(null)

  const range = max - min || 1

  const getPercent = useCallback((val: number) => ((val - min) / range) * 100, [min, range])

  const handleMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!dragging.current || !trackRef.current) return
    const rect = trackRef.current.getBoundingClientRect()
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100))
    const val = Math.round(min + (pct / 100) * range)

    if (dragging.current === "min") {
      const clamped = Math.min(val, localMax - 100)
      setLocalMin(clamped)
    } else {
      const clamped = Math.max(val, localMin + 100)
      setLocalMax(clamped)
    }
  }, [min, range, localMin, localMax])

  const handleUp = useCallback(() => {
    dragging.current = null
    document.removeEventListener("mousemove", handleMove)
    document.removeEventListener("mouseup", handleUp)
    document.removeEventListener("touchmove", handleMove)
    document.removeEventListener("touchend", handleUp)
    onChange(localMin, localMax)
  }, [handleMove, localMin, localMax, onChange])

  const startDrag = (which: "min" | "max") => (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault()
    dragging.current = which
    document.addEventListener("mousemove", handleMove)
    document.addEventListener("mouseup", handleUp)
    document.addEventListener("touchmove", handleMove)
    document.addEventListener("touchend", handleUp)
  }

  useEffect(() => {
    setLocalMin(min)
    setLocalMax(max)
  }, [min, max])

  const leftPct = getPercent(localMin)
  const rightPct = getPercent(localMax)

  return (
    <div className="px-1 pt-1 pb-2">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50/50 px-2.5 py-1.5">
          <span className="text-[10px] font-medium text-gray-400">₹</span>
          <span className="text-[12px] font-semibold text-gray-700">{localMin.toLocaleString()}</span>
        </div>
        <span className="text-[10px] text-gray-300">—</span>
        <div className="flex flex-1 items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50/50 px-2.5 py-1.5">
          <span className="text-[10px] font-medium text-gray-400">₹</span>
          <span className="text-[12px] font-semibold text-gray-700">{localMax.toLocaleString()}</span>
        </div>
      </div>
      <div ref={trackRef} className="relative h-6 flex items-center">
        <div className="absolute h-[3px] w-full rounded-full bg-gray-200" />
        <div
          className="absolute h-[3px] rounded-full bg-gradient-to-r from-[#2874F0] to-[#60a5fa]"
          style={{ left: `${leftPct}%`, right: `${100 - rightPct}%` }}
        />
        <div
          className="absolute z-10 size-4 cursor-grab rounded-full border-[2.5px] border-white bg-[#2874F0] shadow-md transition-shadow hover:shadow-lg active:cursor-grabbing"
          style={{ left: `${leftPct}%`, transform: "translate(-50%, 0)" }}
          onMouseDown={startDrag("min")}
          onTouchStart={startDrag("min")}
        />
        <div
          className="absolute z-10 size-4 cursor-grab rounded-full border-[2.5px] border-white bg-[#2874F0] shadow-md transition-shadow hover:shadow-lg active:cursor-grabbing"
          style={{ left: `${rightPct}%`, transform: "translate(-50%, 0)" }}
          onMouseDown={startDrag("max")}
          onTouchStart={startDrag("max")}
        />
      </div>
    </div>
  )
}

export default function Shop() {
  const [searchParams] = useSearchParams()
  const queryCategory = searchParams.get("category")
  const queryQ = searchParams.get("q")
  const navigate = useNavigate()
  const { user } = useAuth()

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [showFilters, setShowFilters] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(queryCategory)
  const [selectedPrices, setSelectedPrices] = useState<string[]>([])
  const [selectedBrands, setSelectedBrands] = useState<string[]>([])
  const [selectedRating, setSelectedRating] = useState<number | null>(null)
  const [selectedDiscounts, setSelectedDiscounts] = useState<string[]>([])
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sortBy, setSortBy] = useState("relevance")
  const [searchQuery, setSearchQuery] = useState(queryQ || "")
  const { addItem } = useCart()
  const { toggleWishlist, isWishlisted } = useWishlist()

  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])

  useEffect(() => {
    let cancelled = false
    async function fetchProducts() {
      try {
        const params: string[] = ["page=1", "limit=100"]
        if (selectedCategory) params.push(`category=${selectedCategory}`)
        if (searchQuery) params.push(`search=${encodeURIComponent(searchQuery)}`)
        if (selectedPrices.length > 0) {
          const allMin = selectedPrices.reduce((min, label) => {
            const r = priceRanges.find((p) => p.label === label)
            return r && r.min < min ? r.min : min
          }, Infinity)
          const allMax = selectedPrices.reduce((max, label) => {
            const r = priceRanges.find((p) => p.label === label)
            return r && r.max > max ? r.max : max
          }, 0)
          if (allMin < Infinity) params.push(`minPrice=${allMin}`)
          if (allMax > 0) params.push(`maxPrice=${allMax}`)
        }
        if (sortBy === "price-low") params.push("sort=price")
        else if (sortBy === "price-high") params.push("sort=-price")
        else if (sortBy === "newest") params.push("sort=-created_at")
        else if (sortBy === "popularity") params.push("sort=-totalSold")
        if (inStockOnly) params.push("inStock=true")

        const [productRes, categoryRes] = await Promise.allSettled([
          api.getPublicProducts(params.join("&")),
          api.getPublicCategories(),
        ])
        if (cancelled) return
        if (productRes.status === "fulfilled") {
          const pRes = productRes.value as { success: boolean; data: any[] }
          if (pRes.data) setProducts(pRes.data.map(mapApiProduct))
        }
        if (categoryRes.status === "fulfilled") {
          const cRes = categoryRes.value as { success: boolean; data: any[] }
          if (cRes.data) setCategories(cRes.data.map((c: any) => ({ id: c.id, name: c.name })))
        }
      } catch {
        // API failed - show empty state
      }
    }
    fetchProducts()
    return () => { cancelled = true }
  }, [selectedCategory, searchQuery, selectedPrices, sortBy, inStockOnly])

  useEffect(() => {
    if (queryCategory) setSelectedCategory(queryCategory)
    if (queryQ) setSearchQuery(queryQ)
  }, [queryCategory, queryQ])

  const allBrands = useMemo(() => {
    const brandSet = new Set(products.map((p) => p.brand))
    return Array.from(brandSet).sort()
  }, [products])

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (selectedCategory && p.category !== selectedCategory) return false
      if (
        searchQuery &&
        !p.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !p.brand.toLowerCase().includes(searchQuery.toLowerCase())
      )
        return false
      if (selectedPrices.length > 0) {
        const matchesPrice = selectedPrices.some((label) => {
          const range = priceRanges.find((r) => r.label === label)
          return range && p.price >= range.min && p.price < range.max
        })
        if (!matchesPrice) return false
      }
      if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand)) return false
      if (selectedRating && p.rating < selectedRating) return false
      if (selectedDiscounts.length > 0) {
        const matchesDiscount = selectedDiscounts.some((label) => {
          const range = discountRanges.find((r) => r.label === label)
          return range && p.discount >= range.min
        })
        if (!matchesDiscount) return false
      }
      if (inStockOnly && !p.inStock) return false
      return true
    })
  }, [selectedCategory, searchQuery, selectedPrices, selectedBrands, selectedRating, selectedDiscounts, inStockOnly])

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "price-low":
          return a.price - b.price
        case "price-high":
          return b.price - a.price
        case "rating":
          return b.rating - a.rating
        case "popularity":
          return b.reviews - a.reviews
        case "discount":
          return b.discount - a.discount
        default:
          return 0
      }
    })
  }, [filtered, sortBy])

  const hasActiveFilters =
    selectedCategory ||
    selectedPrices.length > 0 ||
    selectedBrands.length > 0 ||
    selectedRating !== null ||
    selectedDiscounts.length > 0 ||
    inStockOnly

  const activeFilterCount =
    (selectedCategory ? 1 : 0) +
    selectedPrices.length +
    selectedBrands.length +
    (selectedRating !== null ? 1 : 0) +
    selectedDiscounts.length +
    (inStockOnly ? 1 : 0)

  function clearAllFilters() {
    setSelectedCategory(null)
    setSelectedPrices([])
    setSelectedBrands([])
    setSelectedRating(null)
    setSelectedDiscounts([])
    setInStockOnly(false)
    setSearchQuery("")
  }

  function togglePrice(label: string) {
    setSelectedPrices((prev) =>
      prev.includes(label) ? prev.filter((p) => p !== label) : [...prev, label]
    )
  }

  function toggleBrand(brand: string) {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    )
  }

  function toggleDiscount(label: string) {
    setSelectedDiscounts((prev) =>
      prev.includes(label) ? prev.filter((d) => d !== label) : [...prev, label]
    )
  }

  function removeFilter(type: string, value?: string) {
    switch (type) {
      case "category":
        setSelectedCategory(null)
        break
      case "price":
        setSelectedPrices((prev) => prev.filter((p) => p !== value))
        break
      case "brand":
        setSelectedBrands((prev) => prev.filter((b) => b !== value))
        break
      case "rating":
        setSelectedRating(null)
        break
      case "discount":
        setSelectedDiscounts((prev) => prev.filter((d) => d !== value))
        break
      case "stock":
        setInStockOnly(false)
        break
    }
  }

  const [brandSearch, setBrandSearch] = useState("")

  const maxProductPrice = useMemo(() => {
    if (products.length === 0) return 100000
    return Math.max(...products.map((p) => p.originalPrice || p.price), 10000)
  }, [products])

  const filteredBrands = useMemo(() => {
    if (!brandSearch) return allBrands
    return allBrands.filter((b) => b.toLowerCase().includes(brandSearch.toLowerCase()))
  }, [allBrands, brandSearch])

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    products.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1
    })
    return counts
  }, [products])

  const brandCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    products.forEach((p) => {
      if (p.brand) counts[p.brand] = (counts[p.brand] || 0) + 1
    })
    return counts
  }, [products])

  const filterSidebar = (
    <div className="w-full">
      <div className="mb-1 flex items-center justify-between rounded-xl bg-gradient-to-r from-[#2874F0]/[0.03] to-transparent px-1 py-2">
        <div className="flex items-center gap-2">
          <FiSliders className="size-4 text-[#2874F0]" />
          <h3 className="text-sm font-bold text-gray-900">Filters</h3>
          {activeFilterCount > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-[#2874F0] text-[10px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </div>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="flex items-center gap-1 text-[11px] font-semibold text-[#2874F0] transition-colors hover:text-[#1a5dc8]"
          >
            <FiRotateCcw className="size-3" />
            Reset
          </button>
        )}
      </div>

      {/* Category */}
      <FilterSection
        title="Category"
        icon={<FiLayers className="size-3.5" />}
        badge={selectedCategory ? 1 : 0}
      >
        <div className="flex flex-col gap-0.5">
          {categories.map((cat) => {
            const slug = cat.name.toLowerCase().replace(/ & /g, "-")
            const isActive = selectedCategory === slug
            const count = categoryCounts[slug] || 0
            return (
              <CheckboxItem
                key={cat.id}
                isActive={isActive}
                onClick={() => setSelectedCategory(isActive ? null : slug)}
                label={cat.name}
                count={count}
              />
            )
          })}
        </div>
      </FilterSection>

      {/* Price */}
      <FilterSection
        title="Price"
        icon={<FiTag className="size-3.5" />}
        badge={selectedPrices.length}
      >
        <PriceRangeSlider
          min={0}
          max={maxProductPrice}
          onChange={(min, max) => {
            const matched = priceRanges.filter(
              (r) => r.min >= min && r.max <= max
            )
            setSelectedPrices(matched.map((r) => r.label))
          }}
        />
        <div className="flex flex-col gap-0.5 mt-1">
          {priceRanges.map((range) => {
            const isActive = selectedPrices.includes(range.label)
            const count = products.filter(
              (p) => p.price >= range.min && p.price < range.max
            ).length
            return (
              <CheckboxItem
                key={range.label}
                isActive={isActive}
                onClick={() => togglePrice(range.label)}
                label={range.label}
                count={count}
              />
            )
          })}
        </div>
      </FilterSection>

      {/* Brand */}
      <FilterSection
        title="Brand"
        icon={<FiPackage className="size-3.5" />}
        badge={selectedBrands.length}
      >
        {allBrands.length > 5 && (
          <div className="relative mb-2">
            <FiSearch className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-300" />
            <input
              type="text"
              placeholder="Search brands..."
              value={brandSearch}
              onChange={(e) => setBrandSearch(e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-gray-50/50 py-2 pl-8 pr-3 text-[12px] text-gray-700 placeholder-gray-400 outline-none transition-colors focus:border-[#2874F0]/30 focus:bg-white focus:ring-2 focus:ring-[#2874F0]/10"
            />
          </div>
        )}
        <div className="flex max-h-[200px] flex-col gap-0.5 overflow-y-auto pr-1 [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-200">
          {filteredBrands.map((brand) => {
            const isActive = selectedBrands.includes(brand)
            const count = brandCounts[brand] || 0
            return (
              <CheckboxItem
                key={brand}
                isActive={isActive}
                onClick={() => toggleBrand(brand)}
                label={brand}
                count={count}
              />
            )
          })}
          {filteredBrands.length === 0 && (
            <p className="py-3 text-center text-[11px] text-gray-400">No brands found</p>
          )}
        </div>
      </FilterSection>

      {/* Customer Rating */}
      <FilterSection
        title="Customer Rating"
        icon={<FiStar className="size-3.5" />}
        badge={selectedRating !== null ? 1 : 0}
      >
        <div className="flex flex-col gap-1">
          {[4, 3, 2, 1].map((rating) => {
            const isActive = selectedRating === rating
            const count = products.filter((p) => p.rating >= rating).length
            return (
              <button
                key={rating}
                onClick={() => setSelectedRating(isActive ? null : rating)}
                className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 transition-all duration-200 ${
                  isActive
                    ? "bg-amber-50 ring-1 ring-amber-200"
                    : "hover:bg-gray-50/80"
                }`}
              >
                <span className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <FiStar
                      key={i}
                      className={`size-3 ${
                        i < rating
                          ? "fill-amber-400 text-amber-400"
                          : "fill-gray-200 text-gray-200"
                      }`}
                    />
                  ))}
                </span>
                <span className={`text-[12px] ${isActive ? "font-semibold text-amber-700" : "text-gray-500"}`}>
                  &amp; above
                </span>
                <span className="ml-auto rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-400 group-hover:bg-gray-200/70">
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </FilterSection>

      {/* Discount */}
      <FilterSection
        title="Discount"
        icon={<FiPercent className="size-3.5" />}
        badge={selectedDiscounts.length}
      >
        <div className="flex flex-col gap-0.5">
          {discountRanges.map((range) => {
            const isActive = selectedDiscounts.includes(range.label)
            const count = products.filter((p) => p.discount >= range.min).length
            return (
              <CheckboxItem
                key={range.label}
                isActive={isActive}
                onClick={() => toggleDiscount(range.label)}
                label={range.label}
                count={count}
              />
            )
          })}
        </div>
      </FilterSection>

      {/* Availability */}
      <FilterSection
        title="Availability"
        icon={<FiPackage className="size-3.5" />}
        badge={inStockOnly ? 1 : 0}
      >
        <CheckboxItem
          isActive={inStockOnly}
          onClick={() => setInStockOnly(!inStockOnly)}
          label="In Stock Only"
        />
      </FilterSection>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Breadcrumb */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
          <Link to="/" className="hover:text-[#2874F0]">
            Home
          </Link>
          <FiChevronRight className="size-3" />
          <span className="font-medium text-gray-800">
            {selectedCategory
              ? categories.find(
                  (c) =>
                    c.name.toLowerCase().replace(/ & /g, "-") === selectedCategory
                )?.name || "Shop"
              : "Shop"}
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-4">
        <div className="flex gap-4">
          {/* Desktop Sidebar */}
          <aside className="hidden w-[260px] shrink-0 lg:block">
            <div className="sticky top-20 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm">
              {filterSidebar}
            </div>
          </aside>

          {/* Mobile Filter Drawer */}
          {showFilters && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <div
                className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
                onClick={() => setShowFilters(false)}
              />
              <div className="absolute bottom-0 left-0 right-0 max-h-[88vh] overflow-y-auto rounded-t-3xl bg-white shadow-2xl [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-200">
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white/95 px-5 py-4 backdrop-blur-md">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-gray-900">Filters</h2>
                    {activeFilterCount > 0 && (
                      <span className="flex size-5 items-center justify-center rounded-full bg-[#2874F0] text-[10px] font-bold text-white">
                        {activeFilterCount}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setShowFilters(false)}
                    className="flex size-8 items-center justify-center rounded-full bg-gray-100 transition-colors hover:bg-gray-200"
                  >
                    <FiX className="size-4 text-gray-500" />
                  </button>
                </div>
                <div className="px-5 py-2">
                  {filterSidebar}
                </div>
                <div className="sticky bottom-0 flex gap-3 border-t border-gray-100 bg-white/95 px-5 py-4 backdrop-blur-md">
                  <Button
                    variant="outline"
                    className="flex-1 rounded-xl border-gray-200 text-[13px] font-semibold"
                    onClick={clearAllFilters}
                  >
                    <FiRotateCcw className="mr-1.5 size-3.5" />
                    Clear All
                  </Button>
                  <Button
                    className="flex-1 rounded-xl bg-[#2874F0] text-[13px] font-semibold text-white shadow-lg shadow-[#2874F0]/25 hover:bg-[#1a5dc8]"
                    onClick={() => setShowFilters(false)}
                  >
                    Show {sorted.length} results
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Main Content */}
          <div className="min-w-0 flex-1">
            {/* Toolbar */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gray-200/80 bg-white px-4 py-3 shadow-sm">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 rounded-xl text-[13px] font-semibold text-[#2874F0] lg:hidden"
                  onClick={() => setShowFilters(true)}
                >
                  <FiSliders className="size-4" /> Filters
                  {activeFilterCount > 0 && (
                    <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#2874F0] text-[10px] font-bold text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>
                <p className="text-[13px] text-gray-500">
                  Showing{" "}
                  <span className="font-bold text-gray-800">{sorted.length}</span>{" "}
                  results
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="appearance-none rounded-xl border border-gray-200 bg-gray-50/50 py-2 pl-3 pr-8 text-[12px] font-medium text-gray-600 transition-colors focus:border-[#2874F0]/30 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]/10"
                  >
                    {sortOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <FiChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
                </div>
                <div className="hidden rounded-xl border border-gray-200 p-0.5 sm:flex">
                  <button
                    className={`flex size-8 items-center justify-center rounded-lg transition-all duration-200 ${
                      viewMode === "grid"
                        ? "bg-[#2874F0] text-white shadow-sm"
                        : "text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    }`}
                    onClick={() => setViewMode("grid")}
                  >
                    <FiGrid className="size-3.5" />
                  </button>
                  <button
                    className={`flex size-8 items-center justify-center rounded-lg transition-all duration-200 ${
                      viewMode === "list"
                        ? "bg-[#2874F0] text-white shadow-sm"
                        : "text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    }`}
                    onClick={() => setViewMode("list")}
                  >
                    <FiList className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Active Filter Chips */}
            {hasActiveFilters && (
              <div className="mb-3 flex flex-wrap gap-1.5">
                {selectedCategory && (
                  <Badge
                    variant="outline"
                    className="gap-1.5 rounded-lg border-[#2874F0]/20 bg-[#2874F0]/[0.06] py-1 pl-2.5 pr-1.5 text-[11px] font-semibold text-[#2874F0] transition-all hover:bg-[#2874F0]/10"
                  >
                    {categories.find(
                      (c) =>
                        c.name.toLowerCase().replace(/ & /g, "-") ===
                        selectedCategory
                    )?.name}
                    <button
                      onClick={() => removeFilter("category")}
                      className="ml-0.5 rounded-md p-0.5 transition-colors hover:bg-[#2874F0]/15"
                    >
                      <FiX className="size-3" />
                    </button>
                  </Badge>
                )}
                {selectedPrices.map((p) => (
                  <Badge
                    key={p}
                    variant="outline"
                    className="gap-1.5 rounded-lg border-[#2874F0]/20 bg-[#2874F0]/[0.06] py-1 pl-2.5 pr-1.5 text-[11px] font-semibold text-[#2874F0] transition-all hover:bg-[#2874F0]/10"
                  >
                    {p}
                    <button
                      onClick={() => removeFilter("price", p)}
                      className="ml-0.5 rounded-md p-0.5 transition-colors hover:bg-[#2874F0]/15"
                    >
                      <FiX className="size-3" />
                    </button>
                  </Badge>
                ))}
                {selectedBrands.map((b) => (
                  <Badge
                    key={b}
                    variant="outline"
                    className="gap-1.5 rounded-lg border-[#2874F0]/20 bg-[#2874F0]/[0.06] py-1 pl-2.5 pr-1.5 text-[11px] font-semibold text-[#2874F0] transition-all hover:bg-[#2874F0]/10"
                  >
                    {b}
                    <button
                      onClick={() => removeFilter("brand", b)}
                      className="ml-0.5 rounded-md p-0.5 transition-colors hover:bg-[#2874F0]/15"
                    >
                      <FiX className="size-3" />
                    </button>
                  </Badge>
                ))}
                {selectedRating !== null && (
                  <Badge
                    variant="outline"
                    className="gap-1.5 rounded-lg border-amber-200 bg-amber-50 py-1 pl-2.5 pr-1.5 text-[11px] font-semibold text-amber-700 transition-all hover:bg-amber-100"
                  >
                    {selectedRating}★ &amp; above
                    <button
                      onClick={() => removeFilter("rating")}
                      className="ml-0.5 rounded-md p-0.5 transition-colors hover:bg-amber-200/50"
                    >
                      <FiX className="size-3" />
                    </button>
                  </Badge>
                )}
                {selectedDiscounts.map((d) => (
                  <Badge
                    key={d}
                    variant="outline"
                    className="gap-1.5 rounded-lg border-[#2874F0]/20 bg-[#2874F0]/[0.06] py-1 pl-2.5 pr-1.5 text-[11px] font-semibold text-[#2874F0] transition-all hover:bg-[#2874F0]/10"
                  >
                    {d}
                    <button
                      onClick={() => removeFilter("discount", d)}
                      className="ml-0.5 rounded-md p-0.5 transition-colors hover:bg-[#2874F0]/15"
                    >
                      <FiX className="size-3" />
                    </button>
                  </Badge>
                ))}
                {inStockOnly && (
                  <Badge
                    variant="outline"
                    className="gap-1.5 rounded-lg border-green-200 bg-green-50 py-1 pl-2.5 pr-1.5 text-[11px] font-semibold text-green-700 transition-all hover:bg-green-100"
                  >
                    In Stock
                    <button
                      onClick={() => removeFilter("stock")}
                      className="ml-0.5 rounded-md p-0.5 transition-colors hover:bg-green-200/50"
                    >
                      <FiX className="size-3" />
                    </button>
                  </Badge>
                )}
                <button
                  onClick={clearAllFilters}
                  className="flex items-center gap-1 rounded-lg border border-dashed border-gray-300 px-2.5 py-1 text-[11px] font-semibold text-gray-500 transition-all hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                >
                  <FiRotateCcw className="size-3" />
                  Clear all
                </button>
              </div>
            )}

            {/* Products */}
            {sorted.length === 0 ? (
              <div className="flex flex-col items-center justify-center bg-white py-20">
                <span className="mb-4 text-5xl">🔍</span>
                <h3 className="text-lg font-bold text-gray-900">No products found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Try adjusting your filters
                </p>
                <Button
                  variant="outline"
                  className="mt-4 rounded-sm border-[#2874F0] text-[#2874F0] hover:bg-[#2874F0]/5"
                  onClick={clearAllFilters}
                >
                  Clear All Filters
                </Button>
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {sorted.map((product) => (
                  <div key={product.id} className="group relative">
                    <Link to={`/product/${product.id}`}>
                      <Card className="h-full overflow-hidden border-gray-200 transition-all duration-200 hover:shadow-md">
                        <div className="relative bg-gray-50 p-4">
                          <Badge className="absolute left-2 top-2 z-10 rounded-sm bg-[#FF6161] text-[10px] text-white">
                            -{product.discount}%
                          </Badge>
                          <button
                            onClick={(e) => {
                              e.preventDefault()
                              if (!user) { toast("Please login to add to wishlist", "error"); navigate("/login"); return }
                              toggleWishlist(product.id)
                            }}
                            className="absolute right-2 top-2 z-10"
                          >
                            <FiHeart
                              className={`size-4 ${
                                isWishlisted(product.id)
                                  ? "fill-[#FF6161] text-[#FF6161]"
                                  : "text-gray-400 hover:text-[#FF6161]"
                              }`}
                            />
                          </button>
                          <img
                            src={product.image}
                            alt={product.name}
                            className="mx-auto h-40 w-full object-contain transition-transform group-hover:scale-105"
                          />
                        </div>
                        <CardContent className="p-3">
                          <p className="text-[11px] font-medium text-gray-500">
                            {product.brand}
                          </p>
                          <h3 className="mt-0.5 line-clamp-2 text-[13px] font-medium leading-tight text-gray-800">
                            {product.name}
                          </h3>
                          <div className="mt-1.5 flex items-center gap-1">
                            <div className="flex items-center gap-0.5 rounded-sm bg-green-50 px-1.5 py-0.5 text-[11px] font-semibold text-green-700">
                              <FiStar className="size-3 fill-green-500 text-green-500" />
                              {product.rating}
                            </div>
                            <span className="text-[11px] text-gray-400">
                              ({product.reviews.toLocaleString()})
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-baseline gap-1.5">
                            <span className="text-[15px] font-bold text-gray-900">
                              ₹{product.price}
                            </span>
                            <span className="text-[12px] text-gray-400 line-through">
                              ₹{product.originalPrice}
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold text-green-600">
                            {product.discount}% off
                          </span>
                        </CardContent>
                      </Card>
                    </Link>
                    <Button
                      size="icon"
                      className="absolute bottom-2 right-2 z-10 size-8 rounded-full bg-[#2874F0] text-white shadow-lg hover:bg-[#1a5dc8] sm:hidden"
                      onClick={() => {
                        if (!user) { toast("Please login to add items to cart", "error"); navigate("/login"); return }
                        addItem({
                          id: product.id,
                          name: product.name,
                          price: product.price,
                          image: product.image,
                        })
                      }}
                    >
                      <FiShoppingCart className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {sorted.map((product) => (
                  <Link key={product.id} to={`/product/${product.id}`}>
                    <Card className="group cursor-pointer overflow-hidden border-gray-200 transition-all duration-200 hover:shadow-md">
                      <div className="flex">
                        <div className="relative w-40 shrink-0 bg-gray-50 p-4">
                          <Badge className="absolute left-2 top-2 z-10 rounded-sm bg-[#FF6161] text-[10px] text-white">
                            -{product.discount}%
                          </Badge>
                          <img
                            src={product.image}
                            alt={product.name}
                            className="mx-auto h-32 w-full object-contain"
                          />
                        </div>
                        <CardContent className="flex-1 p-4">
                          <p className="text-[11px] font-medium text-gray-500">
                            {product.brand}
                          </p>
                          <h3 className="mt-0.5 text-[13px] font-medium text-gray-800">
                            {product.name}
                          </h3>
                          <div className="mt-1.5 flex items-center gap-1">
                            <div className="flex items-center gap-0.5 rounded-sm bg-green-50 px-1.5 py-0.5 text-[11px] font-semibold text-green-700">
                              <FiStar className="size-3 fill-green-500 text-green-500" />
                              {product.rating}
                            </div>
                            <span className="text-[11px] text-gray-400">
                              ({product.reviews.toLocaleString()} ratings)
                            </span>
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-xs text-gray-500">
                            {product.description}
                          </p>
                          <div className="mt-2 flex items-baseline gap-2">
                            <span className="text-lg font-bold text-gray-900">
                              ₹{product.price}
                            </span>
                            <span className="text-xs text-gray-400 line-through">
                              ₹{product.originalPrice}
                            </span>
                            <span className="text-[11px] font-semibold text-green-600">
                              {product.discount}% off
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-gray-500">
                            Free delivery
                          </p>
                        </CardContent>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
