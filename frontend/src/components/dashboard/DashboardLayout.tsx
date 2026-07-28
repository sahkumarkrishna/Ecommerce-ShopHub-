import { useState } from "react"
import { Link, useLocation, useNavigate, Outlet } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  Package,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  Shield,
  Truck,
  Briefcase,
  User,
  CreditCard,
  MapPin,
  Star,
  MessageSquare,
  ClipboardList,
  Megaphone,
  RotateCcw,
  Activity,
  Wallet,
  DollarSign,
  Headphones,
  Heart,
  Home,
  Store,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react"

interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  group?: string
  badge?: number
  external?: boolean
}

const roleNavItems: Record<string, NavItem[]> = {
  super_admin: [
    { label: "Dashboard", path: "", icon: LayoutDashboard, group: "Main" },
    { label: "Clients", path: "clients", icon: Briefcase, group: "People" },
    { label: "FSOs", path: "fsos", icon: Truck, group: "People" },
    { label: "Customers", path: "customers", icon: User, group: "People" },
    { label: "Orders", path: "orders", icon: ShoppingCart, group: "Commerce" },
    { label: "Products", path: "products", icon: Package, group: "Commerce" },
    { label: "Sellers", path: "sellers", icon: Store, group: "Commerce" },
    { label: "Returns & Refunds", path: "refunds", icon: RotateCcw, group: "Commerce" },
    { label: "Return Policies", path: "return-policies", icon: ShieldCheck, group: "Commerce" },
    { label: "Commissions", path: "commissions", icon: CreditCard, group: "Finance" },
    { label: "Payments", path: "payments", icon: DollarSign, group: "Finance" },
    { label: "Campaigns", path: "campaigns", icon: Megaphone, group: "Marketing" },
    { label: "Workflows", path: "workflows", icon: ClipboardList, group: "Operations" },
    { label: "Reports", path: "reports", icon: BarChart3, group: "Analytics" },
    { label: "Notifications", path: "notifications", icon: Bell, group: "System" },
    { label: "Settings", path: "settings", icon: Settings, group: "System" },
  ],
  admin: [
    { label: "Overview", path: "", icon: LayoutDashboard, group: "Main" },
    { label: "Users", path: "users", icon: Users, group: "People" },
    { label: "Customers", path: "customers", icon: User, group: "People" },
    { label: "Products", path: "products", icon: Package, group: "Commerce" },
    { label: "Orders", path: "orders", icon: ShoppingCart, group: "Commerce" },
    { label: "Categories", path: "categories", icon: Package, group: "Commerce" },
    { label: "Returns & Refunds", path: "refunds", icon: RotateCcw, group: "Commerce" },
    { label: "Commissions", path: "commissions", icon: CreditCard, group: "Finance" },
    { label: "Payments", path: "payments", icon: DollarSign, group: "Finance" },
    { label: "Campaigns", path: "campaigns", icon: Megaphone, group: "Marketing" },
    { label: "Reports", path: "reports", icon: BarChart3, group: "Analytics" },
    { label: "Notifications", path: "notifications", icon: Bell, group: "System" },
    { label: "Settings", path: "settings", icon: Settings, group: "System" },
  ],
  client: [
    { label: "Dashboard", path: "", icon: LayoutDashboard, group: "Main" },
    { label: "Products", path: "products", icon: Package, group: "Commerce" },
    { label: "Orders", path: "orders", icon: ShoppingCart, group: "Commerce" },
    { label: "Tracking", path: "tracking", icon: Activity, group: "People" },
    { label: "Commissions", path: "commissions", icon: CreditCard, group: "Finance" },
    { label: "Payments", path: "payments", icon: Wallet, group: "Finance" },
    { label: "Sellers", path: "sellers", icon: Briefcase, group: "Commerce" },
    { label: "Returns & Refunds", path: "returns-exchanges-refunds", icon: RotateCcw, group: "Commerce" },
    { label: "Reports", path: "reports", icon: BarChart3, group: "Analytics" },
    { label: "Chat", path: "chat", icon: MessageSquare, group: "Support" },
    { label: "Notifications", path: "messages", icon: Bell, group: "Support" },
    { label: "Settings", path: "settings", icon: Settings, group: "Account" },
  ],
  field_sales_officer: [
    { label: "Dashboard", path: "", icon: LayoutDashboard, group: "Main" },
    { label: "Orders", path: "orders", icon: ShoppingCart, group: "Sales" },
    { label: "Customers", path: "customers", icon: Users, group: "Sales" },
    { label: "Clients / Sellers", path: "sellers", icon: Briefcase, group: "Sales" },
    { label: "Products", path: "products", icon: Package, group: "Catalog" },
    { label: "Commissions", path: "commissions", icon: CreditCard, group: "Finance" },
    { label: "Reports", path: "report", icon: BarChart3, group: "Analytics" },
    { label: "Tracking", path: "tracking", icon: Activity, group: "Operations" },
    { label: "Returns & Refunds", path: "returns-exchanges-refunds", icon: RotateCcw, group: "Operations" },
    { label: "Messages", path: "messages", icon: MessageSquare, group: "Support" },
    { label: "Chat", path: "chat", icon: MessageSquare, group: "Support" },
    { label: "Help Center", path: "help", icon: Headphones, group: "Support" },
    { label: "Settings", path: "settings", icon: Settings, group: "Account" },
  ],
  customer: [
    { label: "Home", path: "/", icon: Home, group: "Main", external: true },
    { label: "Dashboard", path: "", icon: LayoutDashboard, group: "Main" },
    { label: "My Orders", path: "orders", icon: ClipboardList, group: "Orders" },
    { label: "Track Order", path: "tracking", icon: Truck, group: "Orders" },
    { label: "Return Policies", path: "return-policies", icon: RotateCcw, group: "Orders" },
    { label: "Wishlist", path: "wishlist", icon: Heart, group: "Shopping" },
    { label: "Cart", path: "cart", icon: ShoppingCart, group: "Shopping" },
    { label: "Reviews", path: "reviews", icon: Star, group: "Shopping" },
    { label: "Addresses", path: "addresses", icon: MapPin, group: "Account" },
    { label: "My Report", path: "report", icon: BarChart3, group: "Account" },
    { label: "Activity", path: "activity", icon: Activity, group: "Account" },
    { label: "Notifications", path: "messages", icon: Bell, group: "Account" },
    { label: "Settings", path: "settings", icon: Settings, group: "Account" },
    { label: "Chat", path: "chat", icon: MessageSquare, group: "Support" },
    { label: "Help Center", path: "help", icon: Headphones, group: "Support" },
  ],
}

