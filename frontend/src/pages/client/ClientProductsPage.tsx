import { useEffect, useState, useCallback, useRef } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import { formatCurrency } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Plus, Eye, Trash2, Pencil, X, ChevronDown, ChevronUp, GripVertical, Upload, ImageIcon, Star } from "lucide-react"
import { z } from "zod"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
const INPUT_ERR = "w-full rounded-lg border border-red-300 bg-white px-3 py-2 text-sm outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"

const productSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  brand: z.string().min(1, "Brand is required"),
  category: z.string().min(1, "Category is required"),
  price: z.coerce.number().min(0.01, "Price must be greater than 0"),
})

interface ProductImage {
  url: string
  alt: string
  isPrimary: boolean
}

interface ColorVariantImage {
  url: string
  alt: string
  isPrimary: boolean
}

interface ColorVariantSize {
  name: string
  sku: string
  price: string
  compareAtPrice: string
  stock: string
}

interface ColorVariant {
  name: string
  hexCode: string
  images: ColorVariantImage[]
  sizes: ColorVariantSize[]
}

interface ProductOption {
  label: string
  values: string[]
}

interface Product {
  id: string
  name: string
  brand: string
  category: string
  price: number
  originalPrice: number
  discount: number
  rating: number
  reviews: number
  image: string
  images: string[]
  inStock: boolean
  description: string
  features: string[]
  colors: string[]
  options?: Array<{ label: string; values: string[] }>
  approval_status?: string
  approval_note?: string
}

interface ProductRaw {
  id: number
  name: string
  sku: string
  price: number
  compareAtPrice?: number
  costPrice?: number
  stock: number
  status: string
  approval_status?: string
  approval_note?: string
  category: string
  subCategory?: string
  brand?: string
  description?: string
  images?: ProductImage[] | string
  availableSizes?: string[] | string
  availableColors?: Array<{ name: string; hexCode?: string }> | string
  options?: ProductOption[] | string
  tags?: string[] | string
  features?: string[] | string
  taxRate?: number
  taxInclusive?: boolean
  weight?: number
  dimensions_length?: number
  dimensions_width?: number
  dimensions_height?: number
  lowStockThreshold?: number
  trackInventory?: boolean
  seoTitle?: string
  seoDescription?: string
  seoKeywords?: string[] | string
  isFeatured?: boolean
  colorVariants?: ColorVariant[]
  totalSold?: number
  totalSales?: number
  created_at: string
}

const placeholderImg = "https://placehold.co/400x400/f5f5f5/999999?text=Product"

function parseJsonField<T>(val: unknown, fallback: T): T {
  if (!val) return fallback
  if (Array.isArray(val)) return val as T
  if (typeof val === "string") { try { return JSON.parse(val) as T } catch { return fallback } }
  return fallback
}

function normalizeProduct(raw: ProductRaw): Product {
  const parsedImages = parseJsonField<ProductImage[]>(raw.images, [])
  const imageUrls = parsedImages.map((img) => img.url).filter(Boolean)
  const primaryImage = parsedImages.find((img) => img.isPrimary)?.url || imageUrls[0] || placeholderImg

  const parsedColors = parseJsonField<Array<{ name: string; hexCode?: string }>>(raw.availableColors, [])
  const colorStrings = parsedColors.map((c) => c.hexCode || c.name).filter(Boolean)

  const parsedFeatures = parseJsonField<string[]>(raw.features, [])
  const parsedOptions = parseJsonField<ProductOption[]>(raw.options, [])

  const originalPrice = raw.compareAtPrice || raw.price
  const discount = originalPrice > 0 && originalPrice > raw.price
    ? Math.round(((originalPrice - raw.price) / originalPrice) * 100)
    : 0

  return {
    id: String(raw.id),
    name: raw.name,
    brand: raw.brand || "",
    category: raw.category,
    price: raw.price,
    originalPrice,
    discount,
    rating: 0,
    reviews: 0,
    image: primaryImage,
    images: imageUrls.length > 0 ? imageUrls : [placeholderImg],
    inStock: raw.stock > 0,
    description: raw.description || "",
    features: parsedFeatures,
    colors: colorStrings,
    options: parsedOptions.length > 0 ? parsedOptions : undefined,
    approval_status: raw.approval_status || "pending",
    approval_note: raw.approval_note || "",
  }
}

const EMPTY_FORM = {
  name: "", brand: "", category: "", description: "",
  price: "", originalPrice: "",
  stock: "", lowStockThreshold: "10", trackInventory: true,
  status: "draft", isFeatured: false,
  images: [{ url: "", alt: "", isPrimary: true }] as ProductImage[],
  colors: [{ name: "", hexCode: "#000000" }] as Array<{ name: string; hexCode: string }>,
  sizes: [""],
  options: [{ label: "", values: [""] }] as ProductOption[],
  features: [""],
  tags: [""],
  sku: "",
  subCategory: "",
  costPrice: "",
  taxRate: "0",
  taxInclusive: false,
  weight: "",
  dimensions_length: "",
  dimensions_width: "",
  dimensions_height: "",
  seoTitle: "",
  seoDescription: "",
  seoKeywords: [""],
  useColorVariants: false,
  colorVariants: [{ name: "", hexCode: "#000000", images: [{ url: "", alt: "", isPrimary: true }], sizes: [{ name: "", sku: "", price: "", compareAtPrice: "", stock: "" }] }] as ColorVariant[],
}

