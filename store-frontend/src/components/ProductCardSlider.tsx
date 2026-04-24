import React, { useRef, useEffect, useState
 } from "react";
import { ProductCard, ProductCardProps } from "./ProductCard";

interface ProductCardSliderProps {
  products: ProductCardProps[];
  title?: string;
}

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 640); // Tailwind's 'sm' breakpoint

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return isMobile;
};


export const ProductCardSlider: React.FC<ProductCardSliderProps> = ({
  products,
  title
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const slide = (direction: "left" | "right") => {
    const container = containerRef.current;
    if (!container) return;

    const firstCard = container.children[0] as HTMLElement;
    if (!firstCard) return;

    const cardWidth = firstCard.offsetWidth;
    const gap = 16;
    const scrollAmount = cardWidth + gap;

    container.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth"
    });
  };

  return (
    <div className="mt-5 relative w-full">
      {title && (
        <h2 className="absolute -top-3 right-4 bg-white dark:bg-gray-900 px-2 text-xl font-bold text-gray-800 dark:text-gray-200 z-20">
          {title}
        </h2>
      )}
      
      {/* Added border, rounded-lg, and p-4 for the frame */}
      <div className="relative w-full border border-gray-300 dark:border-gray-700 rounded-lg p-4 pt-6">

      {/* Left Arrow */}
      <button
        onClick={() => slide("left")}
        className="
          absolute left-2 top-1/2 -translate-y-1/2 z-10
          bg-white shadow rounded-full p-2 hover:bg-gray-100
        "
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="black"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>

      {/* Right Arrow */}
      <button
        onClick={() => slide("right")}
        className="
          absolute right-2 top-1/2 -translate-y-1/2 z-10 
          bg-white shadow rounded-full p-2 hover:bg-gray-100
        "
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="black"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="9 6 15 12 9 18" />
        </svg>
      </button>

      <div
        ref={containerRef}
        className="slider flex gap-4 overflow-x-auto scroll-smooth px-6"
      >
        {products.map((product) => (
          <div key={product.productId} className="flex-shrink-0">
            <ProductCard {...product} size={isMobile ? "tiny" : "small"} />
          </div>
        ))}
      </div>

      <style>
        {`
          .slider::-webkit-scrollbar {
            display: none;
          }
          .slider {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
        `}
      </style>
    </div>
    </div>
  );
};
