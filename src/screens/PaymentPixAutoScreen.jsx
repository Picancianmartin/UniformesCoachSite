import React, { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../services/supabase";
import {
  ArrowLeft,
  QrCode,
  Copy,
  Check,
  Loader,
  CheckCircle,
  Clock,
  AlertCircle,
  Mail,
} from "lucide-react";
import { formatPrice } from "../lib/products";

// Pagamento com Pix automático: o pedido, o total e o estoque são tratados no
// servidor (função "checkout" do Supabase) e a confirmação vem do Mercado Pago.
// Não há comprovante: esta tela só espera o status mudar.

const AWAITING = "Aguardando Pagamento";
const CANCELLED = "Cancelado";
const PENDING_ORDER_KEY = "coach_pending_order"; // retoma o Pix se a página recarregar
const POLL_MS = 5000;

// Chama a função de checkout e devolve { data } ou { error: "mensagem para o cliente" }.
const callCheckout = async (body) => {
  const { data, error } = await supabase.functions.invoke("checkout", { body });
  if (!error) return { data };
  let message = "Não foi possível processar o pedido. Tente de novo.";
  try {
    const details = await error.context.json();
    if (details?.error) message = details.error;
  } catch {
    // resposta sem corpo JSON: fica a mensagem genérica
  }
  return { error: message };
};

const readPendingOrderId = () => {
  try {
    return localStorage.getItem(PENDING_ORDER_KEY);
  } catch {
    return null;
  }
};

const PaymentScreen = ({
  onNavigate,
  cartItems,
  user,
  onClearCart,
  onOrdersChanged,
}) => {
  const [order, setOrder] = useState(null); // resposta do servidor
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState(user?.email || "");
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const finishedRef = useRef(false);

  const cartTotal = cartItems.reduce(
    (acc, item) => acc + item.price * item.quantity,
    0,
  );

  const status = order?.status;
  const isAwaiting = status === AWAITING;
  const isCancelled = status === CANCELLED;
  const isPaid = Boolean(order) && !isAwaiting && !isCancelled;

  // --- Retoma um Pix em aberto (ex.: o cliente recarregou a página) ---
  useEffect(() => {
    const pendingId = readPendingOrderId();
    if (!pendingId) return;
    let alive = true;
    callCheckout({ action: "status", order_id: pendingId }).then(({ data }) => {
      if (!alive) return;
      if (data?.status === AWAITING) setOrder(data);
      else localStorage.removeItem(PENDING_ORDER_KEY);
    });
    return () => {
      alive = false;
    };
  }, []);

  // --- Enquanto aguarda: pergunta o status ao servidor a cada 5s ---
  const orderId = order?.order_id;
  useEffect(() => {
    if (!isAwaiting || !orderId) return;
    const timer = setInterval(async () => {
      const { data } = await callCheckout({ action: "status", order_id: orderId });
      if (data && data.status !== AWAITING) setOrder(data);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [isAwaiting, orderId]);

  // --- Contagem regressiva do Pix ---
  const expiresAt = order?.expires_at;
  useEffect(() => {
    if (!isAwaiting || !expiresAt) return;
    const tick = () =>
      setSecondsLeft(
        Math.max(0, Math.round((new Date(expiresAt) - Date.now()) / 1000)),
      );
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [isAwaiting, expiresAt]);

  // --- Pago ou cancelado: encerra o pedido pendente ---
  useEffect(() => {
    if (!order || isAwaiting || finishedRef.current) return;
    finishedRef.current = true;
    localStorage.removeItem(PENDING_ORDER_KEY);
    if (onOrdersChanged) onOrdersChanged();
    if (isPaid) onClearCart();
  }, [order, isAwaiting, isPaid, onClearCart, onOrdersChanged]);

  const handleCreatePix = useCallback(async () => {
    setError("");
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Informe um e-mail válido para receber a confirmação.");
      return;
    }

    setLoading(true);
    const { data, error: message } = await callCheckout({
      action: "create",
      customer: { name: user.name, phone: user.phone, email: cleanEmail },
      // Só identificadores, tamanhos e quantidade: o preço é o do banco.
      items: cartItems.map((item) => ({
        id: item.id,
        quantity: item.quantity,
        selectedSizes: item.selectedSizes,
      })),
      replaces_order_id: readPendingOrderId() || undefined,
    });
    setLoading(false);

    if (message) {
      setError(message);
      return;
    }

    finishedRef.current = false;
    localStorage.setItem(PENDING_ORDER_KEY, data.order_id);
    // Guarda o e-mail junto do cadastro local para a próxima compra.
    try {
      const saved = JSON.parse(localStorage.getItem("coach_user") || "{}");
      localStorage.setItem(
        "coach_user",
        JSON.stringify({ ...saved, email: cleanEmail }),
      );
    } catch {
      // armazenamento indisponível: segue sem lembrar o e-mail
    }
    setOrder(data);
    if (onOrdersChanged) onOrdersChanged();
  }, [cartItems, email, onOrdersChanged, user]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(order.pix_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Não deu para copiar. Selecione o código e copie manualmente.");
    }
  };

  const countdown =
    secondsLeft === null
      ? ""
      : `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`;

  return (
    <div className="min-h-screen bg-navy p-6 animate-fade-in text-white font-outfit relative">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8 max-w-md mx-auto">
        <button
          onClick={() => onNavigate(isPaid ? "account" : "cart")}
          className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors"
          aria-label="Voltar"
        >
          <ArrowLeft className="text-white" size={20} />
        </button>
        <h1 className="text-xl font-bold">Pagamento</h1>
      </div>

      <div className="max-w-md mx-auto space-y-6">
        {error && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-700 text-sm flex gap-3"
          >
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* --- 1. RESUMO + GERAR PIX --- */}
        {!order && (
          <>
            <div className="p-5 bg-white/5 rounded-2xl border border-white/10">
              <p className="text-xs text-white/55 uppercase font-bold mb-1">
                Total a Pagar
              </p>
              <p className="font-bold text-3xl text-primary">
                {formatPrice(cartTotal)}
              </p>
              <div className="h-px bg-white/10 my-3" />
              <p className="text-sm text-white/70">
                Cliente: <b className="text-white">{user.name}</b>
              </p>
              <p className="text-xs text-white/55 mt-1">
                {cartItems.length}{" "}
                {cartItems.length === 1 ? "item" : "itens"} na sacola
              </p>
            </div>

            <div>
              <label
                htmlFor="checkout-email"
                className="text-xs font-bold uppercase ml-1 mb-2 block text-white/55"
              >
                E-mail
              </label>
              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-white/45"
                />
                <input
                  id="checkout-email"
                  type="email"
                  autoComplete="email"
                  placeholder="voce@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field pl-12"
                />
              </div>
              <p className="text-xs text-white/55 mt-2 ml-1">
                Usado para identificar o pagamento e avisar sobre o pedido.
              </p>
            </div>

            <button
              onClick={handleCreatePix}
              disabled={loading || cartItems.length === 0}
              className="btn-primary"
            >
              {loading ? (
                <>
                  <Loader className="animate-spin" size={20} /> Gerando Pix…
                </>
              ) : (
                <>
                  <QrCode size={20} /> Pagar com Pix
                </>
              )}
            </button>
            <p className="text-xs text-white/55 text-center">
              A confirmação é automática. Não precisa enviar comprovante.
            </p>
          </>
        )}

        {/* --- 2. QR CODE + AGUARDANDO --- */}
        {isAwaiting && (
          <div className="glass-panel p-6 rounded-3xl text-center animate-slide-up bg-navy-light border border-white/10 shadow-2xl">
            <div className="mb-4">
              <h2 className="text-lg font-bold text-white">
                Pedido #{order.display_id}
              </h2>
              <p className="text-sm text-white/70">
                Valor: <strong>{formatPrice(order.total)}</strong>
              </p>
            </div>

            <div className="w-64 h-64 bg-snow rounded-2xl mx-auto mb-4 p-2 shadow-inner flex items-center justify-center">
              <img
                src={`data:image/png;base64,${order.pix_qr_base64}`}
                alt="QR Code do Pix"
                className="w-full h-full object-contain"
              />
            </div>

            <p className="text-sm text-white/70 mb-5 flex items-center justify-center gap-2">
              <Clock size={14} className="text-accent" />
              {secondsLeft === 0 ? (
                "Verificando o prazo…"
              ) : (
                <>
                  Expira em{" "}
                  <strong className="text-white tabular-nums">{countdown}</strong>
                </>
              )}
            </p>

            <div className="bg-black/[0.04] p-4 rounded-xl border border-white/5 mb-5 text-left">
              <p className="text-[10px] text-white/55 uppercase font-bold mb-2">
                Pix Copia e Cola
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={order.pix_code}
                  readOnly
                  aria-label="Código Pix copia e cola"
                  onFocus={(e) => e.target.select()}
                  className="bg-transparent text-xs text-white/70 w-full outline-none font-mono truncate"
                />
                <button
                  onClick={handleCopy}
                  className="text-primary hover:text-white font-bold text-xs flex gap-1 items-center whitespace-nowrap transition-colors"
                >
                  {copied ? (
                    <>
                      <Check size={14} /> Copiado
                    </>
                  ) : (
                    <>
                      <Copy size={14} /> Copiar
                    </>
                  )}
                </button>
              </div>
            </div>

            <div
              className="flex items-center justify-center gap-3 py-3 rounded-xl bg-primary/10 border border-primary/20 text-sm text-primary-light"
              role="status"
            >
              <Loader size={16} className="animate-spin" />
              Aguardando o pagamento…
            </div>
            <p className="text-xs text-white/55 mt-3">
              Pague pelo app do seu banco. Esta tela atualiza sozinha, sem
              comprovante.
            </p>
          </div>
        )}

        {/* --- 3. PAGO --- */}
        {isPaid && (
          <div
            className="glass-panel p-8 rounded-3xl text-center animate-slide-up bg-navy-light border border-green-500/30 shadow-2xl"
            role="status"
          >
            <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center text-green-700 mx-auto mb-4">
              <CheckCircle size={32} />
            </div>
            <h2 className="text-xl font-bold text-white mb-1">
              Pagamento confirmado!
            </h2>
            <p className="text-sm text-white/70 mb-6">
              Pedido #{order.display_id} ·{" "}
              {status === "Em Produção"
                ? "já entrou em produção."
                : "já estamos separando seus itens para retirada."}
            </p>
            <button onClick={() => onNavigate("account")} className="btn-primary">
              Acompanhar meu pedido
            </button>
          </div>
        )}

        {/* --- 4. EXPIRADO / CANCELADO --- */}
        {isCancelled && (
          <div className="glass-panel p-8 rounded-3xl text-center animate-slide-up bg-navy-light border border-white/10 shadow-2xl">
            <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center text-accent mx-auto mb-4">
              <Clock size={32} />
            </div>
            <h2 className="text-xl font-bold text-white mb-1">
              O Pix expirou
            </h2>
            <p className="text-sm text-white/70 mb-6">
              Nada foi cobrado. Seus itens continuam na sacola.
            </p>
            <button
              onClick={() => {
                setOrder(null);
                setError("");
              }}
              className="btn-primary"
            >
              Gerar novo Pix
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentScreen;
