import Skeleton from '../components/Skeleton'
import { store } from '../store'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useProducts } from '../hooks/useProducts'
import { useRef, useState } from 'react'
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import { Check, Minus, Plus, ShoppingBag, X } from 'lucide-react'
import { type User } from '../context/AuthContext'
import { type DemoOrder } from '../data/demoOrders'

import {
  calculateDeliveryFee,
  calculateOrderTotal,
  formatPeso,
  validateCustomerInformation,
  validateDeliveryAddress,
  type DeliveryAddress,
  type DeliveryAddressErrors,
  type DeliveryMethod,
  type PaymentMethod,
} from '../utils/checkout'
import { readStored, writeStored } from '../utils/storage'
import { supabase } from '../utils/supabase'
import { BackButton } from '../components/BackButton'
import ProductPhoto from '../components/ProductPhoto'
import {
  getDeliveryMethodLabel,
  getPaymentMethodLabel,
  displayOrderReference,
  displayOrderStatus,
} from '../utils/orderLabels'

const emptyDeliveryAddress: DeliveryAddress = {
  fullName: '',
  contactNumber: '',
  region: '',
  province: '',
  city: '',
  barangay: '',
  street: '',
  landmark: '',
  instructions: '',
}

const deliveryAddressFields: Array<{
  key: keyof DeliveryAddress
  label: string
  optional?: boolean
  wide?: boolean
  multiline?: boolean
}> = [
  { key: 'region', label: 'Region' },
  { key: 'province', label: 'Province' },
  { key: 'city', label: 'City / Municipality' },
  { key: 'barangay', label: 'Barangay' },
  { key: 'street', label: 'House Number / Street / Purok', wide: true },
  { key: 'landmark', label: 'Landmark', optional: true },
  {
    key: 'instructions',
    label: 'Additional Delivery Instructions',
    optional: true,
    wide: true,
    multiline: true,
  },
]

