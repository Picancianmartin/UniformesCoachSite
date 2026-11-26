import React from "react";
import { Instagram, MessageCircle, QrCode, MapPin } from "lucide-react";
import codeIcon from "../../assets/code-circle.svg";
import logo from "../../assets/logodavid.png";
import { FILTERS } from "../../lib/products";
import { INSTAGRAM_HANDLE, WHATSAPP_URL } from "../../config/store";

const socialClass =
  "w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-brand-blue hover:bg-brand-blue hover:text-snow hover:border-brand-blue transition-all";

const badgeClass =
  "inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-white/80";

const ColumnTitle = ({ children }) => (
  <h3 className="text-sm font-medium text-primary-light mb-4">
    {children}
  </h3>
);

const linkClass =
  "block text-sm text-white/70 hover:text-white transition-colors text-left";

// Rodapé da loja. `compact` mostra só a linha de copyright (checkout, admin, login).
export default function Footer({
  brandName = "COACH DAVID",
  portfolioUrl = "https://pietramartin.dev",
  creditName = "Pietra Martin",
  showCredit = true,
  compact = false,
  onNavigate,
  className = "",
}) {
  const year = new Date().getFullYear();
  const go = (screen, filter) =>
    onNavigate && onNavigate(screen, filter && { filter, search: "" });

  return (
    <footer
      className={`w-full border-t border-white/10 bg-navy/70 backdrop-blur-xl ${className}`}
    >
      {!compact && (
        <div className="max-w-[428px] lg:max-w-6xl mx-auto px-5 lg:px-8">
          {/* Linha 1: logo + redes */}
          <div className="py-8 flex items-center justify-between gap-6 border-b border-white/5">
            <img
              src={logo}
              alt={brandName}
              className="h-12 lg:h-14 w-auto object-contain brightness-0 opacity-90"
            />
            <div className="flex items-center gap-3">
              {INSTAGRAM_HANDLE && (
                <a
                  href={`https://instagram.com/${INSTAGRAM_HANDLE}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className={socialClass}
                >
                  <Instagram size={18} />
                </a>
              )}
              {WHATSAPP_URL && (
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className={socialClass}
                >
                  <MessageCircle size={18} />
                </a>
              )}
            </div>
          </div>

          {/* Linha 2: Navegação | Institucional | Contato */}
          <div className="py-10 grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
            <nav aria-label="Navegação do rodapé">
              <ColumnTitle>Navegação</ColumnTitle>
              <div className="space-y-3">
                <button onClick={() => go("home")} className={linkClass}>
                  Início
                </button>
                <button
                  onClick={() => go("catalog", FILTERS.all)}
                  className={linkClass}
                >
                  Catálogo
                </button>
                <button
                  onClick={() => go("catalog", FILTERS.ready)}
                  className={linkClass}
                >
                  Pronta Entrega
                </button>
                <button
                  onClick={() => go("catalog", FILTERS.kits)}
                  className={linkClass}
                >
                  Kits
                </button>
                <button
                  onClick={() => go("catalog", FILTERS.units)}
                  className={linkClass}
                >
                  Peças
                </button>
              </div>
            </nav>

            <nav aria-label="Institucional">
              <ColumnTitle>Institucional</ColumnTitle>
              <div className="space-y-3">
                <button onClick={() => go("account")} className={linkClass}>
                  Minha conta
                </button>
                <button onClick={() => go("account")} className={linkClass}>
                  Meus pedidos
                </button>
                <button onClick={() => go("cart")} className={linkClass}>
                  Sacola
                </button>
              </div>
            </nav>

            <div className="col-span-2 lg:col-span-1">
              <ColumnTitle>Contato</ColumnTitle>
              <div className="space-y-3 text-sm text-white/70">
                {WHATSAPP_URL && (
                  <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 hover:text-white transition-colors"
                  >
                    <MessageCircle size={16} className="text-emerald-600" />
                    Atendimento pelo WhatsApp
                  </a>
                )}
                <p className="flex items-center gap-2">
                  <MapPin size={16} className="text-brand-orange" /> Retirada no CT
                </p>
              </div>
            </div>
          </div>

          {/* Linha 3: Formas de pagamento | Entrega */}
          <div className="pb-10 grid grid-cols-2 gap-x-6 gap-y-8">
            <div>
              <ColumnTitle>Formas de pagamento</ColumnTitle>
              <span className={badgeClass}>
                <QrCode size={14} className="text-brand-blue" /> Pix
              </span>
            </div>
            <div>
              <ColumnTitle>Entrega</ColumnTitle>
              <span className={badgeClass}>
                <MapPin size={14} className="text-brand-orange" /> Retirada no CT
              </span>
            </div>
          </div>
        </div>
      )}

      <div
        className={`max-w-[428px] lg:max-w-6xl mx-auto px-5 lg:px-8 py-5 ${compact ? "" : "border-t border-white/5"}`}
      >
        <div className="flex items-center justify-between gap-3">
          <small className="text-[11px] text-white/45 tracking-wide">
            © {year} {brandName}
          </small>

          {showCredit && (
            <a
              href={portfolioUrl}
              target="_blank"
              rel="nofollow noopener"
              className="flex items-center gap-2 text-[11px] tracking-wide text-slate-700/70 hover:text-slate-700/90 transition-colors"
              aria-label={`Site desenvolvido por ${creditName}`}
              title={`Desenvolvido por ${creditName}`}
            >
              <img
                src={codeIcon}
                alt=""
                aria-hidden="true"
                className="w-4 h-4 opacity-70"
              />
              <span className="border-b border-transparent hover:border-slate-200/30 transition-colors">
                {creditName}
              </span>
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}
