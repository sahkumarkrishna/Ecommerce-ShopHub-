import { useState } from "react"
import { cn } from "@/lib/utils"
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Column<T = any> {
  key: string
  label: string
  render?: (item: T) => React.ReactNode
  className?: string
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface DataTableProps<T = any> {
  columns: Column<T>[]
  data: T[]
  total?: number
  totalPages?: number
  currentPage?: number
  onPageChange?: (page: number) => void
  searchPlaceholder?: string
  onSearch?: (query: string) => void
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  actions?: (item: T) => React.ReactNode
  emptyMessage?: string
  loading?: boolean
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function DataTable<T extends Record<string, any> = Record<string, any>>({
  columns,
  data,
  total = 0,
  totalPages = 1,
  currentPage = 1,
  onPageChange,
  searchPlaceholder,
  onSearch,
  actions,
  emptyMessage = "No data found",
  loading = false,
}: DataTableProps<T>) {
  const [search, setSearch] = useState("")

  const handleSearch = () => {
    onSearch?.(search)
  }

  return (
    <div className="space-y-3">
      {searchPlaceholder && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder={searchPlaceholder}
              className="pl-9 h-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            />
          </div>
          <Button size="sm" variant="outline" onClick={handleSearch} className="w-full sm:w-auto">Search</Button>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full text-sm" style={{ minWidth: "600px" }}>
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/50">
              {columns.map((col) => (
                <th key={col.key} className={cn("px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider", col.className)}>
                  {col.label}
                </th>
              ))}
              {actions && <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={columns.length + (actions ? 1 : 0)} className="px-4 py-12 text-center text-muted-foreground">
                  <div className="flex items-center justify-center gap-2">
                    <div className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    Loading...
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (actions ? 1 : 0)} className="px-4 py-12 text-center text-muted-foreground">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((item, i) => (
                <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                  {columns.map((col) => (
                    <td key={col.key} className={cn("px-4 py-3", col.className)}>
                      {col.render ? col.render(item) : String(item[col.key] ?? "")}
                    </td>
                  ))}
                  {actions && (
                    <td className="px-4 py-3 text-right">
                      {actions(item)}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && onPageChange && (
        <div className="flex flex-col gap-2 items-center justify-between sm:flex-row">
          <p className="text-xs text-muted-foreground">
            Showing {((currentPage - 1) * (data.length || 20)) + 1} to {Math.min(currentPage * (data.length || 20), total)} of {total}
          </p>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="size-8 p-0" onClick={() => onPageChange(1)} disabled={currentPage <= 1}>
              <ChevronsLeft className="size-4" />
            </Button>
            <Button variant="outline" size="sm" className="size-8 p-0" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage <= 1}>
              <ChevronLeft className="size-4" />
            </Button>
            <span className="px-2 text-sm font-medium sm:px-3">{currentPage} / {totalPages}</span>
            <Button variant="outline" size="sm" className="size-8 p-0" onClick={() => onPageChange(currentPage + 1)} disabled={currentPage >= totalPages}>
              <ChevronRight className="size-4" />
            </Button>
            <Button variant="outline" size="sm" className="size-8 p-0" onClick={() => onPageChange(totalPages)} disabled={currentPage >= totalPages}>
              <ChevronsRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
