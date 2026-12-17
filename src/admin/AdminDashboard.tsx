import { useAdminAccess } from '../hooks/useAdminAccess'
import { allRows } from '../utils/paginate'

import { useCallback, useRef, useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  Ban,
  Clock,
  LayoutGrid,
  List,
  LogOut,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Users,
  Bell,
  CheckCheck,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../utils/supabase'
import { formatPeso } from '../utils/checkout'

type AdminOrder = {
  id: string
  order_reference: string
  user_id: string
  customer_name: string
  customer_email: string
  customer_contact: string
  delivery_method: string
  delivery_address: Record<string, string> | null
  payment_method: string
  subtotal: number | string
  delivery_fee: number | string
  total: number | string
  status: string
  created_at: string
  confirmed_at: string | null
  preparing_at: string | null
  ready_at: string | null
  completed_at: string | null
  cancelled_at: string | null
  cancellation_reason: string | null
  cancelled_by: string | null
  order_items: Array<{
    product_id: string | null
    product_name: string
    price: number | string
    quantity: number
  }>
}

type AdminProduct = {
  id: string
  name: string
  description: string
  price: number | string
  category: string
  notes: string[]
  tone: string
  image: string | null
  stock_quantity: number | null
  is_active: boolean
  created_at: string
  updated_at: string
}

type AdminSection = 'overview' | 'orders' | 'products'
type OrderView = 'table' | 'kanban'
type ProductFormData = {
  name: string
  description: string
  price: string
  category: string
  notes: string
  tone: string
  image: string
  stock_quantity: string
  is_active: boolean
}

const EMPTY_PRODUCT_FORM: ProductFormData = {
  name: '',
  description: '',
  price: '',
  category: '',
  notes: '',
  tone: 'rose',
  image: '',
  stock_quantity: '0',
  is_active: true,
}

type StockFeedback = {
  type: 'success' | 'error'
  message: string
}

type AdminNotification = {
  id: string
  order_id: string
  order_reference: string
  event_type: 'new_order' | 'status_changed' | 'cancelled'
  title: string
  message: string
  is_read: boolean
  created_at: string
}

const ORDER_STATUSES = [
  'Order Placed',
  'Confirmed',
  'Preparing',
  'Ready for Pickup',
  'Out for Delivery',
  'Completed',
  'Cancelled',
]

function getStockStatus(quantity: number) {
  if (quantity <= 0) {
    return { label: 'Out of Stock', className: 'out' }
  }

  if (quantity <= 5) {
    return { label: 'Low Stock', className: 'low' }
  }

  return { label: 'In Stock', className: 'available' }
}

function getNextOrderStatus(order: AdminOrder) {
  switch (order.status) {
    case 'Order Placed':
      return 'Confirmed'
    case 'Confirmed':
      return 'Preparing'
    case 'Preparing':
      return order.delivery_method === 'store-pickup'
        ? 'Ready for Pickup'
        : 'Out for Delivery'
    case 'Ready for Pickup':
    case 'Out for Delivery':
      return 'Completed'
    default:
      return null
  }
}

function getStatusClass(status: string) {
  return status.toLowerCase().replaceAll(' ', '-')
}

function formatDate(value: string | null) {
  if (!value) return '—'
  return new Date(value).toLocaleString()
}

export default function AdminDashboard() {
  const { user, authLoading, authError, retrySession, logout } = useAuth()
  const id = !authLoading && !authError ? user?.id : undefined
  if (authLoading) return <main className="admin-loading" role="status">Restoring session…</main>
  if (authError) return <main className="admin-loading">{authError}<button onClick={retrySession}>Retry</button></main>
  if (!user) return <Navigate to="/login" replace state={{ from: '/admin' }} />
  return <AccessGate key={id} user={user} logout={logout} />
}

type AdminProps = { user: NonNullable<ReturnType<typeof useAuth>['user']>; logout: () => Promise<boolean> }

function AccessGate(props: AdminProps) {
  const access = useAdminAccess(props.user.id)
  const navigate = useNavigate()
  if (access === 'checking') return <main className="admin-loading" role="status">Checking administrator access…</main>
  if (access !== 'granted') return <main className="admin-access-denied">
    <ShieldCheck size={42} />
    <h1>{access === 'failed' ? 'Access check failed' : 'Access Denied'}</h1>
    {access === 'failed' && <button className="admin-button" onClick={() => location.reload()}>Retry</button>}
    <button className="admin-button" onClick={() => navigate('/')}>Return to Store</button>
  </main>
  return <Dashboard {...props} />
}

function Dashboard({ user, logout }: AdminProps) {
  const navigate = useNavigate()
  const [adminLoading, setAdminLoading] = useState(true)
  const requests = useRef({ orders: 0, products: 0 })
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [ordersLoading, setOrdersLoading] = useState(false)

  const [products, setProducts] = useState<AdminProduct[]>([])
  const [productsLoading, setProductsLoading] = useState(false)

  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({})
  const [savingProductId, setSavingProductId] = useState<string | null>(null)
  const [stockFeedback, setStockFeedback] = useState<Record<string, StockFeedback>>({})

  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [productSearch, setProductSearch] = useState('')
  const [productForm, setProductForm] =
    useState<ProductFormData>(EMPTY_PRODUCT_FORM)
  const [original, setOriginal] = useState<AdminProduct | null>(null)
  const [editingProductId, setEditingProductId] = useState<string | null>(null)
  const [showProductForm, setShowProductForm] = useState(false)
  const [savingProduct, setSavingProduct] = useState(false)
  const [productFormError, setProductFormError] = useState('')
  const [productFormSuccess, setProductFormSuccess] = useState('')
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null)
  const [activeSection, setActiveSection] = useState<AdminSection>('overview')
  const [orderView, setOrderView] = useState<OrderView>('table')
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)
  const [orderFeedback, setOrderFeedback] = useState('')
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null)
  const [notifications, setNotifications] = useState<AdminNotification[]>([])
  const [notificationError,setNotificationError] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [notificationsLoading, setNotificationsLoading] = useState(false)


  const loadOrders = useCallback(async () => {
    setOrdersLoading(true)

    try {
      const request = ++requests.current.orders
      const data = await allRows((from, to) => supabase
        .from('orders')
        .select(`
          id,
          order_reference,
          user_id,
          customer_name,
          customer_email,
          customer_contact,
          delivery_method,
          delivery_address,
          payment_method,
          subtotal,
          delivery_fee,
          total,
          status,
          created_at,
          confirmed_at,
          preparing_at,
          ready_at,
          completed_at,
          cancelled_at,
          cancellation_reason,
          cancelled_by,
          order_items (
            product_id,
            product_name,
            price,
            quantity
          )
        `)
        .order('created_at', { ascending: false })
        .order('id').range(from, to))
      if (request !== requests.current.orders) return

      setOrders((data ?? []) as unknown as AdminOrder[])
    } finally {
      setOrdersLoading(false)
    }
  }, [])

  const loadProducts = useCallback(async () => {
    setProductsLoading(true)

    try {
      const request = ++requests.current.products
      const data = await allRows((from, to) => supabase
        .from('products')
        .select(`
          id,
          name,
          description,
          price,
          category,
          notes,
          tone,
          image,
          stock_quantity,
          is_active,
          created_at,
          updated_at
        `)
        .order('created_at', { ascending: false })
        .order('id').range(from, to))
      if (request !== requests.current.products) return

      const loadedProducts = (data ?? []) as AdminProduct[]
      setProducts(loadedProducts)

      const initialDrafts: Record<string, string> = {}

      loadedProducts.forEach((product) => {
        initialDrafts[product.id] = String(product.stock_quantity ?? 0)
      })

      setStockDrafts(initialDrafts)
      setStockFeedback({})
    } finally {
      setProductsLoading(false)
    }
  }, [])

  const refreshOrders = async () => {
    setLoadError('')
    setOrderFeedback('')

    try {
      await loadOrders()
    } catch (error) {
      console.error('Unable to refresh orders:', error)
      setLoadError(
        `Unable to refresh orders: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    }
  }

  useEffect(() => {
    let active = true
    const ids = requests.current
    const initial = window.setTimeout(() => void Promise.all([loadOrders(), loadProducts()])
      .catch(() => { if (active) setLoadError('Some dashboard data could not be loaded. Please refresh.') })
      .finally(() => { if (active) setAdminLoading(false) }), 0)
    return () => { active = false; window.clearTimeout(initial); ids.orders++; ids.products++ }
  }, [loadOrders, loadProducts])

  useEffect(() => {
    let active = true
    const loadNotifications = async () => {
      setNotificationsLoading(true)

      try {
      const { data, error } = await supabase
        .from('admin_notifications')
        .select(
          'id, order_id, order_reference, event_type, title, message, is_read, created_at'
        )
        .eq('admin_user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error

      if (active) {
        setNotifications((previous) => {
          const incoming = data ?? []
          const incomingIds = new Set(incoming.map((item) => item.id))

          return [
            ...incoming,
            ...previous.filter((item) => !incomingIds.has(item.id)),
          ]
            .sort(
              (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
            )
            .slice(0, 50)
        })

        setNotificationError('')
      }
      } catch {
        if (active) setNotificationError('Notifications unavailable. Refresh to retry.')
      } finally {
        if (active) setNotificationsLoading(false)
      }
    }

    const channel = supabase
      .channel(`admin-notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'admin_notifications',
          filter: `admin_user_id=eq.${user.id}`,
        },
        (payload) => {
          const newNotification =
            payload.new as AdminNotification

          setNotifications((previous) => [
            newNotification,
            ...previous.filter(
              (item) => item.id !== newNotification.id
            ),
          ].slice(0, 50))
        }
      )
      .subscribe()

    void loadNotifications()

    return () => {
      active = false
      void supabase.removeChannel(channel)
    }
  }, [user.id])
  

  const unreadNotificationCount = notifications.filter(
    (notification) => !notification.is_read
  ).length
  
  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase()

    return orders.filter((order) => {
      const matchesSearch =
        !term ||
        order.order_reference.toLowerCase().includes(term) ||
        order.customer_name.toLowerCase().includes(term) ||
        order.customer_email.toLowerCase().includes(term)

      const matchesStatus =
        statusFilter === 'All' || order.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [orders, search, statusFilter])

  const filteredProducts = useMemo(() => {
    const term = productSearch.trim().toLowerCase()

    return products.filter((product) => {
      return (
        !term ||
        product.name.toLowerCase().includes(term) ||
        product.category.toLowerCase().includes(term)
      )
    })
  }, [products, productSearch])

  const totalSales = orders
    .filter((order) => order.status !== 'Cancelled')
    .reduce((sum, order) => sum + Number(order.total), 0)

  const customerCount = new Set(
    orders.map((order) => order.user_id)
  ).size

  const pendingOrders = orders.filter(
    (order) => order.status === 'Order Placed'
  ).length

  const updateStockDraft = (productId: string, value: string) => {
    if (value !== '' && !/^\d+$/.test(value)) return

    setStockDrafts((previous) => ({
      ...previous,
      [productId]: value,
    }))

    setStockFeedback((previous) => {
      const updated = { ...previous }
      delete updated[productId]
      return updated
    })
  }

  const adjustStockDraft = (productId: string, amount: number) => {
    const currentValue = stockDrafts[productId] ?? '0'
    const currentQuantity = Number(currentValue || 0)
    const nextQuantity = Math.max(0, currentQuantity + amount)

    updateStockDraft(productId, String(nextQuantity))
  }

  const saveStock = async (product: AdminProduct) => {
    const draft = stockDrafts[product.id] ?? '0'

    if (!/^\d+$/.test(draft)) {
      setStockFeedback((previous) => ({
        ...previous,
        [product.id]: {
          type: 'error',
          message: 'Enter a valid whole number.',
        },
      }))
      return
    }

    const quantity = Number(draft)

    if (!Number.isSafeInteger(quantity) || quantity < 0) {
      setStockFeedback((previous) => ({
        ...previous,
        [product.id]: {
          type: 'error',
          message: 'Enter a valid non-negative stock quantity.',
        },
      }))
      return
    }

    if (quantity === (product.stock_quantity ?? 0)) {
      setStockFeedback((previous) => ({
        ...previous,
        [product.id]: {
          type: 'success',
          message: 'Stock is already up to date.',
        },
      }))
      return
    }

    setSavingProductId(product.id)

    setStockFeedback((previous) => {
      const updated = { ...previous }
      delete updated[product.id]
      return updated
    })

    try {
      const update = supabase.from('products').update({ stock_quantity: quantity }).eq('id', product.id)
      const { data, error } = await (product.stock_quantity == null
        ? update.is('stock_quantity', null) : update.eq('stock_quantity', product.stock_quantity))
        .select('id, stock_quantity')
        .single()

      if (error || !data) throw Error('Stock changed or access denied. Refresh before saving.')

      setProducts((previous) =>
        previous.map((item) =>
          item.id === product.id
            ? { ...item, stock_quantity: data.stock_quantity }
            : item
        )
      )

      setStockDrafts((previous) => ({
        ...previous,
        [product.id]: String(data.stock_quantity ?? 0),
      }))

      setStockFeedback((previous) => ({
        ...previous,
        [product.id]: {
          type: 'success',
          message: 'Stock updated successfully.',
        },
      }))
    } catch (error) {
      console.error('Unable to update product stock:', error)

      const message =
        error instanceof Error ? error.message : String(error)

      setStockFeedback((previous) => ({
        ...previous,
        [product.id]: {
          type: 'error',
          message: `Update failed: ${message}`,
        },
      }))
    } finally {
      setSavingProductId(null)
    }
  }

  const openAddProductForm = () => {
    setEditingProductId(null)
    setProductForm(EMPTY_PRODUCT_FORM)
    setProductFormError('')
    setProductFormSuccess('')
    setShowProductForm(true)
  }

  const openEditProductForm = (product: AdminProduct) => {
    setOriginal(product)
    setEditingProductId(product.id)
    setProductForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      category: product.category,
      notes: product.notes.join(', '),
      tone: product.tone,
      image: product.image ?? '',
      stock_quantity: String(product.stock_quantity ?? 0),
      is_active: product.is_active,
    })
    setProductFormError('')
    setProductFormSuccess('')
    setShowProductForm(true)
  }

  const closeProductForm = () => {
    setShowProductForm(false)
    setEditingProductId(null)
    setProductForm(EMPTY_PRODUCT_FORM)
    setProductFormError('')
  }

  const saveProduct = async () => {
    const name = productForm.name.trim()
    const description = productForm.description.trim()
    const category = productForm.category.trim()
    const price = Number(productForm.price)
    const stock = Number(productForm.stock_quantity)

    if (!name || !description || !category) {
      setProductFormError('Please complete the required product fields.')
      return
    }

    if (!['rose','amber','sage','lilac','sand','blush'].includes(productForm.tone)) {
      setProductFormError('Choose rose, amber, sage, lilac, sand or blush.')
      return
    }
    if (productForm.image.trim() && !/^(?:\/(?![/\\])|https:\/\/[^/\s]+)/i.test(productForm.image.trim())) {
      setProductFormError('Use a local /images/ path or an HTTPS image URL.')
      return
    }
    if (!/^\d+(?:\.\d{1,2})?$/.test(productForm.price) || !Number.isSafeInteger(Math.round(price*100)) || price <= 0) {
      setProductFormError('Use a positive price with at most two decimal places.')
      return
    }

    if (
      !/^\d+$/.test(productForm.stock_quantity) ||
      !Number.isSafeInteger(stock)
    ) {
      setProductFormError('Stock must be a valid non-negative whole number.')
      return
    }

    setSavingProduct(true)
    setProductFormError('')
    setProductFormSuccess('')

    const productData = {
      name,
      description,
      price,
      category,
      notes: productForm.notes
        .split(',')
        .map((note) => note.trim())
        .filter(Boolean),
      tone: productForm.tone,
      image: productForm.image.trim() || null,
      stock_quantity: stock,
      is_active: productForm.is_active,
    }

    try {
      if (editingProductId) {
        if (!original) throw Error('Refresh and reopen this product.')
        const update = supabase.from('products').update(productData).eq('id', editingProductId)
        if (original.updated_at) update.eq('updated_at', original.updated_at)
        if (original.stock_quantity == null) update.is('stock_quantity', null)
        else update.eq('stock_quantity', original.stock_quantity)
        const { error } = await update.select('id').single()

        if (error) throw error
      } else {
        const slug = name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')

        const id = `${slug || 'product'}-${Date.now().toString(36)}`

        const { error } = await supabase
          .from('products')
          .insert({ id, ...productData })

        if (error) throw error
      }

      await loadProducts().catch(() => setLoadError('Saved. Refresh to see the latest catalog.'))

      setProductFormSuccess(
        editingProductId
          ? 'Product updated successfully.'
          : 'Product added successfully.'
      )
      setShowProductForm(false)
      setEditingProductId(null)
      setProductForm(EMPTY_PRODUCT_FORM)
    } catch (error) {
      console.error('Unable to save product:', error)
      setProductFormError(
        error instanceof Error ? error.message : 'Unable to save product.'
      )
    } finally {
      setSavingProduct(false)
    }
  }

  const deleteProduct = async (product: AdminProduct) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"? This action cannot be undone.`
    )

    if (!confirmed) return

    setDeletingProductId(product.id)
    setProductFormError('')
    setProductFormSuccess('')

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', product.id).select('id').single()

      if (error) throw error

      setProducts((previous) =>
        previous.filter((item) => item.id !== product.id)
      )

      setStockDrafts((previous) => {
        const updated = { ...previous }
        delete updated[product.id]
        return updated
      })

      setProductFormSuccess('Product deleted successfully.')
    } catch (error) {
      console.error('Unable to delete product:', error)
      setProductFormError(
        error instanceof Error ? error.message : 'Unable to delete product.'
      )
    } finally {
      setDeletingProductId(null)
    }
  }

  const updateOrderStatus = async (order: AdminOrder) => {
    const nextStatus = getNextOrderStatus(order)

    if (!nextStatus) return

    const confirmed = window.confirm(
      `Move order ${order.order_reference} from "${order.status}" to "${nextStatus}"?`
    )

    if (!confirmed) return

    setUpdatingOrderId(order.id)
    setOrderFeedback('')
    setLoadError('')

    try {
      const { error } = await supabase.rpc('update_order_status', {
        p_order_id: order.id,
        p_new_status: nextStatus,
      })

      if (error) throw error

      await loadOrders().catch(() => setLoadError('Updated. Refresh to view changes.'))
      setOrderFeedback(
        `${order.order_reference} updated to ${nextStatus}.`
      )
    } catch (error) {
      console.error('Unable to update order status:', error)

      setOrderFeedback(
        `Status update failed: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    } finally {
      setUpdatingOrderId(null)
    }
  }

  const cancelOrder = async (order: AdminOrder) => {
    if (!['Order Placed', 'Confirmed'].includes(order.status)) {
      setOrderFeedback('This order is no longer eligible for cancellation.')
      return
    }

    const reason = window.prompt(
      `Enter the cancellation reason for ${order.order_reference} (maximum 500 characters):`
    )

    if (reason === null) return

    const trimmedReason = reason.trim()

    if (!trimmedReason) {
      setOrderFeedback('Cancellation reason is required.')
      return
    }

    if (trimmedReason.length > 500) {
      setOrderFeedback('Cancellation reason must not exceed 500 characters.')
      return
    }

    const confirmed = window.confirm(
      `Cancel order ${order.order_reference}?\n\nThe purchased stock will be restored.`
    )

    if (!confirmed) return

    setUpdatingOrderId(order.id)
    setOrderFeedback('')
    setLoadError('')

    try {
      const { error } = await supabase.rpc('cancel_order', {
        p_order_id: order.id,
        p_reason: trimmedReason,
      })

      if (error) throw error

      await Promise.all([loadOrders(), loadProducts()]).catch(() => setLoadError('Cancelled. Refresh to view changes.'))
      setOrderFeedback(
        `${order.order_reference} was cancelled. Stock has been restored.`
      )
    } catch (error) {
      console.error('Unable to cancel order:', error)

      setOrderFeedback(
        `Cancellation failed: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    } finally {
      setUpdatingOrderId(null)
    }
  }

  const handleLogout = async () => {
    const success = await logout()

    if (success) {
      navigate('/login', { replace: true })
    }
  }

  const renderOrderActions = (order: AdminOrder) => {
    const nextStatus = getNextOrderStatus(order)
    const canCancel = ['Order Placed', 'Confirmed'].includes(order.status)
    const isUpdating = updatingOrderId !== null

    return (
      <div className="admin-order-actions">
        {nextStatus && (
          <button
            type="button"
            className="admin-button"
            onClick={() => void updateOrderStatus(order)}
            disabled={isUpdating}
          >
            <ArrowRight size={15} />
            {isUpdating ? 'Updating...' : `Move to ${nextStatus}`}
          </button>
        )}

        {canCancel && (
          <button
            type="button"
            className="admin-cancel-button"
            onClick={() => void cancelOrder(order)}
            disabled={isUpdating}
          >
            <Ban size={15} />
            Cancel Order
          </button>
        )}
      </div>
    )
  }

  const renderOrderDetails = (order: AdminOrder) => (
    <div className="admin-order-details">
      <div className="admin-detail-grid">
        <div className="admin-detail-card">
          <strong>Customer Email</strong>
          <p>{order.customer_email}</p>
        </div>

        <div className="admin-detail-card">
          <strong>Contact Number</strong>
          <p>{order.customer_contact}</p>
        </div>

        <div className="admin-detail-card">
          <strong>Order Date</strong>
          <p>{formatDate(order.created_at)}</p>
        </div>

        <div className="admin-detail-card">
          <strong>Delivery Method</strong>
          <p>
            {order.delivery_method === 'home-delivery'
              ? 'Home Delivery'
              : 'Store Pickup'}
          </p>
        </div>

        <div className="admin-detail-card">
          <strong>Payment Method</strong>
          <p>
            {order.payment_method === 'cash-on-delivery'
              ? 'Cash on Delivery'
              : order.payment_method}
          </p>
        </div>

        <div className="admin-detail-card">
          <strong>Subtotal</strong>
          <p>{formatPeso(Number(order.subtotal))}</p>
        </div>

        <div className="admin-detail-card">
          <strong>Delivery Fee</strong>
          <p>{formatPeso(Number(order.delivery_fee))}</p>
        </div>
      </div>

      {order.delivery_address && (
        <div className="admin-address">
          <strong>Delivery Address</strong>

          <div className="admin-address-grid">
            {([
              ['Recipient', 'fullName'],
              ['Contact Number', 'contactNumber'],
              ['Region', 'region'],
              ['Province', 'province'],
              ['City / Municipality', 'city'],
              ['Barangay', 'barangay'],
              ['Street / House Number', 'street'],
              ['Landmark', 'landmark'],
              ['Instructions', 'instructions'],
            ] as const).map(([label, key]) => {
              const value = order.delivery_address?.[key]

              return value ? (
                <div className="admin-address-field" key={key}>
                  <span>{label}</span>
                  <p>{value}</p>
                </div>
              ) : null
            })}
          </div>
        </div>
      )}

      <div className="admin-items">
        <strong>Purchased Products</strong>

        {order.order_items.map((item, index) => (
          <div
            className="admin-product-row"
            key={`${item.product_id ?? 'item'}-${index}`}
          >
            <div>
              <strong>{item.product_name}</strong>
              <span>Quantity: {item.quantity}</span>
            </div>

            <strong>
              {formatPeso(Number(item.price) * item.quantity)}
            </strong>
          </div>
        ))}
      </div>

      <div className="admin-order-final-total">
        <span>Final Total</span>
        <strong>{formatPeso(Number(order.total))}</strong>
      </div>

      <div className="admin-order-timeline">
        <strong>Order Timeline</strong>

        {[
          ['Order Placed', order.created_at],
          ['Confirmed', order.confirmed_at],
          ['Preparing', order.preparing_at],
          [
            order.delivery_method === 'store-pickup'
              ? 'Ready for Pickup'
              : 'Out for Delivery',
            order.ready_at,
          ],
          ['Completed', order.completed_at],
          ['Cancelled', order.cancelled_at],
        ].map(([label, date]) => (
          <div className="admin-timeline-row" key={label}>
            <span>{label}</span>
            <span>{formatDate(date)}</span>
          </div>
        ))}
      </div>

      {order.status === 'Cancelled' && (
        <div className="admin-cancellation-details">
          <strong>Cancellation Details</strong>
          <p>
            <b>Reason:</b> {order.cancellation_reason || 'Not provided'}
          </p>
          <p>
            <b>Cancelled:</b> {formatDate(order.cancelled_at)}
          </p>
        </div>
      )}

      {renderOrderActions(order)}
    </div>
  )

  if (adminLoading) return <main className="admin-loading" role="status">Loading dashboard…</main>

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span>ALT</span>
          <small>PERFUME</small>
        </div>

        <div className="admin-sidebar-label">MANAGEMENT</div>

        <button
          className={`admin-nav-item ${activeSection === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveSection('overview')}
        >
          <Activity size={18} />
          <span>Overview</span>
        </button>

        <button
          className={`admin-nav-item ${activeSection === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveSection('orders')}
        >
          <ShoppingBag size={18} />
          <span>Orders</span>
        </button>

        <button
          className={`admin-nav-item ${activeSection === 'products' ? 'active' : ''}`}
          onClick={() => setActiveSection('products')}
        >
          <Package size={18} />
          <span>Products</span>
        </button>

        <div className="admin-sidebar-bottom">
          <div className="admin-user">
            <ShieldCheck size={20} />
            <div>
              <strong>{user.name}</strong>
              <small>Administrator</small>
            </div>
          </div>

          <button className="admin-logout" onClick={handleLogout}>
            <LogOut size={17} />
            Sign Out
          </button>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div>
            <p className="admin-eyebrow">ALT PERFUME / MANAGEMENT</p>

            <h1>
              {activeSection === 'overview'
                ? 'Dashboard Overview'
                : activeSection === 'orders'
                  ? 'Order Management'
                  : 'Product Management'}
            </h1>

            <p>
              {activeSection === 'overview'
                ? `Welcome back, ${user.name}.`
                : activeSection === 'orders'
                  ? 'Review and manage customer orders.'
                  : 'View and manage your perfume catalog.'}
            </p>
          </div>

          <div className="admin-topbar-actions">
            <div className="admin-notification-wrap">
              <button
                type="button"
                className="admin-notification-button"
                onClick={() => setNotificationsOpen((open) => !open)}
                aria-expanded={notificationsOpen} aria-label="Notifications"
                title="Notifications"
              >
                <Bell size={19} />
                {unreadNotificationCount > 0 && (
                  <span className="admin-notification-count">
                    {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="admin-notification-panel">
                  <div className="admin-notification-header">
                    <div>
                      <strong>Notifications</strong>
                      <small>{unreadNotificationCount} unread</small>
                    </div>

                    <button
                      type="button"
                      disabled={unreadNotificationCount === 0}
                      onClick={async () => {
                        if (!user?.id) return

                        const { error } = await supabase
                          .from('admin_notifications')
                          .update({ is_read: true })
                          .eq('admin_user_id', user.id)
                          .eq('is_read', false)

                        if (error) {
                          setNotificationError('Could not update notifications. Please retry.')
                          return
                        }

                        setNotifications((previous) =>
                          previous.map((item) => ({ ...item, is_read: true }))
                        )
                      }}
                    >
                      <CheckCheck size={15} />
                      Mark all read
                    </button>
                  </div>

                  <div className="admin-notification-list">
                    {notificationError && <p role="alert">{notificationError}</p>}
{notificationsLoading ? (
                      <p className="admin-notification-empty">Loading notifications...</p>
                    ) : notifications.length === 0 ? (
                      <p className="admin-notification-empty">No notifications yet.</p>
                    ) : (
                      notifications.map((notification) => (
                        <button
                          type="button"
                          key={notification.id}
                          className={`admin-notification-item ${notification.is_read ? '' : 'unread'}`}
                          onClick={async () => {
                            if (!user?.id) return

                            if (!notification.is_read) {
                              const { error } = await supabase
                                .from('admin_notifications')
                                .update({ is_read: true })
                                .eq('id', notification.id)
                                .eq('admin_user_id', user.id)

                              if (error) {
                                setNotificationError('Could not update notifications. Please retry.')
                                return
                              }

                              setNotifications((previous) =>
                                previous.map((item) =>
                                  item.id === notification.id
                                    ? { ...item, is_read: true }
                                    : item
                                )
                              )
                            }

                            setActiveSection('orders')
                            setExpandedOrderId(notification.order_id)
                            setNotificationsOpen(false)
                            void refreshOrders()
                          }}
                        >
                          <span className="admin-notification-item-title">
                            {notification.title}
                          </span>
                          <span className="admin-notification-message">
                            {notification.message}
                          </span>
                          <span className="admin-notification-time">
                            {new Date(notification.created_at).toLocaleString()}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              className="admin-refresh"
              onClick={() => {
                if (activeSection === 'orders') {
                  void refreshOrders()
                } else {
                  window.location.reload()
                }
              }}
              title="Refresh dashboard"
            >
              <RefreshCw size={17} />
              Refresh
            </button>
          </div>
        </header>

        {loadError && (
          <div className="admin-error">
            {loadError}
          </div>
        )}

        {/* OVERVIEW */}
        {activeSection === 'overview' && (
          <div className="admin-stats">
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
          </div>
        )}

        {/* ORDERS */}
        {activeSection === 'orders' && (
          <section className="admin-orders-section">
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
          </section>
        )}

        {/* PRODUCTS */}
        {activeSection === 'products' && (
          <section className="admin-orders-section">
            <div className="admin-section-heading">
              <div>
                <h2>Product Catalog</h2>
                <p>Manage products, stock, and availability.</p>
              </div>

              <div className="admin-product-heading-actions">
                <span>{filteredProducts.length} products</span>

                <button
                  type="button"
                  className="admin-stock-save admin-product-add-button"
                  disabled={savingProduct} onClick={openAddProductForm}
                >
                  <Plus size={15} />
                  Add Product
                </button>
              </div>
            </div>


            <div className="admin-order-filters">
              <div className="admin-search">
                <Search size={18} />
                <input
                  type="search"
                  aria-label="Search products" placeholder="Search product or category..."
                  value={productSearch}
                  onChange={(event) => setProductSearch(event.target.value)}
                />
              </div>
            </div>

            {showProductForm && (
              <div className="admin-product-form">
                <div className="admin-product-form-heading">
                  <div>
                    <h3>
                      {editingProductId ? 'Edit Product' : 'Add New Product'}
                    </h3>
                    <p>Enter the product information below.</p>
                  </div>
                </div>

                <div className="admin-product-form-grid">
                  <label>
                    Product Name *
                    <input
                      type="text"
                      value={productForm.name}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          name: event.target.value,
                        }))
                      }
                      placeholder="Enter product name"
                    />
                  </label>

                  <label>
                    Category *
                    <input
                      type="text"
                      value={productForm.category}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          category: event.target.value,
                        }))
                      }
                      placeholder="Enter category"
                    />
                  </label>

                  <label>
                    Price (₱) *
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={productForm.price}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          price: event.target.value,
                        }))
                      }
                      placeholder="Enter price"
                    />
                  </label>

                  <label>
                    Initial Stock *
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={productForm.stock_quantity}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          stock_quantity: event.target.value,
                        }))
                      }
                      placeholder="Enter stock quantity"
                    />
                  </label>

                  <label className="admin-product-form-full">
                    Description *
                    <textarea
                      value={productForm.description}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          description: event.target.value,
                        }))
                      }
                      placeholder="Enter product description"
                      rows={3}
                    />
                  </label>

                  <label>
                    Fragrance Notes
                    <input
                      type="text"
                      value={productForm.notes}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          notes: event.target.value,
                        }))
                      }
                      placeholder="e.g. Rose, Vanilla, Musk"
                    />
                    <small>Separate each note with a comma.</small>
                  </label>

                  <label>
                    Tone
                    <input
                      type="text"
                      value={productForm.tone}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          tone: event.target.value,
                        }))
                      }
                      placeholder="e.g. rose"
                    />
                  </label>

                  <label className="admin-product-form-full">
                    Product Image URL
                    <input
                      type="url"
                      value={productForm.image}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          image: event.target.value,
                        }))
                      }
                      placeholder="https://example.com/product-image.jpg"
                    />
                  </label>

                  <label className="admin-product-form-checkbox">
                    <input
                      type="checkbox"
                      checked={productForm.is_active}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          is_active: event.target.checked,
                        }))
                      }
                    />
                    Active Product
                  </label>
                </div>

                {productFormError && (
                  <div className="admin-product-form-error">
                    {productFormError}
                  </div>
                )}

                <div className="admin-product-form-actions">
                  <button
                    type="button"
                    className="admin-button"
                    onClick={closeProductForm}
                    disabled={savingProduct}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="admin-stock-save"
                    onClick={() => void saveProduct()}
                    disabled={savingProduct}
                  >
                    {savingProduct
                      ? 'Saving...'
                      : editingProductId
                        ? 'Save Changes'
                        : 'Add Product'}
                  </button>
                </div>
              </div>
            )}

            {!showProductForm && productFormError && <p role="alert" className="admin-product-form-error">{productFormError}</p>}
{productFormSuccess && (
              <div className="admin-product-form-success">
                {productFormSuccess}
              </div>
            )}
        
            {productsLoading ? (
              <div className="admin-empty">Loading products...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="admin-empty">No products found.</div>
            ) : (
              <div className="admin-order-list admin-product-list">
                {filteredProducts.map((product) => {
                  const stockValue = stockDrafts[product.id] ?? '0'
                  const currentStock = Number(stockValue || 0)
                  const stockStatus = getStockStatus(currentStock)
                  const isSaving = savingProductId !== null || savingProduct || deletingProductId !== null
                  const hasChanges =
                    stockValue !== String(product.stock_quantity ?? 0)
                  const feedback = stockFeedback[product.id]

                  return (
                    <article
                      className="admin-order-card admin-product-card"
                      key={product.id}
                    >
                      <div className="admin-product-management">
                        <div className="admin-product-info">
                          {product.image ? (
                            <img
                              loading="lazy" width="80" height="80" src={product.image} onError={e => { e.currentTarget.src = "/alt.svg" }}
                              alt={product.name}
                              className="admin-product-image"
                            />
                          ) : (
                            <div className="admin-product-image admin-product-image-placeholder">
                              <Package size={24} />
                            </div>
                          )}

                          <div className="admin-product-details">
                            <strong>{product.name}</strong>
                            <span>{product.category}</span>
                            <span className="admin-product-price">
                              {formatPeso(Number(product.price))}
                            </span>
                            <span className={`admin-product-active ${product.is_active ? 'active' : 'inactive'}`}>
                              {product.is_active ? 'Active Product' : 'Inactive Product'}
                            </span>
                          </div>
                        </div>

                          <div className="admin-product-actions">
                            <button
                              type="button"
                              className="admin-button"
                              disabled={isSaving} onClick={() => openEditProductForm(product)}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="admin-button admin-product-delete-button"
                              onClick={() => void deleteProduct(product)}
                              disabled={isSaving}
                            >
                              {deletingProductId === product.id ? 'Deleting...' : 'Delete'}
                            </button>
                          </div>

                        <div className="admin-stock-management">
                          <div className="admin-stock-heading">
                            <span>Available Stock</span>
                            <span className={`admin-stock-status ${stockStatus.className}`}>
                              {stockStatus.label}
                            </span>
                          </div>

                          <div className="admin-stock-controls">
                            <button
                              type="button"
                              className="admin-stock-adjust"
                              onClick={() => adjustStockDraft(product.id, -1)}
                              disabled={isSaving || currentStock <= 0}
                              aria-label={`Decrease ${product.name} stock`}
                            >
                              <Minus size={16} />
                            </button>

                            <input
                              type="number"
                              min="0"
                              step="1"
                              inputMode="numeric"
                              aria-label={`${product.name} stock quantity`}
                              value={stockValue}
                              onChange={(event) =>
                                updateStockDraft(product.id, event.target.value)
                              }
                              disabled={isSaving}
                            />

                            <button
                              type="button"
                              className="admin-stock-adjust"
                              onClick={() => adjustStockDraft(product.id, 1)}
                              disabled={isSaving}
                              aria-label={`Increase ${product.name} stock`}
                            >
                              <Plus size={16} />
                            </button>
                          </div>

                          <button
                            type="button"
                            className="admin-stock-save"
                            onClick={() => void saveStock(product)}
                            disabled={isSaving || !hasChanges}
                          >
                            {isSaving ? 'Saving...' : 'Save Stock'}
                          </button>

                          {feedback && (
                            <p className={`admin-stock-feedback ${feedback.type}`}>
                              {feedback.message}
                            </p>
                          )}
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}
      </section>
    </main>
  )
}
