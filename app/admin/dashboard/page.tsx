'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  ShoppingCart,
  TrendingUp,
  Store,
  AlertTriangle,
  Zap,
  RotateCcw,
  CheckCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  ExternalLink,
} from 'lucide-react'
import { StatCard } from '@/components/admin/stat-card'
import {
  fetchStats,
  fetchSellerAnalytics,
  runConcurrencySimulator,
  StatsResponse,
  SellerAnalytics,
  SimulatorResult,
} from '@/lib/analytics'

interface AdminProductOption {
  id: string
  name: string
  stock: number
  price: number
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [sellers, setSellers] = useState<SellerAnalytics[]>([])
  const [products, setProducts] = useState<AdminProductOption[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Simulator State
  const [selectedProductId, setSelectedProductId] = useState<string>('')
  const [simBuyers, setSimBuyers] = useState<number>(50)
  const [simLoading, setSimLoading] = useState(false)
  const [simResult, setSimResult] = useState<SimulatorResult | null>(null)
  const [simError, setSimError] = useState<string | null>(null)

  const loadDashboardData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null

      const [statsData, sellersData, prodRes] = await Promise.all([
        fetchStats(),
        fetchSellerAnalytics(),
        fetch('/api/admin/products', {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }),
      ])

      setStats(statsData)
      setSellers(sellersData)

      if (prodRes.ok) {
        const prodData = await prodRes.json()
        setProducts(
          prodData.map((p: any) => ({
            id: p.id,
            name: p.name,
            stock: p.stock,
            price: p.price,
          }))
        )
        // Auto-select a stock=1 product for easy demo
        const demoProd = prodData.find((p: any) => p.stock === 1) || prodData[0]
        if (demoProd) setSelectedProductId(demoProd.id)
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load dashboard data')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadDashboardData()
  }, [])

  const handleRunSimulator = async () => {
    if (!selectedProductId) return
    setSimLoading(true)
    setSimError(null)
    setSimResult(null)

    try {
      const result = await runConcurrencySimulator({
        productId: selectedProductId,
        buyers: Number(simBuyers) || 50,
        quantityEach: 1,
        resetAfter: true,
      })
      setSimResult(result)
      // Refresh stats to reflect any state changes
      loadDashboardData()
    } catch (err: any) {
      setSimError(err?.message || 'Simulator failed to execute')
    } finally {
      setSimLoading(false)
    }
  }

  const maxRevenue = Math.max(
    ...(sellers.map((s) => Number(s.totalRevenue)) || [1]),
    1
  )

  const selectedProduct = products.find((p) => p.id === selectedProductId)

  return (
    <div className="p-4 md:p-8 pt-20 md:pt-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Admin Analytics & Control</h1>
          <p className="text-muted-foreground mt-1">
            Real-time DBMS metrics, PostgreSQL seller revenue analytics, and concurrency simulator
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadDashboardData}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-card text-foreground hover:bg-muted text-sm font-medium transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <Link
            href="/admin/stats"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            <span>View SQL Views</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-card border border-border rounded-xl p-16 flex flex-col items-center justify-center text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin text-primary mb-3" />
          <p>Loading live database metrics...</p>
        </div>
      ) : error ? (
        <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-8 text-center text-destructive flex flex-col items-center gap-2">
          <AlertCircle className="w-8 h-8" />
          <p className="font-semibold">{error}</p>
        </div>
      ) : (
        <>
          {/* P4.1: Wired KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Revenue"
              value={`₹${(stats?.totalRevenue ?? 0).toLocaleString('en-IN')}`}
              icon={TrendingUp}
              color="rose"
              subtitle="All-time gross merchandise value"
            />
            <StatCard
              title="Total Orders"
              value={stats?.totalOrders ?? 0}
              icon={ShoppingCart}
              color="primary"
              subtitle={`${stats?.pendingOrders ?? 0} orders currently pending`}
            />
            <StatCard
              title="Active Sellers"
              value={stats?.sellerCount ?? sellers.length ?? 0}
              icon={Store}
              color="accent"
              subtitle="Distinct vendors in database"
            />
            <StatCard
              title="Low Stock Alerts"
              value={stats?.lowStockCount ?? 0}
              icon={AlertTriangle}
              color="amber"
              subtitle="Products with remaining stock < 5"
            />
          </div>

          {/* P4.2: Visuals Grid (Revenue-by-Seller & Top Products) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue by Seller Bar Chart (CSS-based) */}
            <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div>
                  <h3 className="text-lg font-bold text-foreground">Revenue by Seller</h3>
                  <p className="text-xs text-muted-foreground">
                    Aggregated directly from PostgreSQL view <code>v_seller_revenue</code>
                  </p>
                </div>
                <Link
                  href="/admin/stats"
                  className="text-xs text-primary hover:underline font-medium"
                >
                  View Details →
                </Link>
              </div>

              <div className="space-y-4 pt-2">
                {sellers.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4">No seller data available.</p>
                ) : (
                  sellers.map((s) => {
                    const pct = Math.min(
                      100,
                      Math.max(8, (Number(s.totalRevenue) / maxRevenue) * 100)
                    )
                    return (
                      <div key={s.sellerId} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-foreground">{s.sellerName}</span>
                          <span className="font-bold text-rose-600 dark:text-rose-400">
                            ₹{Number(s.totalRevenue).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-4 overflow-hidden">
                          <div
                            className="bg-rose-500 h-4 rounded-full transition-all duration-700"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{s.totalOrders} total orders</span>
                          <span>{s.totalUnitsSold} units sold</span>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            {/* Top Products List */}
            <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div>
                  <h3 className="text-lg font-bold text-foreground">Top Products by Revenue</h3>
                  <p className="text-xs text-muted-foreground">
                    Ranked via PostgreSQL view <code>v_product_velocity</code>
                  </p>
                </div>
                <Link
                  href="/admin/products"
                  className="text-xs text-primary hover:underline font-medium"
                >
                  Catalog →
                </Link>
              </div>

              <div className="divide-y divide-border">
                {(!stats?.topProducts || stats.topProducts.length === 0) ? (
                  <p className="text-sm text-muted-foreground py-4">No products recorded.</p>
                ) : (
                  stats.topProducts.slice(0, 5).map((p, idx) => (
                    <div key={p.productId} className="py-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="w-6 text-center text-xs font-bold text-muted-foreground font-mono">
                          #{idx + 1}
                        </span>
                        <div>
                          <p className="font-semibold text-sm text-foreground">{p.productName}</p>
                          <p className="text-xs text-muted-foreground">
                            {p.categoryName} • {p.sellerName}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-sm text-foreground">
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
          </div>
        </>
      )}
    </div>
  )
}
