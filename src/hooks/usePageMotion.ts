import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const positions = new Map<string, number>()
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function usePageMotion() {
  const { pathname, key, hash, search } = useLocation()
  const navigation = useNavigationType()
  useLayoutEffect(() => {
    history.scrollRestoration = 'manual'
    return () => {
      history.scrollRestoration = 'auto'
    }
  }, [])

  useLayoutEffect(() => {
    let y = window.scrollY
    const remember = () => {
      y = window.scrollY
    }
    const target = navigation === 'POP' ? positions.get(key) : undefined
    const reset = pathname !== '/shop' || navigation !== 'REPLACE'
    let frame = 0
    let attempts = 0
    function restore() {
      const anchor = hash && document.getElementById(hash.slice(1))
      if (anchor) anchor.scrollIntoView({ behavior: 'instant' })
      else if (reset || target != null) window.scrollTo({ top: target ?? 0, behavior: 'instant' })
      remember()
      if (((hash && !anchor) || (target != null && y < target - 1)) && ++attempts < 60)
        frame = requestAnimationFrame(restore)
    }
    restore()
    const stop = () => cancelAnimationFrame(frame)
    window.addEventListener('wheel', stop)
    window.addEventListener('touchstart', stop)
    window.addEventListener('scroll', remember, { passive: true })
    return () => {
      stop()
      positions.set(key, y)
      if (positions.size > 80) positions.delete(positions.keys().next().value!)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
      window.removeEventListener('scroll', remember)
    }
  }, [key, navigation, hash, pathname, search])

  useLayoutEffect(() => {
    if (reduced() || !('IntersectionObserver' in window)) return
    const seen = new WeakSet<Element>()
    const observer = new IntersectionObserver((entries) => {
      let index = 0
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        if (!reduced())
          entry.target.animate(
            [
              { opacity: 0, transform: 'translateY(12px)' },
              { opacity: 1, transform: 'none' },
            ],
            {
              duration: 450,
              delay: Math.min(4, index++) * 70,
              easing: 'cubic-bezier(.22,.75,.22,1)',
              fill: 'backwards',
            },
          )
      }
    })
    const scan = () =>
      document
        .querySelectorAll('main .product-card, .families, .discovery, .faq, .admin-stat-card')
        .forEach((el) => {
          if (seen.has(el)) return
          seen.add(el)
          if (el.getBoundingClientRect().top >= innerHeight - 16) observer.observe(el)
        })
    scan()
    const changes = new MutationObserver((records) => {
      if (
        records.some((record) =>
          Array.from(record.addedNodes).some(
            (node) =>
              node instanceof HTMLElement &&
              (node.matches('main, article, section, .product-grid') ||
                node.querySelector('.product-card, .admin-stat-card')),
          ),
        )
      )
        scan()
    })
    changes.observe(document.body, { childList: true, subtree: true })
    return () => {
      changes.disconnect()
      observer.disconnect()
    }
  }, [pathname])
}
