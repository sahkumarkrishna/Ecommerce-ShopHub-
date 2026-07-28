import { Link, useLocation } from "react-router-dom"
import { FiCheckCircle, FiPackage, FiTruck, FiMail, FiHome } from "react-icons/fi"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export default function OrderConfirmation() {
  const location = useLocation()
  const state = location.state as {
    orderId?: string
    total?: number
    items?: number
    payment?: string
    address?: { name?: string; city?: string; state?: string }
  } | null

  const orderId = state?.orderId || `ORD${Date.now().toString().slice(-8)}`
  const total = state?.total || 0
  const itemCount = state?.items || 0
  const payment = state?.payment || "upi"

  const paymentLabels: Record<string, string> = {
    upi: "UPI Payment",
    card: "Credit/Debit Card",
    cod: "Cash on Delivery",
    netbanking: "Net Banking",
  }

  const orderDate = new Date()
  const formattedOrderDate = orderDate.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  })

  const estimatedDays = 3
  const deliveryDate = new Date()
  deliveryDate.setDate(deliveryDate.getDate() + estimatedDays)
  const formattedDeliveryDate = deliveryDate.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  })

  const packedDate = new Date()
  packedDate.setDate(packedDate.getDate() + 1)
  const formattedPackedDate = packedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  })

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
      <div className="border-b border-gray-100 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-400">
          <Link to="/" className="hover:text-[#2874F0] transition-colors">Home</Link>
          <span>/</span>
          <span className="font-semibold text-gray-800">Order Confirmation</span>
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 py-8">
        {/* Success Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-green-50 to-emerald-50 shadow-lg shadow-green-500/10">
            <FiCheckCircle className="size-12 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Order Placed Successfully!</h1>
          <p className="mt-2 text-sm text-gray-500">Thank you for shopping with ShopHub</p>
        </div>

        {/* Order Details Card */}
        <Card className="border border-gray-100 shadow-md overflow-hidden">
          <CardContent className="p-0">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#2874F0] to-blue-600 px-6 py-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-blue-100">Order ID</p>
                  <p className="mt-0.5 text-lg font-bold">{orderId}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-blue-100">Order Total</p>
                  <p className="mt-0.5 text-2xl font-extrabold">₹{total.toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-5">
              {/* Date Info */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Order Date</p>
                  <p className="mt-1 text-xs font-bold text-gray-900">{formattedOrderDate}</p>
                </div>
                <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Expected Delivery</p>
                  <p className="mt-1 text-xs font-bold text-[#2874F0]">{formattedDeliveryDate}</p>
                </div>
              </div>

              {/* Steps */}
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center">
                  <div className="mx-auto mb-2 flex size-11 items-center justify-center rounded-xl bg-green-50 border border-green-100">
                    <FiCheckCircle className="size-5 text-green-500" />
                  </div>
                  <p className="text-[11px] font-bold text-gray-800">Confirmed</p>
                  <p className="text-[10px] text-gray-400">Just now</p>
                </div>
                <div className="text-center">
                  <div className="mx-auto mb-2 flex size-11 items-center justify-center rounded-xl bg-gray-50 border border-gray-100">
                    <FiPackage className="size-5 text-gray-400" />
                  </div>
                  <p className="text-[11px] font-semibold text-gray-400">Packed</p>
                  <p className="text-[10px] text-gray-400">{formattedPackedDate}</p>
                </div>
                <div className="text-center">
                  <div className="mx-auto mb-2 flex size-11 items-center justify-center rounded-xl bg-gray-50 border border-gray-100">
                    <FiTruck className="size-5 text-gray-400" />
                  </div>
                  <p className="text-[11px] font-semibold text-gray-400">Delivered</p>
                  <p className="text-[10px] text-gray-400">{formattedDeliveryDate}</p>
                </div>
              </div>

              <div className="h-px bg-gray-100" />

              {/* Details */}
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400 text-xs">Items</span>
                  <span className="font-semibold text-xs">{itemCount} item{itemCount !== 1 ? "s" : ""}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 text-xs">Payment</span>
                  <span className="font-semibold text-xs">{paymentLabels[payment] || "UPI"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 text-xs">Delivery By</span>
                  <span className="font-semibold text-xs">{formattedDeliveryDate}</span>
                </div>
                {state?.address && (
                  <div className="flex justify-between">
                    <span className="text-gray-400 text-xs">Ship To</span>
                    <span className="font-semibold text-xs text-right">{state.address.name}{state.address.city ? `, ${state.address.city}` : ""}{state.address.state ? `, ${state.address.state}` : ""}</span>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Email Confirmation */}
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3 text-xs text-blue-600">
          <FiMail className="size-4 shrink-0" />
          <p>A confirmation email has been sent to your registered email address.</p>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link to="/customer/dashboard/tracking" className="flex-1">
            <Button variant="outline" className="w-full rounded-xl border-[#2874F0] text-[#2874F0] text-sm font-semibold hover:bg-[#2874F0]/5">
              <FiTruck className="mr-2 size-4" />
              Track Order
            </Button>
          </Link>
          <Link to="/" className="flex-1">
            <Button className="w-full rounded-xl bg-[#2874F0] text-white hover:bg-[#1a5dc8] text-sm font-semibold shadow-lg shadow-blue-500/20">
              <FiHome className="mr-2 size-4" />
              Continue Shopping
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
