import React, { useState, useEffect, useCallback } from "react";
import "./styles/index.css";
import { supabase } from "./services/supabase";
import BottomNav from "./components/BottomNav";
import useSwipeBack from "./hooks/useSwipeBack";

// Componentes e Telas
import Toast from "./components/Toast";
import WhatsAppButton from "./components/WhatsAppButton";
import HomeScreen from "./screens/HomeScreen";
import CatalogScreen from "./screens/CatalogScreen";
import ProductDetailScreen from "./screens/ProductDetailScreen";
import CartScreen from "./screens/CartScreen";
import SignupScreen from "./screens/SignupScreen";
import PaymentScreen from "./screens/PaymentScreen";
import PaymentPixAutoScreen from "./screens/PaymentPixAutoScreen";
import { PAYMENT_MODE } from "./config/store";
import ConfirmationScreen from "./screens/ConfirmationScreen";
import AccountScreen from "./screens/AccountScreen";
import AdminScreen from "./screens/AdminScreen";
import Footer from "./components/ui/Footer";
import ResetPasswordScreen from "./screens/ResetPasswordScreen";

import DashboardAdmin from "./pages/DashboardAdmin";

const readSavedUser = () => {
  try {
    return (
      JSON.parse(localStorage.getItem("coach_user") || "null") || {
        name: "",
        phone: "",
      }
    );
  } catch {
    return { name: "", phone: "" };
  }
};

const PaymentComponent =
  PAYMENT_MODE === "auto" ? PaymentPixAutoScreen : PaymentScreen;

