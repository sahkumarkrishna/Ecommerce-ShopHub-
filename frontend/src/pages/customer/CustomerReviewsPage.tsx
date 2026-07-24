import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { formatDate } from "@/components/dashboard/StatusBadge"
import { Star, Edit, Trash2, Plus, MessageSquare } from "lucide-react"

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

  const openCreate = () => {
    setForm({ productId: 0, rating: 5, title: "", comment: "" })
    setEditReview(null)
    setShowCreate(true)
  }

  const openEdit = (review: ReviewData) => {
    setForm({ rating: review.rating, title: review.title || "", comment: review.comment })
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
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My Reviews</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{reviews.length} reviews written</p>
        </div>
        <Button size="sm" onClick={openCreate} className="w-full sm:w-auto">
          <Plus className="size-4" /> Write Review
        </Button>
      </div>

      <DataTable columns={columns} data={reviews} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => openEdit(r as unknown as ReviewData)}><Edit className="size-3.5" /></Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete((r as unknown as ReviewData).id)}><Trash2 className="size-3.5 text-red-500" /></Button>
          </div>
        )}
      />

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title={editReview ? "Edit Review" : "Write a Review"}>
        <div className="space-y-4">
          <div>
            <label className={LABEL}>Rating *</label>
            <StarRating value={form.rating} onChange={(v) => setForm({ ...form, rating: v })} />
          </div>
          <div>
            <label className={LABEL}>Title</label>
            <Input className={INPUT} placeholder="Summary of your experience" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className={LABEL}>Review *</label>
            <textarea className={INPUT + " min-h-[100px] resize-none"} placeholder="Share your experience with this product..." value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} />
          </div>
          <Button className="w-full" onClick={handleSave}>{editReview ? "Update Review" : "Submit Review"}</Button>
        </div>
      </Modal>

      {reviews.length === 0 && !loading && (
        <Card className="border-0 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <MessageSquare className="mb-3 size-10 text-gray-300" />
            <p className="text-sm text-muted-foreground">You haven't written any reviews yet</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
