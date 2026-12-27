"use client";

import { useEffect, useRef, useState } from "react";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { Check, Link2 } from "lucide-react";
import { useLocale } from "@/lib/localeContext";
import { trackClick } from "@/lib/trackClick";
import WahbShowcase from "@/components/products/WahbShowcase";
import SilahShowcase from "@/components/products/SilahShowcase";
import EmadShowcase from "@/components/products/EmadShowcase";
import DawhaShowcase from "@/components/products/DawhaShowcase";
import ProductInterestCard, {
  type ProductId,
  type PublicInterestState,
} from "@/components/products/ProductInterestCard";

const INITIAL_INTEREST: PublicInterestState = {
  counts: { wahb: 0, silah: 0, emad: 0, dawha: 0 },
  intents: {
    wahb: { try: 0, demo: 0, partner: 0, follow: 0 },
    silah: { try: 0, demo: 0, partner: 0, follow: 0 },
    emad: { try: 0, demo: 0, partner: 0, follow: 0 },
    dawha: { try: 0, demo: 0, partner: 0, follow: 0 },
  },
  mine: {},
};

const VALID_PRODUCTS = new Set<ProductId>(["wahb", "silah", "emad", "dawha"]);

function getInitialProductFromUrl(fallback?: ProductId): ProductId {
  if (fallback && VALID_PRODUCTS.has(fallback)) return fallback;
  if (typeof window !== "undefined") {
    const param = new URLSearchParams(window.location.search).get("product")?.toLowerCase() as
      | ProductId
      | undefined;
    if (param && VALID_PRODUCTS.has(param)) return param;
  }
  return "wahb";
}

