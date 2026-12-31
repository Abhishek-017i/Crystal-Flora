'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  ShoppingCart,
  TrendingUp,
  Package,
  AlertTriangle,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import { StatCard } from '@/components/admin/stat-card'
import { fetchStats, StatsResponse } from '@/lib/analytics'

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [productCount, setProductCount] = useState<number>(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadDashboardData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const statsData = await fetchStats()
      setStats(statsData)
      setProductCount((statsData as any)?.productCount ?? 0)
    } catch (err: any) {
      setError(err?.message || 'Failed to load dashboard data')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadDashboardData()
  }, [])

  return (
    <div className="p-4 md:p-8 pt-20 md:pt-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Store Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Overview of your orders, revenue, and top-selling products
          </p>
        </div>
        <button
          onClick={loadDashboardData}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-border bg-card text-foreground hover:bg-muted text-sm font-medium transition-colors w-fit"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="bg-card border border-border rounded-xl p-16 flex flex-col items-center justify-center text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin text-primary mb-3" />
          <p>Loading store overview...</p>
        </div>
      ) : error ? (
        <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-8 text-center text-destructive flex flex-col items-center gap-2">
          <AlertCircle className="w-8 h-8" />
          <p className="font-semibold">{error}</p>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Revenue"
              value={`₹${(stats?.totalRevenue ?? 0).toLocaleString('en-IN')}`}
              icon={TrendingUp}
              color="primary"
              subtitle="Dispatched & delivered orders"
            />
            <StatCard
              title="Total Orders"
              value={stats?.totalOrders ?? 0}
              icon={ShoppingCart}
              color="rose"
              subtitle={`${stats?.pendingOrders ?? 0} orders pending review`}
            />
            <StatCard
              title="Total Products"
              value={productCount}
              icon={Package}
              color="accent"
              subtitle="Items in your catalog"
            />
            <StatCard
              title="Low Stock Alerts"
              value={stats?.lowStockCount ?? 0}
              icon={AlertTriangle}
              color="amber"
              subtitle="Products with remaining stock < 5"
            />
          </div>

          {/* Top Products List */}
          <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-lg font-bold text-foreground">Top Products by Revenue</h3>
                <p className="text-xs text-muted-foreground">
                  Your best-selling handmade pieces
                </p>
              </div>
              <Link
                href="/admin/products"
                className="text-xs text-primary hover:underline font-medium"
              >
                Manage Products →
              </Link>
            </div>

            <div className="divide-y divide-border">
              {(!stats?.topProducts || stats.topProducts.length === 0) ? (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  No product sales recorded yet.
                </p>
              ) : (
                stats.topProducts.slice(0, 8).map((p, idx) => (
                  <div key={p.productId} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 text-center text-xs font-bold text-muted-foreground font-mono shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-foreground truncate">
                          {p.productName}
                        </p>
                        <p className="text-xs text-muted-foreground">{p.categoryName}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-sm text-primary">
                        ₹{Number(p.revenue).toLocaleString('en-IN')}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {p.unitsSold} sold • {p.currentStock} in stock
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
