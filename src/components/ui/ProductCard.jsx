import React, { useState, useRef, useMemo } from "react";
import { ShoppingBag } from "lucide-react";
import { formatPrice } from "../../lib/products";

const ProductCard = ({ product, onClick }) => {
  // Recebendo 'product' e 'onClick'
  const [activeImage, setActiveImage] = useState(0);
  const scrollRef = useRef(null);

  // --- 1. LÓGICA DE DADOS BLINDADA ---
  const name = product.name || product.nome || "Produto sem nome";
  const price = product.price || product.preco || 0;
  const collection = product.collection || product.colecao || "Coleção Oficial";

  // Verifica Pronta Entrega (checa várias possibilidades de nome de coluna)
  const isProntaEntrega =
    product.is_ready === true ||
    product.pronta_entrega === true ||
    product.stock_status === "ready";

  // Verifica Categoria (Se o banco falhar, tenta achar "Kit" no nome do produto)
  const categoryRaw = (
    product.category ||
    product.categoria ||
    ""
  ).toLowerCase();
  const nameLower = name.toLowerCase();

  const isKit =
    categoryRaw.includes("kit") ||
    categoryRaw.includes("conjunto") ||
    nameLower.includes("kit ") || // Procura "Kit" no nome
    nameLower.includes("conjunto");

  const isPecaUnica =
    categoryRaw === "unit" ||
    categoryRaw === "peça" ||
    categoryRaw === "peca" ||
    categoryRaw === "avulso";

  // --- 2. LÓGICA DE IMAGEM (CARROSSEL) ---
  const images = useMemo(() => {
    const mainImage = product.image || product.img;
    const gallery = product.images || [];

    if (!mainImage && gallery.length === 0) return [];

    if (mainImage) {
      const combined = [
        mainImage,
        ...gallery.filter((img) => img !== mainImage),
      ];
      return combined;
    }
    return gallery;
  }, [product.image, product.img, product.images]);

  const handleScroll = () => {
    if (scrollRef.current) {
      const scrollLeft = scrollRef.current.scrollLeft;
      const width = scrollRef.current.offsetWidth;
      const index = Math.round(scrollLeft / width);
      setActiveImage(index);
    }
  };

  return (
    <div className="bg-navy-light rounded-2xl overflow-hidden border border-white/5 shadow-lg flex flex-col h-full group animate-fade-in relative hover:border-white/15 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-0.5 transition-all duration-300">
      {/* --- ÁREA DA IMAGEM --- */}
      <div className="relative aspect-[4/5] bg-navy">
        {/* Scroll das Imagens */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="absolute inset-0 flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
        >
          {images.length > 0 ? (
            images.map((img, index) => (
              <div
                key={index}
                className="w-full h-full flex-shrink-0 snap-center relative cursor-pointer"
                onClick={() => onClick && onClick(product)}
              >
                <img
                  src={img}
                  alt={index === 0 ? name : ""}
                  loading="lazy"
                  className="w-full h-full object-cover"
                  onError={(e) => (e.target.style.display = "none")}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy/60 via-transparent to-transparent opacity-60" />
              </div>
            ))
          ) : (
            <div
              onClick={() => onClick && onClick(product)}
              className="w-full h-full flex items-center justify-center text-white/35 cursor-pointer"
            >
              <ShoppingBag size={32} />
            </div>
          )}
        </div>

        {/* Indicadores (Dots) */}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-0 w-full flex justify-center gap-1.5 z-10">
            {images.map((_, i) => (
              <div
                key={i}
                className={`
                  h-1.5 rounded-full transition-all duration-300 shadow-sm
                  ${i === activeImage ? "w-4 bg-snow" : "w-1.5 bg-white/30"}
                `}
              />
            ))}
          </div>
        )}

        {/* --- BADGES / TAGS CORRIGIDAS --- */}
        <div className="absolute top-2 right-2 flex flex-col gap-1.5 z-20 items-end pointer-events-none">
          {/* TAG DE STATUS (Sempre mostra uma) */}
          {isProntaEntrega ? (
            <span className="text-[10px] font-bold uppercase bg-emerald-500 text-snow px-2.5 py-1.5 rounded shadow-md border border-white/10 flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>
              Pronta Entrega
            </span>
          ) : (
            <span className="text-[9px] font-bold uppercase bg-blue-600/90 backdrop-blur-md text-white px-2 py-1 rounded shadow-md border border-white/10">
              Encomenda
            </span>
          )}

          {/* TAG DE TIPO (Kit ou Peça) */}
          {isKit && (
            <span className="top-2 right-0 text-[6px] font-bold uppercase bg-black/70 backdrop-blur-md text-snow px-2 py-1 rounded border border-white/10 shadow-sm">
              Kit / Conjunto
            </span>
          )}

          {isPecaUnica && (
            <span className="text-[6px] font-bold uppercase bg-white/20 backdrop-blur-md text-white px-2 py-1 rounded border border-white/10 shadow-sm">
              Peça Única
            </span>
          )}
        </div>
      </div>

      {/* --- INFO DO PRODUTO: nome, preço e botão Comprar --- */}
      <div className="p-3 lg:p-4 flex flex-col flex-1 text-center bg-navy-light">
        <div
          onClick={() => onClick && onClick(product)}
          className="cursor-pointer flex-1"
        >
          <h3 className="text-xs lg:text-sm font-bold uppercase tracking-wide text-white leading-tight line-clamp-2 min-h-[2.5em]">
            {name}
          </h3>
          <p className="text-[11px] lg:text-xs text-white/65 mt-1 line-clamp-1">
            {collection}
          </p>
        </div>

        <div className="mt-3 pt-3 border-t border-white/10">
          <p className="text-base lg:text-lg font-bold text-primary-light">
            {formatPrice(price)}{" "}
            <span className="text-xs font-medium text-white/65">no Pix</span>
          </p>
        </div>

        <button
          onClick={() => onClick && onClick(product)}
          className="mt-3 w-full h-10 rounded-xl bg-primary text-snow text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-primary/20 hover:brightness-110 active:scale-[0.98] transition-all"
        >
          <ShoppingBag size={14} /> Comprar
        </button>
      </div>
    </div>
  );
};

export default ProductCard;
