// Icônes du menu (reprises de la maquette) et quelques icônes d'action. Trait 2 px, couleur du texte.

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
}

export const IconeTableau = () => (
  <svg {...base}>
    <rect x="3" y="3" width="8" height="8" rx="1.5" />
    <rect x="13" y="3" width="8" height="8" rx="1.5" />
    <rect x="3" y="13" width="8" height="8" rx="1.5" />
    <rect x="13" y="13" width="8" height="8" rx="1.5" />
  </svg>
)

export const IconeSaisie = () => (
  <svg {...base}>
    <path d="M14 3v5h5" />
    <path d="M6 3h8l5 5v13H6z" />
    <path d="M12 12v6M9 15h6" />
  </svg>
)

export const IconeValideur1 = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 12.5l2.2 2.2L16 9.5" />
  </svg>
)

export const IconeComptable = () => (
  <svg {...base}>
    <rect x="5" y="3" width="14" height="18" rx="2" />
    <path d="M9 7h6M9 11h.01M12 11h.01M15 11h.01M9 15h.01M12 15h.01M15 15h.01" />
  </svg>
)

export const IconeValideur2 = () => (
  <svg {...base}>
    <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
    <path d="M9.5 12l1.8 1.8L15 10" />
  </svg>
)

export const IconeTresorerie = () => (
  <svg {...base}>
    <rect x="3" y="6" width="18" height="13" rx="2" />
    <path d="M3 10h18M7 15h3" />
  </svg>
)

export const IconeBudgets = () => (
  <svg {...base}>
    <path d="M4 20h16M7 16V9M12 16V5M17 16v-4" />
  </svg>
)

export const IconeJournal = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
)

export const IconePlus = () => (
  <svg {...base}>
    <path d="M12 5v14M5 12h14" />
  </svg>
)

export const IconeCorbeille = () => (
  <svg {...base}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </svg>
)

export const IconeCoche = () => (
  <svg {...base}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
)

export const IconeCroix = () => (
  <svg {...base}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

export const IconeAlerte = () => (
  <svg {...base}>
    <path d="M12 4l9 16H3z" />
    <path d="M12 10v4M12 17h.01" />
  </svg>
)

export const IconeInfo = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </svg>
)

export const IconeEnvoyer = () => (
  <svg {...base}>
    <path d="M4 12l16-8-6 16-3-7z" />
  </svg>
)

export const IconeMenu = () => (
  <svg {...base}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
)

export const IconeCash = () => (
  <svg {...base}>
    <rect x="3" y="6" width="18" height="12" rx="2" />
    <circle cx="12" cy="12" r="2.5" />
  </svg>
)

export const IconeBanque = () => (
  <svg {...base}>
    <path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" />
  </svg>
)

export const IconeCheque = () => (
  <svg {...base}>
    <rect x="3" y="6" width="18" height="12" rx="2" />
    <path d="M7 14h5M15 14h2M7 10h10" />
  </svg>
)

export const IconeMobile = () => (
  <svg {...base}>
    <rect x="7" y="3" width="10" height="18" rx="2" />
    <path d="M11 17h2" />
  </svg>
)

export const IconeModifier = () => (
  <svg {...base}>
    <path d="M4 20h4L19 9l-4-4L4 16z" />
  </svg>
)
