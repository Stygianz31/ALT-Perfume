import PasswordRecovery from './pages/PasswordRecovery'
import { useAuth } from './hooks/useAuth'
import { useCart } from './hooks/useCart'
import { useProducts } from './hooks/useProducts'
import { useAdminAccess } from './hooks/useAdminAccess'
import { allRows } from './utils/paginate'

import { useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  BriefcaseBusiness,
  CalendarDays,
  Candy,
  Check,
  Cloud,
  Coffee,
  Coins,
  Download,
  Eye,
  EyeOff,
  Flame,
  Flower2,
  Heart,
  Laptop,
  Leaf,
  MapPin,
  Menu,
  Minus,
  Moon,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TreePine,
  UserRound,
  Waves,
  Wind,
  X,
} from 'lucide-react'

import { AuthProvider, type User } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { ProductsProvider } from './context/ProductsContext'

import { readDemoOrders, type DemoOrder } from './data/demoOrders'
import type { Product } from './data/products'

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
} from './utils/checkout'
import { filterProductsByBudget, quizBudgetOptions } from './utils/quizBudget'
import { isRecord, readStored, writeStored } from './utils/storage'
import { supabase } from './utils/supabase'
import { BackButton, InternalNavigationProvider } from './components/BackButton'
import AdminDashboard from './admin/AdminDashboard'
function Logo({ tagline = true }: { tagline?: boolean }) {
  return <NavLink className="brand" to="/" aria-label="alt home">
    <span className="brand-name">[alt]</span>
    {tagline && <span className="brand-tagline">FIND YOUR SCENT</span>}
  </NavLink>
}