function Section({ title, defaultOpen = true, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="rounded-xl border border-gray-200 overflow-hidden">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between bg-gray-50 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
        {title}
        {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
      </button>
      {open && <div className="p-4 space-y-3">{children}</div>}
    </div>
  )
}

function FieldLabel({ label, required, error }: { label: string; required?: boolean; error?: string }) {
  return (
    <div className="mb-1">
      <label className={LABEL}>
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {error && <p className="text-xs text-red-500 mt-0.5">{error}</p>}
    </div>
  )
}

function StringArrayInput({ values, onChange, placeholder, maxLen }: { values: string[]; onChange: (v: string[]) => void; placeholder: string; maxLen?: number }) {
  return (
    <div className="space-y-2">
      {values.map((val, i) => (
        <div key={i} className="flex gap-2">
          <GripVertical className="mt-2 size-4 shrink-0 text-gray-300" />
          <Input className={INPUT} placeholder={placeholder} value={val} onChange={(e) => { const next = [...values]; next[i] = e.target.value; onChange(next) }} />
          <Button type="button" variant="ghost" size="icon" className="shrink-0 mt-0.5" onClick={() => { const next = values.filter((_, j) => j !== i); if (next.length === 0) next.push(""); onChange(next) }}>
            <X className="size-4 text-gray-400" />
          </Button>
        </div>
      ))}
      {(!maxLen || values.length < maxLen) && (
        <Button type="button" variant="ghost" size="sm" className="text-xs text-primary" onClick={() => onChange([...values, ""])}>+ Add {placeholder.toLowerCase()}</Button>
      )}
    </div>
  )
}

function ImageUploader({ images, onChange, productId }: { images: ProductImage[]; onChange: (imgs: ProductImage[]) => void; productId?: number }) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [urlInput, setUrlInput] = useState("")
  const [uploading, setUploading] = useState(false)

  function addUrl() {
    const url = urlInput.trim()
    if (!url) return
    const newImg: ProductImage = { url, alt: "", isPrimary: images.length === 0 }
    onChange([...images, newImg])
    setUrlInput("")
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return
    const fileArr = Array.from(files)

    if (images.length + fileArr.length > 10) {
      toast("Maximum 10 images allowed", "error")
      return
    }

    if (productId) {
      setUploading(true)
      try {
        const res = await api.uploadProductImages(productId, fileArr)
        if (res.success && res.data) {
          onChange([...images, ...res.data])
          toast("Images uploaded", "success")
        } else {
          toast(res.message || "Upload failed", "error")
        }
      } catch {
        toast("Upload failed", "error")
      } finally {
        setUploading(false)
      }
    } else {
      const previews = fileArr.map((file) => ({
        url: URL.createObjectURL(file),
        alt: file.name,
        isPrimary: images.length === 0,
      }))
      onChange([...images, ...previews])
    }
    e.target.value = ""
  }

  function removeImage(index: number) {
    const updated = images.filter((_, i) => i !== index)
    if (updated.length > 0 && !updated.some((img) => img.isPrimary)) {
      updated[0].isPrimary = true
    }
    onChange(updated)
  }

  function setPrimary(index: number) {
    onChange(images.map((img, i) => ({ ...img, isPrimary: i === index })))
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input className={INPUT} placeholder="Paste image URL and press Add..." value={urlInput} onChange={(e) => setUrlInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addUrl() } }} />
        <Button type="button" variant="outline" size="sm" onClick={addUrl} className="shrink-0"><Plus className="size-4 mr-1" /> URL</Button>
        <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploading || images.length >= 4} className="shrink-0">
          {uploading ? <div className="size-4 animate-spin rounded-full border-2 border-gray-400 border-t-transparent mr-1" /> : <Upload className="size-4 mr-1" />}
          Upload
        </Button>
        <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileUpload} />
      </div>
      <p className="text-[11px] text-gray-400">Paste URL or upload file. Max 10 images.</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {images.map((img, i) => (
          <div key={i} className="group relative rounded-xl border border-gray-200 overflow-hidden bg-gray-50">
            <div className="aspect-square relative">
              {img.url ? (
                <img src={img.url} alt={img.alt || `Image ${i + 1}`} className="size-full object-cover" />
              ) : (
                <div className="flex size-full items-center justify-center"><ImageIcon className="size-8 text-gray-300" /></div>
              )}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100 gap-2">
                <button type="button" onClick={() => setPrimary(i)} className={`size-8 rounded-full flex items-center justify-center transition-colors ${img.isPrimary ? "bg-amber-400 text-white" : "bg-white/90 text-gray-600 hover:bg-amber-400 hover:text-white"}`} title={img.isPrimary ? "Primary" : "Set as primary"}>
                  <Star className="size-4" fill={img.isPrimary ? "currentColor" : "none"} />
                </button>
                <button type="button" onClick={() => removeImage(i)} className="size-8 rounded-full bg-white/90 text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-colors" title="Remove">
                  <X className="size-4" />
                </button>
              </div>
              {img.isPrimary && <span className="absolute top-1.5 left-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-medium text-white">Primary</span>}
            </div>
            <Input className="border-0 rounded-none text-[11px] bg-white placeholder:text-gray-300" placeholder="Alt text..." value={img.alt} onChange={(e) => { const next = [...images]; next[i] = { ...next[i], alt: e.target.value }; onChange(next) }} />
          </div>
        ))}
        {images.length < 10 && images.every(img => !img.url) && (
          <button type="button" onClick={() => fileInputRef.current?.click()} className="aspect-square rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-2 text-gray-400 hover:border-primary hover:text-primary transition-colors">
            <Plus className="size-6" /><span className="text-[11px]">Add Image</span>
          </button>
        )}
      </div>
    </div>
  )
}

