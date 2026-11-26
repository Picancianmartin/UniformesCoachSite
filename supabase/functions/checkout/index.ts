// Checkout com Pix automático (Mercado Pago).
//
//   POST /checkout            { action: "create", customer, items, replaces_order_id? }
//   POST /checkout            { action: "status", order_id }
//   POST /checkout/webhook    notificação do Mercado Pago (configurada em notification_url)
//
// Segredos necessários no Supabase:
//   MP_ACCESS_TOKEN     obrigatório — Access Token de produção (ou de teste) do Mercado Pago
//   MP_WEBHOOK_SECRET   opcional — "assinatura secreta" do webhook; se definido, é validada
//
// O navegador nunca define preço, total, status nem estoque: tudo é recalculado aqui.

import { createClient } from "@supabase/supabase-js";

const MP_PAYMENTS = "https://api.mercadopago.com/v1/payments";
const AWAITING = "Aguardando Pagamento";
const CANCELLED = "Cancelado";
const NO_SIZE = "Único";
const PIX_MINUTES = 30;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

// Erro com mensagem que pode ser mostrada ao cliente.
class CheckoutError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

// ---------- Mercado Pago ----------

async function mp(path: string, init: RequestInit = {}) {
  const token = Deno.env.get("MP_ACCESS_TOKEN");
  if (!token) {
    throw new CheckoutError("Pagamento ainda não configurado na loja.", 503);
  }
  const res = await fetch(`${MP_PAYMENTS}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("Mercado Pago:", res.status, JSON.stringify(body));
    throw new CheckoutError("Não foi possível falar com o Mercado Pago.", 502);
  }
  return body;
}

// ---------- Estoque ----------

type CartLine = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  isKit: boolean;
  selectedSizes: { top?: string; bottom?: string; standard?: string };
  collection: string | null;
  category: string | null;
  image: string | null;
  pronta_entrega: boolean;
  reserved: boolean; // true = baixou estoque ao criar o pedido
};

// Movimentos de estoque de um item reservado: [tipo, tamanho]
const stockSlots = (line: CartLine): [string, string][] =>
  line.isKit
    ? [
        ["top", line.selectedSizes.top!],
        ["bottom", line.selectedSizes.bottom!],
      ]
    : [["standard", line.selectedSizes.standard!]];

async function adjustStock(
  productId: string,
  type: string,
  size: string,
  delta: number,
) {
  const { data, error } = await db.rpc("adjust_stock", {
    p_product_id: productId,
    p_type: type,
    p_size: size,
    p_delta: delta,
  });
  if (error) throw error;
  return data === true;
}

// Baixa o estoque de todos os itens; se algum faltar, devolve o que já baixou.
async function reserveStock(lines: CartLine[]) {
  const done: [string, string, string, number][] = [];
  for (const line of lines.filter((l) => l.reserved)) {
    for (const [type, size] of stockSlots(line)) {
      const ok = await adjustStock(line.id, type, size, -line.quantity);
      if (!ok) {
        for (const [id, t, s, q] of done) await adjustStock(id, t, s, q);
        throw new CheckoutError(
          `"${line.name}" (${size}) não tem mais estoque suficiente.`,
          409,
        );
      }
      done.push([line.id, type, size, line.quantity]);
    }
  }
}

async function releaseStock(lines: CartLine[]) {
  for (const line of (lines || []).filter((l) => l.reserved)) {
    for (const [type, size] of stockSlots(line)) {
      await adjustStock(line.id, type, size, line.quantity);
    }
  }
}

// ---------- Transições de status ----------

// Cancela só se ainda estiver aguardando; o estoque volta uma única vez.
async function cancelOrder(order: any) {
  const { data } = await db
    .from("orders")
    .update({ status: CANCELLED })
    .eq("id", order.id)
    .eq("status", AWAITING)
    .select("id");
  if (data && data.length > 0) await releaseStock(order.items);
  return CANCELLED;
}

// Aplica ao pedido o que o Mercado Pago diz sobre o pagamento.
async function syncOrder(order: any, payment: any): Promise<string> {
  if (order.status !== AWAITING) return order.status;

  if (payment.status === "approved") {
    if (Number(payment.transaction_amount) + 0.001 < Number(order.total)) {
      console.error("Valor pago menor que o total do pedido", order.id);
      return order.status;
    }
    // Tudo em estoque → já pode retirar; algo sob encomenda → produção.
    const next = (order.items || []).some((l: CartLine) => !l.reserved)
      ? "Em Produção"
      : "Retirada Pendente";
    await db
      .from("orders")
      .update({ status: next, paid_at: new Date().toISOString() })
      .eq("id", order.id)
      .eq("status", AWAITING);
    return next;
  }

  if (
    ["cancelled", "rejected", "refunded", "charged_back", "expired"].includes(
      payment.status,
    )
  ) {
    return cancelOrder(order);
  }

  // Ainda pendente no Mercado Pago, mas o prazo da loja já passou.
  if (order.expires_at && new Date(order.expires_at) < new Date()) {
    try {
      await mp(`/${payment.id}`, {
        method: "PUT",
        body: JSON.stringify({ status: "cancelled" }),
      });
    } catch (_) {
      // Se o Pix foi pago neste instante, o cancelamento falha: confere de novo.
      const fresh = await mp(`/${payment.id}`);
      if (fresh.status === "approved") return syncOrder(order, fresh);
    }
    return cancelOrder(order);
  }

  return order.status;
}

async function refreshOrder(order: any): Promise<string> {
  if (order.status !== AWAITING) return order.status;
  if (!order.external_payment_id) {
    // Pedido criado mas a cobrança não chegou a existir.
    return new Date(order.expires_at) < new Date()
      ? cancelOrder(order)
      : order.status;
  }
  const payment = await mp(`/${order.external_payment_id}`);
  return syncOrder(order, payment);
}

// Rede de segurança: libera pedidos vencidos cujo aviso do Mercado Pago não chegou.
async function sweepExpired() {
  const { data } = await db
    .from("orders")
    .select("*")
    .eq("status", AWAITING)
    .lt("expires_at", new Date(Date.now() - 60_000).toISOString())
    .limit(5);
  for (const order of data || []) {
    try {
      await refreshOrder(order);
    } catch (error) {
      console.error("sweepExpired", order.id, error);
    }
  }
}

const publicOrder = (order: any, status: string) => ({
  order_id: order.id,
  display_id: order.display_id,
  status,
  total: Number(order.total),
  expires_at: order.expires_at,
  pix_code: status === AWAITING ? order.pix_code : null,
  pix_qr_base64: status === AWAITING ? order.pix_qr_base64 : null,
});

// ---------- Ações ----------

async function handleCreate(body: any) {
  if (!Deno.env.get("MP_ACCESS_TOKEN")) {
    throw new CheckoutError("Pagamento ainda não configurado na loja.", 503);
  }

  const name = String(body.customer?.name || "").trim();
  const phone = String(body.customer?.phone || "").replace(/\D/g, "");
  const email = String(body.customer?.email || "").trim().toLowerCase();
  if (!name || phone.length < 10) {
    throw new CheckoutError("Informe nome e telefone para finalizar.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new CheckoutError("Informe um e-mail válido.");
  }

  const requested = Array.isArray(body.items) ? body.items : [];
  if (requested.length === 0 || requested.length > 50) {
    throw new CheckoutError("Sua sacola está vazia.");
  }

  await sweepExpired();

  // O cliente voltou e gerou outro Pix: o pedido anterior sai e devolve o estoque.
  if (body.replaces_order_id) {
    const { data: previous } = await db
      .from("orders")
      .select("*")
      .eq("id", body.replaces_order_id)
      .eq("customer_phone", phone)
      .eq("status", AWAITING)
      .maybeSingle();
    if (previous) {
      const status = await refreshOrder(previous).catch(() => AWAITING);
      if (status === AWAITING) {
        if (previous.external_payment_id) {
          await mp(`/${previous.external_payment_id}`, {
            method: "PUT",
            body: JSON.stringify({ status: "cancelled" }),
          }).catch(() => {});
        }
        await cancelOrder(previous);
      } else if (status !== CANCELLED) {
        throw new CheckoutError("Seu pedido anterior já foi pago.", 409);
      }
    }
  }

  // Preço, categoria e estoque vêm do banco, nunca do navegador.
  const ids = [...new Set(requested.map((i: any) => String(i.id)))];
  const { data: products, error: productsError } = await db
    .from("products")
    .select("*")
    .in("id", ids);
  if (productsError) throw productsError;
  const byId = new Map((products || []).map((p: any) => [String(p.id), p]));

  const lines: CartLine[] = requested.map((item: any) => {
    const product = byId.get(String(item.id));
    if (!product) {
      throw new CheckoutError("Um produto da sacola não está mais disponível.", 409);
    }
    const quantity = Math.floor(Number(item.quantity));
    if (!(quantity >= 1 && quantity <= 99)) {
      throw new CheckoutError(`Quantidade inválida para "${product.name}".`);
    }

    const category = String(product.category || "").toLowerCase();
    const isKit = category === "kit" || category === "kits";
    const noSize =
      !isKit &&
      Object.prototype.hasOwnProperty.call(product.stock?.standard || {}, NO_SIZE);
    const sizes = item.selectedSizes || {};
    const selectedSizes = isKit
      ? { top: String(sizes.top || ""), bottom: String(sizes.bottom || "") }
      : { standard: noSize ? NO_SIZE : String(sizes.standard || "") };
    if (Object.values(selectedSizes).some((s) => !s)) {
      throw new CheckoutError(`Escolha o tamanho de "${product.name}".`);
    }

    const ready = Boolean(product.pronta_entrega || product.is_ready);
    return {
      id: String(product.id),
      name: product.name,
      price: Number(product.price),
      quantity,
      isKit,
      selectedSizes,
      collection: product.collection || null,
      category: product.category || null,
      image: product.image || null,
      pronta_entrega: ready,
      reserved: ready,
    };
  });

  const total =
    Math.round(lines.reduce((sum, l) => sum + l.price * l.quantity, 0) * 100) /
    100;
  if (!(total > 0)) throw new CheckoutError("Valor total inválido.");

  await reserveStock(lines);

  let order: any = null;
  try {
    const { data: existingUser } = await db
      .from("users")
      .select("id")
      .eq("phone", phone)
      .maybeSingle();
    if (!existingUser) await db.from("users").insert([{ name, phone }]);

    const expiresAt = new Date(Date.now() + PIX_MINUTES * 60_000);
    const { data: created, error: orderError } = await db
      .from("orders")
      .insert([
        {
          display_id: crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase(),
          customer_name: name,
          customer_phone: phone,
          customer_email: email,
          total,
          items: lines,
          status: AWAITING,
          payment_method: "pix_mp",
          expires_at: expiresAt.toISOString(),
        },
      ])
      .select()
      .single();
    if (orderError) throw orderError;
    order = created;

    const { error: itemsError } = await db.from("order_items").insert(
      lines.map((l) => ({
        order_id: order.id,
        product_id: l.id,
        product_name: l.name,
        is_kit: l.isKit,
        size_top: l.selectedSizes.top || null,
        size_bottom: l.selectedSizes.bottom || null,
        size_standard: l.selectedSizes.standard || null,
        quantity: l.quantity,
        price: l.price,
      })),
    );
    if (itemsError) throw itemsError;

    const payment = await mp("", {
      method: "POST",
      headers: { "X-Idempotency-Key": order.id },
      body: JSON.stringify({
        transaction_amount: total,
        description: `Pedido #${order.display_id} - Coach David Sousa`,
        payment_method_id: "pix",
        external_reference: order.id,
        notification_url: `${Deno.env.get("SUPABASE_URL")}/functions/v1/checkout/webhook`,
        date_of_expiration: expiresAt.toISOString().replace("Z", "+00:00"),
        payer: { email, first_name: name.split(/\s+/)[0] },
      }),
    });

    const pix = payment.point_of_interaction?.transaction_data;
    if (!pix?.qr_code) throw new CheckoutError("O Mercado Pago não gerou o Pix.", 502);

    const { data: updated, error: updateError } = await db
      .from("orders")
      .update({
        external_payment_id: String(payment.id),
        pix_code: pix.qr_code,
        pix_qr_base64: pix.qr_code_base64,
      })
      .eq("id", order.id)
      .select()
      .single();
    if (updateError) throw updateError;

    return json(publicOrder(updated, AWAITING));
  } catch (error) {
    // Qualquer falha depois da reserva: devolve o estoque e não deixa pedido pendurado.
    if (order) await cancelOrder(order);
    else await releaseStock(lines);
    throw error;
  }
}

