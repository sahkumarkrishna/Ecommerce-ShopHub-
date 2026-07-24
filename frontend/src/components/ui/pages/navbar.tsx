import { useState, useRef, useEffect, useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  FiShoppingCart,
  FiUser,
  FiSearch,
  FiMenu,
  FiChevronDown,
  FiHeart,
  FiLogIn,
  FiPackage,
  FiClock,
  FiTrendingUp,
  FiX,
  FiLogOut,
  FiUserCheck,
} from "react-icons/fi"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { categories, products } from "@/data/products"
import { useCart } from "@/hooks/use-cart"
import { useWishlist } from "@/hooks/use-wishlist"
import { useAuth } from "@/contexts/AuthContext"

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [recentSearches, setRecentSearches] = useState(getRecentSearches)
  const searchRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const { cartCount } = useCart()
  const { wishlistCount } = useWishlist()
  const prevCartCount = useRef(cartCount)
  const prevWishCount = useRef(wishlistCount)
  const [cartBounce, setCartBounce] = useState(false)
  const [wishBounce, setWishBounce] = useState(false)
  const { user, logout } = useAuth()

  useEffect(() => {
    if (cartCount > prevCartCount.current) {
      setCartBounce(true)
      const t = setTimeout(() => setCartBounce(false), 400)
      prevCartCount.current = cartCount
      return () => clearTimeout(t)
    }
    prevCartCount.current = cartCount
  }, [cartCount])

  useEffect(() => {
    if (wishlistCount > prevWishCount.current) {
      setWishBounce(true)
      const t = setTimeout(() => setWishBounce(false), 400)
      prevWishCount.current = wishlistCount
      return () => clearTimeout(t)
    }
    prevWishCount.current = wishlistCount
  }, [wishlistCount])

  const suggestions = useMemo(() => {
    if (!search.trim()) return []
    const q = search.toLowerCase()
    return products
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
      navigate(`/shop?q=${encodeURIComponent(query)}`)
      setSearch("")
      setShowSuggestions(false)
    }
  }

  function handleClearRecent() {
    localStorage.removeItem(recentSearchesKey)
    setRecentSearches([])
  }

  return (
    <header className="sticky top-0 z-50">
      {/* Top Strip */}
      <div className="bg-emerald-50 text-[10px] text-gray-600">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-3 py-1.5 sm:px-4">
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="hidden sm:inline">Seller Portal</span>
            <span className="hidden sm:inline">|</span>
            <span>Download App</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="hidden sm:inline">Customer Care</span>
            <span className="hidden sm:inline">|</span>
            <span className="font-semibold text-[#059669]">Track Order</span>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="bg-white shadow-md shadow-gray-200/60">
        <div className="mx-auto flex h-14 items-center gap-2 px-3 sm:h-16 sm:gap-4 sm:px-4 md:max-w-7xl">
          {/* Hamburger */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger
              render={
                <button className="flex shrink-0 items-center justify-center rounded-lg p-2 text-gray-600 transition-colors hover:bg-emerald-50 hover:text-[#059669] lg:hidden" />
              }
            >
              <FiMenu className="size-5 sm:size-6" />
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-r-gray-100 bg-white p-0">
              <SheetHeader className="border-b border-gray-100 bg-gradient-to-br from-[#059669] to-[#10b981] px-4 py-4">
                <SheetTitle className="text-left text-lg font-bold text-white">Menu</SheetTitle>
              </SheetHeader>
              <div className="flex flex-col">
                {user ? (
                  <div className="border-b border-gray-100 px-4 py-3.5">
                    <p className="text-sm font-semibold text-gray-800">{user.name}</p>
                    <p className="text-xs text-gray-400">{user.email}</p>
                    <button
                      className="mt-2 flex items-center gap-2 text-sm text-red-500"
                      onClick={() => { logout(); navigate("/"); setMobileMenuOpen(false); }}
                    >
                      <FiLogOut className="size-4" />
                      Logout
                    </button>
                  </div>
                ) : (
                  <Link
                    to="/login"
                    className="flex items-center gap-3 border-b border-gray-100 px-4 py-3.5 text-sm font-medium text-gray-700 transition-colors hover:bg-emerald-50 hover:text-[#059669]"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <FiUser className="size-4" />
                    Login / Sign Up
                  </Link>
                )}
                <div className="border-b border-gray-100 px-4 py-3">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">Categories</p>
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/categories/${cat.name.toLowerCase().replace(/ & /g, "-")}`}
                      className="flex items-center gap-2.5 py-2.5 text-sm text-gray-600 transition-colors hover:text-[#059669]"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <span className="text-base">{cat.icon}</span>
                      {cat.name}
                    </Link>
                  ))}
                </div>
                <Link
                  to="/categories"
                  className="border-b border-gray-100 px-4 py-3.5 text-sm font-medium text-gray-700 transition-colors hover:bg-emerald-50 hover:text-[#059669]"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  All Categories
                </Link>
              </div>
            </SheetContent>
          </Sheet>

          {/* Logo */}
          <Link to="/" className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#059669] to-[#10b981] text-xs font-black text-white shadow-md shadow-emerald-200 sm:size-9 sm:text-sm">
              S
            </div>
            <div className="hidden min-w-0 sm:block">
              <span className="text-base font-extrabold leading-none text-gray-900 sm:text-lg">
                Shop<span className="text-[#10b981]">Hub</span>
              </span>
              <p className="text-[8px] font-medium uppercase tracking-widest text-gray-400 sm:text-[9px]">
                Best Deals Online
              </p>
            </div>
          </Link>

          {/* Mobile Left Icons (login, wishlist, cart) */}
          <div className="flex shrink-0 items-center gap-0.5 sm:hidden">
            {!user && (
              <Link
                to="/login"
                className="flex items-center rounded-lg p-2 text-gray-600 transition-colors hover:bg-emerald-50 hover:text-[#059669]"
              >
                <FiUser className="size-4" />
              </Link>
            )}
            <Link
              to="/wishlist"
              className="relative flex items-center rounded-lg p-2 text-gray-500 transition-colors hover:bg-red-50 hover:text-[#e53935]"
            >
              <FiHeart className="size-4" />
              {wishlistCount > 0 && (
                <Badge className={`absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-gradient-to-br from-[#e53935] to-[#ff6161] p-0 text-[9px] font-bold text-white shadow-md shadow-red-200 transition-transform duration-200 ${wishBounce ? "scale-150" : ""}`}>
                  {wishlistCount > 9 ? "9+" : wishlistCount}
                </Badge>
              )}
            </Link>
            <Link
              to="/cart"
              className="relative flex items-center rounded-lg p-2 text-gray-600 transition-colors hover:bg-emerald-50 hover:text-[#059669]"
            >
              <FiShoppingCart className="size-4" />
              {cartCount > 0 && (
                <Badge className={`absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-gradient-to-br from-[#059669] to-[#10b981] p-0 text-[9px] font-bold text-white shadow-md shadow-emerald-200 transition-transform duration-200 ${cartBounce ? "scale-150" : ""}`}>
                  {cartCount > 9 ? "9+" : cartCount}
                </Badge>
              )}
            </Link>
          </div>

          {/* Search Bar with Suggestions */}
          <div ref={searchRef} className="mx-auto hidden w-full max-w-sm flex-1 sm:block lg:max-w-md">
            <div className="relative">
              <form onSubmit={(e) => { e.preventDefault(); handleSearchSubmit() }}>
                <FiSearch className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                <Input
                  ref={inputRef}
                  type="text"
                  placeholder="Search for Products, Brands and More"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setShowSuggestions(true)
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  className="h-9 w-full rounded-full border-gray-200 bg-gray-50 pl-10 pr-4 text-sm text-gray-800 placeholder:text-gray-400 focus-visible:border-[#10b981] focus-visible:ring-1 focus-visible:ring-[#10b981] sm:h-10"
                />
              </form>

              {/* Suggestions Dropdown */}
              {showSuggestions && (
                <div className="absolute left-0 top-full z-50 mt-1 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl shadow-gray-200/50">
                  {search.trim() ? (
                    <>
                      {/* Product Suggestions */}
                      {suggestions.length > 0 && (
                        <div className="border-b border-gray-100">
                          <p className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-gray-400">Products</p>
                          {suggestions.map((p) => (
                            <Link
                              key={p.id}
                              to={`/product/${p.id}`}
                              className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-gray-50"
                              onClick={() => {
                                saveRecentSearch(p.name)
                                setShowSuggestions(false)
                                setSearch("")
                              }}
                            >
                              <img src={p.image} alt="" className="size-10 rounded-sm bg-gray-50 object-contain p-0.5" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[13px] text-gray-800">{p.name}</p>
                                <p className="text-[11px] text-gray-400">{p.brand} · ₹{p.price.toLocaleString()}</p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                      {/* Search Term Suggestion */}
                      <button
                        className="flex w-full items-center gap-2 px-4 py-2.5 text-[13px] text-gray-600 transition-colors hover:bg-gray-50"
                        onClick={() => handleSearchSubmit()}
                      >
                        <FiSearch className="size-3.5 text-gray-400" />
                        Search for "<span className="font-medium text-gray-800">{search}</span>"
                      </button>
                    </>
                  ) : (
                    <>
                      {/* Recent Searches */}
                      {recentSearches.length > 0 && (
                        <div className="border-b border-gray-100">
                          <div className="flex items-center justify-between px-4 py-2">
                            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                              <FiClock className="size-3" /> Recent Searches
                            </p>
                            <button
                              onClick={handleClearRecent}
                              className="text-[11px] font-medium text-[#2874F0] hover:underline"
                            >
                              Clear All
                            </button>
                          </div>
                          {recentSearches.slice(0, 5).map((q) => (
                            <div key={q} className="flex items-center">
                              <button
                                className="flex flex-1 items-center gap-2 px-4 py-2 text-[13px] text-gray-600 transition-colors hover:bg-gray-50"
                                onClick={() => {
                                  setSearch(q)
                                  handleSearchSubmit(q)
                                }}
                              >
                                <FiClock className="size-3.5 text-gray-400" />
                                {q}
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  removeRecentSearch(q)
                                  setRecentSearches(getRecentSearches())
                                }}
                                className="mr-3 rounded-full p-0.5 text-gray-300 hover:text-gray-500"
                              >
                                <FiX className="size-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      {/* Popular Searches */}
                      <div>
                        <p className="flex items-center gap-1.5 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                          <FiTrendingUp className="size-3" /> Popular Searches
                        </p>
                        <div className="flex flex-wrap gap-1.5 px-4 pb-3">
                          {popularSearches.map((q) => (
                            <button
                              key={q}
                              className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-[11px] font-medium text-gray-600 transition-colors hover:border-[#2874F0] hover:bg-[#2874F0]/5 hover:text-[#2874F0]"
                              onClick={() => {
                                setSearch(q)
                                handleSearchSubmit(q)
                              }}
                            >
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

          {/* Right Side Icons (desktop only) */}
          <div className="hidden shrink-0 items-center gap-0.5 sm:flex sm:gap-1">
            {!user && (
              <Link
                to="/login"
                className="flex items-center rounded-lg px-2 py-1.5 text-gray-600 transition-colors hover:bg-emerald-50 hover:text-[#059669] lg:hidden sm:px-2.5"
              >
                <FiUser className="size-4 sm:size-[18px]" />
              </Link>
            )}

            <div className="hidden lg:block">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-gray-600 transition-colors hover:bg-emerald-50 hover:text-[#059669]" />
                  }
                >
                  <FiUser className="size-4" />
                  {user ? user.name.split(" ")[0] : "Login"}
                  <FiChevronDown className="size-3" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="center" className="w-52 border-gray-100 bg-white shadow-xl shadow-gray-100/50">
                  {user ? (
                    <>
                      <div className="px-3 py-2 border-b border-gray-100">
                        <p className="text-xs font-semibold text-gray-800 truncate">{user.name}</p>
                        <p className="text-[10px] text-gray-400 truncate">{user.email}</p>
                      </div>
                      <DropdownMenuItem render={<Link to="/profile" />}>
                        <FiUserCheck className="mr-2 size-4 text-[#059669]" />
                        My Profile
                      </DropdownMenuItem>
                      <div className="my-1 h-px bg-gray-100" />
                      <DropdownMenuItem render={<Link to="/wishlist" />}>
                        <FiHeart className="mr-2 size-4 text-[#e53935]" />
                        My Wishlist
                      </DropdownMenuItem>
                      <DropdownMenuItem render={<Link to="/cart" />}>
                        <FiShoppingCart className="mr-2 size-4 text-[#059669]" />
                        My Cart
                      </DropdownMenuItem>
                      <DropdownMenuItem render={<Link to="/shop" />}>
                        <FiPackage className="mr-2 size-4 text-[#059669]" />
                        My Orders
                      </DropdownMenuItem>
                      <div className="my-1 h-px bg-gray-100" />
                      <DropdownMenuItem onClick={() => { logout(); navigate("/"); }}>
                        <FiLogOut className="mr-2 size-4 text-red-500" />
                        <span className="text-red-600">Logout</span>
                      </DropdownMenuItem>
                    </>
                  ) : (
                    <>
                      <DropdownMenuItem render={<Link to="/login" />}>
                        <FiLogIn className="mr-2 size-4 text-[#059669]" />
                        Login
                      </DropdownMenuItem>
                      <DropdownMenuItem render={<Link to="/register" />}>
                        <FiUser className="mr-2 size-4 text-[#059669]" />
                        New Customer? Sign Up
                      </DropdownMenuItem>
                      <div className="my-1 h-px bg-gray-100" />
                      <DropdownMenuItem render={<Link to="/wishlist" />}>
                        <FiHeart className="mr-2 size-4 text-[#e53935]" />
                        My Wishlist
                      </DropdownMenuItem>
                      <DropdownMenuItem render={<Link to="/cart" />}>
                        <FiShoppingCart className="mr-2 size-4 text-[#059669]" />
                        My Cart
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <Link
              to="/wishlist"
              className="relative flex items-center rounded-lg px-2 py-1.5 text-gray-500 transition-colors hover:bg-red-50 hover:text-[#e53935] sm:px-2.5"
            >
              <FiHeart className="size-4 sm:size-[18px]" />
              {wishlistCount > 0 && (
                <Badge className={`absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-gradient-to-br from-[#e53935] to-[#ff6161] p-0 text-[9px] font-bold text-white shadow-md shadow-red-200 transition-transform duration-200 ${wishBounce ? "scale-150" : ""}`}>
                  {wishlistCount > 9 ? "9+" : wishlistCount}
                </Badge>
              )}
            </Link>

            <Link
              to="/cart"
              className="relative flex items-center rounded-lg px-2 py-1.5 text-gray-600 transition-colors hover:bg-emerald-50 hover:text-[#059669] sm:gap-1.5 sm:px-3"
            >
              <FiShoppingCart className="size-4 sm:size-[18px]" />
              <span className="hidden text-xs font-semibold md:inline">Cart</span>
              {cartCount > 0 && (
                <Badge className={`absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-gradient-to-br from-[#059669] to-[#10b981] p-0 text-[9px] font-bold text-white shadow-md shadow-emerald-200 transition-transform duration-200 ${cartBounce ? "scale-150" : ""}`}>
                  {cartCount > 9 ? "9+" : cartCount}
                </Badge>
              )}
            </Link>
          </div>
        </div>

        {/* Mobile Search */}
        <div className="border-t border-gray-100 px-3 py-2.5 sm:hidden">
          <div className="relative">
            <form onSubmit={(e) => { e.preventDefault(); handleSearchSubmit() }}>
              <FiSearch className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
              <Input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onFocus={() => setShowSuggestions(true)}
                className="h-9 flex-1 rounded-full border-gray-200 bg-gray-50 pl-10 pr-4 text-sm text-gray-800 placeholder:text-gray-400 focus-visible:border-[#10b981] focus-visible:ring-1 focus-visible:ring-[#10b981]"
              />
            </form>
            {/* Mobile Suggestions */}
            {showSuggestions && (search.trim() ? suggestions.length > 0 : recentSearches.length > 0) && (
              <div className="absolute left-0 top-full z-50 mt-1 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl">
                {search.trim() ? (
                  suggestions.map((p) => (
                    <Link
                      key={p.id}
                      to={`/product/${p.id}`}
                      className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-gray-50"
                      onClick={() => { setShowSuggestions(false); setSearch("") }}
                    >
                      <img src={p.image} alt="" className="size-8 rounded-sm bg-gray-50 object-contain p-0.5" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] text-gray-800">{p.name}</p>
                        <p className="text-[10px] text-gray-400">{p.brand} · ₹{p.price.toLocaleString()}</p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="flex flex-wrap gap-1.5 p-3">
                    {recentSearches.slice(0, 6).map((q) => (
                      <button
                        key={q}
                        className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-[11px] text-gray-600"
                        onClick={() => { setSearch(q); handleSearchSubmit(q) }}
                      >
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
      <div className="border-b border-emerald-100 bg-white">
        <div className="mx-auto hidden items-center gap-0 overflow-x-auto px-4 md:flex md:max-w-7xl lg:overflow-visible">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/categories/${cat.name.toLowerCase().replace(/ & /g, "-")}`}
              className="flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-[11px] font-medium text-gray-600 transition-colors hover:text-[#059669] lg:px-4 lg:text-[12px]"
            >
              <span className="text-sm">{cat.icon}</span>
              {cat.name}
            </Link>
          ))}
        </div>
      </div>
    </header>
  )
}
