import { Trans } from "@/lib/i18n";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
export function SurahCard({ surah }) {
    return (<Link to="/quran/$surah" params={{ surah: String(surah.number) }} className="group flex items-center gap-4 rounded-2xl border border-border/80 bg-card px-4 py-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-md hover:shadow-primary/5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary font-heading text-[0.95rem] font-semibold text-primary">
        {surah.number}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate font-heading text-lg font-semibold leading-tight">
            {surah.englishName}
          </span>
          <span dir="rtl" lang="ar" className="font-arabic shrink-0 text-lg text-foreground/80">
            {surah.name.replace(/^سُورَةُ\s*/, "")}
          </span>
        </span>
        <span className="mt-0.5 flex items-center gap-2 text-[0.7rem] text-muted-foreground">
          <span className="truncate">{surah.englishNameTranslation}</span>
          <span aria-hidden="true">·</span>
          <span>{surah.numberOfAyahs}<Trans text="ayahs"/></span>
          <span aria-hidden="true">·</span>
          <span>{surah.revelationType}</span>
        </span>
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-border transition-colors group-hover:text-primary rtl:rotate-180" aria-hidden="true"/>
    </Link>);
}
export default SurahCard;
