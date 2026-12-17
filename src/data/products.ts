export type Product = {
  id: string
  name: string
  description: string
  price: number
  category: string
  notes: string[]
  tone: 'rose' | 'amber' | 'sage' | 'lilac' | 'sand' | 'blush'
  image?: string
  stock_quantity?: number | null
}

export const products: Product[] = [
  { id: 'bare-v', name: 'Bare V', description: 'Sweet • Floral • Soft', price: 150, category: 'Sweet', notes: ['Sweet', 'Floral', 'Soft'], tone: 'amber', image: '/images/products/BareV.jpg' },
  { id: 'eclaire', name: 'Eclaire', description: 'Sweet • Floral • Soft', price: 150, category: 'Sweet', notes: ['Sweet', 'Floral', 'Soft'], tone: 'rose', image: '/images/products/Eclaire.jpg' },
  { id: 'eternity', name: 'Eternity', description: 'Fresh • Clean • Invigorating', price: 150, category: 'Fresh', notes: ['Clean', 'Fresh', 'Citrus'], tone: 'sand', image: '/images/products/Eternity.jpg' },
  { id: 'hboz', name: 'HBOZ', description: 'Woody • Bold • Sophisticated', price: 150, category: 'Woody', notes: ['Woody', 'Dark', 'Bold'], tone: 'sand', image: '/images/products/Hboz.jpg' },
  { id: 'lc-black', name: 'LC Black', description: 'Woody • Warm • Mysterious', price: 150, category: 'Woody', notes: ['Woody', 'Warm', 'Bold'], tone: 'sand', image: '/images/products/LCblack.jpg' },
  { id: 'pl-sport', name: 'PL Sport', description: 'Fresh • Clean • Invigorating', price: 150, category: 'Fresh', notes: ['Clean', 'Fresh', 'Citrus'], tone: 'sage', image: '/images/products/PLsport.jpg' },
  { id: 'victus', name: 'Victus', description: 'Woody • Bold • Sophisticated', price: 150, category: 'Woody', notes: ['Woody', 'Dark', 'Bold'], tone: 'rose', image: '/images/products/Victus.jpg' },
  { id: 'bad-boy', name: 'Bad Boy', description: 'Woody • Bold • Sophisticated', price: 150, category: 'Woody', notes: ['Woody', 'Dark', 'Bold'], tone: 'sage', image: '/images/products/badboy.jpg' },
  { id: 'ck-one', name: 'CK One', description: 'Fresh • Clean • Invigorating', price: 150, category: 'Fresh', notes: ['Clean', 'Fresh', 'Citrus'], tone: 'lilac', image: '/images/products/ckone_calvinK.jpg' },
  { id: 'eros', name: 'Eros', description: 'Woody • Bold • Sophisticated', price: 150, category: 'Woody', notes: ['Woody', 'Warm', 'Bold'], tone: 'sage', image: '/images/products/eros.jpg' },
  { id: 'scandal', name: 'Scandal', description: 'Floral • Soft • Graceful', price: 150, category: 'Floral', notes: ['Floral', 'Light', 'Garden'], tone: 'rose', image: '/images/products/scandal.jpg' },
  { id: 'sweet-candy', name: 'Sweet Candy', description: 'Sweet • Floral • Elegant', price: 150, category: 'Sweet', notes: ['Sweet', 'Floral', 'Soft'], tone: 'blush', image: '/images/products/sweetcandy.jpg' },
  { id: 'meow', name: 'Meow', description: "Women's EDP • 85 ml • Sweet • Floral • Playful", price: 150, category: 'Sweet', notes: ['Sweet', 'Floral', 'Playful'], tone: 'blush', image: '/images/products/meow.jpg' },
  { id: 'lc-white', name: 'LC White', description: "Men's EDP • 85 ml • Fresh • Clean • Refined", price: 150, category: 'Fresh', notes: ['Fresh', 'Clean', 'Refined'], tone: 'sand', image: '/images/products/LCwhite.jpg' },
  { id: 'marshmallow', name: 'Marshmallow', description: "Women's EDP • 80 ml • Sweet • Soft • Cozy", price: 150, category: 'Sweet', notes: ['Sweet', 'Soft', 'Cozy'], tone: 'rose', image: '/images/products/marshmallow.jpg' },
  { id: 'ametis', name: 'Ametis', description: "Women's EDP • 85 ml • Floral • Soft • Graceful", price: 150, category: 'Floral', notes: ['Floral', 'Soft', 'Graceful'], tone: 'lilac', image: '/images/products/ametis.jpg' },
  { id: 'dark-temp', name: 'Dark Temp', description: "Men's EDP • 85 ml • Woody • Warm • Bold", price: 150, category: 'Woody', notes: ['Woody', 'Warm', 'Bold'], tone: 'amber', image: '/images/products/darktemp.jpg' },
  { id: '1m', name: '1M', description: "Men's EDP • 85 ml • Fresh • Aromatic • Confident", price: 150, category: 'Fresh', notes: ['Fresh', 'Aromatic', 'Confident'], tone: 'sand', image: '/images/products/1M.jpg' },
  { id: 'cucumber', name: 'Cucumber', description: "Women's EDP • 85 ml • Fresh • Green • Crisp", price: 150, category: 'Fresh', notes: ['Fresh', 'Green', 'Crisp'], tone: 'sage', image: '/images/products/Cucumber.jpg' },
  { id: 'svge', name: 'SVGE', description: "Men's EDP • 85 ml • Woody • Fresh • Confident", price: 150, category: 'Woody', notes: ['Woody', 'Fresh', 'Confident'], tone: 'sage', image: '/images/products/SVGE.jpg' },
  { id: 'cold', name: 'Cold', description: "Men's EDP • 85 ml • Fresh • Clean • Cool", price: 150, category: 'Fresh', notes: ['Fresh', 'Clean', 'Cool'], tone: 'lilac', image: '/images/products/cold.jpg' },
]
