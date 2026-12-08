import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Sparkles,
  Shirt,
  CreditCard,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Activity,
  ChevronLeft,
  ChevronRight,
  Instagram,
  Star,
  Wind,
  Award,
  Zap,
  QrCode,
  MapPin,
  Layers,
  LayoutGrid,
  Package,
} from "lucide-react";
import Header from "../components/Header";
import ProductShelf from "../components/ProductShelf";
import HeroBackdrop from "../components/HeroBackdrop";
import {
  CollectionBanners,
  PhotoGallery,
} from "../components/home/PhotoSections";
import logodavid from "../assets/logodavid.png";
import useIsDesktop from "../hooks/useIsDesktop";
import useProducts from "../hooks/useProducts";
import {
  FILTERS,
  getCategories,
  getCollections,
  hasVisibleStock,
  matchesFilter,
} from "../lib/products";
import { INSTAGRAM_HANDLE, TESTIMONIALS } from "../config/store";

// Slides do banner principal (carrossel).
const SLIDES = [
  {
    badge: "Nova Coleção 2026",
    line1: "FAÇA PARTE",
    line2: "DESSE TIME",
    text: "Vista a camisa dos campeões.",
    cta: "Acessar Loja",
    filter: FILTERS.all,
  },
  {
    badge: "Pronta Entrega",
    line1: "ESCOLHA HOJE",
    line2: "RETIRE NO CT",
    text: "Peças em estoque, sem esperar a produção.",
    cta: "Ver pronta entrega",
    filter: FILTERS.ready,
  },
  {
    badge: "Kits",
    line1: "UNIFORME",
    line2: "COMPLETO",
    text: "Conjuntos para treinar e competir.",
    cta: "Ver kits",
    filter: FILTERS.kits,
  },
];

const BENEFITS = [
  { icon: Zap, color: "text-brand-orange", title: "Pronta entrega", desc: "Peças em estoque para levar já" },
  { icon: QrCode, color: "text-brand-blue", title: "Pagamento via Pix", desc: "Rápido e direto pelo site" },
  { icon: MapPin, color: "text-brand-orange", title: "Retirada no CT", desc: "Acompanhe o pedido na sua conta" },
];

// Ícone e subtítulo das categorias padrão; as criadas no admin usam o genérico.
const CATEGORY_META = {
  kits: { icon: Layers, subtitle: "Conjuntos completos para treinar e competir" },
  camisetas: { icon: Shirt, subtitle: "Monte o uniforme do seu jeito" },
};
const categoryMeta = (value) =>
  CATEGORY_META[value.toLowerCase()] || { icon: Package, subtitle: "" };

const STEPS = [
  { icon: Shirt, title: "1. Escolha", desc: "Ir ao Catálogo", route: "catalog" },
  { icon: CreditCard, title: "2. Pague", desc: "Ver Carrinho", route: "cart" },
  { icon: CheckCircle, title: "3. Retire", desc: "Meus Pedidos", route: "account" },
];

const brandStory = {
  intro:
    "O beach tennis foi o ponto de partida. Inspirados na leveza e na energia do esporte, criamos uma marca que traduz movimento.",
  concept:
    "A linha tracejada do logo não é aleatória: ela segue as medidas da quadra e representa as 'zonas de jogo'. Do básico à alta performance, conectamos técnica e emoção.",
  symbol:
    "O símbolo central nasce da letra hebraica 'Hei' (vida e propósito). Adaptamos sua forma para transmitir a fluidez de uma jogada vencedora.",
};

// Título de seção no padrão do site de referência: título, subtítulo e traço.
const SectionTitle = ({ children, subtitle }) => (
  <div className="text-center mb-8">
    <h2 className="text-xl lg:text-2xl font-bold uppercase tracking-[0.15em] text-white">
      {children}
    </h2>
    {subtitle && <p className="text-sm text-white/65 mt-1">{subtitle}</p>}
    <span className="block w-8 h-0.5 bg-primary mx-auto mt-4 rounded-full" />
  </div>
);

