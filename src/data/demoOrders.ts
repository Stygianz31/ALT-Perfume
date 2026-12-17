import type { Product } from './products'
import type { DeliveryAddress, DeliveryMethod, PaymentMethod } from '../utils/checkout'
import { isRecord, readStored } from '../utils/storage'

export type OrderItem = Product & { quantity: number }
export type Customer = {
  name: string
  email: string
  contactNumber?: string
}

export type DemoOrder = {
  id: string
  date: string
  items: OrderItem[]
  total: number
  status: string
  userId: string
  userEmail: string
  subtotal?: number
  deliveryMethod?: DeliveryMethod
  deliveryFee?: number
  paymentMethod?: PaymentMethod
  customer?: Customer
  deliveryAddress?: DeliveryAddress

  confirmedAt?: string | null
  preparingAt?: string | null
  readyAt?: string | null
  completedAt?: string | null
  cancelledAt?: string | null
  cancellationReason?: string | null
  cancelledBy?: string | null
}

const orderStorageKey = 'alt-orders'

function isOrderItem(value: unknown): value is OrderItem {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    typeof value.price === 'number' &&
    Number.isFinite(value.price) &&
    value.price >= 0 &&
    typeof value.category === 'string' &&
    Array.isArray(value.notes) &&
    value.notes.every((note) => typeof note === 'string') &&
    ['rose', 'amber', 'sage', 'lilac', 'sand', 'blush'].includes(String(value.tone)) &&
    (value.image === undefined || typeof value.image === 'string') &&
    Number.isSafeInteger(value.quantity) &&
    Number(value.quantity) > 0
}

function isDeliveryAddress(value: unknown): value is DeliveryAddress {
  return isRecord(value) &&
    typeof value.fullName === 'string' &&
    typeof value.contactNumber === 'string' &&
    typeof value.region === 'string' &&
    typeof value.province === 'string' &&
    typeof value.city === 'string' &&
    typeof value.barangay === 'string' &&
    typeof value.street === 'string' &&
    typeof value.landmark === 'string' &&
    typeof value.instructions === 'string'
}

function isCustomer(value: unknown): value is Customer {
  return isRecord(value) &&
    typeof value.name === 'string' &&
    typeof value.email === 'string' &&
    (value.contactNumber === undefined || typeof value.contactNumber === 'string')
}

function isDemoOrder(value: unknown): value is DemoOrder {
  if (!isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.date !== 'string' ||
    !Array.isArray(value.items) ||
    !value.items.every(isOrderItem) ||
    typeof value.total !== 'number' ||
    !Number.isFinite(value.total) ||
    typeof value.status !== 'string' ||
    typeof value.userId !== 'string' ||
    typeof value.userEmail !== 'string') {
    return false
  }

  return (value.subtotal === undefined || (typeof value.subtotal === 'number' && Number.isFinite(value.subtotal) && value.subtotal >= 0)) &&
    (value.deliveryFee === undefined || (typeof value.deliveryFee === 'number' && Number.isFinite(value.deliveryFee) && value.deliveryFee >= 0)) &&
    (value.deliveryMethod === undefined || value.deliveryMethod === 'store-pickup' || value.deliveryMethod === 'home-delivery') &&
    (value.paymentMethod === undefined || value.paymentMethod === 'cash-on-delivery' || value.paymentMethod === 'e-wallet' || value.paymentMethod === 'digital-payment') &&
    (value.customer === undefined || isCustomer(value.customer)) &&
    (value.deliveryAddress === undefined || isDeliveryAddress(value.deliveryAddress))
}

function isDemoOrderArray(value: unknown): value is DemoOrder[] {
  return Array.isArray(value) && value.every(isDemoOrder)
}

export function readDemoOrders(): DemoOrder[] {
  return readStored<DemoOrder[]>(orderStorageKey, [], isDemoOrderArray)
}

export function saveDemoOrder(order: DemoOrder): boolean {
  if (!isDemoOrder(order)) {
    console.error('Refusing to save an invalid demo order.')
    return false
  }

  try {
    localStorage.setItem(orderStorageKey, JSON.stringify([order, ...readDemoOrders()]))
    return true
  } catch (error) {
    console.error('Unable to save the demo order in this browser.', error)
    return false
  }
}
