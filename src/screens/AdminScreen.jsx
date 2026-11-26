import React, { useState, useEffect } from "react";
import { supabase } from "../services/supabase";
import CollectionSelector from "../components/CollectionSelector";
import Toast from "../components/Toast";
import {
  DEFAULT_CATEGORIES,
  NO_SIZE,
  categoryLabel,
  getCategories,
  hasSizes,
} from "../lib/products";
import {
  Package,
  LogOut,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  Hammer,
  Box,
  MapPin,
  Truck,
  Hourglass,
  ChevronDown,
  ChevronUp,
  Save,
  MessageCircle,
  Copy,
  RefreshCw,
  X,
  Plus,
  ShoppingBag,
  Trash2,
  Pencil,
  Layers,
  Tag,
  DollarSign,
  Loader,
  Wallet,
  Banknote,
  Image as ImageIcon,
  LayoutDashboard,
} from "lucide-react";

const AdminScreen = ({ onNavigate, onLogout }) => {
  const [isAuthorized, setIsAuthorized] = useState(false);

  const [isUploading, setIsUploading] = useState(false);

  const handleMultipleUpload = async (event) => {
    try {
      setIsUploading(true);
      const files = Array.from(event.target.files);
      if (files.length === 0) return;

      const uploadPromises = files.map(async (file) => {
        // Usar timestamp + random para garantir que o nome seja único
        const fileExt = file.name.split(".").pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
        const filePath = `products/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from("product-images")
          .getPublicUrl(filePath);

        return data.publicUrl;
      });

      const uploadedUrls = await Promise.all(uploadPromises);

      setFormData((prev) => {
        // Se não tem capa ainda, a primeira do upload vira capa
        const newMainImage = prev.image || uploadedUrls[0];

        // Mantém as URLs atuais e adiciona as novas
        const currentGallery = prev.images_text
          ? prev.images_text.split("\n")
          : [];
        const updatedGallery = [...currentGallery, ...uploadedUrls]
          .filter(Boolean)
          .join("\n");

        return {
          ...prev,
          image: newMainImage,
          images_text: updatedGallery,
        };
      });
    } catch (error) {
      alert("Erro no upload: " + error.message);
    } finally {
      setIsUploading(false);
      event.target.value = ""; // Reseta o input de arquivo
    }
  };

  useEffect(() => {
    const checkSession = async () => {
      // 1. Verifica se existe uma sessão real no Supabase
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        // 2. Se não tiver sessão, manda para o Login imediatamente
        // (Opcional: alert("Acesso negado. Faça login como Admin."));
        onNavigate("signup");
      } else {
        // 3. Se tiver sessão, libera o acesso
        setIsAuthorized(true);
      }
    };

    checkSession();
  }, []);

  // --- ESTADOS DE PEDIDOS ---
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("todos");
  const [expandedOrder, setExpandedOrder] = useState(null);

  // Toast
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 3000);
  };

  // Loading de exclusão
  const [deletingOrderId, setDeletingOrderId] = useState(null);

  // Estado para o Modal de Status
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedOrderForStatus, setSelectedOrderForStatus] = useState(null);

  // --- ESTADOS DE PRODUTOS ---
  const [activeTab, setActiveTab] = useState("orders");
  const [products, setProducts] = useState([]);
  const [isEditingProduct, setIsEditingProduct] = useState(false);

  // Estado do formulário
  const [formData, setFormData] = useState({
    id: null,
    name: "",
    price: "",
    image: "",
    images_text: "",
    category: "camisetas",
    collection: "",
    description: "",
    is_pronta_entrega: false,
    no_size: false,
    stock: {},
  });
  const [isNewCategory, setIsNewCategory] = useState(false);

  // --- DEFINIÇÃO DE TAMANHOS ---
  const ALL_SIZES = ["PP", "P", "M", "G", "GG", "XG", "G1", "G2", "G3"];

  // --- 1. BUSCA DE PEDIDOS ---
  const fetchOrders = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) console.error("Erro ao buscar pedidos:", error);
    else setOrders(data || []);
    setLoading(false);
  };

  // --- 2. FUNÇÕES DE PRODUTOS ---
  const fetchProducts = async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) console.error(error);
    else setProducts(data || []);
  };

  const handleEditClick = (product) => {
    setFormData({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image || "",
      images_text:
        product.images && Array.isArray(product.images)
          ? product.images.join("\n")
          : "",

      category: product.category || "camisetas",
      collection: product.collection || "",
      description: product.description || "",
      is_pronta_entrega: product.pronta_entrega || false,
      no_size: !hasSizes(product),
      stock: product.stock || {},
    });
    setIsNewCategory(false);
    setIsEditingProduct(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetForm = () => {
    setFormData({
      id: null,
      name: "",
      price: "",
      image: "",
      images_text: "",
      category: "camisetas",
      collection: "",
      description: "",
      is_pronta_entrega: false,
      no_size: false,
      stock: {},
    });
    setIsNewCategory(false);
    setIsEditingProduct(false);
  };

  const handleSaveProduct = async () => {
    if (!formData.name || !formData.price)
      return alert("Preencha nome e preço!");

    const category = (formData.category || "").trim();
    if (!category) return alert("Informe a categoria!");

    setLoading(true);

    // Sem tamanho: grava só a quantidade em stock.standard["Único"] (0 se for encomenda).
    // Com tamanho: garante que não sobra a marca "Único" de um cadastro anterior.
    const isKitCategory = category.toLowerCase().includes("kit");
    const noSize = formData.no_size && !isKitCategory;
    let stock = formData.stock || {};
    if (noSize) {
      const qty = parseInt(stock.standard?.[NO_SIZE]) || 0;
      stock = { standard: { [NO_SIZE]: formData.is_pronta_entrega ? qty : 0 } };
    } else if (stock.standard && NO_SIZE in stock.standard) {
      const { [NO_SIZE]: _removed, ...sizes } = stock.standard;
      stock = { ...stock, standard: sizes };
    }

    const galleryArray = (formData.images_text || "")
      .split(/[,\n]/)
      .map((url) => url.trim())
      .filter((url) => url.length > 0);

    const productPayload = {
      name: formData.name,
      price: parseFloat(formData.price),
      image: formData.image,
      images: galleryArray,
      category,
      collection: formData.collection,
      description: formData.description,
      pronta_entrega: formData.is_pronta_entrega,
      stock,
    };

    let error;

    if (formData.id) {
      const { error: updateError } = await supabase
        .from("products")
        .update(productPayload)
        .eq("id", formData.id);
      error = updateError;
    } else {
      const { error: insertError } = await supabase
        .from("products")
        .insert([productPayload]);
      error = insertError;
    }

    if (error) {
      alert("Erro ao salvar: " + error.message);
    } else {
      // Feedback visual melhor que alert
      // Idealmente usaríamos um Toast, mas o alert serve por enquanto
      alert(formData.id ? "Produto atualizado!" : "Produto criado!");
      resetForm();
      fetchProducts();
    }
    setLoading(false);
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm("Tem certeza que deseja excluir este produto?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (!error) fetchProducts();
  };

  useEffect(() => {
    if (isAuthorized) {
      fetchOrders();
      fetchProducts();
    }
  }, [isAuthorized]); // <--- Adicione isAuthorized na dependência

  // --- RENDERIZAÇÃO CONDICIONAL (A Barreira Visual) ---

  // ENQUANTO VERIFICA: Mostra tela de carregamento
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-navy flex flex-col items-center justify-center text-white animate-fade-in">
        <Loader size={40} className="animate-spin text-primary mb-4" />
        <p className="text-sm text-white/65 font-outfit">
          Verificando credenciais...
        </p>
      </div>
    );
  }

  // --- CATEGORIAS: padrão + as já usadas nos produtos ---
  const categoryOptions = [
    ...new Set([
      ...DEFAULT_CATEGORIES,
      ...getCategories(products).map((c) => c.value),
      ...(formData.category && !isNewCategory ? [formData.category] : []),
    ]),
  ];
  const isKitForm = (formData.category || "").toLowerCase().includes("kit");

  // --- HELPERS DE ESTOQUE ---
  const updateStock = (type, size, qty) => {
    const newStock = { ...formData.stock };
    if (!newStock[type]) newStock[type] = {};

    const val = parseInt(qty);
    if (val > 0) {
      newStock[type][size] = val;
    } else {
      delete newStock[type][size];
    }
    setFormData({ ...formData, stock: newStock });
  };

  // Componente de Grade de Estoque Melhorado
  const StockInputGrid = ({ type, title }) => (
    <div className="bg-white/5 p-4 rounded-2xl border border-white/5 mt-3 animate-fade-in">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary">
          <Layers size={12} />
        </div>
        <p className="text-xs text-white/70 font-bold uppercase tracking-wider">
          {title}
        </p>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {ALL_SIZES.map((size) => {
          const hasStock = formData.stock?.[type]?.[size] > 0;
          return (
            <div key={size} className="flex flex-col gap-1 relative group">
              <label
                className={`text-[9px] text-center font-bold uppercase transition-colors ${hasStock ? "text-primary" : "text-white/45"}`}
              >
                {size}
              </label>
              <input
                type="number"
                min="0"
                placeholder="-"
                className={`w-full h-10 rounded-xl text-center text-sm font-bold outline-none transition-all duration-200 
                  ${
                    hasStock
                      ? "bg-primary text-snow shadow-[0_0_15px_rgba(var(--color-primary),0.3)] border border-primary/50"
                      : "bg-black/[0.04] text-white/55 border border-white/5 focus:border-white/30 focus:bg-white/5"
                  }`}
                value={formData.stock?.[type]?.[size] || ""}
                onChange={(e) => updateStock(type, size, e.target.value)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );

  // --- HELPERS GERAIS ---
  const getItemName = (item) =>
    item.product_name || item.name || item.title || "Produto sem nome";

  // Mudei o parâmetro de (status) para (order)
  const getStatusConfig = (order) => {
    if (!order)
      return {
        label: "Erro",
        color: "text-red-500",
        bg: "bg-red-500/10",
        border: "border-red-500/20",
        icon: <AlertCircle size={16} />,
      };

    const s = order.status ? order.status.toLowerCase() : "";
    const p = order.payment_method ? order.payment_method.toLowerCase() : "";
    const isPickupPayment = p.includes("pickup") || p.includes("retirada");

    // === NOVA LÓGICA DE RETIRADA ===
    if (s.includes("retirada") || s.includes("pronto")) {
      if (isPickupPayment) {
        // Tag Amarela/Laranja: Cliente vem buscar E tem que pagar
        return {
          label: "Retirar e Pagar",
          color: "text-orange-700",
          bg: "bg-orange-500/10",
          border: "border-orange-500/20",
          icon: <Wallet size={16} />,
        };
      } else {
        // Tag Azul/Ciano: Cliente vem buscar e JÁ PAGOU (Pix/Cartão)
        return {
          label: "Pronto (Pago)",
          color: "text-cyan-700",
          bg: "bg-cyan-500/10",
          border: "border-cyan-500/20",
          icon: <MapPin size={16} />,
        };
      }
    }
    // ===============================

    if (s.includes("pago") || s.includes("aprovado"))
      return {
        color: "text-green-700",
        bg: "bg-green-500/10",
        border: "border-green-500/20",
        icon: <CheckCircle size={16} />,
        label: "Pago",
      };

    // Aguardando Pagamento (Pix automático: confirma sozinho, sem comprovante)
    if (s.includes("aguardando pagamento"))
      return {
        color: "text-yellow-700",
        bg: "bg-yellow-500/10",
        border: "border-yellow-500/20",
        icon: <Hourglass size={16} />,
        label: "Aguardando Pix",
      };

    // Aguardando Comprovante (Pix Manual)
    if (s.includes("aguardando") || s.includes("comprovante"))
      return {
        color: "text-yellow-700",
        bg: "bg-yellow-500/10",
        border: "border-yellow-500/20",
        icon: <Hourglass size={16} />,
        label: "Exige Comprovante",
      };

    if (s.includes("produção"))
      return {
        color: "text-purple-700",
        bg: "bg-purple-500/10",
        border: "border-purple-500/20",
        icon: <Hammer size={16} />,
        label: "Em Produção",
      };
    if (s.includes("separação"))
      return {
        color: "text-indigo-700",
        bg: "bg-indigo-500/10",
        border: "border-indigo-500/20",
        icon: <Box size={16} />,
        label: "Em Separação",
      };
    if (s.includes("concluído") || s.includes("entregue"))
      return {
        color: "text-gray-500",
        bg: "bg-gray-500/10",
        border: "border-gray-500/20",
        icon: <Truck size={16} />,
        label: "Concluído",
      };
    if (s.includes("cancelado"))
      return {
        color: "text-red-700",
        bg: "bg-red-500/10",
        border: "border-red-500/20",
        icon: <AlertCircle size={16} />,
        label: "Cancelado",
      };

    // Fallback
    return {
      color: "text-white/65",
      bg: "bg-white/5",
      border: "border-white/10",
      icon: <Package size={16} />,
      label: s || "Processando",
    };
  };

  // --- FUNÇÕES QUE FALTAVAM ---

  const getPaymentLabel = (method) => {
    if (method === "pix" || method === "pix_manual") return "Pix";
    if (method === "credit_card" || method === "card") return "Cartão";
    return "Máquina de Cartão";
  };

  const confirmStatusUpdate = async (newStatus) => {
    if (!selectedOrderForStatus) return;

    // Salva estado anterior para rollback se der erro
    const oldOrders = [...orders];

    // Atualiza visualmente na hora
    setOrders((prev) =>
      prev.map((o) =>
        o.id === selectedOrderForStatus.id ? { ...o, status: newStatus } : o,
      ),
    );

    setStatusModalOpen(false);

    try {
      const { error } = await supabase
        .from("orders")
        .update({ status: newStatus })
        .eq("id", selectedOrderForStatus.id);

      if (error) throw error;
    } catch (error) {
      alert("Erro ao atualizar: " + error.message);
      setOrders(oldOrders); // Desfaz a mudança se falhar
    }
  };

  const openStatusModal = (order) => {
    setSelectedOrderForStatus(order);
    setStatusModalOpen(true);
  };
  const copyToClipboard = (text) => navigator.clipboard.writeText(text);
  // --- FUNÇÃO WHATSAPP MELHORADA (ADMIN -> CLIENTE) ---
  const handleDeleteOrder = async (orderId) => {
    if (!orderId) {
      showToast("ID do pedido inválido.", "error");
      return;
    }

    const confirmed = window.confirm(
      "Tem certeza que deseja excluir este pedido? Esta ação não pode ser desfeita.",
    );
    if (!confirmed) return;

    setDeletingOrderId(orderId);
    try {
      const { error: itemsError } = await supabase
        .from("order_items")
        .delete()
        .eq("order_id", orderId);

      if (itemsError) throw itemsError;

      const { error: orderError } = await supabase
        .from("orders")
        .delete()
        .eq("id", orderId);

      if (orderError) throw orderError;

      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      showToast("Pedido excluído com sucesso!", "success");
    } catch (err) {
      console.error("Erro ao excluir pedido:", err);
      showToast("Erro ao excluir o pedido: " + (err.message || "Tente novamente."), "error");
    } finally {
      setDeletingOrderId(null);
    }
  };

  const openWhatsApp = (order) => {
    // 1. Validação básica
    if (!order) return alert("Erro: Pedido inválido");

    // 2. Limpeza do telefone
    let phone = order.customer_phone
      ? order.customer_phone.replace(/\D/g, "")
      : "";
    if (phone.length <= 11 && phone.length > 0) {
      phone = `55${phone}`;
    }

    // 3. Preparação dos dados
    const name = order.customer_name || "Cliente";
    const orderId =
      order.display_id || (order.id ? order.id.toString().slice(0, 6) : "???");

    // 4. Monta a lista de itens
    const itemsListFormatted = (order.items || [])
      .map((item) => {
        const qtd = item.quantity || 1;
        const nomeProduct =
          item.product_name || item.name || item.title || "Produto";

        // Coleção entre parênteses
        const colecao = item.collection || item.colecao || "";
        const textoColecao = colecao ? `(${colecao})` : "";

        // Tamanhos
        let sizeInfo = "";
        if (item.isKit || item.is_kit) {
          const top = item.selectedSizes?.top || item.size_top || "?";
          const bot = item.selectedSizes?.bottom || item.size_bottom || "?";
          sizeInfo = `(T:${top} / B:${bot})`;
        } else {
          const std = item.selectedSizes?.standard || item.size_standard || "U";
          sizeInfo = `(${std})`;
        }

        // Importante: Usei um traço simples (-) em vez de bolinhas ou quadrados especiais
        return `- ${qtd}x ${nomeProduct} ${textoColecao} ${sizeInfo}`;
      })
      .join("\n");

    // === SOLUÇÃO BLINDADA PARA EMOJIS ===
    // \uD83D\uDC4B = Mãozinha dando tchau (👋)
    // \uD83D\uDCDD = Papel e caneta (📝)
    // \uD83D\uDCB0 = Saco de dinheiro (💰)

    const msg =
      `Olá *${name}*! Tudo bem? \uD83D\uDC4B\n\n` +
      `Estou entrando em contato sobre o seu pedido *#${orderId}*.\n\n` +
      `\uD83D\uDCDD *Resumo:*\n${itemsListFormatted}\n\n` +
      `\uD83D\uDCB0 *Total:* R$ ${Number(order.total || 0).toFixed(2)}\n\n`;

    // 5. Gera o link e abre
    // encodeURIComponent é essencial para transformar os espaços e quebras de linha em código de URL
    const link = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
    window.open(link, "_blank");
  };

  const filteredOrders = orders.filter((order) => {
    if (filter === "todos") return true;

    const s = order.status ? order.status.toLowerCase() : "";
    const p = order.payment_method ? order.payment_method.toLowerCase() : "";
    const isPickupPayment = p.includes("pickup") || p.includes("retirada");

    // 1. FILTRO: RETIRADA (Antigo Pendentes - Lista Logística)
    // Mostra todos que estão prontos para o cliente buscar
    if (filter === "retirada") {
      return s.includes("retirada") || s.includes("pronto");
    }

    // 2. FILTRO: A RECEBER (Lista Financeira)
    // Mostra: (Retirada Pendente que é Pagar na Entrega) OU (Aguardando Comprovante Pix)
    if (filter === "areceber") {
      const aguardandoPix =
        s.includes("aguardando") || s.includes("comprovante");
      const retirarEPagar =
        (s.includes("retirada") || s.includes("pronto")) && isPickupPayment;

      return aguardandoPix || retirarEPagar;
    }

    if (filter === "producao")
      return s.includes("produção") || s.includes("separação");
    if (filter === "cancelados") return s.includes("cancelado");

    return true;
  });

  // --- NOVA LÓGICA FINANCEIRA ---
  const calculateStats = () => {
    return orders.reduce(
      (acc, order) => {
        const s = order.status ? order.status.toLowerCase() : "";
        const p = order.payment_method
          ? order.payment_method.toLowerCase()
          : "";
        const val = Number(order.total) || 0;

        // 1. Contagem Total
        acc.total++;

        // 2. Contagem Pendentes
        if (s.includes("aguardando") || s.includes("pendente")) {
          acc.pending++;
        }

        // 3. Lógica de Valores (Ignora Cancelados)
        if (!s.includes("cancelado")) {
          // Verifica se é Pagar na Retirada
          const isPickup = p.includes("pickup") || p.includes("retirada");
          // Verifica se já finalizou
          const isFinished =
            s.includes("concluído") ||
            s.includes("entregue") ||
            s.includes("pago");

          if (isPickup) {
            if (isFinished) {
              // Retirada e Concluído = Dinheiro na mão
              acc.received += val;
            } else {
              // Retirada mas não Concluído = A Receber
              acc.toReceive += val;
            }
          } else {
            // Pix ou Cartão Online = Dinheiro na mão (Consideramos recebido)
            acc.received += val;
          }
        }

        return acc;
      },
      { total: 0, pending: 0, received: 0, toReceive: 0 },
    );
  };

  const stats = calculateStats();

  return (
    <div className="min-h-screen bg-navy font-outfit text-white pb-24 relative selection:bg-primary/30">
      <Toast
        show={toast.show}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ ...toast, show: false })}
      />
      {/* HEADER */}
      <div className="pt-8 px-6 pb-6 bg-navy/90 backdrop-blur-xl sticky top-0 z-20 border-b border-white/5 shadow-sm">
        {/* Container Flex para alinhar Esquerda e Direita */}
        <div className="flex justify-between items-center mb-4">
          {/* GRUPO ESQUERDA: Botão Voltar + Textos */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => onNavigate("account")}
              title="Voltar para Loja"
              className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 text-white transition-colors border border-white/5 shrink-0"
            >
              <ArrowLeft size={20} />
            </button>

            <div>
              <h1 className=" text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60 leading-tight">
                Painel Admin
              </h1>
              <p className="text-xs text-white/55">Gerencie sua loja</p>
            </div>
          </div>

          {/* GRUPO DIREITA: Botões de Ação */}
          <div className="flex gap-2">
            {/* --- NOVO BOTÃO: DASHBOARD --- */}
            <button
              onClick={() => onNavigate("dashboard")}
              title="Abrir Dashboard BI"
              className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center hover:bg-indigo-500/20 text-indigo-700 transition-colors border border-indigo-500/10"
            >
              <LayoutDashboard size={18} />
            </button>
            <button
              onClick={fetchOrders}
              title="Atualizar"
              className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 text-white transition-colors border border-white/5"
            >
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            </button>

            <button
              onClick={onLogout}
              title="Sair do sistema"
              className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center hover:bg-red-500/20 text-red-700 transition-colors border border-red-500/10"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        {/* --- CARDS DE ESTATÍSTICAS (SUBSTITUIR O BLOCO ANTIGO POR ESTE) --- */}
        {activeTab === "orders" && (
          // Mudamos para grid-cols-2 (celular) e md:grid-cols-4 (PC)
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-2">
            {/* 1. Total Pedidos */}
            <div className="bg-white/5 p-3 rounded-2xl border border-white/5 relative overflow-hidden">
              {/* ÍCONE DE FUNDO */}
              <div className="absolute right-[-10px] top-[-10px] opacity-10 text-white">
                <Package size={60} />
              </div>
              <p className="text-[10px] text-white/55 uppercase font-bold tracking-wider flex items-center gap-1">
                Pedidos
              </p>
              <p className="text-lg font-bold text-white mt-1">{stats.total}</p>
            </div>

            {/* 2. Pendentes */}
            <div className="bg-yellow-500/10 p-3 rounded-2xl border border-yellow-500/20 relative overflow-hidden">
              {/* ÍCONE DE FUNDO */}
              <div className="absolute right-[-10px] top-[-10px] opacity-10 text-yellow-700">
                <Hourglass size={60} />
              </div>
              <p className="text-[10px] text-yellow-700/70 uppercase font-bold tracking-wider flex items-center gap-1">
                Pendentes
              </p>
              <p className="text-lg font-bold text-yellow-700 mt-1">
                {stats.pending}
              </p>
            </div>

            {/* 3. A Receber (NOVO CARD) */}
            <div className="bg-orange-500/10 p-3 rounded-2xl border border-orange-500/20 relative overflow-hidden">
              <div className="absolute right-[-10px] top-[-10px] opacity-10 text-orange-700">
                <Wallet size={60} />
              </div>
              <p className="text-[10px] text-orange-700/70 uppercase font-bold tracking-wider flex items-center gap-1">
                A Receber
              </p>
              <p className="text-sm font-bold text-orange-700 mt-1">
                R${" "}
                {stats.toReceive.toLocaleString("pt-BR", {
                  minimumFractionDigits: 2,
                })}
              </p>
            </div>

            {/* 4. Recebido (NOVO CARD - Substitui Faturamento) */}
            <div className="bg-green-500/10 p-3 rounded-2xl border border-green-500/20 relative overflow-hidden">
              <div className="absolute right-[-10px] top-[-10px] opacity-10 text-green-700">
                <Banknote size={60} />
              </div>
              <p className="text-[10px] text-green-700/70 uppercase font-bold tracking-wider flex items-center gap-1">
                Recebido
              </p>
              <p className="text-sm font-bold text-green-700 mt-1">
                R${" "}
                {stats.received.toLocaleString("pt-BR", {
                  minimumFractionDigits: 2,
                })}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ABAS (TABS) */}
      <div className="mx-6 mb-6 mt-6">
        <div className="flex p-1 bg-black/[0.04] rounded-xl border border-white/5 relative">
          <button
            onClick={() => setActiveTab("orders")}
            className={`flex-1 py-2.5 text-xs font-bold uppercase rounded-lg transition-all duration-300 z-10 ${activeTab === "orders" ? "text-snow" : "text-white/55 hover:text-white/70"}`}
          >
            Pedidos
          </button>
          <button
            onClick={() => setActiveTab("products")}
            className={`flex-1 py-2.5 text-xs font-bold uppercase rounded-lg transition-all duration-300 z-10 ${activeTab === "products" ? "text-snow" : "text-white/55 hover:text-white/70"}`}
          >
            Produtos
          </button>

          {/* Fundo animado da aba ativa */}
          <div
            className={`absolute top-1 bottom-1 w-[calc(50%-4px)] bg-primary rounded-lg shadow-lg shadow-primary/20 transition-transform duration-300 ${activeTab === "products" ? "translate-x-[calc(100%+4px)]" : "translate-x-1"}`}
          />
        </div>
      </div>

      <div className="px-6">
        {/* === ABA PEDIDOS === */}
        {activeTab === "orders" && (
          <>
            <div className="flex gap-2 overflow-x-auto pb-4 mb-2 no-scrollbar">
              {[
                { id: "todos", label: "Todos" },
                { id: "retirada", label: "Pronto p/ Retirar" },
                { id: "producao", label: "Produção" },
                { id: "areceber", label: "A Receber / Comprovante" },
                { id: "cancelados", label: "Cancelados" },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all border ${filter === f.id ? "bg-primary border-primary text-snow shadow-lg shadow-primary/20" : "bg-transparent border-white/10 text-white/40 hover:bg-white/5"}`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 text-white/45 space-y-4">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs">Carregando...</p>
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="text-center py-20 bg-white/5 rounded-3xl border border-dashed border-white/10">
                  <Package size={40} className="mx-auto mb-3 text-white/35" />
                  <p className="text-sm text-white/55">
                    Nenhum pedido encontrado.
                  </p>
                </div>
              ) : (
                filteredOrders.map((order) => {
                  const statusConfig = getStatusConfig(order);
                  const isExpanded = expandedOrder === order.id;
                  const itemsList = Array.isArray(order.items)
                    ? order.items
                    : [];

                  return (
                    <div
                      key={order.id}
                      className="glass-panel rounded-3xl border border-white/5 overflow-hidden transition-all duration-300 shadow-xl shadow-black/10"
                    >
                      <div
                        className={`p-5 flex flex-col gap-4 cursor-pointer transition-colors ${isExpanded ? "bg-white/5" : "hover:bg-white/[0.02]"}`}
                        onClick={() =>
                          setExpandedOrder(isExpanded ? null : order.id)
                        }
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-12 h-12 rounded-2xl flex items-center justify-center ${statusConfig.bg.replace("/10", "/20")} ${statusConfig.color} border ${statusConfig.border}`}
                            >
                              {statusConfig.icon}
                            </div>
                            <div>
                              <h3 className="font-bold text-white text-base leading-tight">
                                {order.customer_name}
                              </h3>
                              <div
                                className="flex items-center gap-2 mt-1"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  copyToClipboard(order.display_id || order.id);
                                }}
                              >
                                <span className="text-[10px] font-mono bg-black/[0.04] px-2 py-1 rounded-md text-white/65 flex items-center gap-1 hover:text-white transition-colors border border-white/5">
                                  #
                                  {order.display_id ||
                                    order.id.toString().slice(0, 6)}{" "}
                                  <Copy size={8} />
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-1 rounded-md border ${statusConfig.color} ${statusConfig.bg} ${statusConfig.border}`}
                            >
                              {statusConfig.label}
                            </span>
                            <p className="text-[10px] text-white/45 mt-2">
                              {new Date(order.created_at).toLocaleDateString(
                                "pt-BR",
                              )}
                            </p>
                          </div>
                        </div>
                        <div className="flex justify-between items-end border-t border-white/5 pt-3 mt-1">
                          <div>
                            <p className="text-[10px] text-white/55 uppercase font-bold mb-0.5">
                              Total
                            </p>
                            <div className="flex items-center gap-2">
                              <span className="text-lg font-bold text-white">
                                R$ {order.total?.toFixed(2)}
                              </span>
                              <span className="text-[10px] bg-white/10 px-1.5 py-0.5 rounded text-white/70">
                                {getPaymentLabel(order.payment_method)}
                              </span>
                            </div>
                          </div>
                          {isExpanded ? (
                            <ChevronUp size={20} className="text-white/45" />
                          ) : (
                            <ChevronDown size={20} className="text-white/45" />
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="bg-black/[0.04] p-5 border-t border-white/5 animate-slide-down">
                          <div className="grid grid-cols-3 gap-3 mb-6">
                            <button
                              onClick={() => openStatusModal(order)}
                              className="bg-primary hover:bg-primary-dark text-snow text-xs font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-primary/20 border-b-4 border-primary-dark active:border-0 active:translate-y-1"
                            >
                              <RefreshCw size={14} /> Mudar Status
                            </button>
                            <button
                              onClick={() => openWhatsApp(order)}
                              className="bg-[#25D366] hover:bg-[#1ebc57] text-black text-xs font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#25D366]/20 border-b-4 border-[#128c7e] active:border-0 active:translate-y-1"
                            >
                              <MessageCircle size={14} /> WhatsApp
                            </button>
                            <button
                              onClick={() => handleDeleteOrder(order.id)}
                              disabled={deletingOrderId === order.id}
                              className="bg-rose-600 hover:bg-rose-700 text-snow text-xs font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-rose-600/20 border-b-4 border-rose-800 active:border-0 active:translate-y-1 disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              {deletingOrderId === order.id ? (
                                <><Loader size={14} className="animate-spin" /> Excluindo...</>
                              ) : (
                                <><Trash2 size={14} /> Excluir</>
                              )}
                            </button>
                          </div>
                          <p className="text-[10px] font-bold text-white/45 uppercase mb-3 flex items-center gap-2">
                            <Package size={12} /> Detalhes do Pedido
                          </p>
                          <div className="space-y-3">
                            {itemsList.map((item, idx) => (
                              <div
                                key={idx}
                                className="flex gap-3 bg-white/5 p-3 rounded-xl border border-white/5"
                              >
                                <div className="w-8 h-8 rounded-lg bg-navy flex items-center justify-center text-xs font-bold text-white/65 border border-white/5">
                                  {item.quantity}x
                                </div>
                                <div className="flex-1">
                                  <p className="text-xs font-bold text-white">
                                    {getItemName(item)}
                                  </p>
                                  <div className="flex flex-wrap gap-2 mt-1.5">
                                    {(item.collection || item.colecao) && (
                                      <span className="text-[9px] bg-purple-500/20 px-2 py-0.5 rounded-md text-purple-700 border border-purple-500/20 uppercase font-bold">
                                        {item.collection || item.colecao}
                                      </span>
                                    )}
                                    {item.is_kit || item.isKit ? (
                                      <>
                                        <span className="text-[9px] bg-white/5 px-2 py-0.5 rounded-md text-white/70 border border-white/5">
                                          Top:{" "}
                                          {item.selectedSizes?.top ||
                                            item.size_top}
                                        </span>
                                        <span className="text-[9px] bg-white/5 px-2 py-0.5 rounded-md text-white/70 border border-white/5">
                                          Bot:{" "}
                                          {item.selectedSizes?.bottom ||
                                            item.size_bottom}
                                        </span>
                                      </>
                                    ) : (
                                      <span className="text-[9px] bg-white/5 px-2 py-0.5 rounded-md text-white/70 border border-white/5">
                                        Tam:{" "}
                                        {item.selectedSizes?.standard ||
                                          item.size_standard ||
                                          "U"}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="mt-4 pt-4 border-t border-white/10 text-center">
                            <p className="text-[10px] text-white/45 font-mono">
                              ID: {order.id}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* === ABA PRODUTOS === */}
        {activeTab === "products" && (
          <div className="space-y-6 animate-fade-in">
            <button
              onClick={
                isEditingProduct ? resetForm : () => setIsEditingProduct(true)
              }
              className={`w-full py-4 rounded-2xl border border-dashed border-white/20 bg-white/5 text-white/70 hover:text-white hover:bg-white/10 hover:border-primary/50 transition-all flex items-center justify-center gap-2 ${isEditingProduct ? "border-red-500/30 text-red-700 hover:border-red-500 hover:bg-red-500/10" : ""}`}
            >
              {isEditingProduct ? <X size={20} /> : <Plus size={20} />}{" "}
              {isEditingProduct ? "Cancelar" : "Cadastrar Novo Produto"}
            </button>

            {isEditingProduct && (
              <div className="glass-panel p-6 rounded-3xl border border-white/10 space-y-5 animate-slide-down shadow-lg shadow-black/5">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                    {formData.id ? <Pencil size={20} /> : <Plus size={20} />}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-white">
                      {formData.id ? `Editar Produto` : "Novo Produto"}
                    </h3>
                    <p className="text-xs text-white/55">
                      Preencha os detalhes abaixo
                    </p>
                  </div>
                </div>

                {/* Inputs com Ícones */}
                <div className="relative group">
                  <Tag
                    size={16}
                    className="absolute left-3 top-3.5 text-white/45 group-focus-within:text-primary transition-colors"
                  />
                  <input
                    className="w-full bg-black/[0.04] border border-white/10 rounded-xl py-3 pl-10 pr-3 text-white text-sm outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
                    placeholder="Nome do Produto"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                  />
                </div>

                <div className="flex gap-3">
                  <div className="relative group flex-1">
                    <DollarSign
                      size={16}
                      className="absolute left-3 top-3.5 text-white/45 group-focus-within:text-primary transition-colors"
                    />
                    <input
                      className="w-full bg-black/[0.04] border border-white/10 rounded-xl py-3 pl-10 pr-3 text-white text-sm outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
                      placeholder="Preço"
                      type="number"
                      value={formData.price}
                      onChange={(e) =>
                        setFormData({ ...formData, price: e.target.value })
                      }
                    />
                  </div>
                  {isNewCategory ? (
                    <div className="relative flex-1">
                      <input
                        className="w-full bg-black/[0.04] border border-primary rounded-xl py-3 pl-3 pr-9 text-white text-sm outline-none"
                        placeholder="Nova categoria (ex.: Raquetes)"
                        value={formData.category}
                        autoFocus
                        onChange={(e) =>
                          setFormData({ ...formData, category: e.target.value })
                        }
                      />
                      <button
                        type="button"
                        title="Cancelar nova categoria"
                        onClick={() => {
                          setIsNewCategory(false);
                          setFormData({ ...formData, category: "camisetas" });
                        }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-white/65 hover:text-red-700 transition-colors"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <select
                      className="flex-1 bg-black/[0.04] border border-white/10 rounded-xl p-3 text-white text-sm outline-none focus:border-primary/50"
                      value={formData.category}
                      onChange={(e) => {
                        if (e.target.value === "__new__") {
                          setIsNewCategory(true);
                          setFormData({ ...formData, category: "" });
                        } else {
                          setFormData({ ...formData, category: e.target.value });
                        }
                      }}
                    >
                      {categoryOptions.map((value) => (
                        <option key={value} value={value}>
                          {value === "camisetas"
                            ? "Peça Única"
                            : value === "kits"
                              ? "Kits/Conjuntos"
                              : categoryLabel(value)}
                        </option>
                      ))}
                      <option value="__new__">+ Nova categoria…</option>
                    </select>
                  )}
                </div>

                {/* --- SELETOR DE COLEÇÃO --- */}
                <div className="bg-black/[0.04] border border-white/10 rounded-xl p-4">
                  <CollectionSelector
                    value={formData.collection}
                    onChange={(val) =>
                      setFormData({ ...formData, collection: val })
                    }
                  />
                </div>

                <div className="relative group">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 px-1">
                      <ImageIcon size={12} className="text-white/55" />
                      <span className="text-[10px] text-white/55 uppercase font-bold">
                        Imagem do Produto
                      </span>
                    </div>

                    <div className="space-y-4">
                      <div className="flex flex-col gap-4">
                        {/* Preview e Botão de Upload */}
                        <div className="flex gap-4 items-center">
                          <div className="group relative w-20 h-20 bg-black/[0.06] rounded-2xl border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                            {formData.image ? (
                              <img
                                src={formData.image}
                                className="w-full h-full object-cover"
                                alt="Preview Capa"
                              />
                            ) : (
                              <ImageIcon size={24} className="text-white/10" />
                            )}
                            <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <span className="text-[8px] font-bold uppercase text-white">
                                Capa
                              </span>
                            </div>
                          </div>

                          <label className="flex-1">
                            <div
                              className={`w-full h-20 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${isUploading ? "border-primary/20 bg-primary/5" : "border-white/10 hover:border-primary/40 hover:bg-white/5"}`}
                            >
                              {isUploading ? (
                                <Loader
                                  className="animate-spin text-primary"
                                  size={20}
                                />
                              ) : (
                                <>
                                  <Plus size={20} className="text-primary" />
                                  <span className="text-xs font-bold text-white/70">
                                    Adicionar Fotos
                                  </span>
                                  <span className="text-[9px] text-white/45">
                                    (Várias permitidas)
                                  </span>
                                </>
                              )}
                            </div>
                            <input
                              type="file"
                              className="hidden"
                              accept="image/*"
                              multiple // ATRIBUTO CHAVE
                              onChange={handleMultipleUpload}
                              disabled={isUploading}
                            />
                          </label>
                        </div>

                        {/* Preview da Galeria (Miniaturas com seleção de Capa) */}
                        {formData.images_text && (
                          <div className="space-y-2">
                            <p className="text-[10px] text-white/55 uppercase font-bold px-1">
                              Galeria (Clique na estrela para definir como capa)
                            </p>
                            <div className="flex gap-3 overflow-x-auto pb-4 no-scrollbar">
                              {formData.images_text
                                .split("\n")
                                .filter(Boolean) // Remove linhas vazias
                                .map((url, index) => {
                                  const isCapa = formData.image === url;
                                  return (
                                    <div
                                      key={index}
                                      className={`relative w-24 h-24 rounded-2xl border-2 transition-all shrink-0 overflow-hidden ${
                                        isCapa
                                          ? "border-primary shadow-[0_0_15px_rgba(var(--color-primary),0.3)] opacity-100"
                                          : "border-white/5 opacity-60 hover:opacity-100"
                                      }`}
                                    >
                                      <img
                                        src={url}
                                        className="w-full h-full object-cover"
                                        alt={`Preview ${index}`}
                                      />

                                      {/* BOTÃO PARA DEFINIR COMO CAPA */}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setFormData({
                                            ...formData,
                                            image: url,
                                          })
                                        }
                                        className={`absolute top-1 left-1 p-1.5 rounded-lg backdrop-blur-md transition-all ${
                                          isCapa
                                            ? "bg-primary text-snow"
                                            : "bg-black/[0.06] text-white/55 hover:text-white"
                                        }`}
                                        title="Definir como capa"
                                      >
                                        <Tag
                                          size={12}
                                          fill={
                                            isCapa ? "currentColor" : "none"
                                          }
                                        />
                                      </button>

                                      {/* BOTÃO PARA EXCLUIR */}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const galleryArray =
                                            formData.images_text
                                              .split("\n")
                                              .filter((_, i) => i !== index);
                                          const newGallery =
                                            galleryArray.join("\n");
                                          // Se deletar a que era capa, promove a primeira da lista ou limpa
                                          const newCapa = isCapa
                                            ? galleryArray[0] || ""
                                            : formData.image;
                                          setFormData({
                                            ...formData,
                                            images_text: newGallery,
                                            image: newCapa,
                                          });
                                        }}
                                        className="absolute top-1 right-1 p-1.5 rounded-lg bg-red-500/20 text-red-700 backdrop-blur-md hover:bg-red-500 transition-all hover:text-white"
                                      >
                                        <Trash2 size={12} />
                                      </button>

                                      {isCapa && (
                                        <div className="absolute bottom-0 left-0 right-0 bg-primary text-[8px] font-bold text-center py-0.5 text-snow uppercase">
                                          Capa Atual
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                            </div>
                          </div>
                        )}

                        {/* Campo de URL da Capa */}
                        <div className="relative group">
                          <ImageIcon
                            size={14}
                            className="absolute left-3 top-3 text-white/45"
                          />
                          <input
                            className="w-full bg-black/[0.04] border border-white/5 rounded-xl py-2 pl-9 pr-3 text-[10px] text-white/65 outline-none focus:border-primary/30"
                            placeholder="URL da Capa..."
                            value={formData.image}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                image: e.target.value,
                              })
                            }
                          />
                        </div>

                        {/* Campo de Texto da Galeria */}
                        <div className="relative group">
                          <Layers
                            size={14}
                            className="absolute left-3 top-3 text-white/45"
                          />
                          <textarea
                            className="w-full bg-black/[0.04] border border-white/5 rounded-xl py-2 pl-9 pr-3 text-[10px] text-white/65 outline-none focus:border-primary/30 min-h-[60px]"
                            placeholder="URLs da Galeria (uma por linha)..."
                            value={formData.images_text}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                images_text: e.target.value,
                              })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Switch Sem Tamanho (equipamentos) — kits sempre têm tamanho */}
                {!isKitForm && (
                  <div
                    className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all duration-300 ${formData.no_size ? "bg-primary/10 border-primary/30" : "bg-black/[0.04] border-white/10 hover:bg-white/5"}`}
                    onClick={() =>
                      setFormData({ ...formData, no_size: !formData.no_size })
                    }
                  >
                    <div
                      className={`w-12 h-7 rounded-full relative transition-colors duration-300 ${formData.no_size ? "bg-primary" : "bg-white/10"}`}
                    >
                      <div
                        className={`absolute top-1 w-5 h-5 rounded-full bg-snow transition-all duration-300 shadow-sm ${formData.no_size ? "left-6" : "left-1"}`}
                      />
                    </div>
                    <div>
                      <p
                        className={`text-sm font-bold transition-colors ${formData.no_size ? "text-primary-light" : "text-white"}`}
                      >
                        Produto sem tamanho
                      </p>
                      <p className="text-[10px] text-white/65">
                        Para equipamentos e acessórios: o cliente não escolhe
                        tamanho.
                      </p>
                    </div>
                  </div>
                )}

                {/* Switch Pronta Entrega Melhorado */}
                <div
                  className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all duration-300 group ${formData.is_pronta_entrega ? "bg-green-500/10 border-green-500/30" : "bg-black/[0.04] border-white/10 hover:bg-white/5"}`}
                  onClick={() =>
                    setFormData({
                      ...formData,
                      is_pronta_entrega: !formData.is_pronta_entrega,
                    })
                  }
                >
                  <div
                    className={`w-12 h-7 rounded-full relative transition-colors duration-300 ${formData.is_pronta_entrega ? "bg-green-500" : "bg-white/10"}`}
                  >
                    <div
                      className={`absolute top-1 w-5 h-5 rounded-full bg-snow transition-all duration-300 shadow-sm ${formData.is_pronta_entrega ? "left-6" : "left-1"}`}
                    />
                  </div>
                  <div>
                    <p
                      className={`text-sm font-bold transition-colors ${formData.is_pronta_entrega ? "text-green-700" : "text-white"}`}
                    >
                      Pronta Entrega
                    </p>
                    <p className="text-[10px] text-white/65">
                      Gerenciar estoque disponível.
                    </p>
                  </div>
                </div>

                {/* --- GESTÃO DE ESTOQUE --- */}
                {formData.is_pronta_entrega && (
                  <div className="animate-slide-down border-t border-white/5 pt-2">
                    {!isKitForm && formData.no_size ? (
                      <div className="bg-white/5 p-4 rounded-2xl border border-white/5 mt-3 animate-fade-in">
                        <label className="block text-xs font-bold text-white/70 uppercase tracking-wide mb-3">
                          Quantidade em estoque
                        </label>
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          className="w-32 bg-black/[0.04] border border-white/10 rounded-xl p-3 text-white text-sm outline-none focus:border-primary/50"
                          value={formData.stock?.standard?.[NO_SIZE] || ""}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              stock: {
                                standard: {
                                  [NO_SIZE]: parseInt(e.target.value) || 0,
                                },
                              },
                            })
                          }
                        />
                      </div>
                    ) : isKitForm ? (
                      <>
                        <StockInputGrid
                          title="Estoque: Parte de Cima (Top)"
                          type="top"
                        />
                        <StockInputGrid
                          title="Estoque: Parte de Baixo"
                          type="bottom"
                        />
                      </>
                    ) : (
                      <StockInputGrid
                        title="Estoque Disponível"
                        type="standard"
                      />
                    )}
                  </div>
                )}

                <button
                  onClick={handleSaveProduct}
                  disabled={loading}
                  className="w-full bg-primary hover:bg-primary-dark text-snow font-bold py-4 rounded-xl flex items-center justify-center gap-2 mt-4 shadow-lg shadow-primary/20 border-b-4 border-primary-dark active:border-0 active:translate-y-1 transition-all"
                >
                  {loading ? (
                    <RefreshCw className="animate-spin" />
                  ) : (
                    <Save size={18} />
                  )}{" "}
                  {formData.id ? "Atualizar Produto" : "Salvar Produto"}
                </button>
              </div>
            )}

            <div className="space-y-3">
              {products.length === 0 && (
                <p className="text-center text-white/45 text-xs py-10">
                  Nenhum produto cadastrado.
                </p>
              )}
              {products.map((product) => {
                const stockSummary = product.stock
                  ? Object.entries(product.stock)
                      .map(([type, sizes]) => {
                        const sizeStr = Object.entries(sizes)
                          .map(([s, q]) => `${s}:${q}`)
                          .join(" ");
                        return sizeStr
                          ? `${type === "standard" ? "" : type === "top" ? "TOP" : "BOT"}: ${sizeStr}`
                          : "";
                      })
                      .filter(Boolean)
                  : [];

                return (
                  <div
                    key={product.id}
                    className="flex gap-4 bg-white/5 p-4 rounded-2xl border border-white/5 items-center hover:bg-white/[0.07] transition-colors group"
                  >
                    <div className="w-16 h-16 bg-white/10 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0 border border-white/5">
                      {product.image ? (
                        <img
                          src={product.image}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                      ) : (
                        <ShoppingBag size={24} className="text-white/45" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 self-start py-1">
                      <p className="font-bold text-white text-base truncate">
                        {product.name}
                      </p>
                      <p className="text-sm text-primary font-bold">
                        R$ {product.price}
                      </p>

                      {product.pronta_entrega && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {stockSummary.length > 0 ? (
                            stockSummary.map((s, i) => (
                              <span
                                key={i}
                                className="text-[9px] bg-white/10 border border-white/10 px-2 py-0.5 rounded text-white/70 font-mono"
                              >
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-[9px] text-red-700">
                              Sem estoque
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => handleEditClick(product)}
                        className="w-9 h-9 flex items-center justify-center bg-blue-500/10 rounded-xl text-blue-700 hover:bg-blue-500/20 hover:scale-105 transition-all border border-blue-500/20"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(product.id)}
                        className="w-9 h-9 flex items-center justify-center bg-red-500/10 rounded-xl text-red-700 hover:bg-red-500/20 hover:scale-105 transition-all border border-red-500/20"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {statusModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-md animate-fade-in p-4">
          <div
            className="absolute inset-0"
            onClick={() => setStatusModalOpen(false)}
          />
          <div className="bg-navy-light w-full max-w-md rounded-3xl border border-white/10 overflow-hidden relative z-10 animate-slide-up shadow-2xl">
            <div className="p-5 border-b border-white/5 flex justify-between items-center bg-white/5">
              <h3 className="font-bold text-white">Atualizar Status</h3>
              <button
                onClick={() => setStatusModalOpen(false)}
                className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition-colors"
              >
                <X size={16} className="text-white" />
              </button>
            </div>
            <div className="p-4 grid grid-cols-1 gap-2 max-h-[60vh] overflow-y-auto">
              {[
                {
                  val: "Aguardando Comprovante",
                  label: "Aguardando Comprovante",
                  icon: <Hourglass size={18} />,
                  color: "text-yellow-700",
                  bg: "bg-yellow-500/10",
                  border: "border-yellow-500/20",
                },
                {
                  val: "Em Produção",
                  label: "Em Produção",
                  icon: <Hammer size={18} />,
                  color: "text-purple-700",
                  bg: "bg-purple-500/10",
                  border: "border-purple-500/20",
                },
                {
                  val: "Em Separação",
                  label: "Em Separação",
                  icon: <Box size={18} />,
                  color: "text-orange-700",
                  bg: "bg-orange-500/10",
                  border: "border-orange-500/20",
                },
                {
                  val: "Retirada Pendente",
                  label: "Pronto p/ Retirada",
                  icon: <MapPin size={18} />,
                  color: "text-cyan-700",
                  bg: "bg-cyan-500/10",
                  border: "border-cyan-500/20",
                },
                {
                  val: "Concluído",
                  label: "Concluído / Entregue",
                  icon: <CheckCircle size={18} />,
                  color: "text-green-700",
                  bg: "bg-green-500/10",
                  border: "border-green-500/20",
                },
                {
                  val: "Cancelado",
                  label: "Cancelar Pedido",
                  icon: <AlertCircle size={18} />,
                  color: "text-red-700",
                  bg: "bg-red-500/10",
                  border: "border-red-500/20",
                },
              ].map((opt) => (
                <button
                  key={opt.val}
                  onClick={() => confirmStatusUpdate(opt.val)}
                  className={`flex items-center gap-4 p-4 rounded-xl border transition-all active:scale-[0.98] hover:bg-white/5 text-left ${selectedOrderForStatus?.status === opt.val ? `bg-white/5 ${opt.border}` : "border-white/5"}`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${opt.bg} ${opt.color}`}
                  >
                    {opt.icon}
                  </div>
                  <div>
                    <p className={`font-bold ${opt.color}`}>{opt.label}</p>
                    <p className="text-[10px] text-white/55">
                      Mudar status para {opt.label}
                    </p>
                  </div>
                  {selectedOrderForStatus?.status === opt.val && (
                    <CheckCircle size={16} className="ml-auto text-white" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminScreen;