const HomeScreen = ({ onNavigate, onSelectProduct, cartItems = [], user }) => {
  const isDesktop = useIsDesktop();
  const [storyOpen, setStoryOpen] = useState(isDesktop);
  const { products, loading, failed } = useProducts();
  const visibleProducts = useMemo(
    () => products.filter(hasVisibleStock),
    [products],
  );

  const [slide, setSlide] = useState(0);

  // Só mostra banners que levam a algum produto (o primeiro sempre aparece).
  const slides = useMemo(() => {
    const visible = products.filter(hasVisibleStock);
    return SLIDES.filter(
      (item, i) => i === 0 || visible.some((p) => matchesFilter(p, item.filter)),
    );
  }, [products]);
  const current = slides[slide % slides.length];

  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);

  // Troca sozinho a cada 6s; para com o mouse em cima e para quem pediu menos movimento.
  useEffect(() => {
    if (paused || slides.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(
      () => setSlide((i) => (i + 1) % slides.length),
      6000,
    );
    return () => clearInterval(timer);
  }, [slide, paused, slides.length]);

  // Arrastar o banner no celular
  const onTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) stepSlide(delta < 0 ? 1 : -1);
  };

  const stepSlide = (delta) =>
    setSlide((i) => (i + delta + slides.length) % slides.length);

  const goToFilter = (filter) =>
    onNavigate("catalog", { filter, search: "" });

  // Atalhos de categoria: usam a foto do primeiro produto de cada grupo.
  const categories = useMemo(() => {
    const visible = products.filter(hasVisibleStock);
    return [
      { icon: Zap, label: "Pronta Entrega", filter: FILTERS.ready },
      ...getCategories(visible).map((category) => ({
        icon: categoryMeta(category.value).icon,
        label: category.label,
        filter: category.filter,
      })),
      { icon: LayoutGrid, label: "Ver tudo", filter: FILTERS.all },
      ...getCollections(visible).map((name) => ({
        icon: Sparkles,
        label: name,
        filter: FILTERS.collection(name),
      })),
    ].map((category) => {
      const sample =
        category.filter.type !== "reset" &&
        visible.find(
          (p) => matchesFilter(p, category.filter) && (p.image || p.img),
        );
      return { ...category, image: sample ? sample.image || sample.img : null };
    })
      // Não mostra atalho que levaria a um catálogo vazio (ex.: sem pronta entrega).
      .filter((category) =>
        visible.some((p) => matchesFilter(p, category.filter)),
      );
  }, [products]);

  // Vitrines: pronta entrega, kits, peças e uma por coleção.
  const shelves = useMemo(() => {
    const visible = products.filter(hasVisibleStock);
    const base = [
      {
        title: "Pronta Entrega",
        subtitle: "Em estoque, é só escolher e retirar",
        filter: FILTERS.ready,
      },
      ...getCategories(visible).map((category) => ({
        title: category.label,
        subtitle: categoryMeta(category.value).subtitle,
        filter: category.filter,
      })),
      ...getCollections(visible).map((name) => ({
        title: name,
        subtitle: "Coleção",
        filter: FILTERS.collection(name),
      })),
    ];
    const filled = base
      .map((shelf) => ({
        ...shelf,
        products: visible.filter((p) => matchesFilter(p, shelf.filter)),
      }))
      .filter((shelf) => shelf.products.length > 0);
    return filled;
  }, [products]);

  return (
    <div className="bg-navy min-h-screen font-outfit text-white pb-16 lg:pb-12">
      <Header
        logoSrc={logodavid}
        showCart
        cartCount={cartItems.length}
        onCart={() => onNavigate("cart")}
        showAccount
        onAccount={() => onNavigate("account")}
        onNavigate={onNavigate}
        user={user}
      />

      {/* --- 1. BANNER PRINCIPAL (carrossel, largura total) --- */}
      <div className="pt-[85px] lg:pt-[189px]">
        <div
          className="relative overflow-hidden min-h-[300px] lg:min-h-[440px] flex border-b border-white/10"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={(e) => (touchStartX.current = e.touches[0].clientX)}
          onTouchEnd={onTouchEnd}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-navy-light via-navy to-navy" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-navy/40 to-transparent pointer-events-none" />
          <HeroBackdrop />

          <div
            key={slide}
            className="relative z-10 flex flex-1 flex-col justify-center items-center text-center px-14 py-10 animate-fade-in"
          >
            <div className="mb-4 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 text-primary text-[10px] lg:text-sm font-bold uppercase tracking-widest w-fit">
              <Sparkles size={10} /> {current.badge}
            </div>

            <h1 className="text-3xl md:text-4xl lg:text-[clamp(2.75rem,4.8vw,5rem)] lg:whitespace-nowrap font-bold text-white mb-3 lg:mb-5 leading-tight">
              {current.line1} <br className="lg:hidden" />{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#007BBA] to-[#F97316]">
                {current.line2}
              </span>
            </h1>

            <p className="text-sm lg:text-base text-gray-700/80 max-w-xs mb-6 leading-relaxed">
              {current.text}
            </p>

            <button
              onClick={() => goToFilter(current.filter)}
              className="w-fit px-8 py-3 bg-white/10 backdrop-blur-md border border-white/20 text-white rounded-2xl font-bold text-sm lg:text-lg flex items-center gap-3 hover:bg-white hover:text-navy active:scale-95 transition-all duration-300 shadow-lg shadow-black/10"
            >
              {current.cta} <ArrowRight size={16} />
            </button>
          </div>

          {slides.length > 1 && [-1, 1].map((direction) => (
            <button
              key={direction}
              onClick={() => stepSlide(direction)}
              aria-label={direction < 0 ? "Banner anterior" : "Próximo banner"}
              className={`absolute top-1/2 -translate-y-1/2 ${direction < 0 ? "left-3 lg:left-6" : "right-3 lg:right-6"} z-20 w-9 h-9 lg:w-11 lg:h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-center text-white hover:bg-white hover:text-navy transition-all`}
            >
              {direction < 0 ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
            </button>
          ))}

          <div className="absolute bottom-4 left-0 w-full flex justify-center gap-2 z-20">
            {slides.length > 1 && slides.map((item, i) => (
              <button
                key={item.badge}
                onClick={() => setSlide(i)}
                aria-label={`Banner ${i + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${i === slide % slides.length ? "w-6 bg-primary" : "w-1.5 bg-white/25"}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="px-5 lg:px-8 lg:max-w-6xl lg:mx-auto space-y-14 lg:space-y-20 animate-fade-in">
        {/* --- 2. FAIXA DE BENEFÍCIOS (logo abaixo do banner) --- */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 py-6 lg:py-8 border-b border-white/5">
          {BENEFITS.map((benefit) => (
            <div
              key={benefit.title}
              className="flex items-center sm:justify-center gap-4"
            >
              <benefit.icon size={28} className={`shrink-0 ${benefit.color}`} />
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-primary-light">
                  {benefit.title}
                </p>
                <p className="text-xs text-white/70">{benefit.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* --- 3. CATEGORIAS --- */}
        <section>
          <SectionTitle>Categorias</SectionTitle>
          <div className="flex gap-5 lg:gap-10 overflow-x-auto no-scrollbar -mx-5 px-5 lg:mx-0 lg:px-0 lg:justify-center">
            {categories.map((category) => (
              <button
                key={category.label}
                onClick={() => goToFilter(category.filter)}
                className="group shrink-0 w-20 lg:w-28 flex flex-col items-center gap-3 active:scale-95 transition-transform"
              >
                <div className="w-20 h-20 lg:w-28 lg:h-28 rounded-full overflow-hidden bg-navy-light/40 border border-white/10 flex items-center justify-center text-brand-blue group-hover:border-brand-blue group-hover:shadow-neon transition-all duration-300">
                  {category.image ? (
                    <img
                      src={category.image}
                      alt=""
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  ) : (
                    <category.icon className="w-7 h-7 lg:w-10 lg:h-10" />
                  )}
                </div>
                <span className="text-[10px] lg:text-xs font-bold uppercase tracking-[0.12em] text-white/70 group-hover:text-white transition-colors text-center leading-tight">
                  {category.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* --- 4. VITRINES POR CATEGORIA --- */}
        {loading && (
          <div
            className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6"
            aria-hidden="true"
          >
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-navy-light/60 rounded-2xl aspect-[3/5] border border-white/5 animate-pulse"
              />
            ))}
          </div>
        )}
        {failed && (
          <div className="text-center py-8">
            <p className="text-sm text-white/70 mb-3">
              Não conseguimos carregar os produtos agora.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 rounded-full border border-white/20 text-xs font-bold uppercase tracking-wide text-white"
            >
              Tentar de novo
            </button>
          </div>
        )}

        {/* Vitrines em carrossel, com os cartazes das coleções depois das primeiras */}
        {shelves.map((shelf, index) => (
          <React.Fragment key={shelf.title}>
            <ProductShelf
              title={shelf.title}
              subtitle={shelf.subtitle}
              products={shelf.products}
              onSelectProduct={onSelectProduct}
              onSeeAll={() => goToFilter(shelf.filter)}
            />
            {index === Math.min(1, shelves.length - 1) && (
              <CollectionBanners
                products={visibleProducts}
                onSelectFilter={goToFilter}
              />
            )}
          </React.Fragment>
        ))}

        <PhotoGallery
          products={visibleProducts}
          onSelectProduct={onSelectProduct}
        />

        {/* --- DEPOIMENTOS (aparece ao preencher TESTIMONIALS em config/store.js) --- */}
        {TESTIMONIALS.length > 0 && (
          <section>
            <SectionTitle subtitle="Confira alguns depoimentos">
              O que dizem nossos clientes
            </SectionTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
              {TESTIMONIALS.map((item) => (
                <figure
                  key={item.name}
                  className="glass-panel rounded-2xl p-6 text-center flex flex-col items-center gap-3"
                >
                  <div className="flex gap-1 text-accent">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} size={16} fill="currentColor" />
                    ))}
                  </div>
                  <blockquote className="text-sm text-white/70 leading-relaxed">
                    {item.text}
                  </blockquote>
                  <figcaption className="text-sm font-bold text-white mt-auto">
                    {item.name}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* --- INSTAGRAM (aparece ao preencher INSTAGRAM_HANDLE em config/store.js) --- */}
        {INSTAGRAM_HANDLE && (
          <section className="text-center">
            <a
              href={`https://instagram.com/${INSTAGRAM_HANDLE}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-col items-center gap-2 group"
            >
              <Instagram size={32} className="text-white group-hover:text-primary transition-colors" />
              <span className="text-sm text-white/70">Siga-nos no Instagram</span>
              <span className="text-lg font-bold text-white">@{INSTAGRAM_HANDLE}</span>
            </a>
          </section>
        )}

        {/* --- 5. COMO FUNCIONA --- */}
        <div>
          <SectionTitle>Como funciona</SectionTitle>
          <div className="grid grid-cols-3 gap-3">
            {STEPS.map((step) => (
              <button
                key={step.title}
                onClick={() => onNavigate(step.route)}
                className="group bg-white/5 rounded-2xl p-3 py-4 text-center border border-white/5 flex flex-col items-center justify-center gap-3 hover:bg-white/10 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 active:scale-95 cursor-pointer relative overflow-hidden"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-white/10 to-white/5 rounded-full flex items-center justify-center text-brand-blue border border-white/10 group-hover:bg-brand-blue group-hover:text-snow group-hover:scale-110 transition-all duration-300 shadow-inner">
                  <step.icon size={18} />
                </div>
                <div className="relative z-10">
                  <p className="font-bold text-xs lg:text-lg text-white mb-1 group-hover:text-primary transition-colors">
                    {step.title}
                  </p>
                  <p className="text-[10px] lg:text-sm text-white/55 leading-tight group-hover:text-white/70 transition-colors">
                    {step.desc}
                  </p>
                </div>
                <div className="absolute inset-0 bg-gradient-to-tr from-primary/0 via-primary/0 to-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              </button>
            ))}
          </div>
        </div>

        {/* --- 6. O DNA DA MARCA --- */}
        <div className="lg:max-w-3xl lg:mx-auto">
          <SectionTitle>O DNA da Marca</SectionTitle>

          <div
            onClick={() => setStoryOpen(!storyOpen)}
            className={`relative overflow-hidden rounded-3xl border transition-all duration-500 cursor-pointer hover:shadow-xl hover:shadow-primary/5 ${
              storyOpen
                ? "bg-navy-light/30 border-primary/50"
                : "bg-navy-light/40 border-white/5 hover:bg-navy-light/50 hover:border-white/15"
            }`}
          >
            <div className="p-6 relative z-10">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-blue to-blue-600 flex items-center justify-center text-snow shadow-lg">
                  <Activity size={24} />
                </div>
                <div
                  className={`p-2 rounded-full transition-transform duration-300 ${storyOpen ? "rotate-180 bg-white/10" : "bg-transparent"}`}
                >
                  <ChevronDown size={20} className="text-white/65" />
                </div>
              </div>

              <h3 className="text-2xl lg:text-3xl font-bold text-white mb-2">
                Mais que um logo. <br />
                <span className="text-primary">Um propósito.</span>
              </h3>

              <p className="text-md lg:text-base text-white/70 leading-relaxed">
                {brandStory.intro}
              </p>
            </div>

            <div
              className={`overflow-hidden transition-all duration-500 ease-in-out ${storyOpen ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"}`}
            >
              <div className="px-6 pb-8 pt-0 space-y-6">
                <div className="w-full h-0.5 bg-white/10 border-t border-dashed border-white/30 my-4" />

                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0 text-brand-orange">
                    <Wind size={20} />
                  </div>
                  <div>
                    <h4 className="text-md font-bold text-white mb-1">
                      A Quadra no Traço
                    </h4>
                    <p className="text-md text-white/70 leading-relaxed">
                      {brandStory.concept}
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0 text-brand-orange">
                    <Award size={20} />
                  </div>
                  <div>
                    <h4 className="text-md font-bold text-white mb-1">
                      Símbolo "Hei"
                    </h4>
                    <p className="text-md text-white/70 leading-relaxed">
                      {brandStory.symbol}
                    </p>
                  </div>
                </div>

                <div className="pt-4 flex justify-center">
                  <button className="text-[10px] uppercase font-bold text-white/45 flex items-center gap-1 hover:text-white transition-colors">
                    <ChevronUp size={12} /> Recolher História
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomeScreen;
