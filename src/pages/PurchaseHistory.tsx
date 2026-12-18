import Skeleton from '../components/Skeleton'
import { useAuth } from '../hooks/useAuth'
import { allRows } from '../utils/paginate'
import { useEffect, useState } from 'react'
import { NavLink, Navigate } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import { readDemoOrders, type DemoOrder } from '../data/demoOrders'
import type { Product } from '../data/products'
import {
  formatPeso,
  type DeliveryAddress,
  type DeliveryMethod,
  type PaymentMethod,
} from '../utils/checkout'
import { supabase } from '../utils/supabase'
import { BackButton } from '../components/BackButton'
import AuthRecoveryScreen from '../components/AuthRecoveryScreen'
import {
  getDeliveryMethodLabel,
  getPaymentMethodLabel,
  displayOrderReference,
  displayOrderStatus,
} from '../utils/orderLabels'

function formatOrderMilestoneDate(value?: string | null) {
  if (!value) return ''

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleString('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function OrderProgress({ order }: { order: DemoOrder }) {
  const isCancelled = displayOrderStatus(order.status) === 'Cancelled'
  const isPickup = order.deliveryMethod === 'store-pickup'

  const steps = [
    { label: 'Order Placed', date: order.date },
    { label: 'Confirmed', date: order.confirmedAt },
    { label: 'Preparing', date: order.preparingAt },
    {
      label: isPickup ? 'Ready for Pickup' : 'Out for Delivery',
      date: order.readyAt,
    },
    { label: 'Completed', date: order.completedAt },
  ]

  const statusIndex: Record<string, number> = {
    'Order Placed': 0,
    Confirmed: 1,
    Preparing: 2,
    'Ready for Pickup': 3,
    'Out for Delivery': 3,
    Completed: 4,
  }

  const currentStep = statusIndex[displayOrderStatus(order.status)] ?? 0

  if (isCancelled) {
    return (
      <section className="order-cancellation" aria-label="Order cancellation details">
        <strong>Order Cancelled</strong>
        {order.cancelledAt && <p>Cancelled on: {formatOrderMilestoneDate(order.cancelledAt)}</p>}
        <p>
          <span>Reason: </span>
          {order.cancellationReason || 'No cancellation reason recorded.'}
        </p>
      </section>
    )
  }

  return (
    <section className="order-progress" aria-label="Order progress">
      <h3>Order Progress</h3>

      <ol className="order-progress-steps">
        {steps.map((step, index) => {
          const isComplete = index <= currentStep
          const milestoneDate = index === 0 ? step.date : formatOrderMilestoneDate(step.date)

          return (
            <li key={step.label} className={isComplete ? 'is-complete' : ''}>
              <span className="order-progress-marker">{isComplete ? '✓' : index + 1}</span>
              <div className="order-progress-info">
                <strong>{step.label}</strong>
                {milestoneDate && <small>{milestoneDate}</small>}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export default function PurchaseHistory() {
  const { user, authLoading, authError, retrySession } = useAuth()

  if (authLoading) {
    return (
      <main>
        <Skeleton />
      </main>
    )
  }

  if (authError) {
    return <AuthRecoveryScreen message={authError} onRetry={retrySession} />
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: '/history' }} />
  }

  return <CustomerOrders key={user.id} userId={user.id} />
}

function CustomerOrders({ userId }: { userId: string }) {
  const [orders, setOrders] = useState<DemoOrder[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let cancelled = false
    let sequence = 0

    const loadOrders = async (showLoading = true) => {
      const request = ++sequence
      if (showLoading) {
        setIsLoading(true)
        setLoadError('')
      }

      const legacyOrders = readDemoOrders().filter((order) => order.userId === userId)

      if (showLoading) setOrders(legacyOrders)

      try {
        const data = await allRows((from, to) =>
          supabase
            .from('orders')
            .select(
              `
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
            confirmed_at,
            preparing_at,
            ready_at,
            completed_at,
            cancelled_at,
            cancellation_reason,
            cancelled_by,
            created_at,
            order_items (
              product_id,
              product_name,
              description,
              price,
              category,
              notes,
              tone,
              image,
              quantity
            )
          `,
            )
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .order('id')
            .range(from, to),
        )

        type SupabaseOrderRow = {
          order_reference: string
          user_id: string
          customer_name: string
          customer_email: string
          customer_contact: string
          delivery_method: DeliveryMethod
          delivery_address: DeliveryAddress | null
          payment_method: PaymentMethod
          subtotal: number | string
          delivery_fee: number | string
          total: number | string
          status: string
          confirmed_at: string | null
          preparing_at: string | null
          ready_at: string | null
          completed_at: string | null
          cancelled_at: string | null
          cancellation_reason: string | null
          cancelled_by: string | null
          created_at: string
          order_items: Array<{
            product_id: string | null
            product_name: string
            description: string
            price: number | string
            category: string
            notes: string[]
            tone: Product['tone']
            image: string | null
            quantity: number
          }>
        }

        const rows = (data ?? []) as unknown as SupabaseOrderRow[]

        const onlineOrders: DemoOrder[] = rows.map((row) => ({
          id: row.order_reference,
          date: new Date(row.created_at).toLocaleString(),
          items: row.order_items.map((item, index) => ({
            id: item.product_id ?? `saved-item-${index}`,
            name: item.product_name,
            description: item.description,
            price: Number(item.price),
            category: item.category,
            notes: item.notes ?? [],
            tone: item.tone,
            ...(item.image ? { image: item.image } : {}),
            quantity: item.quantity,
          })),
          subtotal: Number(row.subtotal),
          deliveryMethod: row.delivery_method,
          deliveryFee: Number(row.delivery_fee),
          paymentMethod: row.payment_method,
          total: Number(row.total),
          customer: {
            name: row.customer_name,
            email: row.customer_email,
            contactNumber: row.customer_contact,
          },
          ...(row.delivery_address ? { deliveryAddress: row.delivery_address } : {}),
          status: row.status,
          confirmedAt: row.confirmed_at,
          preparingAt: row.preparing_at,
          readyAt: row.ready_at,
          completedAt: row.completed_at,
          cancelledAt: row.cancelled_at,
          cancellationReason: row.cancellation_reason,
          cancelledBy: row.cancelled_by,
          userId: row.user_id,
          userEmail: row.customer_email,
        }))

        if (!cancelled && request === sequence) {
          setLoadError('')
          const onlineIds = new Set(onlineOrders.map((order) => order.id))
          const remainingLegacyOrders = legacyOrders.filter((order) => !onlineIds.has(order.id))

          setOrders([...onlineOrders, ...remainingLegacyOrders])
        }
      } catch (error) {
        console.error('Unable to load purchase history:', error)

        if (!cancelled && request === sequence) {
          setLoadError('We could not load your online purchase history. Please try again.')
        }
      } finally {
        if (!cancelled && request === sequence) {
          setIsLoading(false)
        }
      }
    }

    const orderChannel = supabase
      .channel(`purchase-history-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          if (!cancelled) {
            void loadOrders(false)
          }
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED' && !cancelled) void loadOrders(false)
      })
    const reload = () => {
      if (!document.hidden) void loadOrders(false)
    }
    window.addEventListener('online', reload)
    document.addEventListener('visibilitychange', reload)
    void loadOrders()

    return () => {
      cancelled = true
      window.removeEventListener('online', reload)
      document.removeEventListener('visibilitychange', reload)
      void supabase.removeChannel(orderChannel)
    }
  }, [userId, retryCount])

  return (
    <main className="page">
      <div className="purchase-history-toolbar">
        <BackButton fallbackTo="/account" />
      </div>

      <header className="page-heading">
        <p className="eyebrow">YOUR ORDERS</p>
        <h1>Purchase History</h1>
      </header>

      {isLoading && <Skeleton />}

      {loadError && (
        <div className="checkout-error" role="alert">
          <p>{loadError}</p>
          <button
            type="button"
            className="back-button"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Try Again
          </button>
        </div>
      )}

      {!isLoading && orders.length > 0 && (
        <div className="order-list">
          {orders.map((order) => (
            <article className="order-card" key={order.id}>
              <div className="order-card-head">
                <div>
                  <p>ORDER</p>
                  <strong>{displayOrderReference(order.id)}</strong>
                </div>
                <div>
                  <p>DATE</p>
                  <strong>{order.date}</strong>
                </div>
                <span>{displayOrderStatus(order.status)}</span>
              </div>

              <OrderProgress order={order} />

              <div className="order-products">
                {order.items.map((item, index) => (
                  <div key={`${item.name}-${index}`}>
                    <span>{item.name}</span>
                    <strong>Qty {item.quantity}</strong>
                  </div>
                ))}
              </div>

              <div className="order-history-details">
                <div>
                  <span>Customer</span>
                  <strong>{order.customer?.name ?? order.userEmail}</strong>
                </div>
                <div>
                  <span>Delivery method</span>
                  <strong>{getDeliveryMethodLabel(order.deliveryMethod)}</strong>
                </div>
                <div>
                  <span>Delivery fee</span>
                  <strong>
                    {order.deliveryFee === undefined
                      ? 'Not recorded'
                      : order.deliveryFee === 0
                        ? 'FREE (₱0)'
                        : formatPeso(order.deliveryFee)}
                  </strong>
                </div>
                <div>
                  <span>Payment method</span>
                  <strong>{getPaymentMethodLabel(order.paymentMethod)}</strong>
                </div>
                <div>
                  <span>Product subtotal</span>
                  <strong>{formatPeso(order.subtotal ?? order.total)}</strong>
                </div>
                <div>
                  <span>Total quantity</span>
                  <strong>{order.items.reduce((sum, item) => sum + item.quantity, 0)}</strong>
                </div>
              </div>

              {order.deliveryAddress && (
                <p className="order-history-address">
                  Delivery address:{' '}
                  {[
                    order.deliveryAddress.fullName,
                    order.deliveryAddress.contactNumber,
                    order.deliveryAddress.region,
                    order.deliveryAddress.province,
                    order.deliveryAddress.city,
                    order.deliveryAddress.barangay,
                    order.deliveryAddress.street,
                    order.deliveryAddress.landmark,
                    order.deliveryAddress.instructions,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              )}

              <div className="order-total">
                <span>Final total</span>
                <strong>{formatPeso(order.total)}</strong>
              </div>
            </article>
          ))}
        </div>
      )}

      {!isLoading && !loadError && orders.length === 0 && (
        <div className="empty-state">
          <ShoppingBag />
          <h2>You haven't placed any orders yet.</h2>
          <p>Find a fragrance that feels like you.</p>
          <NavLink className="primary-button" to="/shop">
            Start Shopping
          </NavLink>
        </div>
      )}
    </main>
  )
}
