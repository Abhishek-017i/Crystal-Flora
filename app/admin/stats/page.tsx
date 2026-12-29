'use client'

import { useState, useEffect } from 'react'
import {
  TrendingUp,
  ShoppingBag,
  Layers,
  AlertTriangle,
  Loader2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react'
import {
  fetchStats,
  fetchVelocity,
  fetchCategoryAnalytics,
  StatsResponse,
  VelocityRow,
  CategoryAnalytics,
} from '@/lib/analytics'

export default function AdminStatsPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [velocity, setVelocity] = useState<VelocityRow[]>([])
  const [categories, setCategories] = useState<CategoryAnalytics[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadAllAnalytics = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [statsData, velocityData, categoriesData] = await Promise.all([
        fetchStats(),
        fetchVelocity(),
        fetchCategoryAnalytics(),
      ])

      setStats(statsData)
      setVelocity(velocityData)
      setCategories(categoriesData)
    } catch (err: any) {
      setError(err?.message || 'Failed to load store analytics')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadAllAnalytics()
  }, [])

  const totalProducts = categories.reduce((sum, c) => sum + Number(c.productCount || 0), 0)

  return (
    <div className="p-4 md:p-8 pt-20 md:pt-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Store Analytics</h1>
          <p className="text-muted-foreground mt-1">
            Live revenue, product rankings, and category performance
          </p>
        </div>
        <button
          onClick={loadAllAnalytics}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-card text-foreground hover:bg-muted text-sm font-medium transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh Data
        </button>
      </div>

      {isLoading ? (
        <div className="bg-card border border-border rounded-xl p-16 flex flex-col items-center justify-center text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin text-primary mb-3" />
          <p>Loading live analytics...</p>
        </div>
      ) : error ? (
        <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-8 text-center text-destructive flex flex-col items-center gap-2">
          <AlertCircle className="w-8 h-8" />
          <p className="font-semibold">{error}</p>
        </div>
      ) : (
        <>
          {/* Live Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                    Total Revenue
                  </p>
                  <p className="text-2xl font-bold text-foreground mt-1">
                    ₹{Number(stats?.totalRevenue || 0).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-secondary text-primary">
                  <TrendingUp size={20} />
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                    Total Orders
                  </p>
                  <p className="text-2xl font-bold text-foreground mt-1">
                    {stats?.totalOrders || 0}
                  </p>
                  <p className="text-xs text-amber-600 mt-0.5">
                    {stats?.pendingOrders || 0} pending
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600">
                  <ShoppingBag size={20} />
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                    Active Products
                  </p>
                  <p className="text-2xl font-bold text-foreground mt-1">
                    {totalProducts}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Across {categories.length} categories
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
                  <Layers size={20} />
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                    Low Stock Alerts
                  </p>
                  <p className="text-2xl font-bold text-foreground mt-1">
                    {stats?.lowStockCount || 0}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">Items with stock &lt; 5</p>
                </div>
                <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600">
                  <AlertTriangle size={20} />
                </div>
              </div>
            </div>
          </div>

          {/* Product Ranking Table */}
          <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-border bg-muted/30 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-foreground">Product Ranking</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Top-performing products sorted by total revenue
                </p>
              </div>
              <span className="text-xs font-mono bg-muted px-2 py-1 rounded text-muted-foreground">
                Top {velocity.length} products
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase tracking-wider text-xs font-semibold">
                  <tr>
                    <th className="px-6 py-3.5">Product Name</th>
                    <th className="px-6 py-3.5">Category</th>
                    <th className="px-6 py-3.5 text-center">Unit Price</th>
                    <th className="px-6 py-3.5 text-center">Stock</th>
                    <th className="px-6 py-3.5 text-center">Units Sold</th>
                    <th className="px-6 py-3.5 text-right">Revenue (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {velocity.map((v) => (
                    <tr key={v.productId} className="hover:bg-muted/30 transition-colors">
                      <td className="px-6 py-4 font-semibold text-foreground">
                        {v.productName}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-block px-2 py-0.5 rounded bg-muted text-xs">
                          {v.categoryName}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center font-medium">₹{v.price}</td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`font-semibold text-xs px-2 py-0.5 rounded-full ${
                            v.currentStock === 0
                              ? 'bg-rose-100 text-rose-800'
                              : v.currentStock < 5
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-muted text-foreground'
                          }`}
                        >
                          {v.currentStock}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center font-semibold text-foreground">
                        {v.unitsSold}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-primary">
                        ₹{Number(v.revenue).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Category-Wise Ranking Table */}
          <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-border bg-muted/30 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-foreground">Category-Wise Ranking</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Total products, units sold, and revenue per category
                </p>
              </div>
              <span className="text-xs font-mono bg-muted px-2 py-1 rounded text-muted-foreground">
                {categories.length} categories
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase tracking-wider text-xs font-semibold">
                  <tr>
                    <th className="px-6 py-3.5">Category</th>
                    <th className="px-6 py-3.5 text-center">Products</th>
                    <th className="px-6 py-3.5 text-center">Units Sold</th>
                    <th className="px-6 py-3.5 text-right">Total Revenue (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {categories.map((c) => (
                    <tr key={c.categoryId} className="hover:bg-muted/30 transition-colors">
                      <td className="px-6 py-4 font-semibold text-foreground">{c.categoryName}</td>
                      <td className="px-6 py-4 text-center font-medium">{c.productCount}</td>
                      <td className="px-6 py-4 text-center font-semibold">{c.totalUnitsSold}</td>
                      <td className="px-6 py-4 text-right font-bold text-primary">
                        ₹{Number(c.totalRevenue).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
