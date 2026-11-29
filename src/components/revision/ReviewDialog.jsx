import {Trans, translateUI} from "@/lib/i18n";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, } from "@/components/ui/dialog";
import { ASSESSMENTS, masteryOf, nextInterval } from "@/lib/revision-scheduler";
export function ReviewDialog({ session, onClose, onAssess, busy }) {
    const [revealed, setRevealed] = useState(false);
    useEffect(() => {
        setRevealed(false);
    }, [session?.id]);
    const mastery = masteryOf(session?.interval_days);
    const reviews = session?.review_count || 0;
    return (<Dialog open={Boolean(session)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {session?.surah_name || `Surah ${session?.surah}`}<Trans text="· ayah"/>{session?.ayah}
          </DialogTitle>
          <DialogDescription><Trans text="Recite from memory first, then reveal the text and record how it felt."/></DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2 text-[0.7rem]">
          <span className={`rounded-full px-2.5 py-1 font-semibold ${mastery.chip}`}>
            {translateUI(mastery.label)}
          </span>
          <span className="text-muted-foreground"><Trans text="every"/>{session?.interval_days || 1}<Trans text="day"/>{(session?.interval_days || 1) > 1 ? "s" : ""}
          </span>
          {reviews > 0 && (<span className="text-muted-foreground">
              · {reviews}<Trans text="review"/>{reviews > 1 ? "s" : ""}<Trans text="done"/></span>)}
          {session?.lapses > 0 && (<span className="text-muted-foreground">
              · {session.lapses}<Trans text="lapse"/>{session.lapses > 1 ? "es" : ""}
            </span>)}
        </div>

        <div className="rounded-xl border border-border bg-secondary/30 px-4 py-6 text-center">
          {revealed ? (<p dir="rtl" lang="ar" className="font-arabic text-2xl leading-loose">
              {session?.arabic || translateUI("Verse text is not stored for this review. Open it in the reader.")}
            </p>) : (<p className="select-none text-xl tracking-[0.5em] text-border" aria-hidden="true">
              ••••••••
            </p>)}
          <div className="mt-4 flex justify-center gap-2">
            <button type="button" onClick={() => setRevealed((value) => !value)} className="rounded-full border border-border bg-card px-4 py-2 text-[0.75rem] font-medium">
              {revealed ? <Trans text="Hide verse"/> : <Trans text="Reveal verse"/>}
            </button>
            <Link to="/quran/$surah" params={{ surah: String(session?.surah || 1) }} search={{ ayah: session?.ayah }} className="rounded-full border border-border bg-card px-4 py-2 text-[0.75rem] font-medium"><Trans text="Open in reader"/></Link>
          </div>
        </div>

        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground"><Trans text="How did this review feel?"/></p>
        <div className="grid gap-2">
          {ASSESSMENTS.map((assessment) => {
            const days = nextInterval(session?.interval_days, assessment.id);
            return (<button key={assessment.id} type="button" disabled={busy} onClick={() => onAssess(assessment.id)} className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3 text-start transition-colors hover:bg-secondary disabled:opacity-50">
                <span className="text-[0.85rem] font-medium">{translateUI(assessment.label)}</span>
                <span className="text-[0.7rem] text-muted-foreground"><Trans text="next in"/>{days}<Trans text="day"/>{days > 1 ? "s" : ""}
                </span>
              </button>);
        })}
        </div>
      </DialogContent>
    </Dialog>);
}
export default ReviewDialog;
