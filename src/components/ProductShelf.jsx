import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "./ui/ProductCard";

// Vitrine horizontal: título centralizado, carrossel e link "Ver tudo".
const ProductShelf = ({ title, subtitle, products, onSelectProduct, onSeeAll }) => {
  const trackRef = useRef(null);
  // Quais setas fazem sentido agora: [anterior, próxima]
  const [canScroll, setCanScroll] = useState([false, false]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const update = () =>
      setCanScroll([
        track.scrollLeft > 4,
        track.scrollLeft + track.clientWidth < track.scrollWidth - 4,
      ]);
    update();
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      track.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [products.length]);

  const scrollBy = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: "smooth" });
  };

  if (!products.length) return null;

  return (
    <section>
      <div className="text-center mb-6">
        <h2 className="text-xl lg:text-2xl font-bold uppercase tracking-[0.15em] text-white">
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm text-white/65 mt-1">{subtitle}</p>
        )}
        <span className="block w-8 h-0.5 bg-primary mx-auto mt-4 rounded-full" />
      </div>

      <div className="relative group/shelf">
        <div
          ref={trackRef}
          className={`flex gap-4 lg:gap-6 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-5 px-5 lg:mx-0 lg:px-0 pb-2 ${products.length < 4 ? "lg:justify-center" : ""}`}
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="w-[46%] sm:w-56 lg:w-[calc((100%-4.5rem)/4)] shrink-0 snap-start"
            >
              <ProductCard
                product={product}
                onClick={() => onSelectProduct(product)}
              />
            </div>
          ))}
        </div>

        {[-1, 1].map((direction) => (
          canScroll[direction < 0 ? 0 : 1] && (
          <button
            key={direction}
            onClick={() => scrollBy(direction)}
            aria-label={direction < 0 ? "Anteriores" : "Próximos"}
            className={`hidden lg:flex absolute top-1/2 -translate-y-1/2 ${
              direction < 0 ? "-left-5" : "-right-5"
            } w-10 h-10 rounded-full bg-navy/90 backdrop-blur-md border border-white/15 items-center justify-center text-white hover:bg-primary hover:border-primary transition-all z-10`}
          >
            {direction < 0 ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
          </button>
          )
        ))}
      </div>

      {onSeeAll && (
        <div className="flex justify-center mt-5">
          <button
            onClick={onSeeAll}
            className="px-6 py-2 rounded-full border border-white/10 text-xs font-bold uppercase tracking-wide text-white/70 hover:text-white hover:border-primary/50 transition-all flex items-center gap-2"
          >
            Ver tudo <ArrowRight size={14} />
          </button>
        </div>
      )}
    </section>
  );
};

export default ProductShelf;
