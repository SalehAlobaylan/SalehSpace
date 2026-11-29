"use client";

import { useLocale } from "@/lib/localeContext";
import { useRouter, usePathname } from "next/navigation";
import { Locale, addLocaleToPathname, removeLocaleFromPathname } from "@/lib/i18n";

export default function LanguageSwitcher() {
  const { locale, t, isRTL } = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const switchLanguage = () => {
    const newLocale: Locale = locale === "en" ? "ar" : "en";
    const cleanPath = removeLocaleFromPathname(pathname);
    const newPath = addLocaleToPathname(cleanPath, newLocale);
    router.push(newPath);
  };

  return (
    <button
      onClick={switchLanguage}
      className="flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-medium rounded-lg border border-[#40E0D0]/25 bg-[#0E8B85]/45 hover:border-[#40E0D0] hover:bg-[#0E8B85]/80 transition-all duration-200 group cursor-pointer shrink-0"
      aria-label={`Switch to ${locale === "en" ? "Arabic" : "English"}`}
    >
      {isRTL ? (
        <>
          <span className="sm:hidden font-mono font-semibold text-[11px]">EN</span>
          <svg
            className="hidden sm:block w-3.5 h-3.5 opacity-75 group-hover:opacity-100"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"
            />
          </svg>
        </>
      ) : (
        <span className="w-4 h-4 flex items-center justify-center font-arabic font-bold text-sm leading-none opacity-90 group-hover:opacity-100">
          ع
        </span>
      )}
      <span className={`hidden sm:inline font-medium ${isRTL ? "font-arabic" : ""}`}>
        {t.language}
      </span>
    </button>
  );
}
