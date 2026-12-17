import { Activity, Package, ShoppingBag, Users } from 'lucide-react'
import { formatPeso } from '../utils/checkout'
import type { DashboardModel } from './AdminDashboard'

export default function Stats({ orders, totalSales, customerCount, pendingOrders }: Pick<DashboardModel, 'orders' | 'totalSales' | 'customerCount' | 'pendingOrders'>) {
  return (<div className="admin-stats">
            <article className="admin-stat-card">
              <div className="admin-stat-icon">
                <ShoppingBag size={20} />
              </div>
              <p>Total Orders</p>
              <h2>{orders.length}</h2>
              <small>All recorded orders</small>
            </article>

            <article className="admin-stat-card">
              <div className="admin-stat-icon">
                <Activity size={20} />
              </div>
              <p>Total Sales</p>
              <h2>{formatPeso(totalSales)}</h2>
              <small>Excludes cancelled orders</small>
            </article>

            <article className="admin-stat-card">
              <div className="admin-stat-icon">
                <Users size={20} />
              </div>
              <p>Customers</p>
              <h2>{customerCount}</h2>
              <small>Unique customer accounts</small>
            </article>

            <article className="admin-stat-card">
              <div className="admin-stat-icon">
                <Package size={20} />
              </div>
              <p>Pending Orders</p>
              <h2>{pendingOrders}</h2>
              <small>Orders placed</small>
            </article>
          </div>)
}
