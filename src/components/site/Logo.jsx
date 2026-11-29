import {Trans, translateUI} from "@/lib/i18n";
import { Link } from "@tanstack/react-router";
export function Logo({ tone = "dark", compact = false }) {
    const isLight = tone === "light";
    return (<Link to="/" className="group flex items-center gap-2.5" aria-label={translateUI("AyahPath home")}>
      <span className={`relative flex h-9 w-9 items-center justify-center rounded-[0.7rem] transition-transform duration-500 group-hover:-translate-y-0.5 ${isLight ? "bg-white/12 ring-1 ring-white/25" : "bg-primary ring-1 ring-primary/20"}`}>
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" fill="none">
          <path d="M12 3.2c2.6 2.5 4.1 4.9 4.1 7.4 0 2.4-1.8 4.2-4.1 4.2s-4.1-1.8-4.1-4.2c0-2.5 1.5-4.9 4.1-7.4Z" stroke={isLight ? "#f7f2e7" : "#f7f2e7"} strokeWidth="1.4" strokeLinejoin="round"/>
          <path d="M12 14.8v6M8.4 20.6h7.2" stroke={isLight ? "#e4c07a" : "#e4c07a"} strokeWidth="1.4" strokeLinecap="round"/>
        </svg>
      </span>
      {!compact && (<span className="flex flex-col leading-none">
          <span className={`font-heading text-[1.35rem] font-semibold tracking-tight ${isLight ? "text-ivory" : "text-foreground"}`} style={isLight ? { color: "#f7f2e7" } : undefined}><Trans text="AyahPath"/></span>
          <span className={`mt-0.5 text-[0.6rem] uppercase tracking-[0.28em] ${isLight ? "text-white/55" : "text-muted-foreground"}`}><Trans text="Quran Companion"/></span>
        </span>)}
    </Link>);
}
export default Logo;