function Navbar() {
  const { count } = useCart()
  const { user, authLoading, authError, logout, retrySession } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const isAdmin = useAdminAccess(user?.id) === 'granted'
  const accountMenuRef = useRef<HTMLDivElement>(null)
  const accountTriggerRef = useRef<HTMLButtonElement>(null)

  const links = [['/', 'Home'], ['/shop', 'Shop'], ['/quiz', 'Scent Quiz'], ['/about', 'About']]

  useEffect(() => {
    if (!accountMenuOpen) return

    const handlePointerDown = (event: PointerEvent) => {
      if (accountMenuRef.current && event.target instanceof Node && !accountMenuRef.current.contains(event.target)) {
        setAccountMenuOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false)
        accountTriggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [accountMenuOpen])

  const closeAccountMenu = () => setAccountMenuOpen(false)

  const handleLogout = async () => {
    closeAccountMenu()
    setOpen(false)
    if (await logout()) navigate('/')
  }

  return (
    <header className="navbar">
      <div className="nav-inner">
        <Logo tagline={false} />

        <button
          className="mobile-menu icon-button"
          onClick={() => {
            setOpen(!open)
            closeAccountMenu()
          }}
          aria-label="Toggle menu"
        >
          {open ? <X /> : <Menu />}
        </button>

        <nav className={open ? 'nav-links open' : 'nav-links'}>
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => {
                setOpen(false)
                closeAccountMenu()
              }}
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          <NavLink className="icon-button" to="/shop" aria-label="Search">
            <Search />
          </NavLink>

          <div
            className="account-menu"
            ref={accountMenuRef}
            onBlur={(event) => {
              if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
                closeAccountMenu()
              }
            }}
          >
            <button
              ref={accountTriggerRef}
              className="icon-button account-menu-trigger"
              type="button"
              aria-label={user ? `Account menu for ${user.name}` : 'Account menu'}
              aria-expanded={accountMenuOpen}
              aria-controls="account-dropdown"
              onClick={() => {
                setAccountMenuOpen(!accountMenuOpen)
                setOpen(false)
              }}
            >
              {user?.avatarUrl ? (
                <img
                  className="account-avatar"
                  src={user.avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                />
              ) : user ? (
                <span className="account-avatar-fallback" aria-hidden="true">
                  {user.name
                    .trim()
                    .split(/\s+/)
                    .map((part) => part[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase() || <UserRound />}
                </span>
              ) : (
                <UserRound />
              )}
            </button>

            <div className="account-dropdown" id="account-dropdown" hidden={!accountMenuOpen}>
              {authLoading ? (
                <p role="status">Checking your session...</p>
              ) : authError ? (
                <>
                  <p className="form-error" role="alert">{authError}</p>
                  <button type="button" onClick={retrySession}>Retry session</button>
                </>
              ) : user ? (
                <>
                  {isAdmin && (
                    <span className="account-admin-badge">Administrator</span>
                  )}

                  <NavLink to="/account" onClick={closeAccountMenu}>
                    My Account
                  </NavLink>

                  <NavLink
                    to="/history"
                    state={{ from: location.pathname }}
                    onClick={closeAccountMenu}
                  >
                    Purchase History
                  </NavLink>

                  <NavLink to="/account" onClick={closeAccountMenu}>
                    Account Settings
                  </NavLink>

                  {isAdmin && (
                    <NavLink to="/admin" onClick={closeAccountMenu}>
                      Admin Dashboard
                    </NavLink>
                  )}

                  <button
                    className="account-dropdown__logout"
                    type="button"
                    onClick={handleLogout}
                  >
                    Log Out
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/login" onClick={closeAccountMenu}>
                    Log In
                  </NavLink>

                  <NavLink
                    to="/login"
                    state={{ mode: 'register' }}
                    onClick={closeAccountMenu}
                  >
                    Sign Up
                  </NavLink>
                </>
              )}
            </div>
          </div>

          <NavLink className="icon-button cart-icon" to="/cart" aria-label="Shopping cart">
            <ShoppingBag />
            {count > 0 && <span className="cart-badge">{count}</span>}
          </NavLink>
        </div>
      </div>
    </header>
  )
}

function Bottle({ tone = 'rose', large = false }: { tone?: Product['tone']; large?: boolean }) {
  return <div className={`bottle-stage ${tone} ${large ? 'large' : ''}`}>
    <div className="bottle-shadow" />
    <div className="bottle">
      <div className="bottle-cap" />
      <div className="bottle-neck" />
      <div className="bottle-glass">
        <div className="bottle-label"><strong>[alt]</strong><span>EAU DE PARFUM</span></div>
      </div>
    </div>
  </div>
}

function ProductPhoto({ product, detail = false }: { product: Product; detail?: boolean }) {
  const [unavailableImage, setUnavailableImage] = useState<string | null>(null)
  const image = product.image
  if (!image || unavailableImage === image) return <Bottle tone={product.tone} large={detail} />
  const bundled = new Set(["1M.jpg","ametis.jpg","badboy.jpg","BareV.jpg","ckone_calvinK.jpg","cold.jpg","Cucumber.jpg","darktemp.jpg","Eclaire.jpg","eros.jpg","Eternity.jpg","Hboz.jpg","LCblack.jpg","LCwhite.jpg","marshmallow.jpg","meow.jpg","PLsport.jpg","scandal.jpg","SVGE.jpg","sweetcandy.jpg","Victus.jpg"].map(name => '/images/products/' + name))
  const local = bundled.has(image)
  return <img
    width="600" height="800"
    sizes={detail ? '(max-width: 620px) 100vw, 550px' : '(max-width: 620px) 48vw, 380px'}
    srcSet={local ? image.replace('.jpg','-400.webp') + ' 400w, ' + image.replace('.jpg','-900.webp') + ' 900w' : undefined}
    className={detail ? 'product-detail-photo' : 'product-photo'}
    src={image}
    alt={`${product.name} perfume`}
    loading={detail ? 'eager' : 'lazy'}
    onError={() => setUnavailableImage(image)}
  />
}


function ProductCard({ product }: { product: Product }) {
  const { add } = useCart()
  const stock = product.stock_quantity ?? 0
  const outOfStock = stock <= 0

  return (
    <article className="product-card">
      <NavLink
        to={`/product/${product.id}`}
        className={`product-image tone-${product.tone}`}
        aria-label={`View ${product.name}`}
      >
        <ProductPhoto product={product} />
      </NavLink>

      <div className="product-info">
        <NavLink to={`/product/${product.id}`}>
          <h3>{product.name}</h3>
        </NavLink>

        <p>{product.description}</p>

        <div className={`stock-label ${outOfStock ? 'out' : stock <= 5 ? 'low' : 'available'}`}>
          {outOfStock
            ? 'Out of Stock'
            : stock <= 5
              ? `Only ${stock} left`
              : `${stock} Available`}
        </div>

        <div className="product-bottom">
          <strong>{formatPeso(product.price)}</strong>
          <button
            className="add-cart-button"
            type="button"
            disabled={outOfStock}
            onClick={() => add(product)}
          >
            {outOfStock ? 'Unavailable' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  )
}

const heroSlides: Array<{
  title: string
  description: string
  tone: Product['tone']
  theme: string
  placeholder: string
  image?: string
}> = [
  {
    title: 'Affordable Fragrances. Confidence Every Day.',
    description: 'Explore. Test. Find your scent.',
    tone: 'amber',
    theme: 'luxury',
    placeholder: 'Luxury collection campaign photo',
    image: '/images/hero/banner1.jpg',
  },
  {
    title: 'Elegance in Every Note',
    description: 'Soft, timeless fragrance for every day.',
    tone: 'rose',
    theme: 'elegant',
    placeholder: 'Elegant fragrance campaign photo',
    image: '/images/hero/banner2.jpg',
  },
  {
    title: 'Fresh. Modern. Unforgettable.',
    description: 'Meet a brighter side of your everyday routine.',
    tone: 'sage',
    theme: 'fresh',
    placeholder: 'Fresh and modern campaign photo',
    image: '/images/hero/banner%203.jpg',
  },
  {
    title: 'Your Scent. Your Story.',
    description: 'Choose a fragrance that feels unmistakably you.',
    tone: 'lilac',
    theme: 'signature',
    placeholder: 'Signature scent campaign photo',
    image: '/images/hero/banner4.jpg',
  },
]

function HeroCarousel() {
  const [activeSlide, setActiveSlide] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setActiveSlide((current) => (current + 1) % heroSlides.length)
      }
    }, 3500)
    return () => window.clearInterval(timer)
  }, [])

  return <section className="hero-carousel" aria-label="Featured fragrance campaigns" aria-roledescription="carousel">
    {heroSlides.map((slide, index) => <article
      key={slide.theme}
      className={`hero-carousel__slide hero-carousel__slide--${slide.theme}${activeSlide === index ? ' is-active' : ''}`}
      aria-hidden={activeSlide !== index}
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${heroSlides.length}`}
    >
      <div className="hero-carousel__copy">
        <p className="eyebrow">THE [alt] COLLECTION</p>
        <h2>{slide.title}</h2>
        <p>{slide.description}</p>
        <NavLink className="primary-button" to="/shop">Shop Now <ArrowRight /></NavLink>
        <span className="hero-carousel__notice">Campaign · {String(index + 1).padStart(2, '0')} / 04</span>
      </div>
      <div className={`hero-carousel__art${slide.image ? ' hero-carousel__art--photo' : ''}`} aria-hidden="true">
        {slide.image
          ? <img className="hero-carousel__image" src={slide.image} srcSet={slide.image.replace('.jpg','-768.webp') + ' 768w, ' + slide.image.replace('.jpg','-1600.webp') + ' 1600w'} width="1600" height="600" fetchPriority={index === 0 ? 'high' : 'low'} alt="" loading={index === 0 ? 'eager' : 'lazy'} />
          : <>
              <span className="hero-carousel__halo" />
              <Bottle tone={slide.tone} large />
              <span className="hero-carousel__placeholder">{slide.placeholder}</span>
            </>}
      </div>
    </article>)}
    <div className="hero-carousel__dots" aria-label="Choose a campaign slide">
      {heroSlides.map((slide, index) => <button
        key={slide.theme}
        type="button"
        className={activeSlide === index ? 'is-active' : ''}
        aria-label={`Show slide ${index + 1}: ${slide.title}`}
        aria-pressed={activeSlide === index}
        onClick={() => setActiveSlide(index)}
      />)}
    </div>
  </section>
}


function Home() {
  const navigate = useNavigate()
  const { products, loading, error } = useProducts()

  return (
    <main>
      <HeroCarousel />

      <div className="home-feature-row">
        <section className="quiz-promo">
          <div className="quiz-promo-copy">
            <h2>What's Your Scent?</h2>
            <p>Take our quick quiz and get personalized recommendations!</p>
            <button
              className="primary-button"
              onClick={() => navigate('/quiz')}
            >
              Start Quiz <ArrowRight />
            </button>
          </div>

          <div className="quiz-promo-art" aria-hidden="true">
            <div className="promo-bottle">
              <span className="promo-cap" />
              <span className="promo-neck" />
              <span className="promo-glass" />
            </div>
            <Sparkles />
          </div>
        </section>

        <section className="bestsellers home-bestsellers">
          <div className="section-heading">
            <h2>Our Bestsellers</h2>
            <NavLink to="/shop">
              View All <ArrowRight />
            </NavLink>
          </div>

          {loading ? (
            <p>Loading fragrances...</p>
          ) : error ? (
            <p className="form-error" role="alert">{error}</p>
          ) : (
            <div className="product-grid">
              {products.slice(0, 3).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="trust-bar">
        <div><ShieldCheck /><span>Trusted Quality</span></div>
        <div><MapPin /><span>Local Pickup &amp; Delivery</span></div>
        <div><Banknote /><span>Cash on Delivery</span></div>
      </section>
    </main>
  )
}

function LoginPage() {
  const { user, authLoading, authError, login, register, retrySession } = useAuth()
  const location = useLocation()
  const [mode, setMode] = useState<'login' | 'register'>(() =>
    location.state?.mode === 'register' ? 'register' : 'login')
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [authenticatedDestination, setAuthenticatedDestination] = useState<string | null>(() =>
    user ? '/account' : null)

  if (authLoading) {
    return <main className="auth-page"><p role="status">Restoring your session...</p></main>
  }

  if (authError) {
    return <main className="auth-page">
      <div className="auth-card">
        <p className="form-error" role="alert">{authError}</p>
        <button className="primary-button full" type="button" onClick={retrySession}>Retry</button>
      </div>
    </main>
  }

  if (user) return <Navigate to={authenticatedDestination ?? '/account'} replace />

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setNotice('')
    if (!form.email || !form.password || (mode === 'register' && !form.name.trim())) {
      setError('Please complete all required fields.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { setError('Enter a valid email address.') ; return }
    if (form.password.length < 6) { setError('Password must be at least 6 characters.'); return }
    const requestedReturnPath = location.state?.from
    const returnPath = typeof requestedReturnPath === 'string' && requestedReturnPath.startsWith('/') && !requestedReturnPath.startsWith('//')
      ? requestedReturnPath
      : null
    setAuthenticatedDestination(returnPath ?? (mode === 'register' ? '/quiz' : '/'))
    setIsSubmitting(true)
    try {
      if (mode === 'register') {
        const result = await register(form.name, form.email, form.password)
        if (result.requiresEmailConfirmation) {
          setAuthenticatedDestination(null)
          setNotice('If this email can be registered, check your inbox to confirm your account.')
          return
        }
        setAuthenticatedDestination(returnPath ?? '/quiz')
      } else {
        await login(form.email, form.password)
        setAuthenticatedDestination(returnPath ?? '/')
      }
    } catch (authError) {
      setAuthenticatedDestination(null)
      setError(authError instanceof Error ? authError.message : 'Unable to authenticate. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return <main className="auth-page">
    <BackButton />
    <div className="auth-card">
      <Logo />
      <div className="auth-tabs"><button type="button" disabled={isSubmitting} className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); setNotice('') }}>Log In</button><button type="button" disabled={isSubmitting} className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); setNotice('') }}>Create Account</button></div>
      <h1>{mode === 'login' ? 'Welcome back' : 'Create an account'}</h1>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="saved-message" role="status">{notice}</p>}
      <form onSubmit={handleSubmit}>
        {mode === 'register' && <label>Full Name<input required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" /></label>}
        <label>Email Address<input required autoComplete="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></label>
        <label>Password<div className="password-field"><input required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} type={showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Minimum 6 characters" /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff /> : <Eye />}</button></div></label>
        <button className="primary-button full" type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? 'Please wait...' : mode === 'login' ? 'Log In' : 'Create Account'}
        </button>
      </form>
      {mode === 'login' && <NavLink className="back-button" to="/forgot-password">Forgot password?</NavLink>}
      <p className="auth-disclaimer">For your security, choose a unique password for this account.</p>
    </div>
  </main>
}

const quizQuestions = [
  { title: "What's your usual style?", options: ['Clean', 'Sweet', 'Fresh', 'Woody', 'Dark'] },
  { title: 'When do you usually wear perfume?', options: ['School', 'Work', 'Date', 'Everyday'] },
  { title: 'Which fragrance mood do you prefer?', options: ['Light & Airy', 'Soft & Floral', 'Natural & Fresh', 'Warm & Bold'] },
  { title: 'How strong do you like your fragrance?', options: ['Subtle', 'Moderate', 'Long-lasting'] },
  { title: 'Which setting feels most like you?', options: ['Beach', 'Garden', 'Cozy Café', 'Night Out'] },
  { title: "What's your preferred budget?", options: quizBudgetOptions },
]

const quizOptionIcons: Record<string, React.ReactNode> = {
  Clean: <Sparkles />,
  Sweet: <Candy />,
  Fresh: <Leaf />,
  Woody: <TreePine />,
  Dark: <Moon />,
  School: <BriefcaseBusiness />,
  Work: <Laptop />,
  Date: <Heart />,
  Everyday: <CalendarDays />,
  'Light & Airy': <Cloud />,
  'Soft & Floral': <Flower2 />,
  'Natural & Fresh': <Leaf />,
  'Warm & Bold': <Flame />,
  Subtle: <Cloud />,
  Moderate: <Sparkles />,
  'Long-lasting': <Wind />,
  Beach: <Waves />,
  Garden: <Flower2 />,
  'Cozy Café': <Coffee />,
  'Night Out': <Moon />,
  'Under ₱150': <Coins />,
  '₱150–₱200': <Banknote />,
  '₱200+': <Sparkles />,
}

type QuizProgress = { answers: string[]; step: number }

function isQuizProgress(value: unknown): value is QuizProgress {
  return isRecord(value) &&
    Array.isArray(value.answers) &&
    value.answers.every((answer) => typeof answer === 'string') &&
    typeof value.step === 'number' &&
    Number.isInteger(value.step) &&
    value.step >= 0 &&
    value.step < quizQuestions.length
}

const recommendationKeywords: Record<string, string[]> = {
  'bare-v': ['sweet', 'date', 'soft & floral', 'moderate', 'garden', '₱150–₱200'],
  eclaire: ['sweet', 'date', 'soft & floral', 'moderate', 'cozy café', '₱150–₱200'],
  eternity: ['clean', 'fresh', 'school', 'everyday', 'light & airy', 'natural & fresh', 'subtle', 'beach', 'under ₱150'],
  hboz: ['woody', 'work', 'warm & bold', 'long-lasting', 'night out', '₱200+'],
  'lc-black': ['woody', 'dark', 'work', 'warm & bold', 'long-lasting', 'night out', '₱200+'],
  'pl-sport': ['clean', 'fresh', 'school', 'everyday', 'subtle', 'beach', 'under ₱150'],
  victus: ['woody', 'dark', 'work', 'warm & bold', 'long-lasting', 'night out', '₱200+'],
  'bad-boy': ['woody', 'dark', 'work', 'warm & bold', 'long-lasting', 'night out', '₱200+'],
  'ck-one': ['clean', 'fresh', 'school', 'everyday', 'light & airy', 'natural & fresh', 'subtle', 'beach', 'under ₱150'],
  eros: ['woody', 'dark', 'date', 'warm & bold', 'night out', '₱200+'],
  scandal: ['sweet', 'date', 'soft & floral', 'garden', 'moderate', '₱150–₱200'],
  'sweet-candy': ['sweet', 'date', 'light & airy', 'cozy café', 'moderate', 'under ₱150'],
}


function ScentQuiz() {
  const { user, authLoading } = useAuth()
  if (authLoading) return <main className="page">Restoring your session...</main>

  const storageKey = `alt-quiz-${user?.email.toLowerCase() || 'guest'}`
  return <ScentQuizContent key={storageKey} storageKey={storageKey} />
}

function ScentQuizContent({ storageKey }: { storageKey: string }) {
  const { products, loading, error } = useProducts()

  const [progress, setProgress] = useState<QuizProgress>(() => {
    const stored = readStored<QuizProgress>(
      storageKey,
      { answers: [], step: 0 },
      isQuizProgress
    )
    return { ...stored, step: Math.min(stored.step, 4) }
  })

  const { answers, step } = progress
  const [finished, setFinished] = useState(false)
  const { add } = useCart()

  const visibleQuestionIndices = step === 0 ? [0, 1] : [step + 1]
  const progressNumber = step === 0 ? 1 : step + 2

  const canContinue = step === 0
    ? Boolean(answers[0] && answers[1])
    : Boolean(answers[step + 1])

  const recommendation = useMemo(() => {
    const preferences = answers.map((answer) => answer.toLowerCase())
    const budget = answers[5]
    const candidates = filterProductsByBudget(products, budget)

    return candidates.reduce<Product | null>((best, product) => {
      if (!best) return product

      const score = (recommendationKeywords[product.id] || []).reduce(
        (total, keyword) =>
          total + (preferences.includes(keyword.toLowerCase()) ? 1 : 0),
        0
      )

      const bestScore = (recommendationKeywords[best.id] || []).reduce(
        (total, keyword) =>
          total + (preferences.includes(keyword.toLowerCase()) ? 1 : 0),
        0
      )

      return score > bestScore ? product : best
    }, null)
  }, [answers, products])

  const select = (questionIndex: number, option: string) => {
    const nextAnswers = [...answers]
    nextAnswers[questionIndex] = option

    const nextProgress = { answers: nextAnswers, step }
    setProgress(nextProgress)
    writeStored(storageKey, nextProgress)
  }

  const next = () => {
    if (!canContinue) return

    if (step === 4) {
      setFinished(true)
      writeStored(`${storageKey}-result`, {
        answers,
        recommendationId: recommendation?.id ?? null,
      })
    } else {
      const nextProgress = { ...progress, step: step + 1 }
      setProgress(nextProgress)
      writeStored(storageKey, nextProgress)
    }
  }

  const back = () => {
    const previous = { ...progress, step: Math.max(0, step - 1) }
    setProgress(previous)
    writeStored(storageKey, previous)
  }

  if (loading) {
    return <main className="page">Loading fragrances...</main>
  }

  if (error) {
    return <main className="page">{error}</main>
  }

  return (
    <main className="quiz-page">
      <BackButton />

      <div className="quiz-background-art" aria-hidden="true">
        <Bottle tone="rose" large />
        <div className="background-flower background-flower-left" />
        <div className="background-flower background-flower-right" />
      </div>

      <section className="quiz-panel">
        {!finished ? (
          <>
            <div className="quiz-progress">
              <p>{progressNumber} / {quizQuestions.length}</p>
              <div>
                <span
                  style={{
                    width: `${(progressNumber / quizQuestions.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            <p className="eyebrow">SCENT PREFERENCE QUIZ</p>
            <h1>Scent Preference Quiz</h1>
            <p className="quiz-subtitle">Tell us about your style!</p>

            <div className="quiz-question-list">
              {visibleQuestionIndices.map((questionIndex) => {
                const question = quizQuestions[questionIndex]

                return (
                  <section className="quiz-question" key={questionIndex}>
                    <h2>
                      <span>{questionIndex + 1}.</span> {question.title}
                    </h2>

                    <div className={`quiz-options options-${question.options.length}`}>
                      {question.options.map((option) => (
                        <button
                          key={option}
                          className={
                            answers[questionIndex] === option
                              ? 'quiz-option selected'
                              : 'quiz-option'
                          }
                          onClick={() => select(questionIndex, option)}
                        >
                          <span className="option-icon">
                            {quizOptionIcons[option] || <Sparkles />}
                          </span>
                          <span>{option}</span>
                          {answers[questionIndex] === option && (
                            <Check className="option-check" />
                          )}
                        </button>
                      ))}
                    </div>
                  </section>
                )
              })}
            </div>

            <div className="quiz-navigation">
              <button
                className="back-button"
                disabled={step === 0}
                onClick={back}
              >
                <ArrowLeft /> Back
              </button>

              <button
                className="primary-button"
                disabled={!canContinue}
                onClick={next}
              >
                {step === 4 ? 'See Result' : 'Next'} <ArrowRight />
              </button>
            </div>
          </>
        ) : (
          <div className="quiz-result">
            <p className="eyebrow">YOUR PERSONAL SCENT</p>
            <h1>
              {recommendation ? 'We found your match' : 'No match this time'}
            </h1>

            {recommendation ? (
              <div className="result-card">
                <div className="result-card__image">
                  <ProductPhoto product={recommendation} />
                </div>

                <div>
                  <h2>{recommendation.name}</h2>
                  <p>{recommendation.description}</p>
                  <strong>{formatPeso(recommendation.price)}</strong>
                  <button
                    className="primary-button"
                    disabled={(recommendation.stock_quantity ?? 0) <= 0} onClick={() => add(recommendation)}
                  >
                    {(recommendation.stock_quantity ?? 0) > 0 ? 'Add to Cart' : 'Out of stock'} <ShoppingBag />
                  </button>
                </div>
              </div>
            ) : (
              <div className="quiz-empty-state" role="status">
                <h2>
                  No fragrances match your selected budget right now.
                </h2>
                <p>
                  Try adjusting your price preference or check back when new
                  products become available.
                </p>
              </div>
            )}

            <button
              className="back-button"
              onClick={() => {
                const emptyProgress = { answers: [], step: 0 }
                setFinished(false)
                setProgress(emptyProgress)
                writeStored(storageKey, emptyProgress)
              }}
            >
              Retake Quiz
            </button>
          </div>
        )}
      </section>
    </main>
  )
}

