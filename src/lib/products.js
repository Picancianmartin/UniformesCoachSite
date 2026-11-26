// Regras de produto compartilhadas entre Home, Catálogo e Header.

// O valor de um filtro de categoria é o texto gravado em products.category
// ("camisetas", "kits" ou qualquer categoria criada no admin, ex.: "Raquetes").
export const FILTERS = {
  all: { type: "reset", value: "todos" },
  ready: { type: "status", value: "pronta" },
  kits: { type: "category", value: "kits" },
  units: { type: "category", value: "camisetas" },
  category: (value) => ({ type: "category", value }),
  collection: (name) => ({ type: "collection", value: name }),
};

export const DEFAULT_CATEGORIES = ["camisetas", "kits"];

const CATEGORY_LABELS = { camisetas: "Peças", kits: "Kits", kit: "Kits" };

export const categoryLabel = (value) =>
  CATEGORY_LABELS[(value || "").toLowerCase()] || value;

// Categorias em uso, com as padrão primeiro e as criadas no admin em ordem alfabética.
export const getCategories = (products) => {
  const used = [
    ...new Set(
      products.map((p) => (p.category || "").trim()).filter((c) => c !== ""),
    ),
  ];
  const rank = (c) => {
    const i = DEFAULT_CATEGORIES.indexOf(c.toLowerCase());
    return i === -1 ? DEFAULT_CATEGORIES.length : i;
  };
  return used
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map((value) => ({
      value,
      label: categoryLabel(value),
      filter: FILTERS.category(value),
    }));
};

// --- Produtos sem tamanho (equipamentos) ---
// Usam o tamanho fixo "Único" na grade "standard": stock = { standard: { "Único": qtd } }.
// Assim sacola, baixa de estoque, pedidos e relatórios tratam como um tamanho qualquer.
export const NO_SIZE = "Único";

export const hasSizes = (product) =>
  !Object.prototype.hasOwnProperty.call(product?.stock?.standard || {}, NO_SIZE);

export const isReady = (product) =>
  Boolean(
    product.pronta_entrega || product.is_pronta_entrega || product.is_ready,
  );

export const isKit = (product) => {
  const name = (product.name || "").toLowerCase();
  const category = (product.category || "").toLowerCase();
  return (
    category.includes("kit") ||
    category.includes("conjunto") ||
    name.includes("kit ")
  );
};

// Produto de pronta entrega só aparece se ainda tiver alguma peça em estoque.
export const hasVisibleStock = (product) => {
  if (!product.pronta_entrega && !product.is_pronta_entrega) return true;
  if (!product.stock) return false;
  return Object.values(product.stock).some((sizes) =>
    Object.values(sizes).some((qty) => qty > 0),
  );
};

export const getCollections = (products) =>
  [
    ...new Set(
      products.map((p) => p.collection).filter((c) => c && c.trim() !== ""),
    ),
  ].sort();

export const matchesFilter = (product, filter) => {
  if (!filter || filter.type === "reset") return true;
  if (filter.type === "status") return isReady(product);
  if (filter.type === "category") {
    const wanted = (filter.value || "").toLowerCase();
    if (wanted.includes("kit")) return isKit(product);
    return (product.category || "").trim().toLowerCase() === wanted;
  }
  if (filter.type === "collection") return product.collection === filter.value;
  return true;
};

export const matchesSearch = (product, searchTerm) => {
  const term = (searchTerm || "").trim().toLowerCase();
  if (!term) return true;
  const text = `
    ${product.name || ""}
    ${product.category || ""}
    ${product.collection || ""}
    ${isReady(product) ? "pronta entrega ready" : ""}
    ${isKit(product) ? "kit conjunto kits conjuntos" : "peça unitaria avulsa"}
  `.toLowerCase();
  return text.includes(term);
};

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

// "R$ 200,00"
export const formatPrice = (value) => BRL.format(Number(value) || 0);
