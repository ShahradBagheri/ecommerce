import type { ReactElement } from 'react'

type ImageLinkProps = {
  image: string
  alt: string
  link: string
  title?: string
}

export default function ImageLink({
  image,
  alt,
  link,
  title = ''
}: ImageLinkProps): ReactElement {
  return (
    <a
      href={link}
      className="relative block rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-shadow duration-200 group h-48"
    >
      <img
        src={image}
        alt={alt}
        className="w-full h-full object-cover group-hover:scale-105 transform transition-transform duration-300"
      />
      {title && (
        <div className="absolute inset-0 bg-black bg-opacity-30 group-hover:bg-opacity-40 transition-all duration-300 flex items-center justify-center">
          <h3 className="text-white text-2xl font-bold text-center px-4">
            {title}
          </h3>
        </div>
      )}
    </a>
  )
}
