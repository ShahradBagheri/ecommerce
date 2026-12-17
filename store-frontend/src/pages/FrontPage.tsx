import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Bird, Cat, Dog, Fish, Grid2X2, House, Moon, Package, PawPrint, Search, ShoppingBag, Sun, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'
import { useStoreSettings } from '../hooks/useStoreSettings'
import { useTheme } from '../hooks/useTheme'
import apiService from '../services/apiService'
import MiniShowcase from '../components/MiniShowcase'
import type { CategoryResponse, ProductCardResponse, ShowcaseItemResponse } from '../types/api'
import './FrontPage.css'

const petLinks = [
  { key: 'cats', name: /^(cats?|گربه)$/i, icon: Cat, tone: 'lilac' },
  { key: 'dogs', name: /^(dogs?|سگ)$/i, icon: Dog, tone: 'peach' },
  { key: 'birds', name: /^(birds?|پرنده)$/i, icon: Bird, tone: 'mint' },
  { key: 'fish', name: /^(fish|ماهی)$/i, icon: Fish, tone: 'blue' },
] as const

const categoryTones = ['lilac', 'peach', 'mint', 'blue'] as const

function searchLink(query: string) {
  return `/products?${new URLSearchParams({ q: query })}`
}

function showcaseLink(item: ShowcaseItemResponse) {
  if (item.product) return `/product/${item.product.id}`
  if (item.subcategory) return `/products?subcategory=${item.subcategory.id}`
  if (item.category) return `/products?category=${item.category.id}`
  return '/products'
}

