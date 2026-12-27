"use client";

import { useEffect, useState } from "react";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { useLocale } from "@/lib/localeContext";
import { trackClick } from "@/lib/trackClick";
import WahbShowcase, { type WahbAtmosphereState } from "@/components/products/WahbShowcase";
import SilahShowcase from "@/components/products/SilahShowcase";
import EmadShowcase, { type EmadAtmosphereState } from "@/components/products/EmadShowcase";
import DawhaShowcase, { type DawhaAtmosphereState } from "@/components/products/DawhaShowcase";
import {
  DawhaArchivalBackdrop,
  EmadAlloyPearlBackdrop,
  SilahConnectedGeometryBackdrop,
  WahbNewsprintBackdrop,
} from "@/components/products/ArabicEditorialAccents";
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
  const [wahbAtmosphere, setWahbAtmosphere] = useState<WahbAtmosphereState>({
    mode: "pods",
    cardIndex: 0,
    isPlaying: true,
  });
  const [emadAtmosphere, setEmadAtmosphere] = useState<EmadAtmosphereState>({
    biome: "riyadh",
    showViewshed: true,
    showWind: true,
  });
  const [dawhaAtmosphere, setDawhaAtmosphere] = useState<DawhaAtmosphereState>({
    activeCapture: "tree",
    activeTone: "disputed",
  });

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
    trackClick("product_tab", next);
    const scrollEl = document.getElementById(scrollContainerId);
    if (scrollEl) {
      scrollEl.scrollTo({ top: 0, behavior: "smooth" });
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
      className={`relative min-h-full w-full overflow-x-hidden bg-gradient-to-br from-[#0B7A75] via-[#096E6A] to-[#0E8A84] text-[#FDF4E3] ${
        isRTL ? "products-ar-canvas" : ""
      }`}
    >
      {/* Project-Taste Whisper-Quiet Geometric Backdrops on SalehSpace's Sunlit Teal Canvas */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          isWahb ? "opacity-100" : "opacity-0"
        }`}
      >
        <WahbNewsprintBackdrop
          mode={wahbAtmosphere.mode}
          cardIndex={wahbAtmosphere.cardIndex}
          isPlaying={wahbAtmosphere.isPlaying}
        />
      </div>
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          isSilah ? "opacity-100" : "opacity-0"
        }`}
      >
        <SilahConnectedGeometryBackdrop />
      </div>
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          isEmad ? "opacity-100" : "opacity-0"
        }`}
      >
        <EmadAlloyPearlBackdrop
          biome={emadAtmosphere.biome}
          showViewshed={emadAtmosphere.showViewshed}
          showWind={emadAtmosphere.showWind}
        />
      </div>
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          isDawha ? "opacity-100" : "opacity-0"
        }`}
      >
        <DawhaArchivalBackdrop
          activeCapture={dawhaAtmosphere.activeCapture}
          activeTone={dawhaAtmosphere.activeTone}
        />
      </div>

      {/* Floating Switcher (Original SalehSpace Frosted Teal Shell + Active Product Accent Pill) */}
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
              <BaseTabs.Tab
                value="silah"
                className="tactile-press relative z-10 cursor-pointer whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold text-[#FDF4E3]/75 transition-colors hover:text-[#FDF4E3] data-[active]:text-white sm:px-4"
              >
                {isRTL ? "صلة القانونية" : "Silah Legal"}
              </BaseTabs.Tab>
            </BaseTabs.List>
          </BaseTabs.Root>
        </div>
      </div>

      {/* Product Canvas */}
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
                onSwitchToSilah={() => handleProductChange("emad")}
                interestBar={interestBar}
                onAtmosphereChange={setWahbAtmosphere}
              />
            );
          }
          if (isEmad) {
            return (
              <EmadShowcase
                isRTL={isRTL}
                onSwitchToWahb={() => handleProductChange("dawha")}
                interestBar={interestBar}
                onAtmosphereChange={setEmadAtmosphere}
              />
            );
          }
          if (isDawha) {
            return (
              <DawhaShowcase
                isRTL={isRTL}
                onSwitchToWahb={() => handleProductChange("silah")}
                interestBar={interestBar}
                onAtmosphereChange={setDawhaAtmosphere}
              />
            );
          }
          return (
            <SilahShowcase
              isRTL={isRTL}
              onSwitchToNext={() => handleProductChange("wahb")}
              interestBar={interestBar}
            />
          );
        })()}
      </div>
    </div>
  );
}