function OptionsInput({ options, onChange }: { options: ProductOption[]; onChange: (v: ProductOption[]) => void }) {
  return (
    <div className="space-y-3">
      {options.map((opt, i) => (
        <div key={i} className="rounded-lg border border-gray-200 p-3 space-y-2">
          <div className="flex gap-2">
            <Input className={INPUT} placeholder="Option label (e.g. Size, Material)" value={opt.label} onChange={(e) => { const next = [...options]; next[i] = { ...next[i], label: e.target.value }; onChange(next) }} />
            <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={() => onChange(options.filter((_, j) => j !== i))}><X className="size-4 text-gray-400" /></Button>
          </div>
          <div className="space-y-1.5 pl-2">
            {opt.values.map((val, vi) => (
              <div key={vi} className="flex gap-2">
                <Input className={INPUT + " text-xs"} placeholder={`Value ${vi + 1}`} value={val} onChange={(e) => { const next = [...options]; const vals = [...next[i].values]; vals[vi] = e.target.value; next[i] = { ...next[i], values: vals }; onChange(next) }} />
                <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={() => { const next = [...options]; const vals = next[i].values.filter((_, j) => j !== vi); if (vals.length === 0) vals.push(""); next[i] = { ...next[i], values: vals }; onChange(next) }}><X className="size-3 text-gray-400" /></Button>
              </div>
            ))}
            <Button type="button" variant="ghost" size="sm" className="text-[11px] text-primary" onClick={() => { const next = [...options]; next[i] = { ...next[i], values: [...next[i].values, ""] }; onChange(next) }}>+ Add value</Button>
          </div>
        </div>
      ))}
      <Button type="button" variant="ghost" size="sm" className="text-xs text-primary" onClick={() => onChange([...options, { label: "", values: [""] }])}>+ Add option</Button>
    </div>
  )
}