export default function FrontPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { settings } = useStoreSettings()
  const { theme, toggleTheme } = useTheme()
  const { isAuthenticated } = useAuth()
  const { itemCount, openDrawer } = useCart()
  const [query, setQuery] = useState('')
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [bestSellers, setBestSellers] = useState<ProductCardResponse[]>([])
  const [newProducts, setNewProducts] = useState<ProductCardResponse[]>([])
  const [showcase, setShowcase] = useState<ShowcaseItemResponse[]>([])
  const [groups, setGroups] = useState<{ id: number; name: string; products: ProductCardResponse[] }[]>([])

  useEffect(() => {
    let active = true
    void apiService.getCategories().then(items => {
      if (active) setCategories([...items].sort((a, b) => a.priority - b.priority))
    }).catch(() => {})
    void apiService.getTop10SellerProductCards().then(page => {
      if (active) setBestSellers(page.content)
    }).catch(() => {})
    void apiService.getTop10NewProductCards().then(page => {
      if (active) setNewProducts(page.content)
    }).catch(() => {})
    void apiService.getShowcaseItems().then(items => {
      if (active) setShowcase([...items].sort((a, b) => a.priority - b.priority))
    }).catch(() => {})
    void apiService.getSubcategories().then(async items => {
      if (!active) return
      const results = await Promise.allSettled(items.slice(0, 3).map(async item => {
        const { content } = await apiService.getTop10ProductsInSubcategory(item.id)
        return { id: item.id, name: item.name, products: content }
      }))
      if (active) setGroups(results.flatMap(result =>
        result.status === 'fulfilled' && result.value.products.length ? [result.value] : []
      ))
    }).catch(() => {})
    return () => { active = false }
  }, [])

  const language = i18n.resolvedLanguage ?? 'fa'
  const isRtl = i18n.dir(language) === 'rtl'
  const DirectionArrow = isRtl ? ArrowLeft : ArrowRight
  const accountLink = isAuthenticated ? '/profile' : '/login'
  const configuredName = settings?.storeName?.trim()
  const storeName = configuredName && configuredName !== 'default' ? configuredName : t('home.storeName')
  const logo = (theme === 'dark' ? settings?.darkLogoUrl : undefined) || settings?.logoUrl
  const number = new Intl.NumberFormat(language, { maximumFractionDigits: 2 })
  const showcaseSlots: ShowcaseItemResponse[][] = []
  let pendingMiniSlot: ShowcaseItemResponse[] | undefined
  for (const item of showcase) {
    if (item.mini && pendingMiniSlot) {
      pendingMiniSlot.push(item)
      pendingMiniSlot = undefined
    } else {
      const slot = [item]
      showcaseSlots.push(slot)
      if (item.mini) pendingMiniSlot = slot
    }
  }
  const shortcuts = categories.length
    ? categories.slice(0, 4).map((category, index) => {
      const pet = petLinks.find(link => link.name.test(category.name.trim()))
      return {
        label: category.name, to: `/products?category=${category.id}`,
        icon: pet?.icon ?? PawPrint, tone: pet?.tone ?? categoryTones[index],
      }
    })
    : petLinks.map(({ key, icon, tone }) => ({
      label: t(`home.${key}`), to: searchLink(t(`home.${key}Query`)), icon, tone,
    }))

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    navigate(query.trim() ? searchLink(query.trim()) : '/products')
  }

  function productSection(title: string, products: ProductCardResponse[], to: string) {
    return (
      <section className="pet-section" aria-label={title}>
        <div className="pet-section-head">
          <h2>{title}</h2>
          <Link className="pet-more" to={to}>{t('home.viewAll')} <DirectionArrow size={16} /></Link>
        </div>
        <div className="pet-products">
          {products.slice(0, 4).map((product, index) => {
            const onSale = product.salePrice !== null && product.salePrice < product.basePrice
            const price = onSale ? product.salePrice ?? product.basePrice : product.basePrice
            return (
              <Link className={`pet-product pet-tone-${categoryTones[index]}`} to={`/product/${product.productId}`} key={product.productId}>
                <span className="pet-product-copy">
                  <strong>{product.productName}</strong>
                  {product.hasStock ? (
                    <span className="pet-price">
                      {number.format(price)} <small>{t('product.currencySymbol')}</small>
                      {onSale && <del>{number.format(product.basePrice)}</del>}
                    </span>
                  ) : <span className="pet-price">{t('common.outOfStock')}</span>}
                </span>
                <span className="pet-product-open" aria-hidden="true"><DirectionArrow size={18} /></span>
                <span className="pet-product-image">
                  {product.productImageUrl
                    ? <img src={apiService.getImageUrl(product.productImageUrl)} alt="" loading="lazy" />
                    : <Package size={38} />}
                </span>
              </Link>
            )
          })}
        </div>
      </section>
    )
  }

  return (
    <div className="pet-home" dir={isRtl ? 'rtl' : 'ltr'}>
      <header className="pet-header pet-container">
        <Link className="pet-brand" to="/">
          <span className="pet-brand-mark">
            {logo ? <img src={apiService.getImageUrl(logo)} alt="" /> : <PawPrint size={24} />}
          </span>
          <span>{storeName}</span>
        </Link>
        <nav className="pet-desktop-nav" aria-label={t('home.navigation')}>
          <Link to="/" aria-current="page">{t('navbar.home')}</Link>
          <Link to="/products">{t('navbar.products')}</Link>
          <a href="#pet-categories">{t('navbar.categories')}</a>
        </nav>
        <div className="pet-header-actions">
          <button type="button" className="pet-icon-button" onClick={toggleTheme} aria-label={t(theme === 'dark' ? 'home.lightTheme' : 'home.darkTheme')}>
            {theme === 'dark' ? <Sun size={21} /> : <Moon size={21} />}
          </button>
          <Link className="pet-icon-button pet-desktop-account" to={accountLink} aria-label={t('home.account')}><UserRound size={21} /></Link>
          <button type="button" className="pet-icon-button" onClick={openDrawer} aria-label={t('cart.title')}>
            <ShoppingBag size={21} />
            {itemCount > 0 && <span className="pet-cart-count">{number.format(itemCount)}</span>}
          </button>
        </div>
      </header>

      <div className="pet-container">
        <section className="pet-hero" aria-labelledby="pet-hero-title">
          <img className="pet-hero-image" src="/home/pet-hero.jpg" alt="" fetchPriority="high" />
          <div className="pet-hero-copy">
            <h1 id="pet-hero-title">{t('home.heroTitle')}</h1>
            <p>{t('home.heroDescription')}</p>
            <Link to="/products" className="pet-hero-link">{t('home.shopNow')} <DirectionArrow size={17} /></Link>
          </div>
          <form className="pet-search" role="search" onSubmit={handleSearch}>
            <input type="search" value={query} onChange={event => setQuery(event.target.value)} aria-label={t('search.search')} placeholder={t('home.searchPlaceholder')} />
            <button type="submit" aria-label={t('search.search')}><Search size={20} /></button>
          </form>
        </section>

        <section className="pet-section" id="pet-categories" aria-labelledby="pet-category-title">
          <div className="pet-section-head">
            <h2 id="pet-category-title">{t('navbar.categories')}</h2>
            <Link className="pet-more" to="/products">{t('home.viewAll')} <DirectionArrow size={16} /></Link>
          </div>
          <div className="pet-categories">
            {shortcuts.map(({ label, to, icon: Icon, tone }) => (
              <Link className="pet-category" to={to} key={to}>
                <span className={`pet-category-icon pet-tone-${tone}`}><Icon size={22} strokeWidth={1.8} /></span>
                <span>{label}</span>
              </Link>
            ))}
          </div>
        </section>

        {bestSellers.length > 0
          ? productSection(t('product.topSellers'), bestSellers, '/products?sort=popular')
          : (
            <section className="pet-section" aria-labelledby="pet-essentials">
              <div className="pet-section-head">
                <h2 id="pet-essentials">{t('home.essentials')}</h2>
                <Link className="pet-more" to="/products">{t('home.viewAll')} <DirectionArrow size={16} /></Link>
              </div>
              <div className="pet-collections">
                {(['food', 'toys'] as const).map(key => (
                  <Link key={key} className={`pet-collection pet-collection-${key}`} to={searchLink(t(`home.${key}Query`))}>
                    <span><strong>{t(`home.${key}`)}</strong><small>{t(`home.${key}Description`)}</small></span>
                    <span className="pet-product-open" aria-hidden="true"><DirectionArrow size={18} /></span>
                    <img src={`/home/pet-${key}.jpg`} alt="" />
                  </Link>
                ))}
              </div>
            </section>
          )}

        {showcase.length > 0 && (
          <section className="pet-section" aria-labelledby="pet-showcase-title">
            <div className="pet-section-head"><h2 id="pet-showcase-title">{t('home.showcase')}</h2></div>
            <div className="pet-showcase">
              {showcaseSlots.map(slot => {
                const cards = slot.map(item => (
                  <Link className="pet-showcase-card" key={item.id} to={showcaseLink(item)}>
                    <img src={apiService.getImageUrl(item.imageUrl)} alt="" loading="lazy" />
                    <span>{item.product?.name || item.subcategory?.name || item.category?.name || t('navbar.products')} <DirectionArrow size={17} /></span>
                  </Link>
                ))
                return slot[0].mini
                  ? <MiniShowcase key={slot[0].id}>{cards}</MiniShowcase>
                  : <div className="pet-showcase-slot" key={slot[0].id}>{cards}</div>
              })}
            </div>
          </section>
        )}

        {newProducts.length > 0 && productSection(t('product.newProducts'), newProducts, '/products?sort=new')}
        {groups.map(group => <div key={group.id}>{productSection(group.name, group.products, `/products?subcategory=${group.id}`)}</div>)}

        <div className="pet-footer">
          <span><PawPrint size={17} /> {storeName}</span>
          <Link to="/products">{t('navbar.products')} <DirectionArrow size={15} /></Link>
        </div>
      </div>

      <nav className="pet-bottom-nav" aria-label={t('home.navigation')}>
        <Link to="/" aria-current="page"><House size={20} /><span>{t('navbar.home')}</span></Link>
        <Link to="/products"><Grid2X2 size={20} /><span>{t('navbar.products')}</span></Link>
        <button type="button" onClick={openDrawer}><ShoppingBag size={20} /><span>{t('cart.title')}</span>{itemCount > 0 && <span className="pet-cart-count">{number.format(itemCount)}</span>}</button>
        <Link to={accountLink}><UserRound size={20} /><span>{t('home.account')}</span></Link>
      </nav>
    </div>
  )
}
