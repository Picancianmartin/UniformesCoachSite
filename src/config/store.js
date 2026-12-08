// Conteúdo editável da loja. As seções que dependem de listas vazias
// (depoimentos, Instagram) só aparecem quando forem preenchidas.

// Número do WhatsApp com o código do Brasil (wa.me exige o 55).
const rawPhone = (import.meta.env.VITE_ADMIN_PHONE || "").replace(/\D/g, "");
export const ADMIN_PHONE =
  rawPhone.length === 10 || rawPhone.length === 11 ? `55${rawPhone}` : rawPhone;
export const WHATSAPP_URL = ADMIN_PHONE ? `https://wa.me/${ADMIN_PHONE}` : "";

// Barra de avisos do topo (uma mensagem por vez).
export const ANNOUNCEMENTS = [
  "Pronta entrega e sob encomenda",
  "Pagamento via Pix",
  "Retirada no CT",
];

// Depoimentos reais de clientes: { name: "Nome", text: "Depoimento" }
export const TESTIMONIALS = [];

// Usuário do Instagram, sem @. Ex.: "coachdavidsousa"
export const INSTAGRAM_HANDLE = "";

// Forma de pagamento:
//   "manual" — Pix copia e cola; o cliente envia o comprovante pelo WhatsApp.
//   "auto"   — Pix do Mercado Pago com confirmação automática (função "checkout").
//              Só ative depois de cadastrar um MP_ACCESS_TOKEN válido no Supabase.
export const PAYMENT_MODE = "manual";
