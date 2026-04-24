import { useState, useEffect, type ReactElement } from 'react'
import ImageLink from './ImageLink'
import apiService from '../services/apiService'
import { ShowcaseItemResponse } from '../types/api'

export default function MiniShowcase(): ReactElement {
  const [miniShowcaseItems, setMiniShowcaseItems] = useState<ShowcaseItemResponse[]>([])
  const [loading, setLoading] = useState<boolean>(true)

  useEffect(() => {
    const fetchMiniShowcaseItems = async (): Promise<void> => {
      try {
        const showcaseItems: ShowcaseItemResponse[] = await apiService.getShowcaseItems(true) // mini = true
        setMiniShowcaseItems(showcaseItems)
      } catch (error) {
        console.error('Failed to fetch mini showcase items:', error)
        setMiniShowcaseItems([])
      } finally {
        setLoading(false)
      }
    }

    fetchMiniShowcaseItems()
  }, [])

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[1, 2].map((i) => (
          <div key={i} className="h-48 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"></div>
        ))}
      </div>
    )
  }

  if (!miniShowcaseItems || miniShowcaseItems.length === 0) {
    return <></> // Don't show anything if no mini showcase items
  }

  // Special layout for 3 items: first 2 in a row, third takes full width
  if (miniShowcaseItems.length === 3) {
    return (
      <div className="space-y-6 mb-8">
        {/* First row: 2 items */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {miniShowcaseItems.slice(0, 2).map((item: ShowcaseItemResponse) => (
            <ImageLink
              key={item.id}
              image={apiService.getImageUrl(item.imageUrl)}
              alt={item.product?.name || 'Mini Showcase Item'}
              link={item.product ? `/product/${item.product.id}` : '#'}
              title={item.product?.name || ''}
            />
          ))}
        </div>
        {/* Second row: 1 item full width */}
        <div>
          <ImageLink
            key={miniShowcaseItems[2].id}
            image={apiService.getImageUrl(miniShowcaseItems[2].imageUrl)}
            alt={miniShowcaseItems[2].product?.name || 'Mini Showcase Item'}
            link={miniShowcaseItems[2].product ? `/product/${miniShowcaseItems[2].product.id}` : '#'}
            title={miniShowcaseItems[2].product?.name || ''}
          />
        </div>
      </div>
    )
  }

  return (
    <div className={`grid gap-6 mb-8 ${miniShowcaseItems.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
      {miniShowcaseItems.map((item: ShowcaseItemResponse) => (
        <ImageLink
          key={item.id}
          image={apiService.getImageUrl(item.imageUrl)}
          alt={item.product?.name || 'Mini Showcase Item'}
          link={item.product ? `/product/${item.product.id}` : '#'}
          title={item.product?.name || ''}
        />
      ))}
    </div>
  )
}