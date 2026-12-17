import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateDeliveryFee,
  calculateOrderTotal,
  validateCustomerInformation,
  validateDeliveryAddress,
} from '../src/utils/checkout.ts'
import { filterProductsByBudget } from '../src/utils/quizBudget.ts'
import { allRows } from '../src/utils/paginate.ts'

test('pickup is free and only one-unit deliveries cost ten pesos', () => {
  assert.equal(calculateDeliveryFee('store-pickup', 1), 0)
  assert.equal(calculateDeliveryFee('home-delivery', 1), 10)
  assert.equal(calculateDeliveryFee('home-delivery', 2), 0)
  for (const count of [-1, 0.5, NaN, Infinity])
    assert.throws(() => calculateDeliveryFee('home-delivery', count))
})

test('totals use centavos and reject invalid amounts', () => {
  assert.equal(calculateOrderTotal(0.1, 0.2), 0.3)
  assert.equal(calculateOrderTotal(149.99, 10), 159.99)
  assert.throws(() => calculateOrderTotal(NaN, 10))
})

test('phone validation rejects empty punctuation and accepts local and international formats', () => {
  for (const contactNumber of ['', '---', '()', '09', '12345678901']) {
    assert.ok(validateCustomerInformation({ fullName: 'Test', contactNumber }).contactNumber)
  }
  for (const contactNumber of ['09123456789', '+63 912 345 6789']) {
    assert.deepEqual(validateCustomerInformation({ fullName: 'Test', contactNumber }), {})
  }
})

test('delivery requires all five address fields but pickup only requires contact information', () => {
  const fields = {
    fullName: 'Test',
    contactNumber: '09123456789',
    region: '',
    province: '',
    city: '',
    barangay: '',
    street: '',
    landmark: '',
    instructions: '',
  }
  assert.deepEqual(validateCustomerInformation(fields), {})
  assert.equal(Object.keys(validateDeliveryAddress(fields)).length, 5)
  assert.deepEqual(
    validateDeliveryAddress({
      ...fields,
      region: 'A',
      province: 'B',
      city: 'C',
      barangay: 'D',
      street: 'E',
    }),
    {},
  )
})

test('quiz prices respect the existing inclusive middle range', () => {
  const products = [149, 150, 200, 201].map((price) => ({ price }))
  assert.deepEqual(filterProductsByBudget(products, '₱150–₱200'), products.slice(1, 3))
})

test('paged reads keep the last partial page and propagate failures', async () => {
  const values = Array.from({ length: 1001 }, (_, i) => i)
  assert.deepEqual(
    await allRows(async (start, end) => ({ data: values.slice(start, end + 1), error: null })),
    values,
  )
  await assert.rejects(allRows(async () => ({ data: [], error: Error('offline') })))
})
