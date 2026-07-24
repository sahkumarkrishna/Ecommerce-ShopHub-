import { useState, useEffect, useMemo } from "react"
import { Link, useSearchParams } from "react-router-dom"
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
} from "react-icons/fi"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { products as fallbackProducts, categories as fallbackCategories, type Product, type Category } from "@/data/products"
import { useCart } from "@/hooks/use-cart"
import { useWishlist } from "@/hooks/use-wishlist"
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
  defaultOpen = true,
  children,
}: {
  title: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-gray-100 py-3">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between text-[13px] font-bold uppercase tracking-wider text-gray-800"
      >
        {title}
        <FiChevronDown
          className={`size-4 text-gray-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && <div className="mt-2.5">{children}</div>}
    </div>
  )
}

function CheckboxItem({
  isActive,
  onClick,
  label,
  count,
}: {
  isActive: boolean
  onClick: () => void
  label: React.ReactNode
  count?: number
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-[13px] transition-colors ${
        isActive
          ? "bg-[#2874F0]/5 font-medium text-[#2874F0]"
          : "text-gray-700 hover:bg-gray-50"
      }`}
    >
      <span className="flex items-center gap-2">
        <span
          className={`flex size-4 shrink-0 items-center justify-center rounded-sm border transition-colors ${
            isActive
              ? "border-[#2874F0] bg-[#2874F0] text-white"
              : "border-gray-300"
          }`}
        >
          {isActive && <FiCheck className="size-2.5" />}
        </span>
        {label}
      </span>
      {count !== undefined && (
        <span className="text-[11px] text-gray-400">({count})</span>
      )}
    </button>
  )
}

