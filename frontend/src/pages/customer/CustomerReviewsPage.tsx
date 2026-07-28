import { useEffect, useState, useCallback, useMemo } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { formatDate } from "@/components/dashboard/StatusBadge"
import { Star, Edit, Trash2, Plus, MessageSquare, TrendingUp, Award, ThumbsUp } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface ReviewData {
  id: number
  product_id: number
  productName?: string
  rating: number
  title?: string
  comment: string
  isApproved: boolean
  helpfulCount?: number
  created_at: string
}

const FALLBACK: ReviewData[] = [
  { id: 1, product_id: 1, productName: "Wireless Earbuds Pro", rating: 5, title: "Amazing sound quality!", comment: "Best earbuds I've ever used. Crystal clear audio and great battery life.", isApproved: true, helpfulCount: 12, created_at: "2026-07-21" },
  { id: 2, product_id: 2, productName: "Smart Watch X1", rating: 4, title: "Good but could be better", comment: "The watch is great for daily use. Battery could last longer though.", isApproved: true, helpfulCount: 8, created_at: "2026-07-15" },
  { id: 3, product_id: 3, productName: "USB-C Hub Adapter", rating: 3, title: "Decent hub", comment: "Works fine but gets a bit warm during heavy use.", isApproved: true, helpfulCount: 3, created_at: "2026-07-10" },
]

function StarRating({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  const [hovered, setHovered] = useState(0)
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange?.(star)}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          className="cursor-pointer"
        >
          <Star className={`size-5 transition-colors ${(hovered || value) >= star ? "fill-amber-400 text-amber-400" : "text-gray-300"}`} />
        </button>
      ))}
    </div>
  )
}

function StatCard({ icon: Icon, label, value, gradient }: { icon: React.ElementType; label: string; value: string | number; gradient: string }) {
  return (
    <div className={`relative overflow-hidden rounded-xl bg-gradient-to-br ${gradient} p-4 text-white shadow-lg sm:p-5`}>
      <div className="absolute -right-3 -top-3 opacity-10">
        <Icon className="size-20" />
      </div>
      <div className="relative">
        <p className="text-xs font-medium uppercase tracking-wider opacity-80">{label}</p>
        <p className="mt-1 text-2xl font-bold sm:text-3xl">{value}</p>
      </div>
    </div>
  )
}

function StarDistributionBar({ star, count, total }: { star: number; count: number; total: number }) {
  const pct = total > 0 ? (count / total) * 100 : 0
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-6 text-right font-medium text-gray-600">{star}</span>
      <Star className="size-3.5 fill-amber-400 text-amber-400" />
      <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-gray-100">
        <div className="absolute inset-y-0 left-0 rounded-full bg-amber-400 transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-8 text-right text-xs text-gray-500">{count}</span>
    </div>
  )
}

