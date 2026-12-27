import type { ReactNode } from "react";

export function SocialButton({
  icon,
  label,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-line bg-elevated/60 text-sm font-medium text-zinc-200 transition-all hover:border-zinc-600 hover:bg-elevated active:scale-[0.98]"
    >
      <span className="flex h-4.5 w-4.5 items-center justify-center">{icon}</span>
      {label}
    </button>
  );
}

export function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46c-.28 1.5-1.13 2.77-2.4 3.62v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3.01c-1.08.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.72-4.96H1.27v3.11C3.24 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27c-.24-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.62H1.27C.46 8.24 0 10.07 0 12s.46 3.76 1.27 5.38l4.01-3.11z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.24 2.7 1.27 6.62l4.01 3.11C6.22 6.88 8.87 4.77 12 4.77z"
      />
    </svg>
  );
}

export function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden>
      <path
        fill="#1877F2"
        d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.7 4.53-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"
      />
    </svg>
  );
}

export function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4.5 w-4.5 text-zinc-100" aria-hidden>
      <path d="M16.36 12.76c.03 3.27 2.87 4.36 2.9 4.37-.02.08-.45 1.55-1.5 3.06-.9 1.31-1.84 2.62-3.32 2.64-1.45.03-1.92-.86-3.58-.86-1.66 0-2.18.84-3.55.89-1.43.05-2.51-1.41-3.42-2.71C2.05 17.4.55 12.64 2.44 9.39c.94-1.61 2.62-2.63 4.44-2.66 1.4-.02 2.71.94 3.58.94.86 0 2.48-1.16 4.18-.99.71.03 2.71.29 3.99 2.16-.1.06-2.38 1.4-2.27 3.92zM13.63 4.66c.76-.92 1.27-2.2 1.13-3.47-1.1.04-2.42.73-3.2 1.65-.7.81-1.32 2.11-1.15 3.36 1.22.09 2.47-.62 3.22-1.54z" />
    </svg>
  );
}
