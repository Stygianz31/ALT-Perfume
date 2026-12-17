import { SINGLE_DELIVERY_FEE } from '../constants.ts'
export type DeliveryMethod = 'store-pickup' | 'home-delivery'
export type PaymentMethod = 'cash-on-delivery' | 'e-wallet' | 'digital-payment'

export type DeliveryAddress = {
  fullName: string
  contactNumber: string
  region: string
  province: string
  city: string
  barangay: string
  street: string
  landmark: string
  instructions: string
}

export type DeliveryAddressErrors = Partial<Record<keyof DeliveryAddress, string>>
export type CustomerInformation = Pick<DeliveryAddress, 'fullName' | 'contactNumber'>
export type CustomerInformationErrors = Partial<Record<keyof CustomerInformation, string>>

export function calculateDeliveryFee(method: DeliveryMethod, totalQuantity: number): number {
  if (!Number.isSafeInteger(totalQuantity) || totalQuantity < 0) {
    throw new RangeError('Total quantity must be a non-negative safe integer.')
  }
  if (method === 'store-pickup') return 0
  if (method === 'home-delivery') return totalQuantity === 1 ? SINGLE_DELIVERY_FEE : 0
  throw new TypeError('Unsupported delivery method.')
}

export function calculateOrderTotal(subtotal: number, deliveryFee: number): number {
  if (!Number.isFinite(subtotal) || subtotal < 0 || !Number.isFinite(deliveryFee) || deliveryFee < 0) {
    throw new RangeError('Order amounts must be finite, non-negative numbers.')
  }
  return (Math.round(subtotal * 100) + Math.round(deliveryFee * 100)) / 100
}

export function formatPeso(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError('Currency amounts must be finite, non-negative numbers.')
  }

  const formattedAmount = amount.toLocaleString('en-PH', {
    maximumFractionDigits: 2,
  })

  return `\u20B1${formattedAmount}`
}
export function validateCustomerInformation(customer: CustomerInformation): CustomerInformationErrors {
  const errors: CustomerInformationErrors = {}
  if (!customer.fullName.trim()) errors.fullName = 'This field is required.'
  if (!customer.contactNumber.trim()) errors.contactNumber = 'This field is required.'

  const normalizedNumber = customer.contactNumber.replace(/[\s()-]/g, '')
  if (!/^(?:09\d{9}|\+?639\d{9})$/.test(normalizedNumber)) {
    errors.contactNumber = 'Enter a valid Philippine mobile number.'
  }

  return errors
}

export function validateDeliveryAddress(address: DeliveryAddress): DeliveryAddressErrors {
  const errors: DeliveryAddressErrors = { ...validateCustomerInformation(address) }
  const requiredFields: Array<keyof DeliveryAddress> = [
    'region',
    'province',
    'city',
    'barangay',
    'street',
  ]

  for (const field of requiredFields) {
    if (!address[field].trim()) errors[field] = 'This field is required.'
  }

  return errors
}
