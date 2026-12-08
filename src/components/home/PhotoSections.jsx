import React from "react";
import { ArrowRight } from "lucide-react";
import { FILTERS, getCollections } from "../../lib/products";

const photosOf = (product) =>
  [product.image || product.img, ...(product.images || [])].filter(Boolean);

const Title = ({ children, subtitle }) => (
  <div className="text-center mb-8">
    <h2 className="text-xl lg:text-2xl font-bold uppercase tracking-[0.15em] text-white">
      {children}
    </h2>
    {subtitle && <p className="text-sm text-white/65 mt-1">{subtitle}</p>}
    <span className="block w-8 h-0.5 bg-primary mx-auto mt-4 rounded-full" />
  </div>
);

// Cartazes grandes das coleções, cada um com uma foto da própria coleção.
export const CollectionBanners = ({ products, onSelectFilter }) => {
  const banners = getCollections(products)
    .map((name) => {
      const items = products.filter((p) => p.collection === name);
      return { name, count: items.length, photo: items.flatMap(photosOf)[0] };
    })
    .filter((banner) => banner.photo);

  if (!banners.length) return null;

  return (
    <section>
      <Title subtitle="Escolha o seu time">Coleções</Title>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6">
        {banners.map((banner) => (
          <button
            key={banner.name}
            onClick={() => onSelectFilter(FILTERS.collection(banner.name))}
            className="group relative aspect-[4/5] rounded-2xl overflow-hidden bg-secondary text-left"
          >
            <img
              src={banner.photo}
              alt=""
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <span className="absolute left-5 right-5 bottom-5 text-snow">
              <span className="block text-lg font-bold uppercase tracking-wider">
                {banner.name}
              </span>
              <span className="mt-1 flex items-center gap-2 text-xs">
                {banner.count} {banner.count === 1 ? "modelo" : "modelos"}
                <ArrowRight size={14} />
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};

// Mural de fotos dos produtos: no máximo duas por produto, sem repetir.
export const PhotoGallery = ({ products, onSelectProduct }) => {
  const seen = new Set();
  const shots = [1, 2]
    .flatMap((position) =>
      products.map((product) => ({ product, src: photosOf(product)[position] })),
    )
    .filter(({ src }) => src && !seen.has(src) && seen.add(src))
    .slice(0, 8);

  if (shots.length < 4) return null;

  return (
    <section>
      <Title subtitle="Detalhes e caimento">Veja de perto</Title>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 lg:gap-3">
        {shots.slice(0, shots.length - (shots.length % 4)).map(({ product, src }) => (
          <button
            key={src}
            onClick={() => onSelectProduct(product)}
            className="group relative aspect-square overflow-hidden rounded-xl bg-secondary"
          >
            <img
              src={src}
              alt={product.name}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <span className="absolute inset-x-0 bottom-0 p-2 bg-black/60 text-snow text-xs font-bold translate-y-full group-hover:translate-y-0 transition-transform">
              {product.name}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};