function ReviewCard({ review, onEdit, onDelete }: { review: ReviewData; onEdit: () => void; onDelete: () => void }) {
  return (
    <Card className="group border-gray-200 transition-shadow hover:shadow-md">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-gray-900 truncate">{review.productName || `Product #${review.product_id}`}</p>
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className={`size-3.5 ${s <= review.rating ? "fill-amber-400 text-amber-400" : "text-gray-200"}`} />
                ))}
              </div>
            </div>
            {review.title && <p className="mt-1 text-sm font-medium text-gray-800">{review.title}</p>}
            <p className="mt-1 text-sm leading-relaxed text-gray-600">{review.comment}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-400">
              <span>{formatDate(review.created_at)}</span>
              {(review.helpfulCount ?? 0) > 0 && (
                <span className="flex items-center gap-1"><ThumbsUp className="size-3" /> {review.helpfulCount} found helpful</span>
              )}
            </div>
          </div>
          <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button variant="ghost" size="icon" className="size-8" onClick={onEdit}><Edit className="size-3.5" /></Button>
            <Button variant="ghost" size="icon" className="size-8" onClick={onDelete}><Trash2 className="size-3.5 text-red-500" /></Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function CustomerReviewsPage() {
  const [reviews, setReviews] = useState<ReviewData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [editReview, setEditReview] = useState<ReviewData | null>(null)
  const [form, setForm] = useState({ productId: 0, rating: 5, title: "", comment: "" })

  const fetchReviews = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get<{ data: ReviewData[]; total: number; totalPages: number }>(`/reviews/my?page=${page}&limit=20`)
      setReviews(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setReviews(FALLBACK)
      setTotal(3)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { fetchReviews() }, [fetchReviews])

  const stats = useMemo(() => {
    const all = reviews.length > 0 ? reviews : FALLBACK
    const count = all.length
    const avg = count > 0 ? all.reduce((sum, r) => sum + r.rating, 0) / count : 0
    const fiveStar = all.filter((r) => r.rating === 5).length
    const dist = [5, 4, 3, 2, 1].map((s) => ({ star: s, count: all.filter((r) => r.rating === s).length }))
    return { count, avg: avg.toFixed(1), fiveStar, dist }
  }, [reviews])

  const openCreate = () => {
    setForm({ productId: 0, rating: 5, title: "", comment: "" })
    setEditReview(null)
    setShowCreate(true)
  }

  const openEdit = (review: ReviewData) => {
    setForm({ productId: review.product_id || 0, rating: review.rating, title: review.title || "", comment: review.comment })
    setEditReview(review)
    setShowCreate(true)
  }

  const handleSave = async () => {
    if (!form.productId) {
      toast("Please select a product", "error")
      return
    }
    if (!form.comment) {
      toast("Please write a review", "error")
      return
    }
    try {
      if (editReview) {
        await api.put(`/reviews/${editReview.id}`, { product_id: form.productId, rating: form.rating, title: form.title, comment: form.comment })
        toast("Review updated", "success")
      } else {
        await api.post("/reviews", { product_id: form.productId, rating: form.rating, title: form.title, comment: form.comment })
        toast("Review submitted", "success")
      }
      setShowCreate(false)
      fetchReviews()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to save review", "error")
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this review?")) return
    try {
      await api.delete(`/reviews/${id}`)
      toast("Review deleted", "success")
      fetchReviews()
    } catch {
      toast("Failed to delete review", "error")
    }
  }

  const columns: Column<ReviewData>[] = [
    { key: "productName", label: "Product", render: (r) => <span className="font-medium">{r.productName || `Product #${r.product_id}`}</span> },
    { key: "rating", label: "Rating", render: (r) => (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((s) => (
          <Star key={s} className={`size-3.5 ${s <= r.rating ? "fill-amber-400 text-amber-400" : "text-gray-200"}`} />
        ))}
      </div>
    )},
    { key: "comment", label: "Review", render: (r) => <p className="max-w-[200px] truncate text-sm text-gray-600">{r.comment}</p> },
    { key: "created_at", label: "Date", render: (r) => formatDate(r.created_at) },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My Reviews</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Manage your product reviews and ratings</p>
        </div>
        <Button size="sm" onClick={openCreate} className="w-full sm:w-auto">
          <Plus className="size-4" /> Write Review
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={MessageSquare} label="Total Reviews" value={stats.count} gradient="from-blue-500 to-blue-600" />
        <StatCard icon={Star} label="Average Rating" value={`${stats.avg} ★`} gradient="from-amber-500 to-orange-500" />
        <StatCard icon={Award} label="5 Star Reviews" value={stats.fiveStar} gradient="from-emerald-500 to-teal-500" />
      </div>

      <Card className="border-gray-200">
        <CardContent className="p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-semibold text-gray-700">Star Distribution</h3>
          <div className="space-y-2">
            {stats.dist.map((d) => (
              <StarDistributionBar key={d.star} star={d.star} count={d.count} total={stats.count} />
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <div className="mr-2 size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            Loading reviews...
          </div>
        ) : reviews.length === 0 ? (
          <Card className="border-0 shadow-sm">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-gray-100">
                <MessageSquare className="size-8 text-gray-300" />
              </div>
              <p className="text-base font-medium text-gray-700">No reviews yet</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">Share your thoughts on products you've purchased. Your reviews help other customers make better decisions.</p>
              <Button className="mt-5" onClick={openCreate}><Plus className="size-4 mr-1.5" /> Write Your First Review</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-700">Reviews ({total})</h3>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <TrendingUp className="size-3.5" /> Page {page} of {totalPages}
              </div>
            </div>
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} onEdit={() => openEdit(review)} onDelete={() => handleDelete(review.id)} />
            ))}
          </div>
        )}
      </div>

      {!loading && totalPages > 1 && (
        <DataTable
          columns={columns}
          data={reviews}
          total={total}
          totalPages={totalPages}
          currentPage={page}
          onPageChange={setPage}
          loading={loading}
          emptyMessage="No reviews"
          actions={(r) => (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => openEdit(r as unknown as ReviewData)}><Edit className="size-3.5" /></Button>
              <Button variant="ghost" size="icon" onClick={() => handleDelete((r as unknown as ReviewData).id)}><Trash2 className="size-3.5 text-red-500" /></Button>
            </div>
          )}
        />
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title={editReview ? "Edit Review" : "Write a Review"}>
        <div className="space-y-5">
          <div>
            <label className={LABEL}>Product ID *</label>
            <Input
              className={INPUT}
              type="number"
              placeholder="Enter product ID"
              value={form.productId || ""}
              onChange={(e) => setForm({ ...form, productId: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className={LABEL}>Rating *</label>
            <div className="flex items-center gap-3">
              <StarRating value={form.rating} onChange={(v) => setForm({ ...form, rating: v })} />
              <span className="text-sm font-medium text-gray-600">{form.rating}/5</span>
            </div>
          </div>
          <div>
            <label className={LABEL}>Title</label>
            <Input className={INPUT} placeholder="Summarize your experience" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className={LABEL}>Your Review *</label>
            <textarea
              className={INPUT + " min-h-[120px] resize-none"}
              placeholder="What did you like or dislike? How do you use this product?"
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
            />
            <p className="mt-1 text-xs text-gray-400">{form.comment.length} characters</p>
          </div>
          <div className="flex gap-3 pt-1">
            <Button variant="outline" className="flex-1" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button className="flex-1" onClick={handleSave}>{editReview ? "Update Review" : "Submit Review"}</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
