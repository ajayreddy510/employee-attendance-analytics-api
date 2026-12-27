import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-elevated text-brand">
        <Compass className="h-6 w-6" />
      </div>
      <p className="text-5xl font-extrabold tracking-tight text-white">404</p>
      <p className="text-sm text-zinc-500">This page doesn’t exist in Pulse.</p>
      <Link
        to="/"
        className="mt-3 inline-flex h-10 items-center rounded-full bg-brand px-5 text-sm font-semibold text-black transition-colors hover:bg-brand-strong"
      >
        Back to dashboard
      </Link>
    </div>
  );
}