function Shop() {
  const { products, loading, error } = useProducts()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')

  const categories = [
    'All',
    ...Array.from(new Set(products.map((product) => product.category))),
  ]

  const filtered = products.filter((product) =>
    (category === 'All' || product.category === category) &&
    (product.name.toLowerCase().includes(search.toLowerCase()) ||
      product.description.toLowerCase().includes(search.toLowerCase()))
  )

  if (loading) {
    return <main className="page shop-page">Loading fragrances...</main>
  }

  if (error) {
    return <main className="page shop-page">{error}</main>
  }

  return (
    <main className="page shop-page">
      <BackButton />
      <header className="page-heading">
        <p className="eyebrow">THE COLLECTION</p>
        <h1>Find Your Signature Scent</h1>
      </header>

      <div className="shop-toolbar">
        <label className="search-box">
          <Search />
          <input
            aria-label="Search fragrances"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search fragrances"
          />
        </label>

        <div className="category-filters">
          {categories.map((item) => (
            <button
              key={item}
              className={category === item ? 'active' : ''}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {filtered.length ? (
        <div className="product-grid shop-grid">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Search />
          <h2>No fragrances found</h2>
          <p>Try a different search or category.</p>
        </div>
      )}
    </main>
  )
}


function ProductPage() {
  const { id } = useParams()
  const { products, loading, error } = useProducts()
  const product = products.find((item) => item.id === id)
  const { add } = useCart()
  const stock = product?.stock_quantity ?? 0
  const outOfStock = stock <= 0

  if (loading) {
    return <main className="page">Loading fragrance...</main>
  }

  if (error) {
    return <main className="page">{error}</main>
  }

  if (!product) {
    return (
      <main className="empty-state not-found">
        <BackButton />
        <h1>Product not found</h1>
        <p>This fragrance does not exist or may no longer be available.</p>
        <NavLink className="primary-button" to="/shop">
          Back to Shop
        </NavLink>
      </main>
    )
  }

  return (
    <main className="product-page">
      <BackButton />

      <div className="product-detail-image">
        <ProductPhoto product={product} detail />
      </div>

      <div className="product-detail-copy">
        <p className="eyebrow">{product.category} COLLECTION</p>
        <h1>{product.name}</h1>
        <p className="detail-description">{product.description}</p>
        <strong className="detail-price">{formatPeso(product.price)}</strong>
        <div className={`stock-label detail-stock ${outOfStock ? 'out' : stock <= 5 ? 'low' : 'available'}`}>
          {outOfStock
            ? 'Out of Stock'
            : stock <= 5
              ? `Only ${stock} left`
              : `${stock} Available`}
        </div>

        <div className="detail-notes">
          {product.notes.map((note) => (
            <span key={note}>{note}</span>
          ))}
        </div>

        <button
          className="primary-button"
          type="button"
          disabled={outOfStock}
          onClick={() => add(product)}
        >
          {outOfStock ? 'Out of Stock' : 'Add to Cart'}
          {!outOfStock && <ShoppingBag />}
        </button>
      </div>
    </main>
  )
}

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
  { key: 'instructions', label: 'Additional Delivery Instructions', optional: true, wide: true, multiline: true },
]

function getDeliveryMethodLabel(method?: DeliveryMethod) {
  if (method === 'store-pickup') return 'Store Pickup'
  if (method === 'home-delivery') return 'Home Delivery'
  return 'Not recorded'
}

function getPaymentMethodLabel(method?: PaymentMethod) {
  if (method === 'cash-on-delivery') return 'Cash on Delivery'
  if (method === 'e-wallet') return 'E-Wallet'
  if (method === 'digital-payment') return 'Digital Payment'
  return 'Not recorded'
}

function displayOrderReference(reference: string) {
  return reference.replace(/^ALT-DEMO-/i, 'ALT-')
}

function displayOrderStatus(status: string) {
  return /demo|demonstration/i.test(status) ? 'Order Placed' : status
}

function OrderConfirmation({ order }: { order: DemoOrder }) {
  const address = order.deliveryAddress
  const totalQuantity = order.items.reduce((sum, item) => sum + item.quantity, 0)

  return <main className="page checkout-confirmation">
    <BackButton fallbackTo="/cart" />
    <header className="checkout-confirmation-heading">
      <Check aria-hidden="true" />
      <p className="eyebrow">ORDER CONFIRMATION</p>
      <h1>Order Placed Successfully!</h1>
      <p>Thank you for shopping with [alt]! Your order details are securely saved and available in Purchase History across your devices. We appreciate your purchase.</p>
    </header>
    <div className="checkout-confirmation-grid">
      <section className="checkout-confirmation-card">
        <h2>Order details</h2>
        <dl>
          <div><dt>Reference</dt><dd>{displayOrderReference(order.id)}</dd></div>
          <div><dt>Date</dt><dd>{order.date}</dd></div>
          <div><dt>Status</dt><dd>{displayOrderStatus(order.status)}</dd></div>
        </dl>
      </section>
      <section className="checkout-confirmation-card">
        <h2>Customer</h2>
        <dl>
          <div><dt>Name</dt><dd>{order.customer?.name ?? order.userEmail}</dd></div>
          <div><dt>Email</dt><dd>{order.customer?.email ?? order.userEmail}</dd></div>
          {order.customer?.contactNumber && <div><dt>Contact number</dt><dd>{order.customer.contactNumber}</dd></div>}
        </dl>
      </section>
      <section className="checkout-confirmation-card">
        <h2>Ordered products</h2>
        <p className="confirmation-quantity">Total quantity: {totalQuantity}</p>
        <div className="confirmation-products">
          {order.items.map((item, index) => <div className="confirmation-product" key={`${item.id}-${index}`}>
            <div className="confirmation-product-image"><ProductPhoto product={item} /></div>
            <div><strong>{item.name}</strong><p>Qty {item.quantity} · {formatPeso(item.price)} each</p></div>
          </div>)}
        </div>
      </section>
      <section className="checkout-confirmation-card">
        <h2>Delivery</h2>
        <dl>
          <div><dt>Method</dt><dd>{getDeliveryMethodLabel(order.deliveryMethod)}</dd></div>
          {order.deliveryMethod === 'home-delivery' && address
            ? <div className="confirmation-address"><dt>Address</dt><dd>{[address.fullName, address.contactNumber, address.region, address.province, address.city, address.barangay, address.street, address.landmark, address.instructions].filter(Boolean).join(', ')}</dd></div>
            : <div><dt>Pickup location</dt><dd>No pickup location is configured.</dd></div>}
        </dl>
      </section>
      <section className="checkout-confirmation-card checkout-confirmation-total">
        <h2>Payment and total</h2>
        <dl>
          <div><dt>Product subtotal</dt><dd>{formatPeso(order.subtotal ?? order.total)}</dd></div>
          <div><dt>Delivery fee</dt><dd>{order.deliveryFee === undefined ? 'Not recorded' : order.deliveryFee === 0 ? 'FREE (₱0)' : formatPeso(order.deliveryFee)}</dd></div>
          <div><dt>Payment method</dt><dd>{getPaymentMethodLabel(order.paymentMethod)}</dd></div>
          <div className="confirmation-final-total"><dt>Final total</dt><dd>{formatPeso(order.total)}</dd></div>
        </dl>
      </section>
    </div>
    <div className="checkout-confirmation-actions">
      <NavLink className="primary-button" to="/shop">Continue Shopping</NavLink>
      <NavLink className="back-button" to="/history" state={{ from: '/cart' }}>View Purchase History</NavLink>
    </div>
  </main>
}

function CartPage() {
  const { user, authLoading, authError, retrySession } = useAuth()
  if (authLoading) return <main className="page"><p role="status">Restoring your account...</p></main>
  return <CartPageContent
    key={user?.id ?? 'guest'}
    user={user}
    authError={authError}
    retrySession={retrySession}
  />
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
  const blocked = loading || Boolean(catalogError) || items.some(item => item.quantity > (item.stock_quantity ?? 0))
  const pendingKey = 'alt-unconfirmed-' + user?.id
  const [uncertain, setUncertain] = useState(() => readStored(pendingKey, false, (v): v is boolean => typeof v === 'boolean'))
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('store-pickup')
  const paymentMethod: PaymentMethod = 'cash-on-delivery'
  const [deliveryAddress, setDeliveryAddress] = useState<DeliveryAddress>(() => ({ ...emptyDeliveryAddress, fullName: user?.name ?? '' }))
  const [addressErrors, setAddressErrors] = useState<DeliveryAddressErrors>({})
  const [checkoutError, setCheckoutError] = useState('')
  const [completedOrder, setCompletedOrder] = useState<DemoOrder | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submissionInProgressRef = useRef(false)
  const deliveryFee = calculateDeliveryFee(deliveryMethod, count)
  const total = calculateOrderTotal(subtotal, deliveryFee)
  const customerErrors = validateCustomerInformation(deliveryAddress)
  const checkoutValidationErrors = deliveryMethod === 'home-delivery'
    ? validateDeliveryAddress(deliveryAddress)
    : customerErrors
  const canPlaceOrder = !blocked && !uncertain && Boolean(user) && !authError &&
    items.length > 0 && !isSubmitting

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
    setCheckoutOpen(true)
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

    submissionInProgressRef.current = true
    setIsSubmitting(true)
    setCheckoutError('')

    let sent = false
    try {
      const latest = await refresh()
      if (!latest || items.some(item => {
        const product = latest.find(p => p.id === item.id)
        return !product || item.quantity > (product.stock_quantity ?? 0) || product.price !== item.price
      })) {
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
        !created.created_at || !Number.isFinite(Date.parse(created.created_at)) ||
        [created.subtotal, created.delivery_fee, created.total].some(v => v == null || !Number.isFinite(Number(v)) || Number(v) < 0)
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

  return <main className="page cart-page">
    {!checkoutOpen && <BackButton />}
    <header className="page-heading"><p className="eyebrow">YOUR SELECTION</p><h1>Shopping Cart</h1></header>
    {authError && <p className="checkout-error" role="alert">
      {authError} <button type="button" className="back-button" onClick={retrySession}>Retry session</button>
    </p>}
    {uncertain && <div className="checkout-error" role="alert">We cannot confirm your last order. Check <NavLink to="/history"><u>Purchase History</u></NavLink> before trying again.
      <button type="button" className="back-button" onClick={() => { setUncertain(false); writeStored(pendingKey, false) }}>I checked and no order was placed</button></div>}
    {catalogError && <p role="alert">{catalogError} <button onClick={() => void refresh()}>Retry</button></p>}
    {loading && <p role="status">Checking stock…</p>}
    {items.length ? <>
      <div className={`cart-layout${checkoutOpen ? ' cart-layout--checkout' : ''}`}>
        <div className="cart-items">{items.map((item) => <article className="cart-item" key={item.id}>
          <div className="cart-thumb"><ProductPhoto product={item} /></div>
          <div className="cart-item-content">
            <div className="cart-item-info"><h2>{item.name}</h2><p>{item.description}</p>{!loading && item.quantity > (item.stock_quantity ?? 0) && <p className="form-error" role="alert">{item.stock_quantity ? 'Only ' + item.stock_quantity + ' left. Reduce quantity.' : 'Unavailable. Remove this item to continue.'}</p>}<strong>{formatPeso(item.price)}</strong></div>
            <div className="quantity-control">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                aria-label="Decrease quantity"
              >
                <Minus />
              </button>

              <span>{item.quantity}</span>

              <button
                type="button"
                disabled={
                  isSubmitting ||
                  item.quantity >= (item.stock_quantity ?? 0)
                }
                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                aria-label="Increase quantity"
              >
                <Plus />
              </button>
            </div>
          </div>
          <button className="remove-button" type="button" disabled={isSubmitting} onClick={() => remove(item.id)} aria-label="Remove item"><X /></button>
        </article>)}</div>
        {!checkoutOpen && <aside className="order-summary cart-summary">
          <h2>Cart Summary</h2>
          <div><span>Total units</span><strong>{count}</strong></div>
          <div className="summary-total"><span>Product subtotal</span><strong>{formatPeso(subtotal)}</strong></div>
          <p>Choose your delivery and payment options at checkout.</p>
          <button className="primary-button full" onClick={openCheckout} disabled={blocked || uncertain || Boolean(authError) || isSubmitting}>
            Continue to Checkout
          </button>
        </aside>}
      </div>
      {checkoutOpen && <form className="checkout-layout" onSubmit={placeOrder} noValidate>
        <div className="checkout-details">
          <BackButton className="checkout-back" label="Back to Cart" disabled={isSubmitting} onBack={() => { setCheckoutOpen(false); setCheckoutError('') }} />
          <fieldset className="checkout-section" disabled={isSubmitting}>
            <legend>Delivery method</legend>
            <div className="checkout-choice-list">
              <label className="checkout-choice">
                <input type="radio" name="deliveryMethod" value="store-pickup" checked={deliveryMethod === 'store-pickup'} onChange={() => { setDeliveryMethod('store-pickup'); setAddressErrors({}); setCheckoutError('') }} />
                <span><span className="checkout-choice-title">Store Pickup <span className="checkout-badge checkout-badge--free">FREE</span></span><span className="checkout-choice-description">No delivery address is required. No pickup location is configured yet.</span></span>
              </label>
              <label className="checkout-choice">
                <input type="radio" name="deliveryMethod" value="home-delivery" checked={deliveryMethod === 'home-delivery'} onChange={() => { setDeliveryMethod('home-delivery'); setCheckoutError('') }} />
                <span><span className="checkout-choice-title">Home Delivery</span><span className="checkout-choice-description">{count === 1 ? '₱10 delivery for one unit.' : 'Free delivery for two or more units.'}</span></span>
              </label>
            </div>
          </fieldset>
          <fieldset className="checkout-section" disabled={isSubmitting}>
            <legend>Customer information</legend>
            <div className="checkout-form-grid">
              {([
                { key: 'fullName', label: 'Full Name', type: 'text', autoComplete: 'name' },
                { key: 'contactNumber', label: 'Contact Number', type: 'tel', autoComplete: 'tel' },
              ] as const).map((field) => {
                const error = addressErrors[field.key]
                const fieldId = `customer-${field.key}`
                const errorId = `${fieldId}-error`
                return <label className="checkout-field" key={field.key} htmlFor={fieldId}>
                  <span>{field.label}</span>
                  <input
                    id={fieldId}
                    type={field.type}
                    inputMode={field.key === 'contactNumber' ? 'tel' : undefined}
                    autoComplete={field.autoComplete}
                    placeholder={field.key === 'contactNumber' ? '09XXXXXXXXX or +639XXXXXXXXX' : undefined}
                    required
                    aria-required="true"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? errorId : undefined}
                    value={deliveryAddress[field.key]}
                    onChange={(event) => updateDeliveryAddress(field.key, event.target.value)}
                  />
                  {error && <span className="checkout-field-error" id={errorId}>{error}</span>}
                </label>
              })}
            </div>
          </fieldset>
          {deliveryMethod === 'home-delivery' && <fieldset className="checkout-section" disabled={isSubmitting}>
            <legend>Delivery address</legend>
            <div className="checkout-form-grid">
              {deliveryAddressFields.map((field) => {
                const error = addressErrors[field.key]
                const fieldId = `delivery-${field.key}`
                const errorId = `${fieldId}-error`
                return <label className={`checkout-field${field.wide ? ' checkout-field--wide' : ''}`} key={field.key} htmlFor={fieldId}>
                  <span>{field.label}{field.optional && <em>Optional</em>}</span>
                  {field.multiline
                    ? (
                      <textarea
                        id={fieldId}
                        value={deliveryAddress[field.key]}
                        onChange={(event) => updateDeliveryAddress(field.key, event.target.value)}
                        aria-invalid={Boolean(error)}
                        aria-describedby={error ? errorId : undefined}
                      />
                    )
                    : (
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
                        onChange={(event) => updateDeliveryAddress(field.key, event.target.value)}
                        aria-invalid={Boolean(error)}
                        aria-describedby={error ? errorId : undefined}
                      />
                    )
                  }
                  {error && <span className="checkout-field-error" id={errorId}>{error}</span>}
                </label>
              })}
            </div>
          </fieldset>}
          <fieldset className="checkout-section" disabled={isSubmitting}>
            <legend>Payment method</legend>
            <div className="checkout-choice-list">
              <label className="checkout-choice">
                <input type="radio" name="paymentMethod" value="cash-on-delivery" checked={paymentMethod === 'cash-on-delivery'} readOnly />
                <span><span className="checkout-choice-title">Cash on Delivery <span className="checkout-badge checkout-badge--available">Available</span></span><span className="checkout-choice-description">{deliveryMethod === 'store-pickup' ? 'Pay in cash at pickup.' : 'Pay in cash when your order arrives.'}</span></span>
              </label>
              <label className="checkout-choice checkout-choice--soon">
                <input type="radio" name="paymentMethod" value="e-wallet" disabled />
                <span><span className="checkout-choice-title">E-Wallet <span className="checkout-badge checkout-badge--soon">Available soon</span></span><span className="checkout-choice-description">GCash · Maya</span></span>
              </label>
              <label className="checkout-choice checkout-choice--soon">
                <input type="radio" name="paymentMethod" value="digital-payment" disabled />
                <span><span className="checkout-choice-title">Digital Payment <span className="checkout-badge checkout-badge--soon">Available soon</span></span><span className="checkout-choice-description">Online payment options are not enabled.</span></span>
              </label>
            </div>
          </fieldset>
          <p className="checkout-privacy">Your order details will be available in Purchase History after checkout.</p>
          {checkoutError && <p className="checkout-error" role="alert">{checkoutError}</p>}
          {!user && !checkoutError && <p className="checkout-hint" role="status">Please log in to place your order.</p>}
          {user && items.length > 0 && Object.keys(checkoutValidationErrors).length > 0 && !checkoutError && <p className="checkout-hint" role="status">Complete the required customer and delivery information to place your order.</p>}
        </div>
        <aside className="order-summary checkout-summary">
          <h2>Order Summary</h2>
          <div><span>Product subtotal</span><strong>{formatPeso(subtotal)}</strong></div>
          <div><span>Delivery method</span><strong>{getDeliveryMethodLabel(deliveryMethod)}</strong></div>
          <div><span>Delivery fee</span><strong>{deliveryFee === 0 ? 'FREE (₱0)' : formatPeso(deliveryFee)}</strong></div>
          <div><span>Payment method</span><strong>{getPaymentMethodLabel(paymentMethod)}</strong></div>
          <div className="summary-total"><span>Final total</span><strong>{formatPeso(total)}</strong></div>
          <button className="primary-button full" type="submit" disabled={!canPlaceOrder} aria-busy={isSubmitting}>
            {isSubmitting ? 'Placing Order...' : 'Place Order'}
          </button>
        </aside>
      </form>}
    </> : <div className="empty-state"><ShoppingBag /><h2>Your cart is empty</h2><p>Discover a scent that feels like you.</p><NavLink className="primary-button" to="/shop">Explore the Shop</NavLink></div>}
  </main>
}

function AuthRecoveryScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <main className="page">
    <p className="form-error" role="alert">{message}</p>
    <button className="back-button" type="button" onClick={onRetry}>Retry</button>
  </main>
}

function formatOrderMilestoneDate(value?: string | null) {
  if (!value) return ''

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleString('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function OrderProgress({ order }: { order: DemoOrder }) {
  const isCancelled = displayOrderStatus(order.status) === 'Cancelled'
  const isPickup = order.deliveryMethod === 'store-pickup'

  const steps = [
    { label: 'Order Placed', date: order.date },
    { label: 'Confirmed', date: order.confirmedAt },
    { label: 'Preparing', date: order.preparingAt },
    {
      label: isPickup ? 'Ready for Pickup' : 'Out for Delivery',
      date: order.readyAt,
    },
    { label: 'Completed', date: order.completedAt },
  ]

  const statusIndex: Record<string, number> = {
    'Order Placed': 0,
    Confirmed: 1,
    Preparing: 2,
    'Ready for Pickup': 3,
    'Out for Delivery': 3,
    Completed: 4,
  }

  const currentStep = statusIndex[displayOrderStatus(order.status)] ?? 0

  if (isCancelled) {
    return (
      <section className="order-cancellation" aria-label="Order cancellation details">
        <strong>Order Cancelled</strong>
        {order.cancelledAt && (
          <p>Cancelled on: {formatOrderMilestoneDate(order.cancelledAt)}</p>
        )}
        <p>
          <span>Reason: </span>
          {order.cancellationReason || 'No cancellation reason recorded.'}
        </p>
      </section>
    )
  }

  return (
    <section className="order-progress" aria-label="Order progress">
      <h3>Order Progress</h3>

      <ol className="order-progress-steps">
        {steps.map((step, index) => {
          const isComplete = index <= currentStep
          const milestoneDate = index === 0
            ? step.date
            : formatOrderMilestoneDate(step.date)

          return (
            <li
              key={step.label}
              className={isComplete ? 'is-complete' : ''}
            >
              <span className="order-progress-marker">
                {isComplete ? '✓' : index + 1}
              </span>
              <div className="order-progress-info">
                <strong>{step.label}</strong>
                {milestoneDate && <small>{milestoneDate}</small>}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}


function PurchaseHistory() {
  const { user, authLoading, authError, retrySession } = useAuth()

  const [orders, setOrders] = useState<DemoOrder[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    if (authLoading || authError || !user) return

    let cancelled = false
    let sequence = 0

    const loadOrders = async (showLoading = true) => {
      const request = ++sequence
      if (showLoading) {
        setIsLoading(true)
        setLoadError('')
      }

      const legacyOrders = readDemoOrders().filter((order) =>
        order.userId === user.id
      )

      if (showLoading) setOrders(legacyOrders)

      try {
        const data = await allRows((from, to) => supabase
          .from('orders')
          .select(`
            id,
            order_reference,
            user_id,
            customer_name,
            customer_email,
            customer_contact,
            delivery_method,
            delivery_address,
            payment_method,
            subtotal,
            delivery_fee,
            total,
            status,
            confirmed_at,
            preparing_at,
            ready_at,
            completed_at,
            cancelled_at,
            cancellation_reason,
            cancelled_by,
            created_at,
            order_items (
              product_id,
              product_name,
              description,
              price,
              category,
              notes,
              tone,
              image,
              quantity
            )
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }).order('id').range(from, to))

        type SupabaseOrderRow = {
          order_reference: string
          user_id: string
          customer_name: string
          customer_email: string
          customer_contact: string
          delivery_method: DeliveryMethod
          delivery_address: DeliveryAddress | null
          payment_method: PaymentMethod
          subtotal: number | string
          delivery_fee: number | string
          total: number | string
          status: string
          confirmed_at: string | null
          preparing_at: string | null
          ready_at: string | null
          completed_at: string | null
          cancelled_at: string | null
          cancellation_reason: string | null
          cancelled_by: string | null
          created_at: string
          order_items: Array<{
            product_id: string | null
            product_name: string
            description: string
            price: number | string
            category: string
            notes: string[]
            tone: Product['tone']
            image: string | null
            quantity: number
          }>
        }

        const rows = (data ?? []) as unknown as SupabaseOrderRow[]

        const onlineOrders: DemoOrder[] = rows.map((row) => ({
          id: row.order_reference,
          date: new Date(row.created_at).toLocaleString(),
          items: row.order_items.map((item, index) => ({
            id: item.product_id ?? `saved-item-${index}`,
            name: item.product_name,
            description: item.description,
            price: Number(item.price),
            category: item.category,
            notes: item.notes ?? [],
            tone: item.tone,
            ...(item.image ? { image: item.image } : {}),
            quantity: item.quantity,
          })),
          subtotal: Number(row.subtotal),
          deliveryMethod: row.delivery_method,
          deliveryFee: Number(row.delivery_fee),
          paymentMethod: row.payment_method,
          total: Number(row.total),
          customer: {
            name: row.customer_name,
            email: row.customer_email,
            contactNumber: row.customer_contact,
          },
          ...(row.delivery_address
            ? { deliveryAddress: row.delivery_address }
            : {}),
          status: row.status,
          confirmedAt: row.confirmed_at,
          preparingAt: row.preparing_at,
          readyAt: row.ready_at,
          completedAt: row.completed_at,
          cancelledAt: row.cancelled_at,
          cancellationReason: row.cancellation_reason,
          cancelledBy: row.cancelled_by,
          userId: row.user_id,
          userEmail: row.customer_email,
        }))

        if (!cancelled && request === sequence) {
          setLoadError('')
          const onlineIds = new Set(onlineOrders.map((order) => order.id))
          const remainingLegacyOrders = legacyOrders.filter(
            (order) => !onlineIds.has(order.id)
          )

          setOrders([...onlineOrders, ...remainingLegacyOrders])
        }
      } catch (error) {
        console.error('Unable to load purchase history:', error)

        if (!cancelled && request === sequence) {
          setLoadError(
            'We could not load your online purchase history. Please try again.'
          )
        }
      } finally {
        if (!cancelled && request === sequence) {
          setIsLoading(false)
        }
      }
    }

    const orderChannel = supabase
      .channel(`purchase-history-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          if (!cancelled) {
            void loadOrders(false)
          }
        }
      )
      .subscribe(status => { if (status === 'SUBSCRIBED' && !cancelled) void loadOrders(false) })
    const reload = () => { if (!document.hidden) void loadOrders(false) }
    window.addEventListener('online', reload)
    document.addEventListener('visibilitychange', reload)
    void loadOrders()
    
    return () => {
      cancelled = true
      window.removeEventListener('online', reload)
      document.removeEventListener('visibilitychange', reload)
      void supabase.removeChannel(orderChannel)
    }

  }, [user, authLoading, authError, retryCount])

  if (authLoading) {
    return <main className="page"><p role="status">Restoring your account...</p></main>
  }

  if (authError) {
    return <AuthRecoveryScreen message={authError} onRetry={retrySession} />
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: '/history' }} />
  }

  return <main className="page">
    <div className="purchase-history-toolbar">
      <BackButton fallbackTo="/account" />
    </div>

    <header className="page-heading">
      <p className="eyebrow">YOUR ORDERS</p>
      <h1>Purchase History</h1>
    </header>

    {isLoading && (
      <p role="status">Loading your purchase history...</p>
    )}

    {loadError && (
      <div className="checkout-error" role="alert">
        <p>{loadError}</p>
        <button
          type="button"
          className="back-button"
          onClick={() => setRetryCount((count) => count + 1)}
        >
          Try Again
        </button>
      </div>
    )}

    {!isLoading && orders.length > 0 && (
      <div className="order-list">
        {orders.map((order) => (
          <article className="order-card" key={order.id}>
            <div className="order-card-head">
              <div>
                <p>ORDER</p>
                <strong>{displayOrderReference(order.id)}</strong>
              </div>
              <div>
                <p>DATE</p>
                <strong>{order.date}</strong>
              </div>
              <span>{displayOrderStatus(order.status)}</span>
            </div>

            <OrderProgress order={order} />

            <div className="order-products">
              {order.items.map((item, index) => (
                <div key={`${item.name}-${index}`}>
                  <span>{item.name}</span>
                  <strong>Qty {item.quantity}</strong>
                </div>
              ))}
            </div>

            <div className="order-history-details">
              <div>
                <span>Customer</span>
                <strong>{order.customer?.name ?? order.userEmail}</strong>
              </div>
              <div>
                <span>Delivery method</span>
                <strong>{getDeliveryMethodLabel(order.deliveryMethod)}</strong>
              </div>
              <div>
                <span>Delivery fee</span>
                <strong>
                  {order.deliveryFee === undefined
                    ? 'Not recorded'
                    : order.deliveryFee === 0
                      ? 'FREE (₱0)'
                      : formatPeso(order.deliveryFee)}
                </strong>
              </div>
              <div>
                <span>Payment method</span>
                <strong>{getPaymentMethodLabel(order.paymentMethod)}</strong>
              </div>
              <div>
                <span>Product subtotal</span>
                <strong>{formatPeso(order.subtotal ?? order.total)}</strong>
              </div>
              <div>
                <span>Total quantity</span>
                <strong>
                  {order.items.reduce((sum, item) => sum + item.quantity, 0)}
                </strong>
              </div>
            </div>

            {order.deliveryAddress && (
              <p className="order-history-address">
                Delivery address: {
                  [
                    order.deliveryAddress.fullName,
                    order.deliveryAddress.contactNumber,
                    order.deliveryAddress.region,
                    order.deliveryAddress.province,
                    order.deliveryAddress.city,
                    order.deliveryAddress.barangay,
                    order.deliveryAddress.street,
                    order.deliveryAddress.landmark,
                    order.deliveryAddress.instructions,
                  ].filter(Boolean).join(', ')
                }
              </p>
            )}

            <div className="order-total">
              <span>Final total</span>
              <strong>{formatPeso(order.total)}</strong>
            </div>
          </article>
        ))}
      </div>
    )}

    {!isLoading && !loadError && orders.length === 0 && (
      <div className="empty-state">
        <ShoppingBag />
        <h2>You haven't placed any orders yet.</h2>
        <p>Find a fragrance that feels like you.</p>
        <NavLink className="primary-button" to="/shop">
          Start Shopping
        </NavLink>
      </div>
    )}
  </main>
}

function About() {
  return <main className="about-page">
    <div className="about-page-back"><BackButton /></div>
    <section className="about-hero"><p className="eyebrow">ABOUT [alt]</p><h1>Scents for every version of you.</h1><p>We make it easier to explore fragrance, understand your preferences, and find an everyday scent that feels personal.</p></section>
    <section className="about-editorial"><div><Flower2 /><h2>Our Philosophy</h2><p>Fragrance should feel expressive, approachable, and made for real life—not reserved for special occasions.</p></div><div><Sparkles /><h2>Our Mission</h2><p>To help people discover affordable perfumes confidently through simple guidance and thoughtful recommendations.</p></div><div><ShoppingBag /><h2>Our Vision</h2><p>To become a welcoming scent community where every person can find and enjoy their signature fragrance.</p></div></section>
  </main>
}

function Account() {
  const {
    user,
    authLoading,
    authError,
    profileError,
    retrySession,
    retryProfile,
  } = useAuth()
  if (authLoading) return <main className="page"><p role="status">Restoring your account...</p></main>
  if (authError) return <AuthRecoveryScreen message={authError} onRetry={retrySession} />
  if (profileError) {
    return <main className="page account-page">
      <BackButton />
      <div className="empty-state">
        <h1>Profile unavailable</h1>
        <p className="form-error" role="alert">{profileError}</p>
        <button className="primary-button" type="button" onClick={retryProfile}>
          Retry profile loading
        </button>
      </div>
    </main>
  }
  if (!user) return <Navigate to="/login" replace state={{ from: '/account' }} />
  return <AccountContent key={user.id} user={user} />
}

function AccountContent({ user }: { user: User }) {
  const { updateProfile, updateEmail, logout } = useAuth()
  const navigate = useNavigate()
  const { products, loading: productsLoading, error } = useProducts()

  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [profileNotice, setProfileNotice] = useState('')
  const [profileSaveError, setProfileSaveError] = useState('')
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [chosenId, setSelectedId] = useState('')
  const [qrUrl, setQrUrl] = useState('')
  const [productUrl, setProductUrl] = useState('')
  const [qrError, setQrError] = useState('')

  const selectedId = products.some(item => item.id === chosenId) ? chosenId : products[0]?.id ?? ''

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault()
    setProfileSaveError('')
    setProfileNotice('')

    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setProfileSaveError('Enter your name and a valid email address.')
      return
    }

    const requestedEmail = email.trim().toLowerCase()
    let nameSaved = false
    setIsSavingProfile(true)
    try {
      await updateProfile(name, user.id)
      nameSaved = true

      if (requestedEmail !== user.email.trim().toLowerCase()) {
        const result = await updateEmail(requestedEmail, user.id)
        if (result.confirmationPending) {
          setEmail(user.email)
          setProfileNotice(`Your name was saved. Confirm the email change sent to ${result.requestedEmail}; your current email remains ${user.email} until confirmation.`)
          return
        }
      }

      setProfileNotice('Profile changes saved.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Please try again.'
      setProfileSaveError(nameSaved
        ? `Your name was saved, but the email change failed: ${message}`
        : message)
      if (nameSaved) setEmail(user.email)
    } finally {
      setIsSavingProfile(false)
    }
  }

  const generateQr = async () => {
    if (!selectedId) {
      setQrError('Please select a fragrance first.')
      return
    }

    const url = new URL('/product/' + encodeURIComponent(selectedId), window.location.origin).href
    setQrError('')

    try {
      const dataUrl = await QRCode.toDataURL(url, {
        width: 320,
        margin: 2,
        color: { dark: '#171514', light: '#FFFAFA' },
      })

      setProductUrl(url)
      setQrUrl(dataUrl)
    } catch (error) {
      console.error('Unable to generate the product QR code.', error)
      setQrError('The QR code could not be generated. Please try again.')
    }
  }

  return (
    <main className="page account-page">
      <BackButton />

      <header className="page-heading">
        <p className="eyebrow">ACCOUNT CENTER</p>
        <h1>Welcome, {user.name}</h1>
      </header>

      <div className="account-history-link">
        <NavLink
          className="back-button"
          to="/history"
          state={{ from: '/account' }}
        >
          View Purchase History
        </NavLink>
      </div>

      <div className="account-layout">
        <section className="profile-card">
          <h2>Profile Details</h2>

          {profileNotice && <p className="saved-message" role="status">{profileNotice}</p>}

          {profileSaveError && (
            <p className="form-error" role="alert">{profileSaveError}</p>
          )}

          <form onSubmit={saveProfile}>
            <label>
              Name
              <input
                required
                value={name} disabled={isSavingProfile}
                onChange={(e) => {
                  setName(e.target.value)
                  setProfileNotice('')
                  setProfileSaveError('')
                }}
              />
            </label>

            <label>
              Email Address
              <input
                required
                type="email"
                value={email} disabled={isSavingProfile}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setProfileNotice('')
                  setProfileSaveError('')
                }}
              />
            </label>

            <button className="primary-button" type="submit" disabled={isSavingProfile} aria-busy={isSavingProfile}>
              {isSavingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          <button
            className="logout-button"
            onClick={async () => {
              if (await logout()) navigate('/')
            }}
          >
            Logout
          </button>
        </section>

        <section className="qr-card">
          <h2>Product QR Code Generator</h2>
          <p>Select a perfume to create its unique product link.</p>

          {productsLoading ? (
            <p>Loading fragrances...</p>
          ) : error ? (
            <p className="form-error" role="alert">{error}</p>
          ) : products.length === 0 ? (
            <p>No fragrances are currently available.</p>
          ) : (
            <>
              <label>
                Perfume
                <select
                  value={selectedId}
                  onChange={(e) => {
                    setSelectedId(e.target.value)
                    setQrUrl('')
                    setProductUrl('')
                    setQrError('')
                  }}
                >
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </label>

              <button
                className="primary-button"
                onClick={generateQr}
                disabled={!selectedId}
              >
                Generate QR Code
              </button>

              {qrError && (
                <p className="form-error" role="alert">{qrError}</p>
              )}

              {qrUrl && (
                <div className="qr-result">
                  <img
                    src={qrUrl}
                    alt={`QR code for ${
                      products.find((product) => product.id === selectedId)?.name || 'product'
                    }`}
                  />

                  <p>{productUrl}</p>

                  <a
                    className="back-button download-link"
                    href={qrUrl}
                    download={`${selectedId}-qr.png`}
                  >
                    <Download /> Download QR
                  </a>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  )
}
function Footer() {
  const location = useLocation()
  return <footer className="site-footer">
    <div className="site-footer__brand"><Logo /></div>
    <p className="site-footer__description">Affordable fragrances. Confidence every day.</p>
    <nav className="site-footer__links" aria-label="Footer navigation">
      <NavLink to="/shop">Shop</NavLink>
      <NavLink to="/quiz">Scent Quiz</NavLink>
      <NavLink to="/history" state={{ from: location.pathname }}>Purchase History</NavLink>
      <NavLink to="/account">Account Center</NavLink>
      <NavLink to="/about">About</NavLink>
    </nav>
    <span className="site-footer__copyright">© 2026 [alt]</span>
  </footer>
}

function ProfileErrorNotice() {
  const location = useLocation()
  const { profileError, retryProfile } = useAuth()
  if (!profileError || location.pathname === '/account') return null

  return <div className="page">
    <div className="form-error" role="alert">
      <p>{profileError}</p>
      <button className="back-button" type="button" onClick={retryProfile}>Retry profile loading</button>
    </div>
  </div>
}

function AppRoutes() {
  const location = useLocation()

  if (location.pathname === '/admin' || location.pathname === '/admin/') {
    return (
      <Routes>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    )
  }

  return <InternalNavigationProvider><Navbar key={location.pathname} /><ProfileErrorNotice /><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/forgot-password" element={<PasswordRecovery key="request" />} />
      <Route path="/reset-password" element={<PasswordRecovery key="reset" reset />} />
      <Route path="/login" element={<LoginPage key={location.key} />} />
    <Route path="/shop" element={<Shop />} />
    <Route path="/product/:id" element={<ProductPage />} />
    <Route path="/quiz" element={<ScentQuiz />} />
    <Route path="/cart" element={<CartPage />} />
    <Route path="/history" element={<PurchaseHistory />} />
    <Route path="/about" element={<About />} />
    <Route path="/account" element={<Account />} />
    <Route path="*" element={<main className="empty-state not-found"><BackButton /><h1>Page not found</h1><p>The page you requested could not be found.</p><NavLink className="primary-button" to="/">Return Home</NavLink></main>} />
  </Routes><Footer /></InternalNavigationProvider>
}

export default function App() {
  return (
    <AuthProvider>
      <ProductsProvider>
        <CartProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </CartProvider>
      </ProductsProvider>
    </AuthProvider>
  )
}