export default function App() {
  // Cadastro salvo neste navegador (lembra o cliente entre visitas).
  const [user, setUser] = useState(readSavedUser);
  // Pix em aberto de uma visita anterior: volta direto para a tela de pagamento.
  const [screen, setScreenState] = useState(() =>
    PAYMENT_MODE === "auto" &&
    readSavedUser().name &&
    localStorage.getItem("coach_pending_order")
      ? "payment"
      : "home",
  );
  // Filtro e busca do catálogo: { filter: { type, value }, search }
  const [catalogParams, setCatalogParams] = useState(null);

  // Navegação: troca de tela, volta ao topo e, opcionalmente, abre o
  // catálogo já filtrado — ex.: setScreen("catalog", { filter, search }).
  const setScreen = useCallback((next, params) => {
    if (next === "catalog" && params) setCatalogParams(params);
    setScreenState(next);
    window.scrollTo(0, 0);
  }, []);
  const [toast, setToast] = useState({ show: false, message: "", icon: "" });
  const [isAdmin, setIsAdmin] = useState(false);

  // Estados Globais
  const [cart, setCart] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    // 1. Função auxiliar robusta (ignora espaços e case sensitive)
    const checkIsAdmin = (email) => {
      if (!email) return false;
      // Aceita tanto VITE_ADMIN_EMAIL quanto VITE_ADMIN_EMAILS para evitar erros
      const adminRawList =
        import.meta.env.VITE_ADMIN_EMAIL ||
        import.meta.env.VITE_ADMIN_EMAILS ||
        "";
      const adminList = adminRawList
        .split(",")
        .map((e) => e.trim().toLowerCase());
      return adminList.includes(email.toLowerCase());
    };

    // Helper: generate display name from email (e.g. "david.sousa@..." → "David Sousa")
    const nameFromEmail = (email) => {
      if (!email) return "";
      const local = email.split("@")[0] || email;
      return local
        .split(/[._-]/)
        .filter((part) => part.length > 0)
        .map(
          (part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
        )
        .join(" ");
    };

    // 2. Função para verificar a sessão atual (IMPORTANTE para quando der F5 na página)
    const checkInitialSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const email = session?.user?.email;
      const isUserAdmin = checkIsAdmin(email);

      setIsAdmin(isUserAdmin);

      if (isUserAdmin && email) {
        setUser({ email: email, name: nameFromEmail(email) });
      }
    };

    checkInitialSession();

    // 3. Ouvinte de mudanças de estado (Login, Logout, Recovery)
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        const email = session?.user?.email;
        const isUserAdmin = checkIsAdmin(email);

        setIsAdmin(isUserAdmin);

        // Atualiza o objeto user para os Admins (usado na AccountScreen para o nome)
        if (isUserAdmin && email) {
          setUser({ email: email, name: nameFromEmail(email) });
        }

        // Lógica de Recuperação de Senha
        if (event === "PASSWORD_RECOVERY") {
          setScreen("reset-password");
        }
      },
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);


  // --- 1. Funções Utilitárias ---
  const showToast = (message, icon = "✓") => {
    setToast({ show: true, message, icon });
    setTimeout(() => setToast({ show: false, message: "", icon: "" }), 3000);
  };

  // --- NOVO: PERSISTÊNCIA (LEMBRAR USUÁRIO) ---

  // B. Função de Login (Salva na memória)
  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem("coach_user", JSON.stringify(userData));
    // Opcional: mostrar toast de boas-vindas
    showToast(`Bem-vindo, ${userData.name.split(" ")[0]}!`, "👋");
  };

  // --- LOGOUT UNIVERSAL (Limpa Tudo) ---
  const handleFullLogout = async () => {
    try {
      // 1. Tenta desconectar do Supabase (Garante que o Admin saia)
      await supabase.auth.signOut();
    } catch (error) {
      console.error("Erro ao sair:", error);
    }

    // 2. Remove a memória do cliente (Garante que o Cliente saia)
    localStorage.removeItem("coach_user");

    // 3. Limpa estados do React visualmente
    setUser(null);
    setIsAdmin(false);
    setCart([]);

    // 4. O FINALIZADOR: Força o recarregamento da página.
    // Isso garante que não sobre "lixo" na memória e volta para a tela inicial zerada.
    window.location.href = "/";
  };

  // --- 2. Lógica Supabase (Busca e Salva) ---
  const fetchMyOrders = useCallback(async (phone) => {
    if (!phone) return [];
    const { data, error } = await supabase
      .from("orders")
      .select("*, items:order_items(*)")
      .eq("customer_phone", phone)
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      return [];
    }
    return data;
  }, []);

  const userPhone = user?.phone;

  useEffect(() => {
    if (userPhone) {
      fetchMyOrders(userPhone).then((data) => setOrders(data || []));
    }
  }, [userPhone, fetchMyOrders]);
  const clearCart = useCallback(() => setCart([]), []);

  // Recarrega "Meus pedidos" depois que um pedido é criado, pago ou expira.
  const refreshOrders = useCallback(() => {
    if (userPhone) fetchMyOrders(userPhone).then((data) => setOrders(data || []));
  }, [userPhone, fetchMyOrders]);

  // --- 3. Funções de Carrinho ---

  const handleProductSelect = (product) => {
    setSelectedProduct(product);
    setScreen("product");
  };

  const handleAddToCart = (item) => {
    const newItem = {
      ...item,
      cartId: Date.now(),
      quantity: 1,
      price: Number(item.price),
    };
    setCart((prev) => [...prev, newItem]);
    showToast(`${item.name} adicionado!`, "🛍️");
    setTimeout(() => setScreen("catalog"), 500);
  };

  const handleRemoveFromCart = (cartId) => {
    setCart((prev) => prev.filter((item) => item.cartId !== cartId));
  };

  const handleUpdateQty = (cartId, delta) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.cartId === cartId) {
          const currentQty = Number(item.quantity) || 1;
          const newQty = Math.max(1, currentQty + delta);
          return { ...item, quantity: newQty };
        }
        return item;
      }),
    );
  };

  // --- Swipe-back gesture: navigate back from deeper screens ---
  const screenBackMap = {
    product: "catalog",
    cart: "catalog",
    payment: "cart",
    signup: "home",
    account: "home",
    confirmation: "home",
    "reset-password": "home",
    admin: "home",
    dashboard: "admin",
  };
  useSwipeBack(
    screenBackMap[screen] ? () => setScreen(screenBackMap[screen]) : null,
  );

  // --- 4. Roteamento de Telas ---
  const screens = {
    home: (
      <HomeScreen
        onNavigate={setScreen}
        onSelectProduct={handleProductSelect}
        cartItems={cart}
        user={user}
      />
    ),

    catalog: (
      <CatalogScreen
        onNavigate={setScreen}
        onSelectProduct={handleProductSelect}
        cartItems={cart}
        user={user}
        params={catalogParams}
        onParamsChange={setCatalogParams}
      />
    ),

    product: (
      <ProductDetailScreen
        onNavigate={setScreen}
        onAddToCart={handleAddToCart}
        product={selectedProduct}
        cartItems={cart}
        user={user}
      />
    ),

    cart: (
      <CartScreen
        onNavigate={setScreen}
        cartItems={cart}
        onRemoveItem={handleRemoveFromCart}
        onUpdateQty={handleUpdateQty}
        user={user}
      />
    ),

    signup: (
      <SignupScreen
        onNavigate={setScreen}
        onLogin={handleLogin} // <--- Alterado para usar a nova função
        user={user}
        cartLength={cart.length}
      />
    ),

    payment: (
      <PaymentComponent
        onNavigate={setScreen}
        cartItems={cart}
        user={user}
        onClearCart={clearCart}
        onOrdersChanged={refreshOrders}
      />
    ),

    confirmation: <ConfirmationScreen onNavigate={setScreen} />,

    account: (
      <AccountScreen
        onNavigate={setScreen}
        user={user}
        orders={userPhone ? orders : []}
        onLogout={handleFullLogout} // <--- Alterado para usar a nova função
        isAdmin={isAdmin}
      />
    ),

    "reset-password": <ResetPasswordScreen onNavigate={setScreen} />,

    admin: <AdminScreen onNavigate={setScreen} onLogout={handleFullLogout} />,

    dashboard: <DashboardAdmin onNavigate={setScreen} />,
  };

  return (
    <div className="min-h-screen bg-navy font-outfit text-white overflow-x-hidden relative">
      {/* Background Animado Global */}
      <div className="fixed inset-0 pointer-events-none z-0">
      </div>

      <div className="relative z-10 max-w-[428px] lg:max-w-full mx-auto min-h-screen pb-16 lg:pb-0">
        <Toast show={toast.show} message={toast.message} icon={toast.icon} />
        {screens[screen]}
        <Footer
          onNavigate={setScreen}
          compact={!["home", "catalog", "product", "cart", "account"].includes(screen)}
          brandName="Ct Coach David Sousa"
          portfolioUrl="https://pietramartin.dev"
          creditName="PM"
          showCredit={true}
        />
      </div>

      {(screen === "home" || screen === "catalog") && <WhatsAppButton />}

      {screen !== "signup" &&
        screen !== "admin" &&
        screen !== "dashboard" &&
        screen !== "product" &&
        screen !== "cart" && (
          <BottomNav
            active={screen === "product" ? "catalog" : screen}
            onNavigate={setScreen}
            cartCount={cart.length}
          />
        )}
    </div>
  );
}
