import React, { useMemo } from "react";
import { Search, PackageOpen, Zap } from "lucide-react";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import ProductCard from "../components/ui/ProductCard";
import useProducts from "../hooks/useProducts";
import {
  FILTERS,
  getCategories,
  getCollections,
  hasVisibleStock,
  matchesFilter,
  matchesSearch,
} from "../lib/products";

// Filtro e busca vivem no App (params), para o Header e a Home poderem
// abrir o catálogo já filtrado e para a seleção sobreviver ao voltar do produto.
const CatalogScreen = ({
  onNavigate,
  onSelectProduct,
  cartItems = [],
  user,
  params,
  onParamsChange,
}) => {
  const activeFilter = params?.filter || FILTERS.all;
  const searchTerm = params?.search || "";
  const setActiveFilter = (filter) => onParamsChange({ filter, search: "" });
  const setSearchTerm = (search) =>
    onParamsChange({ filter: activeFilter, search });

  const { products, loading } = useProducts();

  const allFilters = useMemo(() => {
    const fixedFilters = [
      { id: "todos", label: "Tudo", type: "reset" },
      {
        id: "pronta",
        label: "Pronta Entrega",
        type: "status",
        icon: <Zap size={12} fill="currentColor" />,
      },
      ...getCategories(products.filter(hasVisibleStock)).map((c) => ({
        id: c.value,
        label: c.label,
        type: "category",
      })),
    ];
    const collectionFilters = getCollections(products).map((c) => ({
      id: c,
      label: c,
      type: "collection",
    }));
    return [...fixedFilters, ...collectionFilters];
  }, [products]);

  const activeLabel =
    activeFilter.type === "reset"
      ? "Catálogo"
      : allFilters.find(
      (f) => f.type === activeFilter.type && f.id === activeFilter.value,
    )?.label || "Catálogo";

  const filteredProducts = products.filter(
    (product) =>
      hasVisibleStock(product) &&
      matchesFilter(product, activeFilter) &&
      matchesSearch(product, searchTerm),
  );

  return (
    <div className="min-h-screen bg-navy pb-24 lg:pb-8 font-outfit text-white">
      <Header
        showCart
        cartCount={cartItems.length}
        onCart={() => onNavigate("cart")}
        showBack={false}
        search={searchTerm}
        onSearchChange={setSearchTerm}
        showAccount
        onAccount={() => onNavigate("account")}
        onNavigate={onNavigate}
        user={user}
      />

      <div className="pt-28 lg:pt-52 px-5 lg:px-8 lg:max-w-6xl lg:mx-auto space-y-6">
        {/* --- TÍTULO + CONTAGEM --- */}
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-xl lg:text-2xl font-bold uppercase tracking-[0.15em] text-white truncate">
            {searchTerm.trim() ? `Busca: “${searchTerm.trim()}”` : activeLabel}
          </h1>
          {!loading && (
            <p className="text-xs text-white/65 whitespace-nowrap" aria-live="polite">
              {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "produto" : "produtos"}
            </p>
          )}
        </div>

        {/* --- BARRA DE BUSCA (no desktop a busca fica no cabeçalho) --- */}
        <div className="flex gap-3 animate-fade-in lg:hidden">
          <div className="relative flex-1 group">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-white/45 group-focus-within:text-primary transition-colors"
              size={18}
            />
            <input
              type="text"
              placeholder="Buscar por nome, coleção, conjunto..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-12 pl-12 pr-4 bg-navy-light/50 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-primary/50 focus:bg-navy-light transition-all placeholder:text-white/45"
            />
          </div>
        </div>

        {/* --- LISTA UNIFICADA DE FILTROS --- */}
        <div className="p-1 flex gap-2 overflow-x-auto pb-2 no-scrollbar animate-slide-up mask-gradient-right">
          {allFilters.map((filter) => {
            const isActive =
              activeFilter.value === filter.id &&
              activeFilter.type === filter.type;
            return (
              <button
                key={`${filter.type}-${filter.id}`}
                onClick={() => {
                  setActiveFilter({ type: filter.type, value: filter.id });
                }}
                className={`
                  px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wide whitespace-nowrap transition-all border flex items-center gap-2
                  ${
                    isActive
                      ? "bg-primary text-snow border-primary shadow-lg shadow-primary/20 scale-105"
                      : "bg-transparent text-white/55 border-white/10 hover:border-white/30 hover:text-white"
                  }
                `}
              >
                {filter.icon && <span>{filter.icon}</span>}
                {filter.label}
              </button>
            );
          })}
        </div>

        {/* --- GRID DE PRODUTOS --- */}
        <div>
          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div
                  key={i}
                  className="bg-navy-light rounded-2xl h-[300px] border border-white/5 animate-pulse relative overflow-hidden"
                >
                  <div className="h-2/3 bg-white/5 w-full"></div>
                  <div className="p-4 space-y-2">
                    <div className="h-4 bg-white/5 rounded w-3/4"></div>
                    <div className="h-3 bg-white/5 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-20 opacity-50 flex flex-col items-center animate-fade-in">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 border border-white/5">
                <PackageOpen size={24} className="text-white/55" />
              </div>
              <p>Nenhum produto encontrado.</p>
              <button
                onClick={() => {
                  setActiveFilter(FILTERS.all);
                }}
                className="mt-4 text-primary text-sm font-bold hover:underline"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 animate-slide-up">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onClick={() => onSelectProduct(product)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <BottomNav
        active="catalog"
        onNavigate={onNavigate}
        cartCount={cartItems.length}
      />
    </div>
  );
};

export default CatalogScreen;
