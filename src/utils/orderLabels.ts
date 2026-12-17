import { type DeliveryMethod, type PaymentMethod } from '../utils/checkout'
export function getDeliveryMethodLabel(method?: DeliveryMethod) {
  if (method === 'store-pickup') return 'Store Pickup'
  if (method === 'home-delivery') return 'Home Delivery'
  return 'Not recorded'
}

export function getPaymentMethodLabel(method?: PaymentMethod) {
  if (method === 'cash-on-delivery') return 'Cash on Delivery'
  if (method === 'e-wallet') return 'E-Wallet'
  if (method === 'digital-payment') return 'Digital Payment'
  return 'Not recorded'
}

export function displayOrderReference(reference: string) {
  return reference.replace(/^ALT-DEMO-/i, 'ALT-')
}

export function displayOrderStatus(status: string) {
  return /demo|demonstration/i.test(status) ? 'Order Placed' : status
}