export default function Shop() {
  const [searchParams] = useSearchParams()
  const queryCategory = searchParams.get("category")
  const queryQ = searchParams.get("q")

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

  const [products, setProducts] = useState<Product[]>(fallbackProducts)
  const [categories, setCategories] = useState<Category[]>(fallbackCategories)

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
        // Keep fallback data
      }
    }
    fetchProducts()
    return () => { cancelled = true }
  }, [selectedCategory, searchQuery, selectedPrices, sortBy, inStockOnly])

  function mapApiProduct(p: any): Product {
    const price = Number(p.price)
    const compareAt = Number(p.compareAtPrice) || price
    const discount = compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : 0
    let imgs: string[] = []
    try {
      if (typeof p.images === "string") imgs = JSON.parse(p.images)
      else if (Array.isArray(p.images)) imgs = p.images
    } catch { imgs = [] }
    if (imgs.length === 0) imgs = ["https://placehold.co/400x400/f5f5f5/999999?text=Product"]
    let colors: string[] = []
    try {
      if (typeof p.availableColors === "string") colors = JSON.parse(p.availableColors)
      else if (Array.isArray(p.availableColors)) colors = p.availableColors
    } catch { colors = [] }
    let options: Array<{ label: string; values: string[] }> | undefined
    try {
      if (typeof p.availableSizes === "string") {
        const parsed = JSON.parse(p.availableSizes)
        if (Array.isArray(parsed) && parsed.length > 0) options = [{ label: "Size", values: parsed.map(String) }]
      } else if (Array.isArray(p.availableSizes) && p.availableSizes.length > 0) {
        options = [{ label: "Size", values: p.availableSizes.map(String) }]
      }
    } catch { /* skip */ }

    return {
      id: String(p.id),
      name: p.name || "",
      brand: p.brand || "",
      category: (p.category || "").toLowerCase().replace(/\s+/g, "-"),
      price,
      originalPrice: compareAt,
      discount,
      rating: Number(p.rating) || 4.0,
      reviews: Number(p.totalSold) || 0,
      image: imgs[0],
      images: imgs,
      inStock: p.trackInventory ? (p.stock || 0) > 0 : true,
      description: p.description || "",
      features: typeof p.tags === "string" ? (() => { try { return JSON.parse(p.tags) } catch { return [] } })() : Array.isArray(p.tags) ? p.tags : [],
      colors,
      options,
    }
  }

  useEffect(() => {
    if (queryCategory) setSelectedCategory(queryCategory)
    if (queryQ) setSearchQuery(queryQ)
  }, [queryCategory, queryQ])

  const allBrands = useMemo(() => {
    const brandSet = new Set(products.map((p) => p.brand))
    return Array.from(brandSet).sort()
  }, [])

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

  const filterSidebar = (
    <div className="w-full">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-bold text-gray-900">Filters</h3>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-xs font-semibold text-[#2874F0] hover:underline"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Category */}
      <FilterSection title="Category">
        <div className="flex flex-col gap-0.5">
          {categories.map((cat) => {
            const slug = cat.name.toLowerCase().replace(/ & /g, "-")
            const isActive = selectedCategory === slug
            const count = products.filter((p) => p.category === slug).length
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
      <FilterSection title="Price">
        <div className="flex flex-col gap-0.5">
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
      <FilterSection title="Brand">
        <div className="flex flex-col gap-0.5">
          {allBrands.map((brand) => {
            const isActive = selectedBrands.includes(brand)
            const count = products.filter((p) => p.brand === brand).length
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
        </div>
      </FilterSection>

      {/* Customer Rating */}
      <FilterSection title="Customer Rating">
        <div className="flex flex-col gap-0.5">
          {[4, 3, 2, 1].map((rating) => {
            const isActive = selectedRating === rating
            const count = products.filter((p) => p.rating >= rating).length
            return (
              <CheckboxItem
                key={rating}
                isActive={isActive}
                onClick={() => setSelectedRating(isActive ? null : rating)}
                label={
                  <span className="flex items-center gap-0.5">
                    {rating}
                    <FiStar className="size-3 fill-amber-400 text-amber-400" />
                    &amp; above
                  </span>
                }
                count={count}
              />
            )
          })}
        </div>
      </FilterSection>

      {/* Discount */}
      <FilterSection title="Discount">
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
      <FilterSection title="Availability">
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
          <aside className="hidden w-60 shrink-0 md:block">
            <div className="sticky top-20 rounded-sm border border-gray-200 bg-white p-4">
              {filterSidebar}
            </div>
          </aside>

          {/* Mobile Filter Drawer */}
          {showFilters && (
            <div className="fixed inset-0 z-50 md:hidden">
              <div
                className="absolute inset-0 bg-black/50"
                onClick={() => setShowFilters(false)}
              />
              <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-bold text-gray-900">
                    Filters{" "}
                    {activeFilterCount > 0 && (
                      <span className="ml-1 inline-flex size-5 items-center justify-center rounded-full bg-[#2874F0] text-[11px] text-white">
                        {activeFilterCount}
                      </span>
                    )}
                  </h2>
                  <button onClick={() => setShowFilters(false)}>
                    <FiX className="size-5 text-gray-500" />
                  </button>
                </div>
                {filterSidebar}
                <div className="sticky bottom-0 mt-4 flex gap-3 border-t border-gray-100 pt-4">
                  <Button
                    variant="outline"
                    className="flex-1 rounded-sm border-gray-300 text-sm"
                    onClick={clearAllFilters}
                  >
                    Clear All
                  </Button>
                  <Button
                    className="flex-1 rounded-sm bg-[#2874F0] text-sm text-white hover:bg-[#1a5dc8]"
                    onClick={() => setShowFilters(false)}
                  >
                    Apply ({sorted.length})
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Main Content */}
          <div className="min-w-0 flex-1">
            {/* Toolbar */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 bg-white p-3">
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-[13px] font-semibold text-[#2874F0] md:hidden"
                  onClick={() => setShowFilters(true)}
                >
                  <FiSliders className="size-4" /> Filters
                  {activeFilterCount > 0 && (
                    <span className="inline-flex size-4 items-center justify-center rounded-full bg-[#2874F0] text-[9px] text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>
                <p className="text-[13px] text-gray-500">
                  Showing{" "}
                  <span className="font-semibold text-gray-800">{sorted.length}</span>{" "}
                  results
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="appearance-none rounded-sm border border-gray-200 bg-white py-1.5 pl-3 pr-8 text-[13px] text-gray-700 focus:border-[#2874F0] focus:outline-none"
                  >
                    {sortOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <FiChevronDown className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                </div>
                <div className="hidden rounded-sm border border-gray-200 p-0.5 sm:flex">
                  <button
                    className={`flex size-7 items-center justify-center rounded-sm transition-colors ${
                      viewMode === "grid"
                        ? "bg-[#2874F0] text-white"
                        : "text-gray-400 hover:text-gray-600"
                    }`}
                    onClick={() => setViewMode("grid")}
                  >
                    <FiGrid className="size-3.5" />
                  </button>
                  <button
                    className={`flex size-7 items-center justify-center rounded-sm transition-colors ${
                      viewMode === "list"
                        ? "bg-[#2874F0] text-white"
                        : "text-gray-400 hover:text-gray-600"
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
                    className="gap-1 rounded-sm border-[#2874F0]/20 bg-[#2874F0]/5 py-0.5 pl-2 pr-1 text-[11px] font-medium text-[#2874F0]"
                  >
                    {categories.find(
                      (c) =>
                        c.name.toLowerCase().replace(/ & /g, "-") ===
                        selectedCategory
                    )?.name}
                    <button
                      onClick={() => removeFilter("category")}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-[#2874F0]/10"
                    >
                      <FiX className="size-3" />
                    </button>
                  </Badge>
                )}
                {selectedPrices.map((p) => (
                  <Badge
                    key={p}
                    variant="outline"
                    className="gap-1 rounded-sm border-[#2874F0]/20 bg-[#2874F0]/5 py-0.5 pl-2 pr-1 text-[11px] font-medium text-[#2874F0]"
                  >
                    {p}
                    <button
                      onClick={() => removeFilter("price", p)}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-[#2874F0]/10"
                    >
                      <FiX className="size-3" />
                    </button>
                  </Badge>
                ))}
                {selectedBrands.map((b) => (
                  <Badge
                    key={b}
                    variant="outline"
                    className="gap-1 rounded-sm border-[#2874F0]/20 bg-[#2874F0]/5 py-0.5 pl-2 pr-1 text-[11px] font-medium text-[#2874F0]"
                  >
                    {b}
                    <button
                      onClick={() => removeFilter("brand", b)}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-[#2874F0]/10"
                    >
                      <FiX className="size-3" />
                    </button>
                  </Badge>
                ))}
                {selectedRating !== null && (
                  <Badge
                    variant="outline"
                    className="gap-1 rounded-sm border-[#2874F0]/20 bg-[#2874F0]/5 py-0.5 pl-2 pr-1 text-[11px] font-medium text-[#2874F0]"
                  >
                    {selectedRating}★ &amp; above
                    <button
                      onClick={() => removeFilter("rating")}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-[#2874F0]/10"
                    >
                      <FiX className="size-3" />
                    </button>
                  </Badge>
                )}
                {selectedDiscounts.map((d) => (
                  <Badge
                    key={d}
                    variant="outline"
                    className="gap-1 rounded-sm border-[#2874F0]/20 bg-[#2874F0]/5 py-0.5 pl-2 pr-1 text-[11px] font-medium text-[#2874F0]"
                  >
                    {d}
                    <button
                      onClick={() => removeFilter("discount", d)}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-[#2874F0]/10"
                    >
                      <FiX className="size-3" />
                    </button>
                  </Badge>
                ))}
                {inStockOnly && (
                  <Badge
                    variant="outline"
                    className="gap-1 rounded-sm border-[#2874F0]/20 bg-[#2874F0]/5 py-0.5 pl-2 pr-1 text-[11px] font-medium text-[#2874F0]"
                  >
                    In Stock
                    <button
                      onClick={() => removeFilter("stock")}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-[#2874F0]/10"
                    >
                      <FiX className="size-3" />
                    </button>
                  </Badge>
                )}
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
                      onClick={() =>
                        addItem({
                          id: product.id,
                          name: product.name,
                          price: product.price,
                          image: product.image,
                        })
                      }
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
