import React from "react";
import { MessageCircle } from "lucide-react";
import { WHATSAPP_URL } from "../config/store";

// Botão flutuante de atendimento (fica acima da barra inferior no celular).
const WhatsAppButton = () => {
  if (!WHATSAPP_URL) return null;
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar no WhatsApp"
      className="fixed right-4 bottom-20 lg:right-6 lg:bottom-6 z-40 w-12 h-12 rounded-full bg-emerald-500 text-snow flex items-center justify-center shadow-lg shadow-black/30 hover:brightness-110 active:scale-95 transition-all"
    >
      <MessageCircle size={24} />
    </a>
  );
};

export default WhatsAppButton;
