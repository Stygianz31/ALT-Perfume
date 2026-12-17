// Only publish links and merchandising details confirmed by the shop.
export const store: {
  email?: string
  instagram?: string
  facebook?: string
  pickup?: string
  bestSellerIds: string[]
  details: Record<string, { size?: string; top: string; heart: string; base: string }>
} = { bestSellerIds: [], details: {} }
