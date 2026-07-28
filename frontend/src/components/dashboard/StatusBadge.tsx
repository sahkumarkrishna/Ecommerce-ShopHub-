import { cn } from "@/lib/utils"

const statusStyles: Record<string, string> = {
  // Order statuses
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-blue-50 text-blue-700",
  processing: "bg-blue-50 text-blue-700",
  packed: "bg-indigo-50 text-indigo-700",
  shipped: "bg-purple-50 text-purple-700",
  out_for_delivery: "bg-violet-50 text-violet-700",
  delivered: "bg-emerald-50 text-emerald-700",
  completed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-700",
  refunded: "bg-orange-50 text-orange-700",
  returned: "bg-rose-50 text-rose-700",
  draft: "bg-gray-50 text-gray-700",

  // Return statuses
  return_shipped: "bg-purple-50 text-purple-700",
  return_received: "bg-indigo-50 text-indigo-700",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
  processing_refund: "bg-amber-50 text-amber-700",

  // Payment statuses
  paid: "bg-emerald-50 text-emerald-700",
  unpaid: "bg-red-50 text-red-700",
  partially_paid: "bg-amber-50 text-amber-700",
  partially_refunded: "bg-orange-50 text-orange-700",
  fully_refunded: "bg-rose-50 text-rose-700",

  // Commission statuses
  // (uses 'approved', 'rejected', 'paid', 'pending' already defined above)

  // User statuses
  active: "bg-emerald-50 text-emerald-700",
  inactive: "bg-gray-50 text-gray-700",
  blocked: "bg-red-50 text-red-700",

  // Lead statuses
  new: "bg-cyan-50 text-cyan-700",
  assigned: "bg-blue-50 text-blue-700",
  contacted: "bg-indigo-50 text-indigo-700",
  qualified: "bg-violet-50 text-violet-700",
  proposal: "bg-purple-50 text-purple-700",
  negotiation: "bg-amber-50 text-amber-700",
  converted: "bg-emerald-50 text-emerald-700",
  lost: "bg-red-50 text-red-700",
  dormant: "bg-gray-50 text-gray-700",

  // Product statuses
  archived: "bg-gray-50 text-gray-600",
  lead: "bg-cyan-50 text-cyan-700",
  platinum: "bg-violet-50 text-violet-700",
  gold: "bg-amber-50 text-amber-700",
  silver: "bg-gray-100 text-gray-700",
  bronze: "bg-orange-50 text-orange-700",
}

interface StatusBadgeProps {
  status: string
  className?: string
}

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const style = statusStyles[status] || "bg-gray-50 text-gray-700"
  return (
    <span className={cn("inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize", style, className)}>
      {status?.replace(/_/g, " ")}
    </span>
  )
}

export function formatCurrency(amount: number | string | null | undefined): string {
  if (amount == null) return "₹0"
  const num = typeof amount === 'string' ? parseFloat(amount) || 0 : amount
  if (isNaN(num)) return "₹0"
  return `₹${num.toLocaleString("en-IN")}`
}

export function formatDate(date: string): string {
  if (!date) return "-"
  return new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
}

export function formatDateTime(date: string): string {
  if (!date) return "-"
  return new Date(date).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
}
