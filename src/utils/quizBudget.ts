const lowerBudgetBoundary = 150
const upperBudgetBoundary = 200

const budgetRanges = [
  { label: 'Under ₱150', includes: (price: number) => price < lowerBudgetBoundary },
  { label: '₱150–₱200', includes: (price: number) => price >= lowerBudgetBoundary && price <= upperBudgetBoundary },
  { label: '₱200+', includes: (price: number) => price > upperBudgetBoundary },
] as const

export const quizBudgetOptions = budgetRanges.map(({ label }) => label)

export function filterProductsByBudget<T extends { price?: unknown }>(
  products: readonly T[],
  selectedBudget: string | undefined,
): T[] {
  const range = budgetRanges.find(({ label }) => label === selectedBudget)
  if (!range) return []

  return products.filter(({ price }) =>
    typeof price === 'number' && Number.isFinite(price) && range.includes(price))
}
