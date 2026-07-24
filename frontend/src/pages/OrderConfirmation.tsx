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

  const estimatedDays = 2
  const deliveryDate = new Date()
  deliveryDate.setDate(deliveryDate.getDate() + estimatedDays)
  const formattedDate = deliveryDate.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  })

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white border-b border-gray-200">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
          <Link to="/" className="hover:text-[#2874F0]">Home</Link>
          <span>/</span>
          <span className="font-medium text-gray-800">Order Confirmation</span>
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 py-8">
        {/* Success Header */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-green-50">
            <FiCheckCircle className="size-12 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Order Placed Successfully!</h1>
          <p className="mt-2 text-sm text-gray-500">
            Thank you for shopping with ShopHub
          </p>
        </div>

        {/* Order Details Card */}
        <Card className="border-gray-200">
          <CardContent className="p-5">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Order ID</p>
                <p className="mt-0.5 text-sm font-bold text-gray-900">{orderId}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Order Total</p>
                <p className="mt-0.5 text-lg font-bold text-gray-900">₹{total.toLocaleString()}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 py-4">
              <div className="text-center">
                <div className="mx-auto mb-1.5 flex size-10 items-center justify-center rounded-full bg-green-50">
                  <FiCheckCircle className="size-5 text-green-500" />
                </div>
                <p className="text-[11px] font-semibold text-gray-800">Confirmed</p>
                <p className="text-[10px] text-gray-400">Just now</p>
              </div>
              <div className="text-center">
                <div className="mx-auto mb-1.5 flex size-10 items-center justify-center rounded-full bg-gray-100">
                  <FiPackage className="size-5 text-gray-400" />
                </div>
                <p className="text-[11px] font-semibold text-gray-400">Packed</p>
                <p className="text-[10px] text-gray-400">Tomorrow</p>
              </div>
              <div className="text-center">
                <div className="mx-auto mb-1.5 flex size-10 items-center justify-center rounded-full bg-gray-100">
                  <FiTruck className="size-5 text-gray-400" />
                </div>
                <p className="text-[11px] font-semibold text-gray-400">Delivered</p>
                <p className="text-[10px] text-gray-400">{formattedDate}</p>
              </div>
            </div>

            <Separator />

            <div className="space-y-3 py-4 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Items</span>
                <span className="font-medium">{itemCount} item{itemCount !== 1 ? "s" : ""}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Payment</span>
                <span className="font-medium">{paymentLabels[payment] || "UPI"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Delivery</span>
                <span className="font-medium">By {formattedDate}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Email Confirmation */}
        <div className="mt-4 flex items-center gap-3 rounded-sm bg-blue-50 p-3 text-xs text-blue-700">
          <FiMail className="size-4 shrink-0" />
          <p>A confirmation email has been sent to your registered email address.</p>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link to="/" className="flex-1">
            <Button variant="outline" className="w-full rounded-sm border-gray-300 text-sm font-semibold">
              <FiHome className="mr-2 size-4" />
              Back to Home
            </Button>
          </Link>
          <Link to="/shop" className="flex-1">
            <Button className="w-full rounded-sm bg-[#2874F0] text-white hover:bg-[#1a5dc8] text-sm font-semibold">
              Continue Shopping
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}

function Separator({ className }: { className?: string }) {
  return <div className={`h-px bg-gray-100 ${className || ""}`} />
}
