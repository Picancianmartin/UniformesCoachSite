import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Menu,
  MessageCircle,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import defaultLogo from "../assets/logodavid.png";
import useProducts from "../hooks/useProducts";
import {
  FILTERS,
  getCategories,
  getCollections,
  hasVisibleStock,
} from "../lib/products";
import { ANNOUNCEMENTS, WHATSAPP_URL } from "../config/store";

const FIXED_NAV_ITEMS = [
  { label: "Início", screen: "home" },
  { label: "Catálogo", filter: FILTERS.all },
  { label: "Pronta Entrega", filter: FILTERS.ready },
];

const navLinkClass =
  "h-full px-4 text-xs font-bold uppercase tracking-[0.12em] text-white/70 hover:text-white whitespace-nowrap transition-colors flex items-center gap-1";

const iconButtonClass =
  "w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-white hover:bg-white/10 active:scale-95 transition-all";

// Cabeçalho da loja, na mesma ordem do site de referência:
// avisos (carrossel) > contato > busca | logo | conta + sacola > categorias.
// Ao rolar a página, encolhe: somem contato e categorias e entra o menu ☰.
const Header = ({
  title,
  showBack,
  onBack,
  showCart,
  cartCount = 0,
  onCart,
  showAccount,
  onAccount,
  onNavigate,
  user,
  logoSrc,
  search, // (catálogo) termo atual, para a busca do topo filtrar ao digitar
  onSearchChange,
}) => {
  const finalLogo = logoSrc || defaultLogo;
  const [localQuery, setQuery] = useState("");
  // No catálogo a busca do topo mostra (e altera) o termo da própria página.
  const query = search !== undefined ? search : localQuery;
  const [announcement, setAnnouncement] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { products } = useProducts();
  const visibleProducts = products.filter(hasVisibleStock);
  const collections = getCollections(visibleProducts);
  // Menu: itens fixos + uma entrada por categoria cadastrada no admin.
  const NAV_ITEMS = [...FIXED_NAV_ITEMS, ...getCategories(visibleProducts)];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 120);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Menu lateral aberto: trava a rolagem da página e fecha com Esc.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (ANNOUNCEMENTS.length < 2) return;
    const timer = setInterval(
      () => setAnnouncement((i) => (i + 1) % ANNOUNCEMENTS.length),
      4000,
    );
    return () => clearInterval(timer);
  }, []);

  const stepAnnouncement = (delta) =>
    setAnnouncement(
      (i) => (i + delta + ANNOUNCEMENTS.length) % ANNOUNCEMENTS.length,
    );

  const go = (screen, params) => {
    setMenuOpen(false);
    if (onNavigate) onNavigate(screen, params);
  };
  const goToFilter = (filter) => go("catalog", { filter, search: "" });

  const handleSearch = (e) => {
    e.preventDefault();
    go("catalog", { filter: FILTERS.all, search: query.trim() });
  };

  const firstName = user?.name?.trim().split(/\s+/)[0];

  return (
    <>
      <header className="fixed top-0 left-0 w-full z-40 bg-navy/90 backdrop-blur-xl border-b border-white/10">
        {/* --- 1. BARRA DE AVISOS (carrossel) --- */}
        <div className="h-7 lg:h-8 bg-primary/90 text-snow">
          <div className="max-w-6xl mx-auto h-full px-2 lg:px-8 flex items-center justify-between">
            <button
              onClick={() => stepAnnouncement(-1)}
              aria-label="Aviso anterior"
              className="w-7 h-7 flex items-center justify-center text-white/70 hover:text-white"
            >
              <ChevronLeft size={14} />
            </button>
            <p
              key={announcement}
              className="text-[10px] lg:text-xs font-bold uppercase tracking-[0.12em] truncate animate-fade-in"
            >
              {ANNOUNCEMENTS[announcement]}
            </p>
            <button
              onClick={() => stepAnnouncement(1)}
              aria-label="Próximo aviso"
              className="w-7 h-7 flex items-center justify-center text-white/70 hover:text-white"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

        {/* --- 2. FAIXA DE CONTATO (desktop, some ao rolar) --- */}
        {WHATSAPP_URL && (
          <div
            className={`hidden lg:block overflow-hidden border-b border-white/5 transition-all duration-300 ${scrolled ? "h-0 opacity-0" : "h-8 opacity-100"}`}
          >
            <div className="max-w-6xl mx-auto h-8 px-8 flex items-center">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-xs text-white/70 hover:text-white transition-colors"
              >
                <MessageCircle size={14} className="text-emerald-600" />
                Atendimento pelo WhatsApp
              </a>
            </div>
          </div>
        )}

        {/* --- 3. LINHA PRINCIPAL: (menu) busca | logo | conta + sacola --- */}
        <div
          className={`max-w-6xl mx-auto px-3 lg:px-8 h-14 grid grid-cols-[1fr_auto_1fr] items-center gap-3 transition-all duration-300 ${scrolled ? "lg:h-16" : "lg:h-20"}`}
        >
          <div className="flex justify-start items-center gap-1 lg:gap-3 min-w-0">
            {showBack ? (
              <button onClick={onBack} className={iconButtonClass} aria-label="Voltar">
                <ChevronLeft size={24} />
              </button>
            ) : (
              <button
                onClick={() => setMenuOpen(true)}
                className={`${iconButtonClass} ${scrolled ? "" : "lg:hidden"}`}
                aria-label="Abrir menu"
                aria-expanded={menuOpen}
              >
                <Menu size={22} />
              </button>
            )}

            {showBack && title && (
              <span className="lg:hidden text-xs font-bold text-white/80 uppercase tracking-wider truncate">
                {title}
              </span>
            )}

            {!showBack && (
              <button
                onClick={() => go("catalog")}
                className={`${iconButtonClass} lg:hidden`}
                aria-label="Buscar"
              >
                <Search size={20} />
              </button>
            )}

            <form
              onSubmit={handleSearch}
              className="hidden lg:block relative w-full max-w-[240px] group"
              role="search"
            >
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (onSearchChange) onSearchChange(e.target.value);
                }}
                placeholder="O que você procura?"
                aria-label="Buscar produtos"
                className="w-full h-11 pl-4 pr-11 bg-navy-light/40 border border-white/10 rounded-xl text-white placeholder:text-white/45 focus:outline-none focus:border-primary/50 focus:bg-navy-light/60 transition-all"
              />
              <button
                type="submit"
                aria-label="Buscar"
                className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-white/55 group-focus-within:text-primary hover:text-white transition-colors"
              >
                <Search size={18} />
              </button>
            </form>
          </div>

          <button
            onClick={() => go("home")}
            className="flex items-center justify-center"
            aria-label="Ir para a página inicial"
          >
            <img
              src={finalLogo}
              alt="Coach David Sousa"
              className={`w-auto object-contain brightness-0 opacity-90 transition-all duration-300 h-10 ${scrolled ? "lg:h-10" : "lg:h-14"}`}
            />
          </button>

          <div className="flex justify-end items-center gap-1 lg:gap-4">
            {showAccount && (
              <button
                onClick={onAccount}
                className="flex items-center gap-2 text-white/70 hover:text-white active:scale-95 transition-all"
                aria-label="Minha conta"
              >
                <span className="w-10 h-10 lg:w-8 lg:h-8 rounded-full lg:border lg:border-primary/60 flex items-center justify-center text-white lg:text-primary">
                  <User size={20} className="lg:w-4 lg:h-4" />
                </span>
                <span className="hidden lg:block text-xs max-w-[160px] truncate">
                  {firstName ? (
                    `Olá, ${firstName}`
                  ) : (
                    <>
                      Cadastre-se <span className="text-white/45 mx-1">|</span>{" "}
                      Fazer login
                    </>
                  )}
                </span>
              </button>
            )}

            {showCart && (
              <button
                onClick={onCart}
                className={`${iconButtonClass} relative`}
                aria-label="Sacola"
              >
                <ShoppingBag size={22} />
                <span className="absolute top-0.5 right-0 min-w-[16px] h-4 px-1 bg-primary text-snow text-[9px] font-bold flex items-center justify-center rounded-full border-2 border-navy">
                  {cartCount}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* --- 4. MENU DE CATEGORIAS (desktop, some ao rolar) --- */}
        <nav
          aria-label="Categorias"
          className={`hidden lg:block transition-all duration-300 ${scrolled ? "h-0 opacity-0 invisible" : "h-11 opacity-100"}`}
        >
          <div className="max-w-6xl mx-auto h-11 px-8 flex items-center justify-center">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.label}
                onClick={() =>
                  item.screen ? go(item.screen) : goToFilter(item.filter)
                }
                className={navLinkClass}
              >
                {item.label}
              </button>
            ))}

            {collections.length > 0 && (
              <div className="relative h-full group/menu">
                <button className={navLinkClass} aria-haspopup="true">
                  Coleções <ChevronDown size={14} />
                </button>
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-1 invisible opacity-0 group-hover/menu:visible group-hover/menu:opacity-100 group-focus-within/menu:visible group-focus-within/menu:opacity-100 transition-all duration-200">
                  <div className="min-w-[200px] py-2 rounded-2xl bg-navy/95 backdrop-blur-xl border border-white/10 shadow-glass">
                    {collections.map((name) => (
                      <button
                        key={name}
                        onClick={() => goToFilter(FILTERS.collection(name))}
                        className="w-full px-5 py-2.5 text-left text-sm text-white/70 hover:text-white hover:bg-white/5 transition-colors"
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </nav>
      </header>

      {/* --- MENU LATERAL (☰): celular e cabeçalho encolhido --- */}
      {menuOpen &&
        createPortal(
        <div className="fixed inset-0 z-[60] font-outfit text-white" role="dialog" aria-label="Menu">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute top-0 left-0 h-full w-[82%] max-w-xs bg-navy border-r border-white/10 shadow-glass flex flex-col animate-slide-in-left">
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
              <img src={finalLogo} alt="" className="h-9 w-auto object-contain brightness-0 opacity-90" />
              <button
                onClick={() => setMenuOpen(false)}
                className={iconButtonClass}
                aria-label="Fechar menu"
              >
                <X size={22} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-3">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.label}
                  onClick={() =>
                    item.screen ? go(item.screen) : goToFilter(item.filter)
                  }
                  className="w-full px-6 py-3.5 flex items-center justify-between text-sm font-bold uppercase tracking-[0.12em] text-white/80 hover:text-white hover:bg-white/5 transition-colors"
                >
                  {item.label}
                  <ChevronRight size={16} className="text-white/45" />
                </button>
              ))}

              {collections.length > 0 && (
                <>
                  <p className="px-6 pt-5 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">
                    Coleções
                  </p>
                  {collections.map((name) => (
                    <button
                      key={name}
                      onClick={() => goToFilter(FILTERS.collection(name))}
                      className="w-full px-6 py-3 text-left text-sm text-white/70 hover:text-white hover:bg-white/5 transition-colors"
                    >
                      {name}
                    </button>
                  ))}
                </>
              )}
            </div>

            <div className="p-5 border-t border-white/10 space-y-3">
              <button
                onClick={() => go("account")}
                className="w-full flex items-center gap-3 text-sm text-white/70 hover:text-white"
              >
                <User size={18} className="text-brand-blue" />
                {firstName ? `Olá, ${firstName}` : "Cadastre-se ou faça login"}
              </button>
              {WHATSAPP_URL && (
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-sm text-white/70 hover:text-white"
                >
                  <MessageCircle size={18} className="text-emerald-600" />
                  Atendimento pelo WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>,
          document.body,
        )}
    </>
  );
};

export default Header;
