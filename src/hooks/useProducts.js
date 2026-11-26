import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";

// Uma única busca compartilhada por Header, Home e Catálogo.
let cache = null;
let pending = null;

const loadProducts = () => {
  if (!pending) {
    pending = supabase
      .from("products")
      .select("*")
      .order("name")
      .then(({ data, error }) => {
        if (error) throw error;
        cache = data || [];
        return cache;
      })
      .catch((error) => {
        pending = null; // permite tentar de novo na próxima tela
        throw error;
      });
  }
  return pending;
};

export default function useProducts() {
  const [products, setProducts] = useState(cache || []);
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    let alive = true;
    loadProducts()
      .then((data) => alive && setProducts(data))
      .catch((error) => console.error("Erro ao buscar produtos:", error))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return { products, loading };
}
