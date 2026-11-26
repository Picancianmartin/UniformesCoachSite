/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Tema claro e neutro. Os nomes antigos foram mantidos:
        // "navy" = fundos claros, "white" = cor do texto, "snow" = branco de verdade.
        navy: {
          DEFAULT: '#FAFAF8', // Fundo da página
          light: '#FFFFFF',   // Cards e campos
        },
        primary: {
          DEFAULT: '#1F2933', // Grafite (botões e destaques)
          dark: '#111820',
          light: '#3E4C59',
        },
        secondary: {
            DEFAULT: '#EDECE8',
        },
        accent: {
          DEFAULT: '#8A6D4B', // Areia (destaques discretos)
        },
        white: '#1C1B1A',
        snow: '#FFFFFF',
        brand: {
          blue: '#007BBA',   // cores da marca, usadas em ícones e no título do banner
          orange: '#F97316',
        },
      },
      fontFamily: {
        outfit: ['Outfit', 'sans-serif'],
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(28, 27, 26, 0.10)',
        'neon': '0 4px 14px rgba(28, 27, 26, 0.10)', // Brilho azul suave
        'neon-accent': '0 4px 14px rgba(28, 27, 26, 0.10)', // Brilho laranja
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out forwards',
        'slide-up': 'slideUp 0.6s ease-out forwards',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        }
      }
    },
  },
  plugins: [],
}