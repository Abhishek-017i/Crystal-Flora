'use client'

import { useState, useEffect } from 'react'
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Loader2,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  X,
  Package,
  Upload,
  Star,
  MessageSquare,
} from 'lucide-react'

interface Category {
  id: string
  name: string
}

interface ProductReview {
  id: string
  rating: number
  text: string
  createdAt: string
  user?: { name?: string | null } | null
}

interface Product {
  id: string
  name: string
  description?: string | null
  price: number
  discountedPrice?: number | null
  stock: number
  isInStock: boolean
  isHighlighted: boolean
  categoryId: string
  weightGrams?: number | null
  lengthCm?: number | null
  breadthCm?: number | null
  heightCm?: number | null
  volumetricWeightGrams?: number | null
  images: string[]
  category?: Category
  reviews?: ProductReview[]
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all')

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [modalLoading, setModalLoading] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const [imageUploading, setImageUploading] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false)
  const [creatingCategory, setCreatingCategory] = useState(false)
  const [reviewsModalProduct, setReviewsModalProduct] = useState<Product | null>(null)

  // Form Data
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    discountedPrice: '',
    stock: '',
    categoryId: '',
    imageUrl: '',
    lengthCm: '',
    breadthCm: '',
    heightCm: '',
    weightGrams: '',
    isHighlighted: false,
  })

  // Toast / feedback message
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  const getAuthToken = () => {
    return typeof window !== 'undefined' ? localStorage.getItem('token') : null
  }

  const fetchProducts = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const token = getAuthToken()
      const [prodRes, catRes] = await Promise.all([
        fetch('/api/admin/products', {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }),
        fetch('/api/categories'),
      ])

      if (!prodRes.ok) throw new Error('Failed to load products from database')

      const prodData = await prodRes.json()
      setProducts(prodData)

      if (catRes.ok) {
        const catData = await catRes.json()
        setCategories(catData)
      }
    } catch (err: any) {
      setError(err?.message || 'Error fetching products')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  const openCreateModal = () => {
    setEditingProduct(null)
    setFormData({
      name: '',
      description: '',
      price: '',
      discountedPrice: '',
      stock: '10',
      categoryId: categories[0]?.id || '',
      imageUrl: '',
      lengthCm: '',
      breadthCm: '',
      heightCm: '',
      weightGrams: '',
      isHighlighted: false,
    })
    setShowNewCategoryInput(false)
    setNewCategoryName('')
    setModalError(null)
    setIsModalOpen(true)
  }

  const openEditModal = (product: Product) => {
    setEditingProduct(product)
    setFormData({
      name: product.name,
      description: product.description || '',
      price: String(product.price),
      discountedPrice: product.discountedPrice ? String(product.discountedPrice) : '',
      stock: String(product.stock),
      categoryId: product.categoryId,
      imageUrl: product.images[0] || '',
      lengthCm: product.lengthCm ? String(product.lengthCm) : '',
      breadthCm: product.breadthCm ? String(product.breadthCm) : '',
      heightCm: product.heightCm ? String(product.heightCm) : '',
      weightGrams: product.weightGrams ? String(product.weightGrams) : '',
      isHighlighted: product.isHighlighted,
    })
    setShowNewCategoryInput(false)
    setNewCategoryName('')
    setModalError(null)
    setIsModalOpen(true)
  }

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImageUploading(true)
    setModalError(null)
    try {
      const token = getAuthToken()
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/admin/upload-product-image', {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: fd,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Upload failed')
      setFormData((prev) => ({ ...prev, imageUrl: data.url }))
      showToast('Product photo uploaded!')
    } catch (err: any) {
      setModalError(err?.message || 'Failed to upload image')
    } finally {
      setImageUploading(false)
    }
  }

  const handleCreateCategory = async () => {
    const trimmed = newCategoryName.trim()
    if (!trimmed) return
    setCreatingCategory(true)
    setModalError(null)
    try {
      const token = getAuthToken()
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ name: trimmed }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to create category')
      setCategories((prev) => (prev.some((c) => c.id === data.id) ? prev : [...prev, data].sort((a, b) => a.name.localeCompare(b.name))))
      setFormData((prev) => ({ ...prev, categoryId: data.id }))
      setNewCategoryName('')
      setShowNewCategoryInput(false)
      showToast(`Category "${data.name}" ready!`)
    } catch (err: any) {
      setModalError(err?.message || 'Failed to create category')
    } finally {
      setCreatingCategory(false)
    }
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    setModalLoading(true)
    setModalError(null)

    try {
      const token = getAuthToken()
      const payload: Record<string, any> = {
        name: formData.name,
        description: formData.description || '',
        price: Number(formData.price),
        discountedPrice: formData.discountedPrice ? Number(formData.discountedPrice) : null,
        stock: Number(formData.stock) || 0,
        categoryId: formData.categoryId,
        images: formData.imageUrl ? [formData.imageUrl] : [],
        lengthCm: formData.lengthCm ? Number(formData.lengthCm) : null,
        breadthCm: formData.breadthCm ? Number(formData.breadthCm) : null,
        heightCm: formData.heightCm ? Number(formData.heightCm) : null,
        weightGrams: formData.weightGrams ? Number(formData.weightGrams) : 0,
        isHighlighted: formData.isHighlighted,
      }

      const url = editingProduct
        ? `/api/admin/products/${editingProduct.id}`
        : '/api/admin/products'

      const method = editingProduct ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to save product')
      }

      setIsModalOpen(false)
      showToast(
        editingProduct
          ? `Product "${data.name}" updated successfully`
          : `Product "${data.name}" created successfully`
      )
      fetchProducts()
    } catch (err: any) {
      setModalError(err?.message || 'Error saving product')
    } finally {
      setModalLoading(false)
    }
  }

  const handleDeleteProduct = async (product: Product) => {
    if (!confirm(`Are you sure you want to delete "${product.name}"?`)) return

    try {
      const token = getAuthToken()
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      })

      const data = await res.json()

      if (!res.ok) {
        if (data.error === 'FOREIGN_KEY_VIOLATION' || res.status === 409) {
          showToast(
            `Cannot delete "${product.name}": It has existing orders, reviews, or cart items (FK Constraint Protected).`,
            'error'
          )
          return
        }
        throw new Error(data.error || 'Failed to delete product')
      }

      showToast(`Product "${product.name}" deleted successfully`)
      setProducts((prev) => prev.filter((p) => p.id !== product.id))
    } catch (err: any) {
      showToast(err?.message || 'Error deleting product', 'error')
    }
  }

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category?.name.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStock =
      stockFilter === 'all' ||
      (stockFilter === 'in_stock' && p.stock > 0) ||
      (stockFilter === 'low_stock' && p.stock > 0 && p.stock < 5) ||
      (stockFilter === 'out_of_stock' && p.stock === 0)

    return matchesSearch && matchesStock
  })

  return (
    <div className="p-4 md:p-8 pt-20 md:pt-8 space-y-6">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 text-sm font-medium ${
            toast.type === 'error'
              ? 'bg-rose-600 text-white'
              : 'bg-emerald-600 text-white'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Product Catalog</h1>
          <p className="text-muted-foreground mt-1">
            Manage inventory, pricing, dimensions, categories, and customer reviews
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchProducts}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-card text-foreground hover:bg-muted text-sm font-medium transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <button
            onClick={openCreateModal}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-lg font-semibold hover:opacity-90 transition-opacity flex items-center gap-2 text-sm shadow-sm"
          >
            <Plus size={18} />
            Add Product
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-center justify-between shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <input
            type="text"
            placeholder="Search by product name or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
            Stock:
          </span>
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as any)}
            className="px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">All Items ({products.length})</option>
            <option value="in_stock">
              In Stock ({products.filter((p) => p.stock > 0).length})
            </option>
            <option value="low_stock">
              Low Stock &lt;5 ({products.filter((p) => p.stock > 0 && p.stock < 5).length})
            </option>
            <option value="out_of_stock">
              Out of Stock ({products.filter((p) => p.stock === 0).length})
            </option>
          </select>
        </div>
      </div>

      {/* Table Content */}
      {isLoading ? (
        <div className="bg-card border border-border rounded-xl p-16 flex flex-col items-center justify-center text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin text-primary mb-3" />
          <p>Loading catalog from database...</p>
        </div>
      ) : error ? (
        <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-8 text-center text-destructive flex flex-col items-center gap-2">
          <AlertCircle className="w-8 h-8" />
          <p className="font-semibold">{error}</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase tracking-wider text-xs font-semibold">
                <tr>
                  <th className="px-6 py-4">Product</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Dimensions / Wt</th>
                  <th className="px-6 py-4">Price</th>
                  <th className="px-6 py-4">Stock</th>
                  <th className="px-6 py-4">Rating</th>
                  <th className="px-6 py-4">Reviews</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center text-muted-foreground">
                      No products found.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-foreground">{product.name}</div>
                        <div className="text-xs text-muted-foreground line-clamp-1 max-w-xs">
                          {product.description || 'No description'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-block px-2 py-1 rounded bg-muted text-xs font-medium text-foreground">
                          {product.category?.name || 'Uncategorized'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-muted-foreground">
                        {product.lengthCm && product.breadthCm && product.heightCm ? (
                          <div>
                            {product.lengthCm}×{product.breadthCm}×{product.heightCm} cm
                            <div className="text-[11px] text-foreground">
                              Vol: {product.volumetricWeightGrams || Math.round((product.lengthCm * product.breadthCm * product.heightCm) / 5)}g
                            </div>
                          </div>
                        ) : (
                          <span>{product.weightGrams ? `${product.weightGrams}g` : 'Not set'}</span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-semibold text-foreground">
                        ₹{product.discountedPrice ?? product.price}
                        {product.discountedPrice && (
                          <span className="text-xs text-muted-foreground line-through ml-1.5 font-normal">
                            ₹{product.price}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`font-semibold ${
                            product.stock === 0
                              ? 'text-rose-600'
                              : product.stock < 5
                              ? 'text-amber-600'
                              : 'text-foreground'
                          }`}
                        >
                          {product.stock}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {(() => {
                          const revs = product.reviews ?? []
                          if (revs.length === 0) {
                            return <span className="text-xs text-muted-foreground">No ratings</span>
                          }
                          const avg = revs.reduce((s, r) => s + r.rating, 0) / revs.length
                          return (
                            <div className="inline-flex items-center gap-1 whitespace-nowrap">
                              <Star className="w-3.5 h-3.5 text-amber-400" fill="currentColor" />
                              <span className="font-semibold text-foreground">{avg.toFixed(1)}</span>
                              <span className="text-xs text-muted-foreground">/ 5</span>
                            </div>
                          )
                        })()}
                      </td>
                      <td className="px-6 py-4">
                        {(() => {
                          const count = (product.reviews ?? []).length
                          return (
                            <button
                              type="button"
                              onClick={() => setReviewsModalProduct(product)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-background hover:bg-muted text-xs font-medium text-foreground transition-colors whitespace-nowrap"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-primary" />
                              {count} {count === 1 ? 'Review' : 'Reviews'}
                            </button>
                          )
                        })()}
                      </td>
                      <td className="px-6 py-4">
                        {product.isInStock ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                            In Stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                            Out of Stock
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEditModal(product)}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            title="Edit Product"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(product)}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                            title="Delete Product"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h2 className="text-xl font-bold text-foreground">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            {modalError && (
              <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 p-3 rounded-lg text-sm flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground uppercase tracking-wider mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="e.g. Preserved Daisy Pendant"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Detailed product information..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground uppercase tracking-wider mb-1">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="1"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-foreground uppercase tracking-wider mb-1">
                    Discounted Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={formData.discountedPrice}
                    onChange={(e) => setFormData({ ...formData, discountedPrice: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground uppercase tracking-wider mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-foreground uppercase tracking-wider">
                      Category *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowNewCategoryInput((v) => !v)}
                      className="text-[11px] font-semibold text-primary hover:underline"
                    >
                      {showNewCategoryInput ? 'Cancel' : '+ New Category'}
                    </button>
                  </div>
                  <select
                    required
                    value={formData.categoryId}
                    onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {showNewCategoryInput && (
                <div className="flex items-center gap-2 bg-muted/40 p-2.5 rounded-lg border border-border">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New category name (e.g. Gift Hampers)"
                    className="flex-1 px-3 py-1.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button
                    type="button"
                    disabled={creatingCategory || !newCategoryName.trim()}
                    onClick={handleCreateCategory}
                    className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                  >
                    {creatingCategory ? 'Adding...' : 'Add'}
                  </button>
                </div>
              )}

              {/* Dimensions & Optional Actual Weight */}
              <div className="space-y-2 bg-muted/30 p-3 rounded-lg border border-border">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    Box Dimensions (cm)
                  </span>
                  {Number(formData.lengthCm) > 0 && Number(formData.breadthCm) > 0 && Number(formData.heightCm) > 0 && (
                    <span className="text-[11px] font-semibold text-primary">
                      Vol. Weight: {Math.round((Number(formData.lengthCm) * Number(formData.breadthCm) * Number(formData.heightCm)) / 5)}g
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="Length (cm)"
                    value={formData.lengthCm}
                    onChange={(e) => setFormData({ ...formData, lengthCm: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="Breadth (cm)"
                    value={formData.breadthCm}
                    onChange={(e) => setFormData({ ...formData, breadthCm: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="Height (cm)"
                    value={formData.heightCm}
                    onChange={(e) => setFormData({ ...formData, heightCm: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">
                    Actual Weight (grams, optional — defaults to 0)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={formData.weightGrams}
                    onChange={(e) => setFormData({ ...formData, weightGrams: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              {/* Photo Upload / Replace */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-foreground uppercase tracking-wider">
                  Product Photo
                </label>
                <div className="flex items-center gap-3">
                  {formData.imageUrl && (
                    <img
                      src={formData.imageUrl}
                      alt="Preview"
                      className="w-16 h-16 rounded-lg object-cover border border-border shrink-0"
                    />
                  )}
                  <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border-2 border-dashed border-border bg-background hover:bg-muted/40 cursor-pointer text-xs font-medium text-foreground transition-colors">
                    {imageUploading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    ) : (
                      <Upload className="w-4 h-4 text-muted-foreground" />
                    )}
                    <span>{imageUploading ? 'Uploading...' : editingProduct ? 'Replace Photo' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageFileChange}
                      className="hidden"
                      disabled={imageUploading}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Or paste image URL (https://...)"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isHighlighted"
                  checked={formData.isHighlighted}
                  onChange={(e) => setFormData({ ...formData, isHighlighted: e.target.checked })}
                  className="rounded border-border text-primary focus:ring-primary"
                />
                <label htmlFor="isHighlighted" className="text-sm font-medium text-foreground">
                  Highlight on Homepage
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-border text-foreground text-sm hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50 flex items-center gap-2"
                >
                  {modalLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Reviews Modal */}
      {reviewsModalProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-foreground truncate">
                  {reviewsModalProduct.name}
                </h2>
                {(() => {
                  const revs = reviewsModalProduct.reviews ?? []
                  if (revs.length === 0) {
                    return <p className="text-xs text-muted-foreground">No reviews yet</p>
                  }
                  const avg = revs.reduce((s, r) => s + r.rating, 0) / revs.length
                  return (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Star className="w-3.5 h-3.5 text-amber-400" fill="currentColor" />
                      <span className="font-semibold text-foreground">{avg.toFixed(1)}</span>
                      <span>out of 5 ({revs.length} {revs.length === 1 ? 'review' : 'reviews'})</span>
                    </p>
                  )
                })()}
              </div>
              <button
                type="button"
                onClick={() => setReviewsModalProduct(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                aria-label="Close reviews"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {(reviewsModalProduct.reviews ?? []).length === 0 ? (
                <div className="text-center py-10 text-muted-foreground text-sm">
                  No customer reviews for this product yet.
                </div>
              ) : (
                (reviewsModalProduct.reviews ?? []).map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-border bg-background p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {rev.user?.name || 'Customer'}
                        </p>
                        <div className="flex items-center gap-0.5 mt-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-3.5 h-3.5 ${
                                star <= rev.rating ? 'text-amber-400' : 'text-amber-200'
                              }`}
                              fill={star <= rev.rating ? 'currentColor' : 'none'}
                            />
                          ))}
                          <span className="text-xs text-muted-foreground ml-1.5">
                            {rev.rating}.0 / 5
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] text-muted-foreground shrink-0">
                        {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{rev.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
