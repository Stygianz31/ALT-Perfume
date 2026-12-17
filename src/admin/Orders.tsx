import { Clock, LayoutGrid, List, Package, Search, Truck } from 'lucide-react'
import { formatPeso } from '../utils/checkout'
import type { DashboardModel } from './AdminDashboard'

export default function Orders({ ordersLoading, search, setSearch, statusFilter, setStatusFilter, orderView, setOrderView, orderFeedback, expandedOrderId, setExpandedOrderId, filteredOrders, renderOrderDetails, getStatusClass, formatDate, ORDER_STATUSES }: Pick<DashboardModel, 'ordersLoading' | 'search' | 'setSearch' | 'statusFilter' | 'setStatusFilter' | 'orderView' | 'setOrderView' | 'orderFeedback' | 'expandedOrderId' | 'setExpandedOrderId' | 'filteredOrders' | 'renderOrderDetails' | 'getStatusClass' | 'formatDate' | 'ORDER_STATUSES'>) {
  return (<section className="admin-orders-section">
            <div className="admin-section-heading">
              <div>
                <h2>Customer Orders</h2>
                <p>Track, update, and manage customer orders.</p>
              </div>
              <span>{filteredOrders.length} orders</span>
            </div>

            <div className="admin-order-filters">
              <div className="admin-search">
                <Search size={18} />
                <input
                  type="search"
                  aria-label="Search orders" placeholder="Search order or customer..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <select
                aria-label="Order status" value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="All">All statuses</option>
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              <div className="admin-view-toggle">
                <button
                  type="button"
                  className={orderView === 'table' ? 'active' : ''}
                  onClick={() => setOrderView('table')}
                  title="Table view"
                >
                  <List size={17} />
                  Table
                </button>

                <button
                  type="button"
                  className={orderView === 'kanban' ? 'active' : ''}
                  onClick={() => setOrderView('kanban')}
                  title="Kanban view"
                >
                  <LayoutGrid size={17} />
                  Board
                </button>
              </div>
            </div>

            {orderFeedback && (
              <div className="admin-order-feedback" role="status">
                {orderFeedback}
              </div>
            )}

            {ordersLoading ? (
              <div className="admin-empty">Loading orders...</div>
            ) : filteredOrders.length === 0 ? (
              <div className="admin-empty">No orders found.</div>
            ) : orderView === 'table' ? (
              <div className="admin-order-list">
                {filteredOrders.map((order) => {
                  const isExpanded = expandedOrderId === order.id

                  return (
                    <article className="admin-order-card" key={order.id}>
                      <button
                        type="button"
                        className="admin-order-summary"
                        onClick={() =>
                          setExpandedOrderId(isExpanded ? null : order.id)
                        }
                        aria-expanded={isExpanded}
                      >
                        <div>
                          <strong>{order.order_reference}</strong>
                          <span>{order.customer_name}</span>
                          <small>{formatDate(order.created_at)}</small>
                        </div>

                        <div className="admin-order-summary-right">
                          <strong>{formatPeso(Number(order.total))}</strong>
                          <span className={`admin-order-status ${getStatusClass(order.status)}`}>
                            {order.status}
                          </span>
                        </div>
                      </button>

                      {isExpanded && renderOrderDetails(order)}
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="admin-kanban">
                {ORDER_STATUSES.map((status) => {
                  const statusOrders = filteredOrders.filter(
                    (order) => order.status === status
                  )

                  return (
                    <section className="admin-kanban-column" key={status}>
                      <div className="admin-kanban-heading">
                        <div>
                          <span className={`admin-kanban-dot ${getStatusClass(status)}`} />
                          <strong>{status}</strong>
                        </div>
                        <span>{statusOrders.length}</span>
                      </div>

                      {statusOrders.length === 0 ? (
                        <p className="admin-kanban-empty">No orders</p>
                      ) : (
                        statusOrders.map((order) => (
                          <article className="admin-kanban-card" key={order.id}>
                            <strong>{order.order_reference}</strong>
                            <span>{order.customer_name}</span>
                            <span className="admin-kanban-date">
                              <Clock size={13} />
                              {new Date(order.created_at).toLocaleDateString()}
                            </span>
                            <strong>{formatPeso(Number(order.total))}</strong>

                            <span className="admin-kanban-delivery">
                              {order.delivery_method === 'home-delivery' ? (
                                <Truck size={14} />
                              ) : (
                                <Package size={14} />
                              )}
                              {order.delivery_method === 'home-delivery'
                                ? 'Home Delivery'
                                : 'Store Pickup'}
                            </span>

                            <button
                              type="button"
                              className="admin-kanban-details"
                              onClick={() =>
                                setExpandedOrderId(
                                  expandedOrderId === order.id ? null : order.id
                                )
                              }
                            >
                              {expandedOrderId === order.id
                                ? 'Hide Details'
                                : 'View Details'}
                            </button>

                            {expandedOrderId === order.id && (
                              <div className="admin-kanban-expanded">
                                {renderOrderDetails(order)}
                              </div>
                            )}
                          </article>
                        ))
                      )}
                    </section>
                  )
                })}
              </div>
            )}
          </section>)
}