const customerBottomTabs: NavItem[] = [
  { label: "Home", path: "", icon: LayoutDashboard },
  { label: "Orders", path: "orders", icon: ClipboardList },
  { label: "Cart", path: "cart", icon: ShoppingCart },
  { label: "Wishlist", path: "wishlist", icon: Heart },
  { label: "Account", path: "settings", icon: Settings },
]

const roleLabels: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  client: "Client",
  field_sales_officer: "Field Sales Officer",
  customer: "Customer",
}

const roleIcons: Record<string, LucideIcon> = {
  super_admin: Shield,
  admin: Shield,
  client: Briefcase,
  field_sales_officer: Truck,
  customer: User,
}

const roleBgColors: Record<string, string> = {
  super_admin: "bg-violet-600",
  admin: "bg-violet-600",
  client: "bg-blue-600",
  field_sales_officer: "bg-emerald-600",
  customer: "bg-orange-600",
}

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (!user) return null

  const basePath = `/${user.role}/dashboard`
  const isCustomer = user.role === "customer"
  const navItems = roleNavItems[user.role] || roleNavItems.customer
  const RoleIcon = roleIcons[user.role] || User
  const roleBgColor = roleBgColors[user.role] || "bg-gray-600"

  const href = (path: string) => (path ? `${basePath}/${path}` : basePath)

  const handleLogout = async () => {
    await logout()
    navigate("/login")
  }

  const isActive = (path: string) => {
    const fullHref = href(path)
    return path === ""
      ? location.pathname === basePath || (isCustomer && location.pathname === basePath + "/")
      : location.pathname.startsWith(fullHref)
  }

  const isBottomTabActive = (path: string) => {
    if (path === "") return location.pathname === basePath || location.pathname === basePath + "/"
    return location.pathname.startsWith(href(path))
  }

  const groups = [...new Set(navItems.map((item) => item.group || ""))]
  const hasGroupedNav = groups.some((g) => g !== "")

  const currentPageLabel = (() => {
    const basePathSlash = basePath.endsWith("/") ? basePath : `${basePath}/`
    const match = navItems.find((item) => {
      if (item.path === "") return location.pathname === basePath || location.pathname === basePath + "/"
      return location.pathname === basePathSlash + item.path
    })
    return match?.label || "Dashboard"
  })()

  return (
    <div className="flex min-h-screen bg-gray-50/80">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar - desktop always visible, mobile slide-out */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col bg-white transition-transform duration-300 ease-out lg:translate-x-0",
          isCustomer ? "shadow-xl lg:shadow-sm lg:border-r lg:border-gray-100" : "border-r border-gray-200",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Sidebar header */}
        <div className={cn("flex h-16 items-center gap-3 px-5", isCustomer ? "border-b border-gray-100" : "border-b border-gray-100")}>
          <Link to={basePath} className="flex items-center gap-3 flex-1" onClick={() => setSidebarOpen(false)}>
            <div className={cn("flex size-9 items-center justify-center rounded-xl", roleBgColor, "text-white shadow-sm")}>
              <RoleIcon className="size-4.5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold tracking-tight text-gray-900">SalesHub</span>
              <p className="text-[10px] font-medium text-gray-400">{roleLabels[user.role]}</p>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="flex size-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 lg:hidden transition-colors"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Nav items */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {hasGroupedNav ? (
            groups.map((group) => {
              const items = navItems.filter((item) => (item.group || "") === group)
              return (
                <div key={group} className="mb-5">
                  <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-gray-300">{group}</p>
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const Icon = item.icon
                      const active = item.external ? location.pathname === item.path : isActive(item.path)
                      return (
                        <Link
                          key={item.path || "index"}
                          to={item.external ? item.path : href(item.path)}
                          onClick={() => setSidebarOpen(false)}
                          className={cn(
                            "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-150",
                            active
                              ? "bg-primary/10 text-primary shadow-sm"
                              : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                          )}
                        >
                          <Icon className={cn("size-[18px] shrink-0 transition-colors", active ? "text-primary" : "text-gray-400 group-hover:text-gray-600")} />
                          {item.label}
                          {active && <div className="ml-auto size-1.5 rounded-full bg-primary" />}
                        </Link>
                      )
                    })}
                  </div>
                </div>
              )
            })
          ) : (
            <div className="space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon
                const active = item.external ? location.pathname === item.path : isActive(item.path)
                return (
                  <Link
                    key={item.path || "index"}
                    to={item.external ? item.path : href(item.path)}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-150",
                      active
                        ? "bg-primary/10 text-primary shadow-sm"
                        : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                    )}
                  >
                    <Icon className={cn("size-[18px] shrink-0 transition-colors", active ? "text-primary" : "text-gray-400 group-hover:text-gray-600")} />
                    {item.label}
                    {active && <div className="ml-auto size-1.5 rounded-full bg-primary" />}
                  </Link>
                )
              })}
            </div>
          )}
        </nav>

        {/* Sidebar footer - user info + logout */}
        <div className={cn("px-3 pb-3", isCustomer ? "pb-20 lg:pb-3" : "")}>
          <div className="rounded-xl bg-gray-50 p-3">
            <div className="flex items-center gap-2.5">
              <div className={cn("flex size-9 items-center justify-center rounded-full text-xs font-bold text-white shrink-0", roleBgColor)}>
                {user.name?.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
                <p className="text-[11px] text-gray-400 truncate">{user.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex size-8 items-center justify-center rounded-lg text-gray-400 hover:bg-white hover:text-red-500 transition-all"
                title="Logout"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 min-w-0 lg:ml-[272px]">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-gray-200 bg-white/80 px-4 backdrop-blur-md sm:h-16 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="flex size-9 items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 lg:hidden transition-colors"
            >
              <Menu className="size-5" />
            </button>

            {/* Desktop breadcrumb */}
            <div className="hidden sm:flex items-center gap-1.5 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{currentPageLabel}</span>
            </div>

            {/* Mobile - current page title */}
            <div className="flex sm:hidden items-center gap-2.5">
              <span className="text-[15px] font-bold text-gray-900">{currentPageLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              to={`${basePath}/messages`}
              className="relative flex size-9 items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 transition-colors"
            >
              <Bell className="size-[18px]" />
              <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-red-500 ring-2 ring-white" />
            </Link>
            <Link
              to={`${basePath}/settings`}
              className="flex size-9 items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 transition-colors lg:hidden"
            >
              <Settings className="size-[18px]" />
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className={cn("p-3 sm:p-4 md:p-6", isCustomer ? "pb-24 lg:pb-6" : "")}>
          <Outlet />
        </main>
      </div>

      {/* Customer bottom tab bar - mobile only */}
      {isCustomer && (
        <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur-md lg:hidden safe-area-bottom">
          <div className="flex items-center justify-around px-1 py-1">
            {customerBottomTabs.map((tab) => {
              const Icon = tab.icon
              const active = isBottomTabActive(tab.path)
              return (
                <Link
                  key={tab.path}
                  to={href(tab.path)}
                  className={cn(
                    "flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 min-w-[56px] transition-all duration-150",
                    active ? "text-primary" : "text-gray-400"
                  )}
                >
                  <div className={cn(
                    "flex size-8 items-center justify-center rounded-xl transition-all duration-150",
                    active ? "bg-primary/10" : ""
                  )}>
                    <Icon className="size-[18px]" strokeWidth={active ? 2.5 : 1.8} />
                  </div>
                  <span className={cn("text-[10px] font-medium leading-tight", active ? "font-semibold" : "")}>{tab.label}</span>
                </Link>
              )
            })}
          </div>
        </nav>
      )}
    </div>
  )
}

