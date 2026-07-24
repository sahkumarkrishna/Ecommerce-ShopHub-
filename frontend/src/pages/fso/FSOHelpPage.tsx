import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Link } from "react-router-dom"
import {
  Headphones,
  MessageSquare,
  Phone,
  Mail,
  ChevronRight,
  ShoppingCart,
  Users,
  MapPin,
  Target,
  CreditCard,
  Package,
} from "lucide-react"

const faqItems = [
  { q: "How do I create an order for a customer?", a: "Go to Orders > Create Order. Select the customer, add products, and confirm.", icon: ShoppingCart, link: "/field_sales_officer/dashboard/orders" },
  { q: "How do I log a customer visit?", a: "Go to Visits > Log Visit. Select the customer, enter visit details and notes.", icon: MapPin, link: "/field_sales_officer/dashboard/visits" },
  { q: "How do I add a new lead?", a: "Go to Leads > Add Lead. Fill in the contact info and assign a status.", icon: Target, link: "/field_sales_officer/dashboard/leads" },
  { q: "How do I check my commissions?", a: "Go to Commissions to view your commission dashboard and history.", icon: CreditCard, link: "/field_sales_officer/dashboard/commissions" },
  { q: "How do I contact support?", a: "Go to Messages to start a live chat with our support team.", icon: MessageSquare, link: "/field_sales_officer/dashboard/messages" },
]

const quickLinks = [
  { label: "Orders", icon: ShoppingCart, href: "/field_sales_officer/dashboard/orders", color: "bg-blue-100 text-blue-600" },
  { label: "Customers", icon: Users, href: "/field_sales_officer/dashboard/customers", color: "bg-emerald-100 text-emerald-600" },
  { label: "Visits", icon: MapPin, href: "/field_sales_officer/dashboard/visits", color: "bg-amber-100 text-amber-600" },
  { label: "Leads", icon: Target, href: "/field_sales_officer/dashboard/leads", color: "bg-purple-100 text-purple-600" },
  { label: "Products", icon: Package, href: "/field_sales_officer/dashboard/products", color: "bg-pink-100 text-pink-600" },
]

export default function FSOHelpPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Help Center</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Resources and support for field sales officers</p>
      </div>

      <Card className="border-0 bg-gradient-to-br from-emerald-600 to-emerald-700 text-white shadow-lg">
        <CardContent className="p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-white/20">
              <Headphones className="size-6" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold">Need Help?</h2>
              <p className="mt-1 text-sm text-white/80">Reach out to the admin team or start a support chat for any questions.</p>
              <Link to="/field_sales_officer/dashboard/messages">
                <Button className="mt-3 rounded-xl bg-white text-emerald-600 hover:bg-white/90" size="sm">
                  <MessageSquare className="size-4" /> Start Chat
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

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
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500 group-hover:bg-emerald-100 group-hover:text-emerald-600">
                    <Icon className="size-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{faq.q}</p>
                    <p className="mt-0.5 text-xs text-gray-400 line-clamp-2">{faq.a}</p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-gray-300 mt-1 group-hover:text-emerald-600" />
                </Link>
              )
            })}
          </div>
        </CardContent>
      </Card>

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
                <p className="text-xs text-gray-400">fso-support@saleshub.com</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
