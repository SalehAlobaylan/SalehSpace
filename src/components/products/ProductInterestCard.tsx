"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Flame, Heart, Mail, Sparkles, Users } from "lucide-react";
import { trackClick } from "@/lib/trackClick";

export type ProductId = "wahb" | "silah" | "emad" | "dawha";
export type InterestIntent = "try" | "demo" | "partner" | "follow";

export interface PublicInterestState {
  counts: Record<ProductId, number>;
  intents?: Record<ProductId, Record<InterestIntent, number>>;
  mine: Partial<
    Record<
      ProductId,
      {
        intent: InterestIntent;
        hasContact: boolean;
        hasNote: boolean;
      }
    >
  >;
}

const CONTACT_EMAIL = "salehwleed1@gmail.com";

interface ProductTheme {
  nameAr: string;
  nameEn: string;
  promptAr: string;
  promptEn: string;
  accentHex: string;
  accentSoft: string;
  accentBorder: string;
  accentText: string;
}

const PRODUCT_THEME: Record<ProductId, ProductTheme> = {
  wahb: {
    nameAr: "وهب",
    nameEn: "Wahb",
    promptAr: "ما مدى اهتمامك بـ «وهب»؟",
    promptEn: "How interested are you in Wahb?",
    accentHex: "#e63946",
    accentSoft: "rgba(230, 57, 70, 0.22)",
    accentBorder: "rgba(230, 57, 70, 0.42)",
    accentText: "#ff9aa2",
  },
  silah: {
    nameAr: "صلة",
    nameEn: "Silah",
    promptAr: "ما مدى اهتمامك بـ «صلة»؟",
    promptEn: "How interested are you in Silah?",
    accentHex: "#D97706",
    accentSoft: "rgba(217, 119, 6, 0.22)",
    accentBorder: "rgba(251, 146, 60, 0.45)",
    accentText: "#fdba74",
  },
  emad: {
    nameAr: "عِماد",
    nameEn: "EMAD",
    promptAr: "ما مدى اهتمامك بـ «عِماد»؟",
    promptEn: "How interested are you in EMAD?",
    accentHex: "#B7D36B",
    accentSoft: "rgba(183, 211, 107, 0.2)",
    accentBorder: "rgba(183, 211, 107, 0.45)",
    accentText: "#B7D36B",
  },
  dawha: {
    nameAr: "دَوْحة",
    nameEn: "Dawha",
    promptAr: "ما مدى اهتمامك بـ «دَوْحة»؟",
    promptEn: "How interested are you in Dawha?",
    accentHex: "#C79D62",
    accentSoft: "rgba(199, 157, 98, 0.22)",
    accentBorder: "rgba(199, 157, 98, 0.45)",
    accentText: "#E6C796",
  },
};

const EMPTY_INTENTS: Record<InterestIntent, number> = {
  try: 0,
  demo: 0,
  partner: 0,
  follow: 0,
};

// Maps cleanly onto the existing DB intent values ('follow', 'try', 'demo')
const SIMPLE_OPTIONS: Array<{
  id: InterestIntent;
  icon: typeof Sparkles;
  labelAr: string;
  labelEn: string;
}> = [
  { id: "follow", icon: Heart, labelAr: "مهتمّ", labelEn: "Interested" },
  { id: "try", icon: Sparkles, labelAr: "أريد تجربته", labelEn: "I want to try it" },
  { id: "demo", icon: Flame, labelAr: "أحتاجه", labelEn: "I need it" },
];