export default function ProductsShowcase({
  scrollContainerId = "main-scroll",
  initialProduct,
}: {
  scrollContainerId?: string;
  initialProduct?: ProductId;
}) {
  const { isRTL } = useLocale();
  const [product, setProduct] = useState<ProductId>(() => getInitialProductFromUrl(initialProduct));
  const [interestSummary, setInterestSummary] = useState<PublicInterestState>(INITIAL_INTEREST);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  // Keep active product in sync if deep-linked via prop
  useEffect(() => {
    if (initialProduct && VALID_PRODUCTS.has(initialProduct)) {
      setProduct(initialProduct);
    }
  }, [initialProduct]);

  // Keep URL query param (?product=<id>) in sync for direct sharing
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("product") !== product || url.searchParams.has("tab")) {
      url.searchParams.delete("tab");
      url.searchParams.set("product", product);
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }, [product]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/product-interest", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PublicInterestState | null) => {
        if (active && data && data.counts) {
          setInterestSummary(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleProductChange = (next: ProductId) => {
    if (next === product) return;
    setProduct(next);
    setCopied(false);
    trackClick("product_tab", next);
    const scrollEl = document.getElementById(scrollContainerId);
    if (scrollEl) {
      scrollEl.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleCopyProductLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?product=${product}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = shareUrl;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      trackClick("product_copy_link", product);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const isWahb = product === "wahb";
  const isSilah = product === "silah";
  const isEmad = product === "emad";
  const isDawha = product === "dawha";

  const indicatorColor = isWahb
    ? "bg-[#e63946]"
    : isSilah
      ? "bg-[#D97706]"
      : isEmad
        ? "bg-[#202B2D] ring-1 ring-[#B7D36B]/70"
        : "bg-[#994438] ring-1 ring-[#C79D62]/70";

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      className="relative min-h-full w-full overflow-x-hidden bg-gradient-to-br from-[#0B7A75] via-[#096E6A] to-[#0E8A84] text-[#FDF4E3]"
    >
      {/* Product-Native Ambient Atmosphere Layers (on SalehSpace's Sunlit Teal Canvas) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          isWahb ? "opacity-100" : "opacity-0"
        }`}
        style={{
          backgroundImage:
            "radial-gradient(circle 520px at 82% 24%, rgba(230, 57, 70, 0.16), transparent 68%), radial-gradient(circle 460px at 12% 8%, rgba(255, 183, 3, 0.13), transparent 70%), repeating-linear-gradient(90deg, rgba(253, 244, 227, 0.028) 0px, rgba(253, 244, 227, 0.028) 1px, transparent 1px, transparent 96px)",
        }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          isSilah ? "opacity-100" : "opacity-0"
        }`}
        style={{
          backgroundImage:
            "radial-gradient(circle 540px at 78% 22%, rgba(217, 119, 6, 0.18), transparent 68%), radial-gradient(circle 500px at 14% 85%, rgba(64, 224, 208, 0.14), transparent 70%)",
        }}
      >
        {/* Subtle Architectural Constellation Watermark for Silah Legal */}
        <svg
          className="absolute top-12 inset-x-0 mx-auto h-[380px] w-full max-w-[1280px] opacity-[0.11]"
          viewBox="0 0 1200 380"
          fill="none"
        >
          <line x1="90" y1="90" x2="340" y2="170" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="5 6" />
          <line x1="340" y1="170" x2="620" y2="75" stroke="#fb923c" strokeWidth="1" strokeDasharray="5 6" />
          <line x1="620" y1="75" x2="910" y2="210" stroke="#FDF4E3" strokeWidth="1" strokeDasharray="5 6" />
          <line x1="910" y1="210" x2="1120" y2="110" stroke="#fb923c" strokeWidth="1" strokeDasharray="5 6" />
          <circle cx="90" cy="90" r="3.5" fill="#FDF4E3" />
          <circle cx="340" cy="170" r="4" fill="#fb923c" />
          <circle cx="620" cy="75" r="3.5" fill="#FDF4E3" />
          <circle cx="910" cy="210" r="4.5" fill="#fb923c" />
          <circle cx="1120" cy="110" r="3.5" fill="#FDF4E3" />
        </svg>
      </div>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          isEmad ? "opacity-100" : "opacity-0"
        }`}
        style={{
          backgroundImage:
            "radial-gradient(circle 520px at 80% 20%, rgba(183, 211, 107, 0.14), transparent 68%), radial-gradient(circle 480px at 14% 78%, rgba(60, 119, 128, 0.22), transparent 70%), linear-gradient(rgba(237, 240, 242, 0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(237, 240, 242, 0.035) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 100% 100%, 64px 64px, 64px 64px",
        }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          isDawha ? "opacity-100" : "opacity-0"
        }`}
        style={{
          backgroundImage:
            "radial-gradient(circle 540px at 82% 18%, rgba(199, 157, 98, 0.2), transparent 68%), radial-gradient(circle 500px at 14% 80%, rgba(153, 68, 56, 0.18), transparent 70%)",
        }}
      />

      {/* Floating Switcher (SalehSpace Frosted Teal Shell + Active Product Accent Pill) */}
      <div className="pointer-events-none sticky top-0 z-30 flex justify-center px-3 pt-3.5 sm:px-4">
        <div className="pointer-events-auto inline-flex max-w-full items-center gap-1 rounded-full border border-[#40E0D0]/25 bg-[#054A47]/80 p-1 shadow-[0_12px_32px_rgba(0,0,0,0.28)] backdrop-blur-md">
          <BaseTabs.Root
            value={product}
            onValueChange={(val) => {
              if (val === "wahb" || val === "silah" || val === "emad" || val === "dawha") {
                handleProductChange(val);
              }
            }}
          >
            <BaseTabs.List className="relative inline-flex items-center gap-0.5 sm:gap-1">
              <BaseTabs.Indicator
                className={`bui-tab-indicator rounded-full transition-colors duration-300 ${indicatorColor}`}
              />
              <BaseTabs.Tab
                value="wahb"
                className="tactile-press relative z-10 cursor-pointer whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold text-[#FDF4E3]/75 transition-colors hover:text-[#FDF4E3] data-[active]:text-white sm:px-4"
              >
                {isRTL ? "منصة وهب" : "Wahb"}
              </BaseTabs.Tab>
              <BaseTabs.Tab
                value="silah"
                className="tactile-press relative z-10 cursor-pointer whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold text-[#FDF4E3]/75 transition-colors hover:text-[#FDF4E3] data-[active]:text-white sm:px-4"
              >
                {isRTL ? "صلة القانونية" : "Silah Legal"}
              </BaseTabs.Tab>
              <BaseTabs.Tab
                value="emad"
                className="tactile-press relative z-10 cursor-pointer whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold text-[#FDF4E3]/75 transition-colors hover:text-[#FDF4E3] data-[active]:text-[#B7D36B] sm:px-4"
              >
                {isRTL ? "عِماد · C4I" : "EMAD C4I"}
              </BaseTabs.Tab>
              <BaseTabs.Tab
                value="dawha"
                className="tactile-press relative z-10 cursor-pointer whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold text-[#FDF4E3]/75 transition-colors hover:text-[#FDF4E3] data-[active]:text-[#FBF5E9] sm:px-4"
              >
                {isRTL ? "دَوْحة" : "Dawha"}
              </BaseTabs.Tab>
            </BaseTabs.List>
          </BaseTabs.Root>

          <span className="h-4 w-px shrink-0 bg-[#40E0D0]/25" aria-hidden="true" />

          <button
            type="button"
            onClick={handleCopyProductLink}
            title={isRTL ? "نسخ رابط هذا المنتج" : "Copy direct link to this product"}
            aria-label={isRTL ? "نسخ رابط المنتج" : "Copy product link"}
            className={`tactile-press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 ${
              copied
                ? "bg-[#40E0D0]/20 text-[#40E0D0]"
                : "text-[#FDF4E3]/80 hover:bg-[#FDF4E3]/10 hover:text-white"
            }`}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Link2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline">
              {copied ? (isRTL ? "تم النسخ" : "Copied") : isRTL ? "نسخ الرابط" : "Copy link"}
            </span>
          </button>
        </div>
      </div>

      {/* Product Canvas (negative margin pulls hero neatly under sticky switcher) */}
      <div className="relative z-10 -mt-12">
        {(() => {
          const interestBar = (
            <ProductInterestCard
              product={product}
              isRTL={isRTL}
              summary={interestSummary}
              onSummaryChange={setInterestSummary}
            />
          );
          if (isWahb) {
            return (
              <WahbShowcase
                isRTL={isRTL}
                onSwitchToSilah={() => handleProductChange("silah")}
                interestBar={interestBar}
              />
            );
          }
          if (isSilah) {
            return (
              <SilahShowcase
                isRTL={isRTL}
                onSwitchToNext={() => handleProductChange("emad")}
                interestBar={interestBar}
              />
            );
          }
          if (isEmad) {
            return (
              <EmadShowcase
                isRTL={isRTL}
                onSwitchToWahb={() => handleProductChange("dawha")}
                interestBar={interestBar}
              />
            );
          }
          return (
            <DawhaShowcase
              isRTL={isRTL}
              onSwitchToWahb={() => handleProductChange("wahb")}
              interestBar={interestBar}
            />
          );
        })()}
      </div>
    </div>
  );
}
