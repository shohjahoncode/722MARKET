import Link from "next/link";

/** Rasmiy 722 MARKET logotipi (public/logo.png) — cho‘zilmaydi, kesilmaydi (object-contain). */
export function LogoMark({ size = 48, className = "" }: { size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.png" alt="722 MARKET logotipi" width={size} height={size} className={`shrink-0 object-contain ${className}`} style={{ width: size, height: size }} />;
}

export function Logo({ size = 48, light = false, href = "/" }: { size?: number; light?: boolean; href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3" aria-label="722 MARKET — bosh sahifa">
      <LogoMark size={size} className={light ? "rounded-full bg-white p-0.5" : ""} />
      <span className="leading-none">
        <span className={`block text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-brand-600"}`}>722 <span className="text-accent-500">MARKET</span></span>
        <span className={`mt-1 block text-[11px] font-medium ${light ? "text-brand-100" : "text-slate-500"}`}>Xonqa • Onlayn supermarket</span>
      </span>
    </Link>
  );
}
