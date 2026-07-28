import { useState, useRef, useEffect, useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  FiUser,
  FiSearch,
  FiChevronDown,
  FiLogIn,
  FiClock,
  FiTrendingUp,
  FiX,
  FiLogOut,
  FiGrid,
  FiShoppingCart,
  FiHeart,
  FiHome,
} from "react-icons/fi"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { type Product, type Category, mapApiProduct } from "@/data/products"
import { api } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { useCart } from "@/hooks/use-cart"
import { useWishlist } from "@/hooks/use-wishlist"

const popularSearches = [
  "Headphones", "Smartphones", "T-Shirts", "Shoes", "Watches",
  "Laptop", "Speakers", "Camera", "Books", "Backpack",
]

const recentSearchesKey = "shophub_recent_searches"

function getRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(recentSearchesKey)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveRecentSearch(q: string) {
  const recent = getRecentSearches().filter((r) => r !== q)
  recent.unshift(q)
  localStorage.setItem(recentSearchesKey, JSON.stringify(recent.slice(0, 8)))
}

function removeRecentSearch(q: string) {
  const recent = getRecentSearches().filter((r) => r !== q)
  localStorage.setItem(recentSearchesKey, JSON.stringify(recent))
}

export default function Navbar() {
  const [search, setSearch] = useState("")
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [recentSearches, setRecentSearches] = useState(getRecentSearches)
  const [navProducts, setNavProducts] = useState<Product[]>([])
  const [navCategories, setNavCategories] = useState<Category[]>([])
  const searchRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { cartCount } = useCart()
  const { wishlistCount } = useWishlist()

  const dashboardPath = user ? `/${user.role === "field_sales_officer" ? "field_sales_officer" : user.role}/dashboard` : null

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([
      api.getPublicProducts("limit=100"),
      api.getPublicCategories(),
    ]).then(([pRes, cRes]) => {
      if (cancelled) return
      if (pRes.status === "fulfilled") {
        const d = (pRes.value as any)?.data
        if (d) setNavProducts(d.map(mapApiProduct))
      }
      if (cRes.status === "fulfilled") {
        const d = (cRes.value as any)?.data
        if (d) setNavCategories(d.map((c: any) => ({ id: c.id, name: c.name, icon: c.icon, color: c.color })))
      }
    }).catch(() => {})
    return () => { cancelled = true }
  }, [])

  const suggestions = useMemo(() => {
    if (!search.trim()) return []
    const q = search.toLowerCase()
    return navProducts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
      .slice(0, 6)
  }, [search])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  function handleSearchSubmit(q?: string) {
    const query = (q || search).trim()
    if (query) {
      saveRecentSearch(query)
      setRecentSearches(getRecentSearches())
      navigate(`/?q=${encodeURIComponent(query)}`)
      setSearch("")
      setShowSuggestions(false)
    }
  }

  function handleClearRecent() {
    localStorage.removeItem(recentSearchesKey)
    setRecentSearches([])
  }

  return (
    <>
    <header className="sticky top-0 z-50">
      {/* Main Navbar */}
      <div className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex h-16 items-center justify-between gap-8 px-4 lg:h-[68px] lg:px-6 xl:max-w-[1400px]">
          {/* Logo */}
          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 via-emerald-500 to-teal-500 text-sm font-black text-white shadow-lg shadow-emerald-200/60 transition-shadow group-hover:shadow-emerald-300/80 lg:size-11">
              S
            </div>
            <div className="min-w-0 sm:block">
              <span className="text-xl font-extrabold leading-none tracking-tight text-gray-900">
                Shop<span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">Hub</span>
              </span>
              <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-gray-400">
                Best Deals Online
              </p>
            </div>
          </Link>

          {/* Desktop Search Bar - centered */}
          <div ref={searchRef} className="relative hidden w-full max-w-2xl flex-1 md:block">
            <div className="relative">
              <form onSubmit={(e) => { e.preventDefault(); handleSearchSubmit() }}>
                <div className="group relative">
                  <FiSearch className="absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-emerald-500" />
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder="Search for products, brands and more..."
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setShowSuggestions(true) }}
                    onFocus={() => setShowSuggestions(true)}
                    className="h-11 w-full rounded-2xl border border-gray-200 bg-gray-50/80 pl-11 pr-4 text-[13px] text-gray-800 placeholder:text-gray-400 transition-all duration-200 hover:border-gray-300 hover:bg-white focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </form>

              {/* Desktop Suggestions Dropdown */}
              {showSuggestions && (
                <div className="absolute left-0 top-full z-50 mt-2 w-full overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl shadow-gray-200/60">
                  {search.trim() ? (
                    <>
                      {suggestions.length > 0 && (
                        <div className="border-b border-gray-50">
                          <p className="px-5 pt-4 pb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">Products</p>
                          {suggestions.map((p) => (
                            <Link
                              key={p.id}
                              to={`/product/${p.id}`}
                              className="flex items-center gap-3.5 px-5 py-3 transition-colors hover:bg-gray-50/80"
                              onClick={() => { saveRecentSearch(p.name); setShowSuggestions(false); setSearch("") }}
                            >
                              <img src={p.image} alt="" className="size-11 rounded-xl border border-gray-100 bg-gray-50 object-contain p-1" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[13px] font-medium text-gray-800">{p.name}</p>
                                <p className="text-[11px] text-gray-400">{p.brand} · ₹{p.price.toLocaleString()}</p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                      <button
                        className="flex w-full items-center gap-2.5 px-5 py-3 text-[13px] text-gray-600 transition-colors hover:bg-gray-50/80"
                        onClick={() => handleSearchSubmit()}
                      >
                        <FiSearch className="size-3.5 text-gray-400" />
                        Search for "<span className="font-medium text-gray-800">{search}</span>"
                      </button>
                    </>
                  ) : (
                    <>
                      {recentSearches.length > 0 && (
                        <div className="border-b border-gray-50">
                          <div className="flex items-center justify-between px-5 pt-4 pb-2">
                            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                              <FiClock className="size-3" /> Recent Searches
                            </p>
                            <button onClick={handleClearRecent} className="text-[11px] font-medium text-emerald-600 transition-colors hover:text-emerald-700">Clear All</button>
                          </div>
                          {recentSearches.slice(0, 5).map((q) => (
                            <div key={q} className="flex items-center">
                              <button className="flex flex-1 items-center gap-2.5 px-5 py-2.5 text-[13px] text-gray-600 transition-colors hover:bg-gray-50/80" onClick={() => { setSearch(q); handleSearchSubmit(q) }}>
                                <FiClock className="size-3.5 text-gray-300" />
                                {q}
                              </button>
                              <button onClick={(e) => { e.stopPropagation(); removeRecentSearch(q); setRecentSearches(getRecentSearches()) }} className="mr-4 rounded-full p-1 text-gray-300 transition-colors hover:text-gray-500">
                                <FiX className="size-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="p-4">
                        <p className="flex items-center gap-1.5 px-1 pb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                          <FiTrendingUp className="size-3" /> Popular Searches
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {popularSearches.map((q) => (
                            <button key={q} className="rounded-full border border-gray-200 bg-gray-50 px-3.5 py-1.5 text-[11px] font-medium text-gray-600 transition-all duration-150 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700" onClick={() => { setSearch(q); handleSearchSubmit(q) }}>
                              {q}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Side Icons */}
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/customer/dashboard/wishlist"
              className="relative hidden items-center justify-center rounded-xl p-2.5 text-gray-500 transition-all duration-200 hover:bg-pink-50 hover:text-pink-500 sm:flex"
            >
              <FiHeart className="size-5" />
              {wishlistCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-pink-500 px-1 text-[9px] font-bold text-white shadow-sm">
                  {wishlistCount > 9 ? "9+" : wishlistCount}
                </span>
              )}
            </Link>
            <Link
              to="/customer/dashboard/cart"
              className="relative hidden items-center justify-center rounded-xl p-2.5 text-gray-500 transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-600 sm:flex"
            >
              <FiShoppingCart className="size-5" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[9px] font-bold text-white shadow-sm">
                  {cartCount > 9 ? "9+" : cartCount}
                </span>
              )}
            </Link>
            <div className="hidden sm:block">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button className="flex items-center gap-2 rounded-xl border border-transparent px-3 py-2 text-[13px] font-semibold text-gray-600 transition-all duration-200 hover:border-gray-100 hover:bg-gray-50 hover:text-gray-900" />
                  }
                >
                  {user ? (
                    <div className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-[11px] font-bold text-white shadow-md shadow-emerald-200/50">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                  ) : (
                    <div className="flex size-8 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                      <FiUser className="size-4" />
                    </div>
                  )}
                  <div className="hidden min-w-0 lg:block">
                    <p className="truncate text-[13px] font-semibold leading-tight text-gray-700">
                      {user ? user.name.split(" ")[0] : "Login"}
                    </p>
                    <p className="text-[10px] leading-tight text-gray-400">
                      {user ? "Account" : "Sign in / Register"}
                    </p>
                  </div>
                  <FiChevronDown className="size-3.5 text-gray-400" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-2xl border-gray-100 p-1.5 shadow-2xl shadow-gray-200/60">
                  {user ? (
                    <>
                      <div className="mb-1 rounded-xl bg-gray-50 px-4 py-3">
                        <p className="text-[13px] font-semibold text-gray-800">{user.name}</p>
                        <p className="text-[11px] text-gray-400 truncate">{user.email}</p>
                      </div>
                      {dashboardPath && (
                        <DropdownMenuItem render={<Link to={dashboardPath} className="rounded-xl" />}>
                          <FiGrid className="mr-2.5 size-4 text-emerald-500" />
                          Dashboard
                        </DropdownMenuItem>
                      )}
                      <div className="my-1 h-px bg-gray-100" />
                      <DropdownMenuItem onClick={() => { logout(); navigate("/"); }} className="rounded-xl">
                        <FiLogOut className="mr-2.5 size-4 text-red-400" />
                        <span className="text-red-500">Logout</span>
                      </DropdownMenuItem>
                    </>
                  ) : (
                    <>
                      <DropdownMenuItem render={<Link to="/login" className="rounded-xl" />}>
                        <FiLogIn className="mr-2.5 size-4 text-emerald-500" />
                        Login
                      </DropdownMenuItem>
                      <DropdownMenuItem render={<Link to="/register" className="rounded-xl" />}>
                        <FiUser className="mr-2.5 size-4 text-emerald-500" />
                        New Customer? Sign Up
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Mobile Search */}
        <div className="border-t border-gray-100 px-4 py-3 md:hidden">
          <div className="relative" ref={searchRef}>
            <form onSubmit={(e) => { e.preventDefault(); handleSearchSubmit() }}>
              <FiSearch className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setShowSuggestions(true) }}
                onFocus={() => setShowSuggestions(true)}
                className="h-10 w-full rounded-full border border-gray-200 bg-gray-50 pl-10 pr-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </form>
            {showSuggestions && (search.trim() ? suggestions.length > 0 : recentSearches.length > 0) && (
              <div className="absolute left-0 top-full z-50 mt-2 w-full overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl">
                {search.trim() ? (
                  suggestions.map((p) => (
                    <Link key={p.id} to={`/product/${p.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-gray-50" onClick={() => { setShowSuggestions(false); setSearch("") }}>
                      <img src={p.image} alt="" className="size-10 rounded-xl border border-gray-100 bg-gray-50 object-contain p-0.5" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-gray-800">{p.name}</p>
                        <p className="text-[11px] text-gray-400">{p.brand} · ₹{p.price.toLocaleString()}</p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="flex flex-wrap gap-1.5 p-3">
                    {recentSearches.slice(0, 6).map((q) => (
                      <button key={q} className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-[11px] font-medium text-gray-600 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700" onClick={() => { setSearch(q); handleSearchSubmit(q) }}>
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category Bar */}
      <div className="border-b border-gray-100 bg-white">
        <div className="mx-auto hidden items-center gap-0 overflow-x-auto px-6 md:flex md:max-w-[1400px] lg:overflow-visible">
          <Link
            to="/shop"
            className="flex shrink-0 items-center gap-1.5 border-b-2 border-transparent px-4 py-3 text-[12px] font-semibold text-gray-500 transition-all duration-200 hover:border-emerald-500 hover:text-emerald-600"
          >
            All Products
          </Link>
          {navCategories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.name.toLowerCase().replace(/ & /g, "-")}`}
              className="flex shrink-0 items-center gap-1.5 border-b-2 border-transparent px-4 py-3 text-[12px] font-medium text-gray-500 transition-all duration-200 hover:border-emerald-500 hover:text-emerald-600"
            >
              <span className="text-sm">{cat.icon}</span>
              {cat.name}
            </Link>
          ))}
        </div>
      </div>
    </header>

    {/* Mobile Bottom Navigation Bar */}
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-100 bg-white/95 backdrop-blur-xl sm:hidden">
      <div className="flex items-center justify-around px-2 pb-[env(safe-area-inset-bottom)] pt-1.5">
        <Link to="/" className="flex flex-col items-center gap-0.5 px-4 py-1.5 text-[10px] font-medium text-gray-500 transition-colors hover:text-emerald-600">
          <FiHome className="size-[22px]" />
          <span>Home</span>
        </Link>
        <Link to="/shop" className="flex flex-col items-center gap-0.5 px-4 py-1.5 text-[10px] font-medium text-gray-500 transition-colors hover:text-emerald-600">
          <FiGrid className="size-[22px]" />
          <span>Category</span>
        </Link>
        <Link to="/customer/dashboard/cart" className="relative flex flex-col items-center gap-0.5 px-4 py-1.5 text-[10px] font-medium text-gray-500 transition-colors hover:text-emerald-600">
          <div className="relative">
            <FiShoppingCart className="size-[22px]" />
            {cartCount > 0 && (
              <span className="absolute -right-1.5 -top-1 flex min-w-3.5 items-center justify-center rounded-full bg-emerald-600 px-1 text-[7px] font-bold text-white">
                {cartCount > 9 ? "9+" : cartCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </Link>
        <Link to={user ? (dashboardPath || "/login") : "/login"} className="flex flex-col items-center gap-0.5 px-4 py-1.5 text-[10px] font-medium text-gray-500 transition-colors hover:text-emerald-600">
          {user ? (
            <div className="flex size-[22px] items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-[9px] font-bold text-white">
              {user.name.charAt(0).toUpperCase()}
            </div>
          ) : (
            <FiUser className="size-[22px]" />
          )}
          <span>Account</span>
        </Link>
      </div>
    </nav>
    </>
  )
}
