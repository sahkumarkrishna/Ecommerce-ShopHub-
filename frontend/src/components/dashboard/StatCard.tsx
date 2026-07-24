import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

interface StatCardProps {
  title: string
  value: string | number
  change?: string
  changeType?: "positive" | "negative" | "neutral"
  icon: LucideIcon
  iconBg?: string
}

export default function StatCard({
  title,
  value,
  change,
  changeType = "neutral",
  icon: Icon,
  iconBg = "bg-primary/10",
}: StatCardProps) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-3.5 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5 sm:space-y-1 min-w-0">
            <p className="text-xs sm:text-sm text-muted-foreground truncate">{title}</p>
            <p className="text-lg sm:text-2xl font-bold tracking-tight truncate">{value}</p>
            {change && (
              <p
                className={cn(
                  "text-[10px] sm:text-xs font-medium truncate",
                  changeType === "positive" && "text-emerald-600",
                  changeType === "negative" && "text-red-500",
                  changeType === "neutral" && "text-muted-foreground"
                )}
              >
                {change}
              </p>
            )}
          </div>
          <div className={cn("flex shrink-0 size-9 items-center justify-center rounded-lg sm:size-12 sm:rounded-xl", iconBg)}>
            <Icon className="size-4 sm:size-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