async function handleStatus(body: any) {
  const { data: order } = await db
    .from("orders")
    .select("*")
    .eq("id", String(body.order_id || ""))
    .maybeSingle();
  if (!order) throw new CheckoutError("Pedido não encontrado.", 404);
  const status = await refreshOrder(order);
  return json(publicOrder(order, status));
}

// ---------- Webhook do Mercado Pago ----------

async function validSignature(req: Request, dataId: string) {
  const secret = Deno.env.get("MP_WEBHOOK_SECRET");
  if (!secret) return true; // sem segredo configurado, vale a consulta à API abaixo
  const parts = Object.fromEntries(
    (req.headers.get("x-signature") || "")
      .split(",")
      .map((p) => p.trim().split("=") as [string, string]),
  );
  if (!parts.ts || !parts.v1) return false;
  const manifest = `id:${dataId.toLowerCase()};request-id:${req.headers.get("x-request-id") || ""};ts:${parts.ts};`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(manifest));
  const hex = [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return hex === parts.v1;
}

async function handleWebhook(req: Request, url: URL) {
  const body = await req.json().catch(() => ({}));
  const type = url.searchParams.get("type") || body.type || url.searchParams.get("topic");
  const dataId = String(
    url.searchParams.get("data.id") || body.data?.id || url.searchParams.get("id") || "",
  );
  if (type !== "payment" || !dataId) return json({ ignored: true });
  if (!(await validSignature(req, dataId))) return json({ error: "assinatura inválida" }, 401);

  // A notificação só diz "olhe este pagamento"; o estado real vem da API do Mercado Pago.
  const payment = await mp(`/${dataId}`);
  if (!payment.external_reference) return json({ ignored: true });

  const { data: order } = await db
    .from("orders")
    .select("*")
    .eq("id", payment.external_reference)
    .maybeSingle();
  if (!order || String(order.external_payment_id || payment.id) !== String(payment.id)) {
    return json({ ignored: true });
  }

  const status = await syncOrder(order, payment);
  return json({ ok: true, status });
}

// ---------- Entrada ----------

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  const url = new URL(req.url);
  try {
    if (url.pathname.endsWith("/webhook")) return await handleWebhook(req, url);

    const body = await req.json().catch(() => ({}));
    if (body.action === "create") return await handleCreate(body);
    if (body.action === "status") return await handleStatus(body);
    return json({ error: "Ação desconhecida." }, 400);
  } catch (error) {
    if (error instanceof CheckoutError) {
      return json({ error: error.message }, error.status);
    }
    console.error("checkout:", error);
    return json({ error: "Erro inesperado ao processar o pedido." }, 500);
  }
});
