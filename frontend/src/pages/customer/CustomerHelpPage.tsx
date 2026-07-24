import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Link } from "react-router-dom"
import {
  Headphones,
  MessageSquare,
  Phone,
  Mail,
  FileText,
  ChevronRight,
  ShoppingCart,
  Package,
  RotateCcw,
  CreditCard,
  Truck,
} from "lucide-react"

const faqItems = [
  { q: "How do I track my order?", a: "Go to Orders > click any order > View tracking details with real-time updates.", icon: Truck, link: "/customer/dashboard/orders" },
  { q: "How do I return a product?", a: "Go to Returns > Request Return. Select the delivered order, pick items, and submit.", icon: RotateCcw, link: "/customer/dashboard/returns" },
  { q: "How do I contact support?", a: "Go to Chat & Support to start a live chat with our support team.", icon: MessageSquare, link: "/customer/dashboard/chat" },
  { q: "How do I update my address?", a: "Go to Settings > Addresses tab to manage your shipping and billing addresses.", icon: Package, link: "/customer/dashboard/addresses" },
  { q: "How do I write a review?", a: "Go to Reviews > Write Review. Select a product, rate it, and share your experience.", icon: FileText, link: "/customer/dashboard/reviews" },
]

const quickLinks = [
  { label: "My Orders", icon: ShoppingCart, href: "/customer/dashboard/orders", color: "bg-blue-100 text-blue-600" },
  { label: "Track Order", icon: Truck, href: "/customer/dashboard/tracking", color: "bg-emerald-100 text-emerald-600" },
  { label: "Returns", icon: RotateCcw, href: "/customer/dashboard/returns", color: "bg-amber-100 text-amber-600" },
  { label: "Wishlist", icon: Package, href: "/customer/dashboard/wishlist", color: "bg-pink-100 text-pink-600" },
  { label: "Settings", icon: CreditCard, href: "/customer/dashboard/settings", color: "bg-gray-100 text-gray-600" },
]

export default function CustomerHelpPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Help Center</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Find answers and get support</p>
      </div>

      {/* Hero card */}
      <Card className="border-0 bg-gradient-to-br from-primary to-primary/80 text-white shadow-lg">
        <CardContent className="p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-white/20">
              <Headphones className="size-6" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold">Need Help?</h2>
              <p className="mt-1 text-sm text-white/80">Our support team is here for you 24/7. Start a chat or reach out through any channel.</p>
              <Link to="/customer/dashboard/chat">
                <Button className="mt-3 rounded-xl bg-white text-primary hover:bg-white/90" size="sm">
                  <MessageSquare className="size-4" /> Start Chat
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick links */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-semibold text-gray-900">Quick Links</h3>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {quickLinks.map((link) => {
              const Icon = link.icon
              return (
                <Link key={link.label} to={link.href} className="flex flex-col items-center gap-2 rounded-xl p-3 transition-colors hover:bg-gray-50">
                  <div className={`flex size-10 items-center justify-center rounded-xl ${link.color}`}>
                    <Icon className="size-5" />
                  </div>
                  <span className="text-[11px] font-medium text-gray-600 text-center">{link.label}</span>
                </Link>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* FAQs */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-semibold text-gray-900">Frequently Asked Questions</h3>
          <div className="space-y-2">
            {faqItems.map((faq, i) => {
              const Icon = faq.icon
              return (
                <Link
                  key={i}
                  to={faq.link}
                  className="flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-gray-50 group"
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500 group-hover:bg-primary/10 group-hover:text-primary">
                    <Icon className="size-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{faq.q}</p>
                    <p className="mt-0.5 text-xs text-gray-400 line-clamp-2">{faq.a}</p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-gray-300 mt-1 group-hover:text-primary" />
                </Link>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Contact info */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-semibold text-gray-900">Contact Us</h3>
          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-green-100 text-green-600"><Phone className="size-4" /></div>
              <div>
                <p className="text-sm font-medium text-gray-900">Phone</p>
                <p className="text-xs text-gray-400">+91 1800-123-4567 (Toll Free)</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-blue-100 text-blue-600"><Mail className="size-4" /></div>
              <div>
                <p className="text-sm font-medium text-gray-900">Email</p>
                <p className="text-xs text-gray-400">support@saleshub.com</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