/** Directional rolling odometer digit (slides up on increment, down on decrement) */
function RollingCount({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const prevRef = useRef(value);
  const [dir, setDir] = useState<"up" | "down" | null>(null);

  useEffect(() => {
    if (value !== prevRef.current) {
      setDir(value > prevRef.current ? "up" : "down");
      prevRef.current = value;
    }
  }, [value]);

  const animClass =
    dir === "up" ? "vote-count-up" : dir === "down" ? "vote-count-down" : "";

  return (
    <span className={`inline-flex overflow-hidden ${className ?? ""}`}>
      <span key={`${value}-${dir ?? "init"}`} className={`inline-block ${animClass}`}>
        {value}
      </span>
    </span>
  );
}

export default function ProductInterestCard({
  product,
  isRTL,
  summary,
  onSummaryChange,
}: {
  product: ProductId;
  isRTL: boolean;
  summary: PublicInterestState;
  onSummaryChange: (next: PublicInterestState) => void;
}) {
  const theme = PRODUCT_THEME[product];
  const mySignal = summary.mine[product];
  const count = summary.counts[product] ?? 0;
  const productIntents = summary.intents?.[product] ?? EMPTY_INTENTS;

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [burst, setBurst] = useState<{
    intent: InterestIntent;
    mode: "vote" | "unvote";
    seq: number;
  } | null>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    setErrorMsg(null);
    setBurst(null);
    setCopiedEmail(false);
  }, [product]);

  const handleCopyEmail = async () => {
    trackClick("product_interest_email", `${product}:copy`);
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Fallback: mailto link remains clickable right beside it
    }
  };

  // Clear burst effect after animation settles
  useEffect(() => {
    if (!burst) return;
    const t = window.setTimeout(() => setBurst(null), 580);
    return () => window.clearTimeout(t);
  }, [burst]);

  const submitSignal = async (intent: InterestIntent) => {
    setErrorMsg(null);

    const prevIntent = mySignal?.intent;
    const isUnvoting = prevIntent === intent;

    seqRef.current += 1;
    setBurst({ intent, mode: isUnvoting ? "unvote" : "vote", seq: seqRef.current });

    if (isUnvoting) {
      const optimisticCount = Math.max(0, count - 1);
      const optimisticIntents: Record<InterestIntent, number> = {
        ...productIntents,
        [intent]: Math.max(0, (productIntents[intent] ?? 0) - 1),
      };

      const nextAllIntents: Record<ProductId, Record<InterestIntent, number>> = {
        wahb: summary.intents?.wahb ?? EMPTY_INTENTS,
        silah: summary.intents?.silah ?? EMPTY_INTENTS,
        emad: summary.intents?.emad ?? EMPTY_INTENTS,
        dawha: summary.intents?.dawha ?? EMPTY_INTENTS,
        [product]: optimisticIntents,
      };

      const nextMine = { ...summary.mine };
      delete nextMine[product];

      onSummaryChange({
        counts: { ...summary.counts, [product]: optimisticCount },
        intents: nextAllIntents,
        mine: nextMine,
      });

      try {
        const res = await fetch("/api/product-interest", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: product,
            locale: isRTL ? "ar" : "en",
            path: typeof window !== "undefined" ? window.location.pathname : undefined,
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = (await res.json()) as {
          removed: boolean;
          count: number;
          intents?: Record<InterestIntent, number>;
        };

        onSummaryChange({
          counts: {
            ...summary.counts,
            [product]: typeof data.count === "number" ? data.count : optimisticCount,
          },
          intents: {
            ...nextAllIntents,
            [product]: data.intents ?? optimisticIntents,
          },
          mine: nextMine,
        });
      } catch {
        setErrorMsg(
          isRTL ? "تعذّر إلغاء التصويت، حاول مجدداً." : "Couldn't unvote right now — try again."
        );
      }
      return;
    }

    const optimisticCount = prevIntent ? count : count + 1;
    const optimisticIntents: Record<InterestIntent, number> = { ...productIntents };
    if (prevIntent) {
      optimisticIntents[prevIntent] = Math.max(0, (optimisticIntents[prevIntent] ?? 0) - 1);
    }
    optimisticIntents[intent] = (optimisticIntents[intent] ?? 0) + 1;

    const nextAllIntents: Record<ProductId, Record<InterestIntent, number>> = {
      wahb: summary.intents?.wahb ?? EMPTY_INTENTS,
      silah: summary.intents?.silah ?? EMPTY_INTENTS,
      emad: summary.intents?.emad ?? EMPTY_INTENTS,
      dawha: summary.intents?.dawha ?? EMPTY_INTENTS,
      [product]: optimisticIntents,
    };

    onSummaryChange({
      counts: { ...summary.counts, [product]: optimisticCount },
      intents: nextAllIntents,
      mine: {
        ...summary.mine,
        [product]: {
          intent,
          hasContact: Boolean(mySignal?.hasContact),
          hasNote: Boolean(mySignal?.hasNote),
        },
      },
    });

    try {
      const res = await fetch("/api/product-interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product,
          intent,
          locale: isRTL ? "ar" : "en",
          path: typeof window !== "undefined" ? window.location.pathname : undefined,
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = (await res.json()) as {
        saved: boolean;
        count: number;
        intents?: Record<InterestIntent, number>;
        intent: InterestIntent;
      };

      onSummaryChange({
        counts: {
          ...summary.counts,
          [product]: typeof data.count === "number" ? Math.max(data.count, 1) : optimisticCount,
        },
        intents: {
          ...nextAllIntents,
          [product]: data.intents ?? optimisticIntents,
        },
        mine: {
          ...summary.mine,
          [product]: {
            intent: data.intent,
            hasContact: Boolean(mySignal?.hasContact),
            hasNote: Boolean(mySignal?.hasNote),
          },
        },
      });
    } catch {
      setErrorMsg(
        isRTL ? "تعذّر الحفظ، حاول مجدداً." : "Couldn't save right now — try again."
      );
    }
  };

  return (
    <div
      className="mt-6 rounded-2xl border bg-[#054A47]/55 p-3.5 backdrop-blur-sm transition-colors duration-300"
      style={{ borderColor: theme.accentBorder }}
    >
      {/* Top micro-header: question + subtle rolling total */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FDF4E3]/90">
          <span
            className="h-2 w-2 rounded-full transition-transform duration-200"
            style={{
              backgroundColor: theme.accentHex,
              transform:
                burst?.mode === "vote"
                  ? "scale(1.35)"
                  : burst?.mode === "unvote"
                    ? "scale(0.75)"
                    : "scale(1)",
            }}
          />
          <span>{isRTL ? theme.promptAr : theme.promptEn}</span>
        </div>

        {count > 0 && (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-black/20 px-2 py-0.5 font-mono text-[10.5px] text-[#FDF4E3]/70 tabular-nums"
            title={isRTL ? `${count} مشارك` : `${count} votes`}
          >
            <Users className="h-3 w-3 text-[#40E0D0]" />
            <RollingCount value={count} />
          </span>
        )}
      </div>

      {/* 3 simple one-tap pills with vote & unvote micro-interactions */}
      <div className="flex flex-wrap items-center gap-2">
        {SIMPLE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isSelected = mySignal?.intent === opt.id;
          const isVoteBurst = burst?.intent === opt.id && burst.mode === "vote";
          const isUnvoteBurst = burst?.intent === opt.id && burst.mode === "unvote";
          const optCount = productIntents[opt.id] ?? 0;

          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={isSelected}
              title={
                isSelected
                  ? isRTL
                    ? "اضغط مجدداً لإلغاء التصويت"
                    : "Click again to unvote"
                  : undefined
              }
              onClick={() => submitSignal(opt.id)}
              className={`tactile-press hover-lift group relative inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                isUnvoteBurst ? "vote-unvote-settle" : ""
              } ${
                isSelected
                  ? "shadow-sm"
                  : "border-white/15 bg-black/20 text-[#FDF4E3]/85 hover:border-white/35 hover:bg-black/30 hover:text-white"
              }`}
              style={
                isSelected
                  ? {
                      backgroundColor: theme.accentSoft,
                      borderColor: theme.accentHex,
                      color: "#FDF4E3",
                    }
                  : undefined
              }
            >
              {/* Expanding accent ring pulse on vote */}
              {isVoteBurst && (
                <span
                  key={`ring-${burst.seq}`}
                  aria-hidden="true"
                  className="vote-ring-burst pointer-events-none absolute inset-0 rounded-full border"
                  style={{ borderColor: theme.accentHex }}
                />
              )}

              {/* Subtle floating +1 spark on vote */}
              {isVoteBurst && (
                <span
                  key={`plus-${burst.seq}`}
                  aria-hidden="true"
                  className="vote-plus-one pointer-events-none absolute -top-3 end-2.5 font-mono text-[10px] font-bold"
                  style={{ color: theme.accentText }}
                >
                  +1
                </span>
              )}

              {/* Subtle floating "Unvoted" / "تمّ الإلغاء" badge on unvote */}
              {isUnvoteBurst && (
                <span
                  key={`unvote-${burst.seq}`}
                  aria-hidden="true"
                  className="vote-unvote-float pointer-events-none absolute -top-3.5 inset-x-0 flex justify-center whitespace-nowrap"
                >
                  <span className="rounded-full border border-white/15 bg-[#054A47]/95 px-2 py-0.5 text-[10px] font-semibold text-[#FDF4E3]/85 shadow-sm">
                    {isRTL ? "تمّ الإلغاء" : "Unvoted"}
                  </span>
                </span>
              )}

              {/* Icon with spring micro-pop when selected */}
              <span
                key={isSelected ? `chk-${burst?.seq ?? "sel"}` : `ico-${opt.id}`}
                className={`inline-flex items-center justify-center ${
                  isSelected
                    ? "vote-icon-pop"
                    : "transition-transform duration-150 group-hover:scale-110"
                }`}
              >
                {isSelected ? (
                  <Check className="h-3.5 w-3.5" style={{ color: theme.accentText }} />
                ) : (
                  <Icon className="h-3.5 w-3.5 opacity-80" />
                )}
              </span>

              <span>{isRTL ? opt.labelAr : opt.labelEn}</span>

              {/* Directional rolling odometer count */}
              <RollingCount
                value={optCount}
                className={`ms-0.5 rounded-full px-1.5 py-0.5 font-mono text-[10.5px] leading-none tabular-nums transition-colors duration-200 ${
                  isSelected
                    ? "bg-black/25 text-[#FDF4E3]"
                    : optCount > 0
                      ? "bg-white/10 text-[#FDF4E3]/80"
                      : "bg-white/5 text-[#FDF4E3]/40"
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Smooth post-vote outreach nudge */}
      <div
        className={`grid transition-[grid-template-rows,opacity,margin] duration-250 ease-out ${
          mySignal ? "mt-2.5 grid-rows-[1fr] opacity-100" : "mt-0 grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t border-white/10 pt-2.5 text-[11.5px] leading-relaxed text-[#FDF4E3]/75">
            <Mail className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentText }} />
            <span>
              {isRTL
                ? "أسويلك فكرة مشابهة؟ تواصل معي على"
                : "Want me to build something similar? Reach out at"}
            </span>
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                isRTL
                  ? `فكرة مشابهة لـ ${theme.nameAr}`
                  : `Building something similar to ${theme.nameEn}`
              )}`}
              onClick={() => trackClick("product_interest_email", `${product}:mailto`)}
              dir="ltr"
              className="font-mono text-[11.5px] font-semibold underline decoration-white/25 underline-offset-2 transition-colors hover:text-white hover:decoration-white/70"
              style={{ color: theme.accentText }}
            >
              {CONTACT_EMAIL}
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label={isRTL ? "نسخ البريد الإلكتروني" : "Copy email address"}
              title={isRTL ? "نسخ البريد" : "Copy email"}
              className="tactile-press inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-black/20 px-1.5 py-0.5 text-[10px] font-medium text-[#FDF4E3]/75 transition-colors hover:border-white/30 hover:text-white"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-2.5 w-2.5 text-[#40E0D0]" />
                  <span>{isRTL ? "تم النسخ" : "Copied"}</span>
                </>
              ) : (
                <Copy className="h-2.5 w-2.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {errorMsg && <p className="mt-1.5 text-[11px] text-rose-200">{errorMsg}</p>}
    </div>
  );
}
