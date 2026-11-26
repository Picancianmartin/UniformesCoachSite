-- Pagamento Pix automático (Mercado Pago).
-- Só acrescenta colunas e uma função; nada existente é alterado ou removido.

alter table public.orders
  add column if not exists customer_email text,
  add column if not exists pix_code text,
  add column if not exists pix_qr_base64 text,
  add column if not exists expires_at timestamptz,
  add column if not exists paid_at timestamptz;

alter table public.order_items
  add column if not exists product_id text;

create index if not exists orders_awaiting_payment_idx
  on public.orders (expires_at)
  where status = 'Aguardando Pagamento';

-- Soma (ou subtrai) p_delta do estoque de um tamanho, de forma atômica.
-- Devolve false, sem alterar nada, se o produto não existir ou o estoque ficar negativo.
create or replace function public.adjust_stock(
  p_product_id text,
  p_type text,
  p_size text,
  p_delta integer
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  current_qty integer;
begin
  select coalesce((stock -> p_type ->> p_size)::integer, 0)
    into current_qty
    from products
   where id = p_product_id
     for update;

  if not found or current_qty + p_delta < 0 then
    return false;
  end if;

  update products
     set stock = jsonb_set(
           coalesce(stock, '{}'::jsonb),
           array[p_type],
           coalesce(stock -> p_type, '{}'::jsonb)
             || jsonb_build_object(p_size, current_qty + p_delta),
           true
         )
   where id = p_product_id;

  return true;
end;
$$;

-- Só o servidor (service role) pode mexer no estoque por aqui.
revoke execute on function public.adjust_stock(text, text, text, integer)
  from public, anon, authenticated;
