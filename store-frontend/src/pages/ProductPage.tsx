import { useEffect, useState, type ReactElement } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import apiService from '../services/apiService'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'
import { ProductDetailsResponse, ProductStockType } from '../types/api'

export default function ProductPage(): ReactElement {
  const { productId } = useParams() as { productId?: string }
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { isAuthenticated } = useAuth()
  const { addItem, openDrawer } = useCart()
  const isRTL = i18n.language === 'fa'
  const currencySymbol = t('product.currencySymbol')
  const [productDetail, setProductDetail] = useState<ProductDetailsResponse | null>(null)
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null)
  const [quantity, setQuantity] = useState<number>(1)
  const [loading, setLoading] = useState(true)
  const [addingToCart, setAddingToCart] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cartMessage, setCartMessage] = useState<string | null>(null)
  const [cartError, setCartError] = useState<string | null>(null)

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    const id = Number(productId)
    if (!Number.isFinite(id) || id <= 0) {
      setError(t('product.notFound'))
      setLoading(false)
      return
    }

    const fetchProduct = async (): Promise<void> => {
      try {
        setLoading(true)
        setError(null)
        const detail = await apiService.loadProductDetailsById(id)
        setProductDetail(detail)
        if (detail.productVariantDetails.length > 0) {
          const cheapest = detail.productVariantDetails.reduce((current, candidate) => {
            const currentEffective = current.salePrice < current.price ? current.salePrice : current.price
            const candidateEffective = candidate.salePrice < candidate.price ? candidate.salePrice : candidate.price
            return candidateEffective < currentEffective ? candidate : current
          })
          setSelectedVariantId(cheapest.id)
          setQuantity(1)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : t('product.loadFailed'))
      } finally {
        setLoading(false)
      }
    }

    void fetchProduct()
  }, [productId, t])

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl p-6" dir={isRTL ? 'rtl' : 'ltr'}>
        <span className="sr-only">{t('common.loading')}</span>
        <div className="h-96 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
      </div>
    )
  }

  if (error || !productDetail) {
    return (
      <div className="mx-auto max-w-6xl p-6" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-6 text-center text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
          {t('common.error')}: {error ?? t('product.notFound')}
        </div>
      </div>
    )
  }

  const imageSrc = productDetail.imageUrl
    ? apiService.getImageUrl(productDetail.imageUrl)
    : `/images/products/${productId ?? 'default'}.jpg`

  const getEffectivePrice = (variant: typeof productDetail.productVariantDetails[number]): number | null => {
    const price = Number.isFinite(variant.price) ? variant.price : null
    const salePrice = Number.isFinite(variant.salePrice) ? variant.salePrice : null

    if (price === null && salePrice === null) {
      return null
    }

    if (price !== null && salePrice !== null) {
      return Math.min(price, salePrice)
    }

    return price ?? salePrice
  }

  const getMaxQuantity = (variant: typeof productDetail.productVariantDetails[number]): number => {
    if (productDetail.stockType === ProductStockType.SHARED) {
      return Math.max(0, Math.floor(productDetail.stock / variant.baseUnitAmount))
    }

    return Math.max(0, variant.stock)
  }

  const selectedVariant = productDetail.productVariantDetails.find(
    (variant) => variant.id === selectedVariantId
  )

  const selectedVariantBasePrice = selectedVariant && Number.isFinite(selectedVariant.price) ? selectedVariant.price : null
  const selectedVariantSalePrice = selectedVariant && Number.isFinite(selectedVariant.salePrice) ? selectedVariant.salePrice : null
  const selectedVariantMaxQuantity = selectedVariant ? getMaxQuantity(selectedVariant) : 0
  const selectedVariantIsOutOfStock = selectedVariantMaxQuantity <= 0
  const hasPrice = selectedVariantBasePrice !== null
  const hasSale = hasPrice && selectedVariantSalePrice !== null && selectedVariantSalePrice < selectedVariantBasePrice
  const displayPrice = hasSale ? selectedVariantSalePrice : selectedVariantBasePrice
  const discountPercentage = hasSale
    ? Math.round(((selectedVariantBasePrice - selectedVariantSalePrice) / selectedVariantBasePrice) * 100)
    : 0

  const formatCurrency = (value: number): string => {
    const decimals = Number.isInteger(value) ? 0 : 2
    const formatted = value.toLocaleString(i18n.language, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: true
    })
    return isRTL ? `${formatted} ${currencySymbol}` : `${currencySymbol}${formatted}`
  }

  const formatQuantity = (value: number): number => {
    if (Number.isNaN(value) || value <= 0) {
      return 1
    }
    return Math.min(Math.max(1, Math.floor(value)), selectedVariantMaxQuantity)
  }

  const onQuantityChange = (value: string): void => {
    const parsed = Number(value)
    setQuantity(formatQuantity(parsed))
  }

  const isSelectedVariantAvailable = selectedVariant && !selectedVariantIsOutOfStock
  const addToCartDisabled = !isSelectedVariantAvailable || displayPrice === null || quantity < 1 || quantity > selectedVariantMaxQuantity || addingToCart

  const onAddToCart = async (): Promise<void> => {
    setCartMessage(null)
    setCartError(null)

    if (!isAuthenticated) {
      navigate('/login')
      return
    }

    if (!selectedVariant || addToCartDisabled) {
      return
    }

    try {
      setAddingToCart(true)
      await addItem({
        productVariantId: selectedVariant.id,
        quantity,
        price: displayPrice!
      })
      setCartMessage(t('product.addedToCart'))
      openDrawer()
    } catch (err) {
      setCartError(err instanceof Error ? err.message : t('product.addToCartFailed'))
    } finally {
      setAddingToCart(false)
    }
  }

  return (
    <div className={`max-w-6xl mx-auto p-6 ${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <div className={`flex flex-col gap-6 ${isRTL ? 'md:flex-row-reverse' : 'md:flex-row'}`}>
        <div className="md:w-1/2 rounded-3xl overflow-hidden shadow-lg">
          <img src={imageSrc} alt={productDetail.name} className="w-full h-full object-cover" />
        </div>
        <div className="md:w-1/2 space-y-4">
          <div className="rounded-3xl bg-white dark:bg-gray-900 p-6 shadow-sm">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{productDetail.name}</h1>
            {productDetail.description && (
              <p className="text-gray-600 dark:text-gray-400 mt-3 whitespace-pre-line">
                {productDetail.description}
              </p>
            )}

            <div className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-950">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    {t('product.price')}
                  </p>
                  <div className="flex items-end gap-3">
                    {selectedVariantIsOutOfStock ? (
                      <p className="text-3xl font-bold text-red-600 dark:text-red-400">
                        {t('common.outOfStock')}
                      </p>
                    ) : !hasPrice ? (
                      <p className="text-3xl font-bold text-red-600 dark:text-red-400">
                        {t('common.outOfStock')}
                      </p>
                    ) : hasSale ? (
                      <>
                        <p className="text-3xl font-bold text-gray-900 dark:text-white">
                          {formatCurrency(displayPrice!)}
                        </p>
                        <p className="text-sm line-through text-gray-500 dark:text-gray-400">
                          {formatCurrency(selectedVariantBasePrice!)}
                        </p>
                      </>
                    ) : (
                      <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        {formatCurrency(displayPrice!)}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {selectedVariant ? selectedVariant.name : t('product.viewDetails')}
                </div>
              </div>

              {hasSale && !selectedVariantIsOutOfStock && (
                <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-red-100 px-3 py-1 text-sm font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                  {discountPercentage}% {t('product.off')}
                </div>
              )}

              {productDetail.productVariantDetails.length > 0 && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {productDetail.productVariantDetails.map((variant) => {
                    const variantPrice = getEffectivePrice(variant)
                    const variantHasPrice = variantPrice !== null
                    const variantMaxQuantity = getMaxQuantity(variant)
                    const variantHasStock = variantHasPrice && variantMaxQuantity > 0
                    const variantHasSale = Number.isFinite(variant.salePrice) && variant.salePrice < variant.price
                    const isSelected = variant.id === selectedVariantId
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(variant.id)
                          setQuantity(variantMaxQuantity > 0 ? 1 : 0)
                          setCartMessage(null)
                          setCartError(null)
                        }}
                        disabled={!variantHasStock}
                        className={`rounded-2xl border p-4 text-left transition focus:outline-none ${isSelected ? 'border-blue-600 bg-blue-50 text-blue-900 dark:border-blue-500 dark:bg-blue-950/60 dark:text-white' : 'border-gray-200 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100'} ${!variantHasStock ? 'cursor-not-allowed opacity-60' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-semibold">{variant.name}</span>
                          {variantHasPrice ? (
                            <span className="text-sm text-gray-500 dark:text-gray-400">{formatCurrency(variantPrice!)}</span>
                          ) : (
                            <span className="text-sm font-semibold text-red-600 dark:text-red-400">{t('common.outOfStock')}</span>
                          )}
                        </div>
                        <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                          <span>{variant.baseUnitAmount > 0 ? `Base unit: ${variant.baseUnitAmount}` : 'Base unit unavailable'}</span>
                          {variantHasStock ? (
                            <span className="block">{`Available: ${variantMaxQuantity}`}</span>
                          ) : (
                            <span className="block text-red-600 dark:text-red-400">{t('common.outOfStock')}</span>
                          )}
                        </div>
                        {variantHasPrice && variantHasSale ? (
                          <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                            <span className="line-through">{formatCurrency(variant.price)}</span>
                          </div>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_auto] items-end">
              <input
                id="quantity"
                type="number"
                min={1}
                max={selectedVariantMaxQuantity}
                value={quantity}
                onChange={(event) => onQuantityChange(event.target.value)}
                className="rounded-2xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                disabled={!isSelectedVariantAvailable}
              />
            </div>
            <button
              type="button"
              onClick={() => void onAddToCart()}
              disabled={addToCartDisabled}
              className={`mt-6 w-full rounded-2xl px-6 py-3 text-white transition ${addToCartDisabled ? 'cursor-not-allowed bg-gray-400 dark:bg-gray-600' : 'bg-blue-600 hover:bg-blue-700'}`}
            >
              {addingToCart ? t('product.addingToCart') : t('product.addToCart')}
            </button>
            {cartMessage && (
              <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
                {cartMessage}
              </div>
            )}
            {cartError && (
              <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
                {cartError}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
