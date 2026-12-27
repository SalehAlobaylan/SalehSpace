"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Drawer } from "@base-ui/react/drawer";
import { Tabs } from "@base-ui/react/tabs";
import { X } from "lucide-react";
import TechStack, { MAIN_TECH_ICON_URLS } from "@/components/techStack";
import CommitStoryShowcase from "@/components/commitStoryShowcase";
import Socials from "@/components/socials";
import LanguageSwitcher from "@/components/languageSwitcher";
import ProductsShowcase from "@/components/productsShowcase";
import type { ProductId } from "@/components/products/ProductInterestCard";

import { useLocale } from "@/lib/localeContext";
import type { Post } from "@/components/postsCarousel";
import type { StoriesPayload } from "@/lib/commitStoryTypes";

type TabId = "overview" | "products";
const VALID_PRODUCTS = new Set<ProductId>(["wahb", "silah", "emad", "dawha"]);

function parseProductParam(raw: string | null): ProductId | undefined {
  if (!raw) return undefined;
  const normalized = raw.toLowerCase() as ProductId;
  return VALID_PRODUCTS.has(normalized) ? normalized : undefined;
}

export default function HomeClient({
  githubSection,
  posts: _posts,
  storiesData,
}: {
  githubSection: React.ReactNode;
  posts: Post[];
  storiesData: StoriesPayload;
}) {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [initialProduct, setInitialProduct] = useState<ProductId | undefined>(undefined);
  const [showTechStackModal, setShowTechStackModal] = useState(false);
  const [techStackMounted, setTechStackMounted] = useState(false);
  const [showGithubModal, setShowGithubModal] = useState(false);
  const [githubMounted, setGithubMounted] = useState(false);
  const [showcaseMounted, setShowcaseMounted] = useState(false);

  const router = useRouter();
  const mountTimer = useRef<number | null>(null);
  const { t, locale, isRTL } = useLocale();

  // Deep-link support: /en?product=emad or /en?tab=products opens Products directly on that product
  useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const productParam = parseProductParam(params.get("product"));
      const tabParam = params.get("tab");
      if (productParam || tabParam === "products") {
        if (productParam) setInitialProduct(productParam);
        setActiveTab("products");
        setShowcaseMounted(true);
      } else {
        setActiveTab("overview");
      }
    };
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  function changeTab(next: TabId) {
    if (next === activeTab) return;
    if (mountTimer.current) clearTimeout(mountTimer.current);

    if (next === "products") {
      setActiveTab(next);
      mountTimer.current = window.setTimeout(() => setShowcaseMounted(true), 80);
    } else if (activeTab === "products") {
      // Clean product query params when returning to Overview
      const url = new URL(window.location.href);
      if (url.searchParams.has("product") || url.searchParams.has("tab")) {
        url.searchParams.delete("product");
        url.searchParams.delete("tab");
        window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
      }
      setShowcaseMounted(false);
      requestAnimationFrame(() => setActiveTab(next));
    } else {
      setActiveTab(next);
    }
  }

  const openGithubDrawer = () => {
    setShowGithubModal(true);
    if (!githubMounted) {
      requestAnimationFrame(() => setGithubMounted(true));
    }
  };

  const openTechStackDrawer = () => {
    setShowTechStackModal(true);
    if (!techStackMounted) {
      requestAnimationFrame(() => setTechStackMounted(true));
    }
  };

  useEffect(() => {
    const prewarm = () => {
      for (const url of MAIN_TECH_ICON_URLS) {
        const img = new window.Image();
        img.decoding = "async";
        img.src = url;
      }
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(prewarm, { timeout: 2200 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(prewarm, 1400);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (mountTimer.current) clearTimeout(mountTimer.current);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showGithubModal && e.key === "Escape") {
        setShowGithubModal(false);
      } else if (showTechStackModal && e.key === "Escape") {
        setShowTechStackModal(false);
      } else if (e.altKey && e.shiftKey && (e.key === "A" || e.key === "a")) {
        e.preventDefault();
        router.push("/admin/clippings");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showGithubModal, showTechStackModal, router]);

  return (
    <main className="relative w-full h-dvh flex flex-col overflow-clip bg-gradient-to-br from-[#0B7A75] via-[#096E6A] to-[#0E8A84] text-[#FDF4E3] selection:bg-[#40E0D0] selection:text-[#054A47]">
      {/* Joyful Sunlit Honey & Turquoise Ambient Glow — pure CSS radial gradients (0ms GPU blur cost on iPhone) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle 420px at 8% 4%, rgba(255, 183, 3, 0.18), transparent 70%), radial-gradient(circle 460px at 92% 96%, rgba(64, 224, 208, 0.18), transparent 70%)",
        }}
      />

      {/* SINGLE CLEAN TOP BAR — Solid scrim on mobile (no WebGL backdrop-blur stall), blur on desktop */}
      <header className="flex-none z-30 border-b border-[#40E0D0]/20 bg-[#0B7A75]/96 md:bg-[#0B7A75]/85 md:backdrop-blur-md px-3.5 md:px-6 lg:px-8 xl:px-10 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-2 md:py-3">
        <div
          className={`w-full max-w-[1480px] 2xl:max-w-[1640px] mx-auto flex flex-wrap md:flex-nowrap items-center justify-between gap-y-1.5 gap-x-2 md:gap-3 ${
            isRTL ? "flex-row-reverse" : ""
          }`}
        >
        {/* Stealth Admin Trigger (before name, non-clickable cursor, double-click only) + Identity */}
        <div
          className={`flex items-center gap-1 min-w-0 ${
            isRTL ? "flex-row-reverse" : ""
          }`}
        >
          <span
            aria-hidden="true"
            onDoubleClick={() => router.push("/admin/clippings")}
            className="w-4 h-7 -ml-2.5 select-none cursor-default shrink-0"
          />
          <button
            type="button"
            onClick={() => changeTab("overview")}
            className={`cursor-pointer min-w-0 ${isRTL ? "text-right" : "text-left"}`}
          >
            <h1
              className={`text-[15px] sm:text-lg md:text-xl font-bold tracking-tight leading-tight text-[#F6E5C6] truncate ${
                isRTL ? "font-arabic" : "serif"
              }`}
            >
              {t.name}
            </h1>
            <p
              className={`text-[9px] sm:text-[10px] uppercase tracking-[0.18em] text-[#F6E5C6]/65 font-medium truncate ${
                isRTL ? "font-arabic" : ""
              }`}
            >
              {t.role}
            </p>
          </button>
        </div>

        {/* Clearly Labeled Socials — Always Immediately Accessible */}
        <div className="hidden md:flex items-center [&_>div]:!py-0">
          <Socials onGithubClick={openGithubDrawer} />
        </div>

        {/* Navigation + Language (Base UI gliding Tabs.Indicator) */}
        <div
          className={`flex shrink-0 items-center gap-1.5 md:gap-2.5 ${
            isRTL ? "flex-row-reverse" : ""
          }`}
        >
          <Tabs.Root
            value={activeTab}
            onValueChange={(val) => {
              if (val === "overview" || val === "products") changeTab(val);
            }}
          >
            <Tabs.List className="relative flex items-center bg-[#0E8B85]/65 border border-[#40E0D0]/25 rounded-lg p-0.5 gap-0.5">
              <Tabs.Indicator className="bui-tab-indicator rounded-md bg-[#40E0D0] shadow-xs" />
              {[
                { id: "overview" as const, label: t.nav.overview },
                { id: "products" as const, label: t.nav.products },
              ].map((tab) => (
                <Tabs.Tab
                  key={tab.id}
                  value={tab.id}
                  className="tactile-press relative z-10 px-2.5 md:px-3.5 py-1 md:py-1.5 text-[11px] md:text-xs font-medium rounded-md cursor-pointer text-[#FDF4E3]/90 hover:text-white data-[active]:text-[#054A47] data-[active]:font-semibold data-[active]:cursor-default"
                >
                  {tab.label}
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs.Root>

          <LanguageSwitcher />
        </div>

        {/* Mobile Labeled Socials Row (~8% viewport height with generous breathing room) */}
        <div className="w-full md:hidden border-t border-[#40E0D0]/15 mt-1 pt-3.5 pb-2.5 flex items-center">
          <Socials onGithubClick={openGithubDrawer} />
        </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 min-h-0 relative overflow-clip">
        {/* TAB 1: OVERVIEW — Pause Three.js immediately when a drawer opens so iOS GPU stays silky */}
        <section
          className={`absolute inset-0 overflow-clip transition-opacity duration-400 ${
            activeTab === "overview"
              ? "opacity-100 pointer-events-auto z-10"
              : "opacity-0 pointer-events-none z-0"
          }`}
        >
          <CommitStoryShowcase
            data={storiesData}
            isActive={activeTab === "overview" && !showGithubModal && !showTechStackModal}
            onOpenTechStack={openTechStackDrawer}
          />
        </section>

        {/* TAB 2: PRODUCTS */}
        <section
          id="main-scroll"
          className={`absolute inset-0 overflow-y-auto overflow-x-hidden bg-[#045C5A] transition-opacity duration-400 ${
            activeTab === "products"
              ? "opacity-100 pointer-events-auto z-10"
              : "opacity-0 pointer-events-none z-0"
          }`}
        >
          {showcaseMounted ? (
            <ProductsShowcase
              scrollContainerId="main-scroll"
              initialProduct={initialProduct}
            />
          ) : (
            <div className="h-full w-full" />
          )}
        </section>


      </div>

      {/* GITHUB SWIPEABLE DRAWER (modal=trap-focus avoids iOS body scroll-lock reflow) */}
      <Drawer.Root
        open={showGithubModal}
        onOpenChange={setShowGithubModal}
        swipeDirection="down"
        modal="trap-focus"
      >
        <Drawer.Portal keepMounted={githubMounted}>
          <Drawer.Backdrop className="bui-drawer-backdrop" />
          <Drawer.Viewport className="bui-drawer-viewport">
            <Drawer.Popup className="bui-drawer-popup bg-gradient-to-br from-[#0B7A75] via-[#096E6A] to-[#0D827C]">
              <div className="flex-none flex justify-center pt-2.5 pb-1 md:hidden">
                <span className="w-10 h-1 rounded-full bg-[#FDF4E3]/30" />
              </div>
              <Drawer.Close
                aria-label="Close GitHub overview"
                className={`tactile-press absolute top-3.5 md:top-4 ${
                  isRTL ? "left-3.5 md:left-4" : "right-3.5 md:right-4"
                } z-10 p-1.5 rounded-lg text-[#FDF4E3]/65 hover:text-[#FFB703] hover:bg-[#FDF4E3]/10 cursor-pointer`}
              >
                <X className="w-4 h-4" />
              </Drawer.Close>
              <Drawer.Content className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-5 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:p-7">
                {githubMounted ? (
                  githubSection
                ) : (
                  <div className="space-y-4 py-4 animate-pulse">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-full bg-[#054A47]" />
                      <div className="space-y-2 flex-1">
                        <div className="h-5 w-36 rounded bg-[#054A47]" />
                        <div className="h-3 w-24 rounded bg-[#054A47]" />
                      </div>
                    </div>
                    <div className="h-24 w-full rounded-xl bg-[#054A47]/60" />
                  </div>
                )}
              </Drawer.Content>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>

      {/* TECH STACK SWIPEABLE DRAWER (modal=trap-focus avoids iOS body scroll-lock reflow) */}
      <Drawer.Root
        open={showTechStackModal}
        onOpenChange={setShowTechStackModal}
        swipeDirection="down"
        modal="trap-focus"
      >
        <Drawer.Portal keepMounted={techStackMounted}>
          <Drawer.Backdrop className="bui-drawer-backdrop" />
          <Drawer.Viewport className="bui-drawer-viewport">
            <Drawer.Popup className="bui-drawer-popup">
              <div className="flex-none flex justify-center pt-2.5 pb-1 md:hidden">
                <span className="w-10 h-1 rounded-full bg-[#FDF4E3]/30" />
              </div>
              <Drawer.Close
                aria-label="Close tech stack"
                className={`tactile-press absolute top-3.5 md:top-4 ${
                  isRTL ? "left-3.5 md:left-4" : "right-3.5 md:right-4"
                } z-10 p-2 rounded-lg bg-[#045C5A] text-[#F6E5C6] border border-[#F6E5C6]/20 hover:border-[#FFB703] hover:text-[#FFB703] cursor-pointer`}
              >
                <X className="w-4 h-4" />
              </Drawer.Close>
              <Drawer.Content className="flex-1 min-h-0 overflow-y-auto px-5 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:p-8">
                {techStackMounted ? (
                  <TechStack />
                ) : (
                  <div className="py-8 flex justify-center gap-2 animate-pulse">
                    {[0, 1, 2, 3, 4, 5].map((n) => (
                      <div key={n} className="w-10 h-10 rounded-lg bg-[#045C5A]" />
                    ))}
                  </div>
                )}
              </Drawer.Content>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>
    </main>
  );
}
