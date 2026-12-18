import { safeImageUrl } from '../utils/safeLinks'
import { useState } from 'react'
import type { Product } from '../data/products'
import Bottle from '../components/Bottle'

const bundled = new Set(
  [
    '1M.jpg',
    'ametis.jpg',
    'badboy.jpg',
    'BareV.jpg',
    'ckone_calvinK.jpg',
    'cold.jpg',
    'Cucumber.jpg',
    'darktemp.jpg',
    'Eclaire.jpg',
    'eros.jpg',
    'Eternity.jpg',
    'Hboz.jpg',
    'LCblack.jpg',
    'LCwhite.jpg',
    'marshmallow.jpg',
    'meow.jpg',
    'PLsport.jpg',
    'scandal.jpg',
    'SVGE.jpg',
    'sweetcandy.jpg',
    'Victus.jpg',
  ].map((name) => '/images/products/' + name),
)
export default function ProductPhoto({
  product,
  detail = false,
}: {
  product: Product
  detail?: boolean
}) {
  const [unavailableImage, setUnavailableImage] = useState<string | null>(null)
  const [loaded, setLoaded] = useState<string>()
  const image = safeImageUrl(product.image)
  if (!image || unavailableImage === image) return <Bottle tone={product.tone} large={detail} />
  const local = bundled.has(image)
  return (
    <img
      width="600"
      height="800"
      sizes={detail ? '(max-width: 620px) 100vw, 550px' : '(max-width: 620px) 48vw, 380px'}
      srcSet={
        local
          ? image.replace('.jpg', '-400.webp') + ' 400w, ' + image.replace('.jpg', '-900.webp') + ' 900w'
          : undefined
      }
      className={detail ? 'product-detail-photo' : 'product-photo'}
      data-loaded={loaded === image}
      onLoad={() => setLoaded(image)}
      referrerPolicy="no-referrer"
      src={image}
      alt={`${product.name} perfume`}
      loading={detail ? 'eager' : 'lazy'}
      onError={() => setUnavailableImage(image)}
    />
  )
}
