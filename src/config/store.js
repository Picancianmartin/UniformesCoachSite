// Conteúdo editável da loja. As seções que dependem de listas vazias
// (depoimentos, Instagram) só aparecem quando forem preenchidas.

export const ADMIN_PHONE = import.meta.env.VITE_ADMIN_PHONE || "";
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