function OrderConfirmation({ order }: { order: DemoOrder }) {
  const address = order.deliveryAddress
  const totalQuantity = order.items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <main className="page checkout-confirmation">
      <BackButton fallbackTo="/cart" />
      <header className="checkout-confirmation-heading">
        <Check aria-hidden="true" />
        <p className="eyebrow">ORDER CONFIRMATION</p>
        <h1>Order Placed Successfully!</h1>
        <p>
          Thank you for shopping with [alt]! Your order details are securely saved and available in
          Purchase History across your devices. We appreciate your purchase.
        </p>
      </header>
      <div className="checkout-confirmation-grid">
        <section className="checkout-confirmation-card">
          <h2>Order details</h2>
          <dl>
            <div>
              <dt>Reference</dt>
              <dd>{displayOrderReference(order.id)}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>{order.date}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{displayOrderStatus(order.status)}</dd>
            </div>
          </dl>
        </section>
        <section className="checkout-confirmation-card">
          <h2>Customer</h2>
          <dl>
            <div>
              <dt>Name</dt>
              <dd>{order.customer?.name ?? order.userEmail}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{order.customer?.email ?? order.userEmail}</dd>
            </div>
            {order.customer?.contactNumber && (
              <div>
                <dt>Contact number</dt>
                <dd>{order.customer.contactNumber}</dd>
              </div>
            )}
          </dl>
        </section>
        <section className="checkout-confirmation-card">
          <h2>Ordered products</h2>
          <p className="confirmation-quantity">Total quantity: {totalQuantity}</p>
          <div className="confirmation-products">
            {order.items.map((item, index) => (
              <div className="confirmation-product" key={`${item.id}-${index}`}>
                <div className="confirmation-product-image">
                  <ProductPhoto product={item} />
                </div>
                <div>
                  <strong>{item.name}</strong>
                  <p>
                    Qty {item.quantity} ·{' '}
                    {order.subtotal ===
                    order.items.reduce(
                      (total, line) => total + Math.round(line.price * 100) * line.quantity,
                      0,
                    ) /
                      100
                      ? formatPeso(item.price) + ' each'
                      : 'See final total below'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="checkout-confirmation-card">
          <h2>Delivery</h2>
          <dl>
            <div>
              <dt>Method</dt>
              <dd>{getDeliveryMethodLabel(order.deliveryMethod)}</dd>
            </div>
            {order.deliveryMethod === 'home-delivery' && address ? (
              <div className="confirmation-address">
                <dt>Address</dt>
                <dd>
                  {[
                    address.fullName,
                    address.contactNumber,
                    address.region,
                    address.province,
                    address.city,
                    address.barangay,
                    address.street,
                    address.landmark,
                    address.instructions,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </dd>
              </div>
            ) : (
              <div>
                <dt>Pickup location</dt>
                <dd>{store.pickup ?? 'Confirm the pickup point with the store before travelling.'}</dd>
              </div>
            )}
          </dl>
        </section>
        <section className="checkout-confirmation-card checkout-confirmation-total">
          <h2>Payment and total</h2>
          <dl>
            <div>
              <dt>Product subtotal</dt>
              <dd>{formatPeso(order.subtotal ?? order.total)}</dd>
            </div>
            <div>
              <dt>Delivery fee</dt>
              <dd>
                {order.deliveryFee === undefined
                  ? 'Not recorded'
                  : order.deliveryFee === 0
                    ? 'FREE (₱0)'
                    : formatPeso(order.deliveryFee)}
              </dd>
            </div>
            <div>
              <dt>Payment method</dt>
              <dd>{getPaymentMethodLabel(order.paymentMethod)}</dd>
            </div>
            <div className="confirmation-final-total">
              <dt>Final total</dt>
              <dd>{formatPeso(order.total)}</dd>
            </div>
          </dl>
        </section>
      </div>
      <div className="checkout-confirmation-actions">
        <NavLink className="primary-button" to="/shop">
          Continue Shopping
        </NavLink>
        <NavLink className="back-button" to="/history" state={{ from: '/cart' }}>
          View Purchase History
        </NavLink>
      </div>
    </main>
  )
}

export default function CartPage() {
  const { user, authLoading, authError, retrySession } = useAuth()
  if (authLoading)
    return (
      <main>
        <Skeleton />
      </main>
    )
  return (
    <CartPageContent
      key={user?.id ?? 'guest'}
      user={user}
      authError={authError}
      retrySession={retrySession}
    />
  )
}

function CartPageContent({
  user,
  authError,
  retrySession,
}: {
  user: User | null
  authError: string | null
  retrySession: () => void
}) {
  const { items, count, remove, updateQuantity, subtotal, clear } = useCart()
  const navigate = useNavigate()
  const { refresh, loading, error: catalogError } = useProducts()
  const blocked =
    loading || Boolean(catalogError) || items.some((item) => item.quantity > (item.stock_quantity ?? 0))
  const pendingKey = 'alt-unconfirmed-' + user?.id
  const [uncertain, setUncertain] = useState(() =>
    readStored(pendingKey, false, (v): v is boolean => typeof v === 'boolean'),
  )
  const [params, setParams] = useSearchParams()
  const checkoutOpen = Boolean(user && items.length && params.has('step'))
  const [review, setReview] = useState('')
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('store-pickup')
  const paymentMethod: PaymentMethod = 'cash-on-delivery'
  const [deliveryAddress, setDeliveryAddress] = useState<DeliveryAddress>(() => ({
    ...emptyDeliveryAddress,
    fullName: user?.name ?? '',
  }))
  const [addressErrors, setAddressErrors] = useState<DeliveryAddressErrors>({})
  const [checkoutError, setCheckoutError] = useState('')
  const [completedOrder, setCompletedOrder] = useState<DemoOrder | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submissionInProgressRef = useRef(false)
  const deliveryFee = calculateDeliveryFee(deliveryMethod, count)
  const total = calculateOrderTotal(subtotal, deliveryFee)
  const customerErrors = validateCustomerInformation(deliveryAddress)
  const checkoutValidationErrors =
    deliveryMethod === 'home-delivery' ? validateDeliveryAddress(deliveryAddress) : customerErrors
  const snapshot = JSON.stringify([
    items.map(({ id, price, quantity }) => [id, price, quantity]),
    deliveryAddress,
    deliveryMethod,
  ])
  const confirming = checkoutOpen && params.get('step') === 'confirm' && review === snapshot
  const canPlaceOrder =
    !blocked && !uncertain && Boolean(user) && !authError && items.length > 0 && !isSubmitting

  const openCheckout = () => {
    if (!items.length) return
    if (authError) {
      setCheckoutError(authError)
      return
    }
    if (!user) {
      navigate('/login', { state: { from: '/cart' } })
      return
    }
    setParams({ step: 'details' })
  }

  const updateDeliveryAddress = (field: keyof DeliveryAddress, value: string) => {
    setDeliveryAddress((current) => ({ ...current, [field]: value }))
    setAddressErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
    setCheckoutError('')
  }

  const placeOrder = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (submissionInProgressRef.current || !canPlaceOrder) return
    if (!items.length) return

    if (authError) {
      setCheckoutError(authError)
      return
    }

    if (!user) {
      navigate('/login', { state: { from: '/cart' } })
      return
    }

    const errors = checkoutValidationErrors
    setAddressErrors(errors)

    if (Object.keys(errors).length) {
      setCheckoutError('Please complete the required customer and delivery details.')
      return
    }

    if (!confirming) {
      setReview(snapshot)
      setCheckoutError('')
      setParams({ step: 'confirm' })
      return
    }
    submissionInProgressRef.current = true
    setIsSubmitting(true)
    setCheckoutError('')

    let sent = false
    try {
      const latest = await refresh()
      if (
        !latest ||
        items.some((item) => {
          const product = latest.find((p) => p.id === item.id)
          return (
            !product || item.quantity > (product.stock_quantity ?? 0) || product.price !== item.price
          )
        })
      ) {
        setCheckoutError('Stock or prices may have changed. Review your cart before placing the order.')
        return
      }
      const { data: current, error: sessionError } = await supabase.auth.getSession()
      if (sessionError || current.session?.user.id !== user.id) {
        setCheckoutError('Your session changed. Please sign in again.')
        return
      }
      const savedAddress: DeliveryAddress | undefined =
        deliveryMethod === 'home-delivery'
          ? {
              fullName: deliveryAddress.fullName.trim(),
              contactNumber: deliveryAddress.contactNumber.trim(),
              region: deliveryAddress.region.trim(),
              province: deliveryAddress.province.trim(),
              city: deliveryAddress.city.trim(),
              barangay: deliveryAddress.barangay.trim(),
              street: deliveryAddress.street.trim(),
              landmark: deliveryAddress.landmark.trim(),
              instructions: deliveryAddress.instructions.trim(),
            }
          : undefined

      if (readStored(pendingKey, false, (v): v is boolean => typeof v === 'boolean')) {
        setUncertain(true)
        return
      }
      sent = true
      writeStored(pendingKey, true)
      const { data, error, status } = await supabase.rpc('create_order', {
        p_items: items.map((item) => ({
          id: item.id,
          quantity: item.quantity,
        })),
        p_delivery_method: deliveryMethod,
        p_customer_name: deliveryAddress.fullName.trim(),
        p_customer_contact: deliveryAddress.contactNumber.trim(),
        p_delivery_address: savedAddress ?? null,
      })

      if (error && status >= 400 && status < 500 && status !== 408) {
        writeStored(pendingKey, false)
        setCheckoutError('Order declined. Check your details and current stock.')
        void refresh()
        return
      }
      if (error) throw error

      const created = Array.isArray(data) ? data[0] : null

      if (
        !created ||
        !created.created_order_id ||
        !created.created_order_reference ||
        !created.created_at ||
        !Number.isFinite(Date.parse(created.created_at)) ||
        [created.subtotal, created.delivery_fee, created.total].some(
          (v) => v == null || !Number.isFinite(Number(v)) || Number(v) < 0,
        )
      ) {
        throw new Error('The order was not saved correctly.')
      }

      const order: DemoOrder = {
        id: created.created_order_reference,
        date: new Date(created.created_at).toLocaleString(),
        items: items.map((item) => ({
          ...item,
          notes: [...item.notes],
        })),
        subtotal: Number(created.subtotal),
        deliveryMethod,
        deliveryFee: Number(created.delivery_fee),
        paymentMethod,
        total: Number(created.total),
        customer: {
          name: deliveryAddress.fullName.trim(),
          email: user.email,
          contactNumber: deliveryAddress.contactNumber.trim(),
        },
        ...(savedAddress ? { deliveryAddress: savedAddress } : {}),
        status: 'Order Placed',
        userId: user.id,
        userEmail: user.email,
      }

      writeStored(pendingKey, false)
      setParams({}, { replace: true })
      setCompletedOrder(order)
      void refresh()
      clear()
    } catch {
      if (sent) setUncertain(true)
      else setCheckoutError('Unable to verify your order. Please check your connection.')
    } finally {
      submissionInProgressRef.current = false
      setIsSubmitting(false)
    }
  }

  if (completedOrder) return <OrderConfirmation order={completedOrder} />

  return (
    <main className="page cart-page">
      <ol className="steps">
        {['Cart', 'Details', 'Confirm'].map((step, i) => (
          <li
            key={step}
            aria-current={i === (confirming ? 2 : checkoutOpen ? 1 : 0) ? 'step' : undefined}
          >
            {i + 1} · {step}
          </li>
        ))}
      </ol>
      {!checkoutOpen && <BackButton />}
      <header className="page-heading">
        <p className="eyebrow">YOUR SELECTION</p>
        <h1>Shopping Cart</h1>
      </header>
      {authError && (
        <p className="checkout-error" role="alert">
          {authError}{' '}
          <button type="button" className="back-button" onClick={retrySession}>
            Retry session
          </button>
        </p>
      )}
      {uncertain && (
        <div className="checkout-error" role="alert">
          We cannot confirm your last order. Check{' '}
          <NavLink to="/history">
            <u>Purchase History</u>
          </NavLink>{' '}
          before trying again.
          <button
            type="button"
            className="back-button"
            onClick={() => {
              setUncertain(false)
              writeStored(pendingKey, false)
            }}
          >
            I checked and no order was placed
          </button>
        </div>
      )}
      {catalogError && (
        <p role="alert">
          {catalogError} <button onClick={() => void refresh()}>Retry</button>
        </p>
      )}
      {loading && <p role="status">Checking stock…</p>}
      {items.length ? (
        <>
          <div className={`cart-layout${checkoutOpen ? ' cart-layout--checkout' : ''}`}>
            <div className="cart-items">
              {items.map((item) => (
                <article className="cart-item" key={item.id}>
                  <div className="cart-thumb">
                    <ProductPhoto product={item} />
                  </div>
                  <div className="cart-item-content">
                    <div className="cart-item-info">
                      <h2>{item.name}</h2>
                      <p>{item.description}</p>
                      {!loading && item.quantity > (item.stock_quantity ?? 0) && (
                        <p className="form-error" role="alert">
                          {item.stock_quantity
                            ? 'Only ' + item.stock_quantity + ' left. Reduce quantity.'
                            : 'Unavailable. Remove this item to continue.'}
                        </p>
                      )}
                      <strong>{formatPeso(item.price)}</strong>
                    </div>
                    <div className="quantity-control">
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        aria-label="Decrease quantity"
                      >
                        <Minus />
                      </button>

                      <span className="quantity" key={item.quantity} aria-live="polite">
                        {item.quantity}
                      </span>

                      <button
                        type="button"
                        disabled={isSubmitting || item.quantity >= (item.stock_quantity ?? 0)}
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        aria-label="Increase quantity"
                      >
                        <Plus />
                      </button>
                    </div>
                  </div>
                  <button
                    className="remove-button"
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => remove(item.id)}
                    aria-label="Remove item"
                  >
                    <X />
                  </button>
                </article>
              ))}
            </div>
            {!checkoutOpen && (
              <aside className="order-summary cart-summary">
                <h2>Cart Summary</h2>
                <div>
                  <span>Total units</span>
                  <strong>{count}</strong>
                </div>
                <div className="summary-total">
                  <span>Product subtotal</span>
                  <strong>{formatPeso(subtotal)}</strong>
                </div>
                <p>Choose your delivery and payment options at checkout.</p>
                <button
                  className="primary-button full"
                  onClick={openCheckout}
                  disabled={blocked || uncertain || Boolean(authError) || isSubmitting}
                >
                  Continue to Checkout
                </button>
              </aside>
            )}
          </div>
          {checkoutOpen && (
            <form className="checkout-layout" onSubmit={placeOrder} noValidate>
              <div className="checkout-details">
                <BackButton
                  className="checkout-back"
                  label={confirming ? 'Edit details' : 'Back to Cart'}
                  disabled={isSubmitting}
                  onBack={() => {
                    setParams(confirming ? { step: 'details' } : {})
                    setCheckoutError('')
                  }}
                />
                {confirming ? (
                  <section className="checkout-section">
                    <h2>Review your details</h2>
                    <p>
                      {deliveryAddress.fullName} · {deliveryAddress.contactNumber}
                    </p>
                    <p>
                      {deliveryMethod === 'home-delivery'
                        ? deliveryAddressFields
                            .map((field) => deliveryAddress[field.key])
                            .filter(Boolean)
                            .join(', ')
                        : 'Store pickup'}
                    </p>
                    <p>
                      Pay in cash {deliveryMethod === 'home-delivery' ? 'on delivery' : 'at pickup'}.
                    </p>
                  </section>
                ) : (
                  <>
                    <fieldset className="checkout-section" disabled={isSubmitting}>
                      <legend>Delivery method</legend>
                      <div className="checkout-choice-list">
                        <label className="checkout-choice">
                          <input
                            type="radio"
                            name="deliveryMethod"
                            value="store-pickup"
                            checked={deliveryMethod === 'store-pickup'}
                            onChange={() => {
                              setDeliveryMethod('store-pickup')
                              setAddressErrors({})
                              setCheckoutError('')
                            }}
                          />
                          <span>
                            <span className="checkout-choice-title">
                              Store Pickup{' '}
                              <span className="checkout-badge checkout-badge--free">FREE</span>
                            </span>
                            <span className="checkout-choice-description">
                              No delivery address is required.{' '}
                              {store.pickup ??
                                'Confirm the pickup point with the store before travelling.'}
                            </span>
                          </span>
                        </label>
                        <label className="checkout-choice">
                          <input
                            type="radio"
                            name="deliveryMethod"
                            value="home-delivery"
                            checked={deliveryMethod === 'home-delivery'}
                            onChange={() => {
                              setDeliveryMethod('home-delivery')
                              setCheckoutError('')
                            }}
                          />
                          <span>
                            <span className="checkout-choice-title">Home Delivery</span>
                            <span className="checkout-choice-description">
                              {count === 1
                                ? '₱10 delivery for one unit.'
                                : 'Free delivery for two or more units.'}
                            </span>
                          </span>
                        </label>
                      </div>
                    </fieldset>
                    <fieldset className="checkout-section" disabled={isSubmitting}>
                      <legend>Customer information</legend>
                      <div className="checkout-form-grid">
                        {(
                          [
                            { key: 'fullName', label: 'Full Name', type: 'text', autoComplete: 'name' },
                            {
                              key: 'contactNumber',
                              label: 'Contact Number',
                              type: 'tel',
                              autoComplete: 'tel',
                            },
                          ] as const
                        ).map((field) => {
                          const error = addressErrors[field.key]
                          const fieldId = `customer-${field.key}`
                          const errorId = `${fieldId}-error`
                          return (
                            <label className="checkout-field" key={field.key} htmlFor={fieldId}>
                              <span>{field.label}</span>
                              <input
                                id={fieldId}
                                type={field.type}
                                inputMode={field.key === 'contactNumber' ? 'tel' : undefined}
                                autoComplete={field.autoComplete}
                                placeholder={
                                  field.key === 'contactNumber'
                                    ? '09XXXXXXXXX or +639XXXXXXXXX'
                                    : undefined
                                }
                                required
                                aria-required="true"
                                aria-invalid={Boolean(error)}
                                aria-describedby={error ? errorId : undefined}
                                value={deliveryAddress[field.key]}
                                onChange={(event) =>
                                  updateDeliveryAddress(field.key, event.target.value)
                                }
                              />
                              {error && (
                                <span className="checkout-field-error" id={errorId}>
                                  {error}
                                </span>
                              )}
                            </label>
                          )
                        })}
                      </div>
                    </fieldset>
                    {deliveryMethod === 'home-delivery' && (
                      <fieldset className="checkout-section" disabled={isSubmitting}>
                        <legend>Delivery address</legend>
                        <div className="checkout-form-grid">
                          {deliveryAddressFields.map((field) => {
                            const error = addressErrors[field.key]
                            const fieldId = `delivery-${field.key}`
                            const errorId = `${fieldId}-error`
                            return (
                              <label
                                className={`checkout-field${field.wide ? ' checkout-field--wide' : ''}`}
                                key={field.key}
                                htmlFor={fieldId}
                              >
                                <span>
                                  {field.label}
                                  {field.optional && <em>Optional</em>}
                                </span>
                                {field.multiline ? (
                                  <textarea
                                    id={fieldId}
                                    value={deliveryAddress[field.key]}
                                    onChange={(event) =>
                                      updateDeliveryAddress(field.key, event.target.value)
                                    }
                                    aria-invalid={Boolean(error)}
                                    aria-describedby={error ? errorId : undefined}
                                  />
                                ) : (
                                  <input
                                    id={fieldId}
                                    type="text"
                                    placeholder={
                                      field.key === 'street'
                                        ? 'Example: House No. 12, Roxas Street'
                                        : `Enter ${field.label.toLowerCase()}`
                                    }
                                    required={!field.optional}
                                    aria-required={!field.optional}
                                    value={deliveryAddress[field.key]}
                                    onChange={(event) =>
                                      updateDeliveryAddress(field.key, event.target.value)
                                    }
                                    aria-invalid={Boolean(error)}
                                    aria-describedby={error ? errorId : undefined}
                                  />
                                )}
                                {error && (
                                  <span className="checkout-field-error" id={errorId}>
                                    {error}
                                  </span>
                                )}
                              </label>
                            )
                          })}
                        </div>
                      </fieldset>
                    )}
                    <fieldset className="checkout-section" disabled={isSubmitting}>
                      <legend>Payment method</legend>
                      <div className="checkout-choice-list">
                        <label className="checkout-choice">
                          <input
                            type="radio"
                            name="paymentMethod"
                            value="cash-on-delivery"
                            checked={paymentMethod === 'cash-on-delivery'}
                            readOnly
                          />
                          <span>
                            <span className="checkout-choice-title">
                              Cash on Delivery{' '}
                              <span className="checkout-badge checkout-badge--available">Available</span>
                            </span>
                            <span className="checkout-choice-description">
                              {deliveryMethod === 'store-pickup'
                                ? 'Pay in cash at pickup.'
                                : 'Pay in cash when your order arrives.'}
                            </span>
                          </span>
                        </label>
                        <label className="checkout-choice checkout-choice--soon">
                          <input type="radio" name="paymentMethod" value="e-wallet" disabled />
                          <span>
                            <span className="checkout-choice-title">
                              E-Wallet{' '}
                              <span className="checkout-badge checkout-badge--soon">Available soon</span>
                            </span>
                            <span className="checkout-choice-description">GCash · Maya</span>
                          </span>
                        </label>
                        <label className="checkout-choice checkout-choice--soon">
                          <input type="radio" name="paymentMethod" value="digital-payment" disabled />
                          <span>
                            <span className="checkout-choice-title">
                              Digital Payment{' '}
                              <span className="checkout-badge checkout-badge--soon">Available soon</span>
                            </span>
                            <span className="checkout-choice-description">
                              Online payment options are not enabled.
                            </span>
                          </span>
                        </label>
                      </div>
                    </fieldset>
                  </>
                )}
                <p className="checkout-privacy">
                  Your order details will be available in Purchase History after checkout.
                </p>
                {checkoutError && (
                  <p className="checkout-error" role="alert">
                    {checkoutError}
                  </p>
                )}
                {!user && !checkoutError && (
                  <p className="checkout-hint" role="status">
                    Please log in to place your order.
                  </p>
                )}
                {user &&
                  items.length > 0 &&
                  Object.keys(checkoutValidationErrors).length > 0 &&
                  !checkoutError && (
                    <p className="checkout-hint" role="status">
                      Complete the required customer and delivery information to place your order.
                    </p>
                  )}
              </div>
              <aside className="order-summary checkout-summary">
                <h2>Order Summary</h2>
                <div>
                  <span>Product subtotal</span>
                  <strong>{formatPeso(subtotal)}</strong>
                </div>
                <div>
                  <span>Delivery method</span>
                  <strong>{getDeliveryMethodLabel(deliveryMethod)}</strong>
                </div>
                <div>
                  <span>Delivery fee</span>
                  <strong>{deliveryFee === 0 ? 'FREE (₱0)' : formatPeso(deliveryFee)}</strong>
                </div>
                <div>
                  <span>Payment method</span>
                  <strong>{getPaymentMethodLabel(paymentMethod)}</strong>
                </div>
                <div className="summary-total">
                  <span>Final total</span>
                  <strong>{formatPeso(total)}</strong>
                </div>
                <button
                  className="primary-button full"
                  type="submit"
                  disabled={!canPlaceOrder}
                  aria-busy={isSubmitting}
                >
                  {isSubmitting ? 'Placing Order...' : confirming ? 'Place Order' : 'Review order'}
                </button>
              </aside>
            </form>
          )}
        </>
      ) : (
        <div className="empty-state">
          <ShoppingBag />
          <h2>Your cart is empty</h2>
          <p>Discover a scent that feels like you.</p>
          <NavLink className="primary-button" to="/shop">
            Explore the Shop
          </NavLink>
        </div>
      )}
    </main>
  )
}
