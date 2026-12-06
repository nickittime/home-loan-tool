import type { ReactNode } from 'react';

function Svg({ children, size = 24 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

export const LogoIcon = () => (
  <Svg><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /><path d="m9 15 2 2 4-4" /></Svg>
);
export const CheckLoanIcon = () => (
  <Svg size={32}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /><path d="m8 11 2 2 4-4" /></Svg>
);
export const TransferIcon = () => (
  <Svg size={32}><path d="M4 8h13l-3-3" /><path d="M20 16H7l3 3" /></Svg>
);
export const NewHomeIcon = () => (
  <Svg size={32}><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /><path d="M12 12v6M9 15h6" /></Svg>
);
export const InfoIcon = () => (
  <Svg size={20}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></Svg>
);