function ColorVariantForm({ variants, onChange }: { variants: ColorVariant[]; onChange: (v: ColorVariant[]) => void }) {
  return (
    <div className="space-y-3">
      {variants.map((cv, i) => (
        <div key={i} className="rounded-lg border border-gray-200 p-3 space-y-2">
          <div className="flex items-center gap-2">
            <GripVertical className="size-4 shrink-0 text-gray-300" />
            <Input className={INPUT} placeholder="Color name (e.g. Red)" value={cv.name} onChange={(e) => { const next = [...variants]; next[i] = { ...next[i], name: e.target.value }; onChange(next) }} />
            <input type="color" className="size-9 shrink-0 cursor-pointer rounded-lg border border-gray-200" value={cv.hexCode || "#000000"} onChange={(e) => { const next = [...variants]; next[i] = { ...next[i], hexCode: e.target.value }; onChange(next) }} />
            <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={() => onChange(variants.filter((_, j) => j !== i))}><X className="size-4 text-gray-400" /></Button>
          </div>
          <div className="pl-6 space-y-2">
            <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">Images</p>
            {cv.images.map((img, ii) => (
              <div key={ii} className="flex gap-2">
                <Input className={INPUT + " text-xs"} placeholder="Image URL" value={img.url} onChange={(e) => { const next = [...variants]; const imgs = [...next[i].images]; imgs[ii] = { ...imgs[ii], url: e.target.value }; next[i] = { ...next[i], images: imgs }; onChange(next) }} />
                <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={() => { const next = [...variants]; next[i] = { ...next[i], images: next[i].images.filter((_, j) => j !== ii) }; onChange(next) }}><X className="size-3 text-gray-400" /></Button>
              </div>
            ))}
            {cv.images.length < 4 && (
              <Button type="button" variant="ghost" size="sm" className="text-[11px] text-primary" onClick={() => { const next = [...variants]; next[i] = { ...next[i], images: [...next[i].images, { url: "", alt: "", isPrimary: false }] }; onChange(next) }}>+ Add image</Button>
            )}
            <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wide pt-1">Sizes</p>
            {cv.sizes.map((sz, si) => (
              <div key={si} className="grid grid-cols-5 gap-1.5">
                <Input className={INPUT + " text-xs"} placeholder="Size" value={sz.name} onChange={(e) => { const next = [...variants]; const sizes = [...next[i].sizes]; sizes[si] = { ...sizes[si], name: e.target.value }; next[i] = { ...next[i], sizes }; onChange(next) }} />
                <Input className={INPUT + " text-xs"} placeholder="SKU" value={sz.sku} onChange={(e) => { const next = [...variants]; const sizes = [...next[i].sizes]; sizes[si] = { ...sizes[si], sku: e.target.value }; next[i] = { ...next[i], sizes }; onChange(next) }} />
                <Input className={INPUT + " text-xs"} type="number" placeholder="Price" value={sz.price} onChange={(e) => { const next = [...variants]; const sizes = [...next[i].sizes]; sizes[si] = { ...sizes[si], price: e.target.value }; next[i] = { ...next[i], sizes }; onChange(next) }} />
                <Input className={INPUT + " text-xs"} type="number" placeholder="Stock" value={sz.stock} onChange={(e) => { const next = [...variants]; const sizes = [...next[i].sizes]; sizes[si] = { ...sizes[si], stock: e.target.value }; next[i] = { ...next[i], sizes }; onChange(next) }} />
                <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={() => { const next = [...variants]; next[i] = { ...next[i], sizes: next[i].sizes.filter((_, j) => j !== si) }; onChange(next) }}><X className="size-3 text-gray-400" /></Button>
              </div>
            ))}
            <Button type="button" variant="ghost" size="sm" className="text-[11px] text-primary" onClick={() => { const next = [...variants]; next[i] = { ...next[i], sizes: [...next[i].sizes, { name: "", sku: "", price: "", compareAtPrice: "", stock: "" }] }; onChange(next) }}>+ Add size</Button>
          </div>
        </div>
      ))}
      <Button type="button" variant="ghost" size="sm" className="text-xs text-primary" onClick={() => onChange([...variants, { name: "", hexCode: "#000000", images: [{ url: "", alt: "", isPrimary: true }], sizes: [{ name: "", sku: "", price: "", compareAtPrice: "", stock: "" }] }])}>+ Add color variant</Button>
    </div>
  )
}

