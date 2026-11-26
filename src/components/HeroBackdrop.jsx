import React from "react";

// Fundo do banner: linhas de quadra (a mesma ideia do tracejado do logo) e
// dois arcos de movimento nas cores da marca. Só decoração.
const HeroBackdrop = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 1440 440"
    preserveAspectRatio="xMidYMid slice"
    className="absolute inset-0 w-full h-full pointer-events-none"
    fill="none"
  >
    {/* Quadras em perspectiva nas laterais */}
    <g stroke="#1C1B1A" strokeOpacity="0.09" strokeWidth="1.5">
      <path d="M-60 440 L150 60 H330 L250 440" />
      <path d="M60 225 H292" strokeDasharray="10 9" />
      <path d="M240 60 L95 440" strokeDasharray="10 9" />
      <path d="M1500 440 L1290 60 H1110 L1190 440" />
      <path d="M1380 225 H1148" strokeDasharray="10 9" />
      <path d="M1200 60 L1345 440" strokeDasharray="10 9" />
    </g>

    {/* Trajetória da bola */}
    <path d="M-20 330 C 220 60, 470 20, 720 48" stroke="#007BBA" strokeOpacity="0.35" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M-20 360 C 230 120, 430 70, 600 70" stroke="#007BBA" strokeOpacity="0.15" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M720 400 C 990 440, 1220 380, 1460 120" stroke="#F97316" strokeOpacity="0.35" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M850 428 C 1080 440, 1270 360, 1460 170" stroke="#F97316" strokeOpacity="0.15" strokeWidth="1.5" strokeLinecap="round" />
    <circle className="hidden lg:block" cx="720" cy="48" r="7" fill="#F97316" fillOpacity="0.7" />
    <circle className="hidden lg:block" cx="720" cy="400" r="5" fill="#007BBA" fillOpacity="0.6" />
  </svg>
);

export default HeroBackdrop;