export default function ClientProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [approvalFilter, setApprovalFilter] = useState("")
  const [viewProduct, setViewProduct] = useState<Product | null>(null)
  const [editRawProduct, setEditRawProduct] = useState<ProductRaw | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      if (approvalFilter) params.set("approval_status", approvalFilter)
      const res = await api.get<{ data: ProductRaw[]; total: number; totalPages: number }>(`/products?${params.toString()}`)
      const normalized = ((res.data as any) || []).map(normalizeProduct)
      setProducts(normalized)
      setTotal(res.total || 0)
      setTotalPages(res.totalPages || 1)
    } catch {
      setProducts(FALLBACK)
      setTotal(3)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, approvalFilter])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  function openEdit(raw: ProductRaw) {
    const parsedColors = parseJsonField<Array<{ name: string; hexCode?: string }>>(raw.availableColors, [])
    const parsedSizes = parseJsonField<string[]>(raw.availableSizes, [])
    const parsedOptions = parseJsonField<ProductOption[]>(raw.options, [])
    const parsedFeatures = parseJsonField<string[]>(raw.features, [])
    const parsedImages = parseJsonField<ProductImage[]>(raw.images, [])
    const parsedKeywords = parseJsonField<string[]>(raw.seoKeywords, [])

    setForm({
      name: raw.name || "", brand: raw.brand || "", category: raw.category || "",
      description: raw.description || "",
      price: String(raw.price ?? ""), originalPrice: String(raw.compareAtPrice ?? ""),
      stock: String(raw.stock ?? ""), lowStockThreshold: String(raw.lowStockThreshold ?? "10"),
      trackInventory: raw.trackInventory !== false,
      status: raw.status || "draft", isFeatured: raw.isFeatured || false,
      sku: raw.sku || "", subCategory: raw.subCategory || "",
      costPrice: String(raw.costPrice ?? ""), taxRate: String(raw.taxRate ?? "0"),
      taxInclusive: raw.taxInclusive || false,
      weight: String(raw.weight ?? ""), dimensions_length: String(raw.dimensions_length ?? ""),
      dimensions_width: String(raw.dimensions_width ?? ""), dimensions_height: String(raw.dimensions_height ?? ""),
      seoTitle: raw.seoTitle || "", seoDescription: raw.seoDescription || "",
      images: parsedImages.length > 0 ? parsedImages : [{ url: "", alt: "", isPrimary: true }],
      colors: parsedColors.length > 0 ? parsedColors.map(c => ({ name: c.name, hexCode: c.hexCode || "#000000" })) : [{ name: "", hexCode: "#000000" }],
      sizes: parsedSizes.length > 0 ? parsedSizes : [""],
      options: parsedOptions.length > 0 ? parsedOptions : [{ label: "", values: [""] }],
      features: parsedFeatures.length > 0 ? parsedFeatures : [""],
      tags: [""],
      seoKeywords: parsedKeywords.length > 0 ? parsedKeywords : [""],
      useColorVariants: (raw.colorVariants && raw.colorVariants.length > 0) || false,
      colorVariants: (raw.colorVariants && raw.colorVariants.length > 0) ? raw.colorVariants.map(cv => ({
        name: cv.name, hexCode: cv.hexCode || "#000000",
        images: cv.images && cv.images.length > 0 ? cv.images : [{ url: "", alt: "", isPrimary: true }],
        sizes: cv.sizes && cv.sizes.length > 0 ? cv.sizes : [{ name: "", sku: "", price: "", compareAtPrice: "", stock: "" }],
      })) : [{ name: "", hexCode: "#000000", images: [{ url: "", alt: "", isPrimary: true }], sizes: [{ name: "", sku: "", price: "", compareAtPrice: "", stock: "" }] }],
    })
    setErrors({})
    setEditRawProduct(raw)
    setShowCreate(true)
  }

  function buildPayload() {
    const clean = (arr: string[]) => arr.map(s => s.trim()).filter(Boolean)
    const payload: Record<string, any> = {
      name: form.name, brand: form.brand || undefined, category: form.category,
      description: form.description || undefined,
      price: Number(form.price), status: form.status, isFeatured: form.isFeatured,
      trackInventory: form.trackInventory, sku: form.sku || undefined,
      subCategory: form.subCategory || undefined,
    }
    if (form.originalPrice) payload.compareAtPrice = Number(form.originalPrice)
    if (form.costPrice) payload.costPrice = Number(form.costPrice)
    if (form.taxRate && Number(form.taxRate) > 0) payload.taxRate = Number(form.taxRate)
    if (form.taxInclusive) payload.taxInclusive = true
    if (form.stock) payload.stock = Number(form.stock)
    if (form.lowStockThreshold) payload.lowStockThreshold = Number(form.lowStockThreshold)
    if (form.weight) payload.weight = Number(form.weight)
    if (form.dimensions_length) payload.dimensions_length = Number(form.dimensions_length)
    if (form.dimensions_width) payload.dimensions_width = Number(form.dimensions_width)
    if (form.dimensions_height) payload.dimensions_height = Number(form.dimensions_height)
    if (form.seoTitle) payload.seoTitle = form.seoTitle
    if (form.seoDescription) payload.seoDescription = form.seoDescription

    const images = form.images.filter(img => img.url.trim())
    if (images.length > 0) payload.images = images

    const validColors = form.colors.filter(c => c.name.trim() || c.hexCode !== "#000000")
    if (validColors.length > 0) payload.availableColors = validColors

    const validSizes = clean(form.sizes)
    if (validSizes.length > 0) payload.availableSizes = validSizes

    const validOptions = form.options.filter(o => o.label.trim() && o.values.some(v => v.trim()))
    if (validOptions.length > 0) payload.options = validOptions.map(o => ({ label: o.label.trim(), values: clean(o.values) }))

    const validFeatures = clean(form.features)
    if (validFeatures.length > 0) payload.features = validFeatures

    const validTags = clean(form.tags)
    if (validTags.length > 0) payload.tags = validTags

    if (form.useColorVariants) {
      const cv = form.colorVariants.filter(c => c.name.trim()).map(c => ({
        name: c.name.trim(), hexCode: c.hexCode,
        images: c.images.filter(img => img.url.trim()),
        sizes: c.sizes.filter(s => s.name.trim()).map(s => ({
          name: s.name.trim(), sku: s.sku || undefined,
          price: s.price ? Number(s.price) : undefined,
          compareAtPrice: s.compareAtPrice ? Number(s.compareAtPrice) : undefined,
          stock: s.stock ? Number(s.stock) : 0,
        })),
      }))
      if (cv.length > 0) payload.colorVariants = cv
    }

    return payload
  }

  function validateForm(): boolean {
    const result = productSchema.safeParse({ name: form.name, brand: form.brand, category: form.category, price: form.price })
    if (!result.success) {
      const fieldErrors: Record<string, string> = {}
      result.error.issues.forEach((issue) => { const path = issue.path.join("."); if (!fieldErrors[path]) fieldErrors[path] = issue.message })
      setErrors(fieldErrors)
      return false
    }
    setErrors({})
    return true
  }

  async function handleCreate() {
    if (!validateForm()) { toast("Please fix the validation errors", "error"); return }
    setSubmitting(true)
    try {
      if (editRawProduct) {
        await api.put(`/products/${editRawProduct.id}`, buildPayload())
      } else {
        await api.post("/products", buildPayload())
      }
      toast(editRawProduct ? "Product updated" : "Product created. Awaiting admin approval.", "success")
      setShowCreate(false)
      setEditRawProduct(null)
      setErrors({})
      setForm(EMPTY_FORM)
      fetchProducts()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to save product", "error")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this product?")) return
    try {
      await api.delete(`/products/${id}`)
      toast("Product deleted", "success")
      fetchProducts()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to delete", "error")
    }
  }

  const columns: Column<Product>[] = [
    { key: "image", label: "", render: (p) => (
      <div className="size-10 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
        <img src={p.image} alt={p.name} className="size-full object-cover" />
      </div>
    )},
    { key: "name", label: "Product", render: (p) => (
      <div className="min-w-0">
        <p className="text-sm font-semibold truncate">{p.name}</p>
        <p className="text-[11px] text-muted-foreground truncate">{p.brand}</p>
      </div>
    )},
    { key: "price", label: "Price", render: (p) => (
      <div>
        <p className="text-sm font-semibold">{formatCurrency(p.price)}</p>
        {p.originalPrice > p.price && (
          <p className="text-[11px] text-muted-foreground line-through">{formatCurrency(p.originalPrice)}</p>
        )}
      </div>
    )},
    { key: "discount", label: "Discount", render: (p) => p.discount > 0 ? (
      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">{p.discount}% off</span>
    ) : <span className="text-xs text-muted-foreground">-</span> },
    { key: "inStock", label: "Stock", render: (p) => p.inStock ? (
      <span className="text-xs font-medium text-emerald-600">In Stock</span>
    ) : (
      <span className="text-xs font-medium text-red-500">Out of Stock</span>
    )},
    { key: "category", label: "Category", render: (p) => <span className="text-xs capitalize">{p.category}</span> },
    { key: "approval_status", label: "Approval", render: (p) => {
      const status = p.approval_status || "pending"
      const cfg: Record<string, { label: string; color: string; bg: string; dot: string }> = {
        pending: { label: "Pending", color: "text-amber-700", bg: "bg-amber-50 border-amber-200", dot: "bg-amber-500" },
        approved: { label: "Approved", color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-500" },
        rejected: { label: "Rejected", color: "text-red-700", bg: "bg-red-50 border-red-200", dot: "bg-red-500" },
      }
      const c = cfg[status] || cfg.pending
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${c.bg} ${c.color}`}>
          <span className={`size-1.5 rounded-full ${c.dot}`} />
          {c.label}
        </span>
      )
    }},
  ]

  const f = form

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Products</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{total} products</p>
        </div>
        <Button size="sm" onClick={() => { setForm(EMPTY_FORM); setErrors({}); setEditRawProduct(null); setShowCreate(true) }} className="w-full sm:w-auto">
          <Plus className="size-4" /> Add Product
        </Button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <input className={INPUT + " pl-9"} placeholder="Search products..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <select className={INPUT + " sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="inactive">Inactive</option>
        </select>
        <select className={INPUT + " sm:w-auto"} value={approvalFilter} onChange={(e) => { setApprovalFilter(e.target.value); setPage(1) }}>
          <option value="">All Approval</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <DataTable columns={columns} data={products} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setViewProduct(r as unknown as Product)}><Eye className="size-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => {
              const raw = (r as unknown as Product)
              const rawId = Number(raw.id)
              api.get(`/products/${rawId}`).then((res: any) => { openEdit(res.data as ProductRaw) }).catch(() => { toast("Failed to load product", "error") })
            }}><Pencil className="size-4 text-blue-500" /></Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete((r as unknown as Product).id)}><Trash2 className="size-4 text-red-500" /></Button>
          </div>
        )}
      />

      <Modal open={!!viewProduct} onClose={() => setViewProduct(null)} title="Product Details" size="lg">
        {viewProduct && (
          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="size-20 shrink-0 overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
                <img src={viewProduct.image} alt={viewProduct.name} className="size-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold truncate">{viewProduct.name}</p>
                <p className="text-xs text-muted-foreground">{viewProduct.brand} · {viewProduct.category}</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-xl font-bold">{formatCurrency(viewProduct.price)}</span>
                  {viewProduct.originalPrice > viewProduct.price && (
                    <span className="text-sm text-muted-foreground line-through">{formatCurrency(viewProduct.originalPrice)}</span>
                  )}
                  {viewProduct.discount > 0 && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">{viewProduct.discount}% off</span>
                  )}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <p className="text-lg font-bold">{viewProduct.inStock ? "Yes" : "No"}</p>
                <p className="text-[10px] text-muted-foreground">In Stock</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <p className="text-lg font-bold">{viewProduct.features.length}</p>
                <p className="text-[10px] text-muted-foreground">Features</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <p className="text-lg font-bold">{viewProduct.colors.length}</p>
                <p className="text-[10px] text-muted-foreground">Colors</p>
              </div>
            </div>

            {/* Approval Status */}
            {(() => {
              const status = viewProduct.approval_status || "pending"
              const cfg: Record<string, { label: string; color: string; bg: string; dot: string; text: string }> = {
                pending: { label: "Pending Review", color: "text-amber-700", bg: "bg-amber-50 border-amber-200", dot: "bg-amber-500", text: "Your product is waiting for admin approval." },
                approved: { label: "Approved", color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-500", text: "Your product has been approved and is live on the store." },
                rejected: { label: "Rejected", color: "text-red-700", bg: "bg-red-50 border-red-200", dot: "bg-red-500", text: "Your product was not approved." },
              }
              const c = cfg[status] || cfg.pending
              return (
                <div className={`rounded-xl border p-3 ${c.bg}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`size-2 rounded-full ${c.dot}`} />
                    <span className={`text-xs font-bold capitalize ${c.color}`}>{c.label}</span>
                  </div>
                  <p className="text-[11px] text-gray-500">{c.text}</p>
                  {viewProduct.approval_note && status === "rejected" && (
                    <p className="mt-1.5 rounded-lg bg-white/80 px-2.5 py-1.5 text-[11px] font-medium text-red-600">
                      Reason: {viewProduct.approval_note}
                    </p>
                  )}
                </div>
              )
            })()}
            {viewProduct.description && (
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-xs font-medium text-gray-500 mb-1">Description</p>
                <p className="text-sm text-gray-700">{viewProduct.description}</p>
              </div>
            )}
            {viewProduct.features.length > 0 && (
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-xs font-medium text-gray-500 mb-2">Features</p>
                <div className="flex flex-wrap gap-1.5">
                  {viewProduct.features.map((f, i) => (
                    <span key={i} className="rounded-full bg-white border border-gray-200 px-2 py-0.5 text-[11px] font-medium text-gray-600">{f}</span>
                  ))}
                </div>
              </div>
            )}
            {viewProduct.images.length > 1 && (
              <div className="flex gap-2">
                {viewProduct.images.slice(0, 4).map((img, i) => (
                  <div key={i} className="size-16 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
                    <img src={img} alt="" className="size-full object-cover" />
                  </div>
                ))}
              </div>
            )}
            <Button variant="outline" className="w-full" onClick={() => { setViewProduct(null); const rawId = Number(viewProduct.id); api.get(`/products/${rawId}`).then((res: any) => openEdit(res.data as ProductRaw)).catch(() => toast("Failed to load", "error")) }}>
              <Pencil className="size-4 mr-1" /> Edit Product
            </Button>
          </div>
        )}
      </Modal>

      <Modal open={showCreate} onClose={() => { setShowCreate(false); setEditRawProduct(null); setErrors({}) }} title={editRawProduct ? "Edit Product" : "Add Product"} size="xl">
        <div className="space-y-4">
          <Section title="Basic Information">
            <div>
              <FieldLabel label="Product Name" required error={errors.name} />
              <Input className={errors.name ? INPUT_ERR : INPUT} placeholder="e.g. Wireless Bluetooth Earbuds" value={f.name} onChange={(e) => { setForm({ ...f, name: e.target.value }); if (errors.name) setErrors({ ...errors, name: "" }) }} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Brand" required error={errors.brand} />
                <Input className={errors.brand ? INPUT_ERR : INPUT} placeholder="e.g. Apple, Samsung, Nike" value={f.brand} onChange={(e) => { setForm({ ...f, brand: e.target.value }); if (errors.brand) setErrors({ ...errors, brand: "" }) }} />
              </div>
              <div>
                <FieldLabel label="Category" required error={errors.category} />
                <Input className={errors.category ? INPUT_ERR : INPUT} placeholder="e.g. Electronics, Fashion" value={f.category} onChange={(e) => { setForm({ ...f, category: e.target.value }); if (errors.category) setErrors({ ...errors, category: "" }) }} />
              </div>
            </div>
            <div>
              <label className={LABEL}>Description</label>
              <textarea className={INPUT + " min-h-[80px] resize-y"} placeholder="Detailed product description..." value={f.description} onChange={(e) => setForm({ ...f, description: e.target.value })} />
            </div>
          </Section>

          <Section title="Pricing & Stock">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Selling Price" required error={errors.price} />
                <Input className={errors.price ? INPUT_ERR : INPUT} type="number" placeholder="0" value={f.price} onChange={(e) => { setForm({ ...f, price: e.target.value }); if (errors.price) setErrors({ ...errors, price: "" }) }} />
              </div>
              <div>
                <label className={LABEL}>Original Price (MRP)</label>
                <Input className={INPUT} type="number" placeholder="0" value={f.originalPrice} onChange={(e) => setForm({ ...f, originalPrice: e.target.value })} />
                {f.originalPrice && f.price && Number(f.originalPrice) > Number(f.price) && (
                  <p className="text-[11px] text-emerald-600 mt-1 font-medium">
                    {Math.round(((Number(f.originalPrice) - Number(f.price)) / Number(f.originalPrice)) * 100)}% discount
                  </p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL}>Stock</label>
                <Input className={INPUT} type="number" placeholder="0" value={f.stock} onChange={(e) => setForm({ ...f, stock: e.target.value })} />
              </div>
              <div className="flex items-center gap-2 pt-6">
                <input type="checkbox" id="trackInventory" checked={f.trackInventory} onChange={(e) => setForm({ ...f, trackInventory: e.target.checked })} className="size-4 rounded border-gray-300" />
                <label htmlFor="trackInventory" className="text-sm text-gray-700">Track inventory</label>
              </div>
            </div>
          </Section>

          <Section title="Product Images">
            <ImageUploader images={f.images} onChange={(images) => setForm({ ...f, images })} productId={editRawProduct?.id} />
          </Section>

          <Section title="Colors & Options" defaultOpen={false}>
            <div>
              <label className={LABEL}>Colors</label>
              <div className="space-y-2">
                {f.colors.map((c, i) => (
                  <div key={i} className="flex gap-2">
                    <input type="color" className="size-9 shrink-0 cursor-pointer rounded-lg border border-gray-200" value={c.hexCode} onChange={(e) => { const next = [...f.colors]; next[i] = { ...next[i], hexCode: e.target.value }; setForm({ ...f, colors: next }) }} />
                    <Input className={INPUT} placeholder="Color name (e.g. Midnight Black)" value={c.name} onChange={(e) => { const next = [...f.colors]; next[i] = { ...next[i], name: e.target.value }; setForm({ ...f, colors: next }) }} />
                    <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={() => setForm({ ...f, colors: f.colors.filter((_, j) => j !== i) })}><X className="size-4 text-gray-400" /></Button>
                  </div>
                ))}
                <Button type="button" variant="ghost" size="sm" className="text-xs text-primary" onClick={() => setForm({ ...f, colors: [...f.colors, { name: "", hexCode: "#000000" }] })}>+ Add color</Button>
              </div>
            </div>
            <div>
              <label className={LABEL}>Options</label>
              <OptionsInput options={f.options} onChange={(options) => setForm({ ...f, options })} />
            </div>
          </Section>

          <Section title="Color Variants (Advanced)" defaultOpen={false}>
            <div className="flex items-center gap-2 mb-2">
              <input type="checkbox" id="useColorVariants" checked={f.useColorVariants} onChange={(e) => setForm({ ...f, useColorVariants: e.target.checked })} className="size-4 rounded border-gray-300" />
              <label htmlFor="useColorVariants" className="text-sm text-gray-700">Per-color variants with separate images, sizes, prices, and stock</label>
            </div>
            {f.useColorVariants && <ColorVariantForm variants={f.colorVariants} onChange={(colorVariants) => setForm({ ...f, colorVariants })} />}
          </Section>

          <Section title="Features" defaultOpen={false}>
            <label className={LABEL}>Product Features</label>
            <StringArrayInput values={f.features} onChange={(features) => setForm({ ...f, features })} placeholder="e.g. 24-hour battery life" maxLen={10} />
          </Section>

          <Section title="Status" defaultOpen={false}>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL}>Status</label>
                <select className={INPUT} value={f.status} onChange={(e) => setForm({ ...f, status: e.target.value })}>
                  <option value="draft">Draft</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="flex items-center gap-2 pt-6">
                <input type="checkbox" id="isFeatured" checked={f.isFeatured} onChange={(e) => setForm({ ...f, isFeatured: e.target.checked })} className="size-4 rounded border-gray-300" />
                <label htmlFor="isFeatured" className="text-sm text-gray-700">Featured product</label>
              </div>
            </div>
          </Section>

          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => { setShowCreate(false); setEditRawProduct(null); setErrors({}) }}>Cancel</Button>
            <Button className="flex-1" onClick={handleCreate} disabled={submitting}>
              {submitting ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : editRawProduct ? "Update Product" : "Create Product"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

const FALLBACK: Product[] = [
  { id: "1", name: "Wireless Mouse Pro", brand: "TechBrand", category: "electronics", price: 1299, originalPrice: 1999, discount: 35, rating: 4.5, reviews: 120, image: placeholderImg, images: [placeholderImg], inStock: true, description: "Ergonomic wireless mouse with precision tracking.", features: ["Ergonomic Design", "Precision Tracking", "USB-C Receiver"], colors: ["#1C1C1E", "#C0C0C0"] },
  { id: "2", name: "Mechanical Keyboard", brand: "TechBrand", category: "electronics", price: 3499, originalPrice: 4999, discount: 30, rating: 4.7, reviews: 68, image: placeholderImg, images: [placeholderImg], inStock: true, description: "RGB mechanical keyboard with hot-swappable switches.", features: ["RGB Backlit", "Hot-Swappable", "Aluminum Frame"], colors: ["#1C1C1E", "#FFFFFF"] },
  { id: "3", name: "USB-C Hub 7-in-1", brand: "Generic", category: "accessories", price: 1999, originalPrice: 2499, discount: 20, rating: 4.3, reviews: 45, image: placeholderImg, images: [placeholderImg], inStock: true, description: "Multi-port USB-C hub with HDMI, USB 3.0, and SD card reader.", features: ["4K HDMI", "USB 3.0 x3", "SD Card Reader", "PD 100W"], colors: ["#C0C0C0"] },
]
