"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "@/lib/localeContext";

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const EMAIL = "salehwleed1@gmail.com";

export default function ContactModal({ isOpen, onClose }: ContactModalProps) {
  const { t, isRTL } = useLocale();
  const [copied, setCopied] = useState(false);

  // Close on escape key + lock body scroll while open
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  // Reset the copied state whenever the modal re-opens
  useEffect(() => {
    if (isOpen) setCopied(false);
  }, [isOpen]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch {
      // Clipboard API unavailable — selection fallback below still lets users copy manually
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* Backdrop — matches GitHub popup */}
      <div className="absolute inset-0 bg-[#043F3D]/55 backdrop-blur-sm" />

      {/* Modal — sunlit teal editorial surface */}
      <div
        className={`relative w-full max-w-md bg-gradient-to-br from-[#0B7A75] via-[#096E6A] to-[#0D827C] border border-[#40E0D0]/25 rounded-2xl shadow-2xl shadow-[#032E2D]/50 text-[#FDF4E3] p-6 md:p-8 transform transition-all duration-300 ${isRTL ? "text-right" : ""}`}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Copied Notification Banner */}
        <div
          className={`absolute -top-14 left-1/2 -translate-x-1/2 mx-4 px-5 py-2.5 bg-[#FFB703] text-[#054A47] font-semibold rounded-full shadow-lg transform transition-all duration-300 flex items-center gap-2 ${
            copied
              ? "opacity-100 translate-y-0 scale-100"
              : "opacity-0 -translate-y-4 scale-95 pointer-events-none"
          }`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
          </svg>
          <span className={`text-sm ${isRTL ? "font-arabic" : ""}`}>{t.contact.emailCopied}</span>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className={`absolute top-4 ${isRTL ? "left-4" : "right-4"} p-1.5 text-[#FDF4E3]/65 hover:text-[#FFB703] hover:bg-[#FDF4E3]/10 transition-colors rounded-lg cursor-pointer`}
          aria-label={t.contact.close}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Header */}
        <div className={`mb-5 ${isRTL ? "text-right" : "text-left"}`}>
          <h2 className={`text-2xl font-bold text-[#FDF4E3] mb-1.5 ${isRTL ? "font-arabic" : "serif"}`}>
            {t.contact.title}
          </h2>
          <p className={`text-sm text-[#FDF4E3]/70 leading-relaxed ${isRTL ? "font-arabic" : ""}`}>
            {t.contact.emailIntro}
          </p>
        </div>

        {/* Email label */}
        <div className={`text-xs font-medium text-[#FDF4E3]/60 mb-2 ${isRTL ? "font-arabic" : "uppercase tracking-[0.14em] font-mono"}`}>
          {t.contact.email}
        </div>

        {/* Email container: selectable address + copy button */}
        <div className="flex items-stretch gap-2">
          <div
            className="flex-1 min-w-0 flex items-center px-4 py-3 bg-[#065956]/55 border border-[#40E0D0]/20 rounded-xl"
            dir="ltr"
          >
            <span className="font-mono text-sm md:text-base text-[#FDF4E3] truncate select-all">
              {EMAIL}
            </span>
          </div>
          <button
            onClick={copyEmail}
            className={`shrink-0 flex items-center justify-center gap-2 px-4 rounded-xl font-semibold text-sm transition-colors duration-200 cursor-pointer ${
              copied
                ? "bg-[#FFB703] text-[#054A47]"
                : "bg-[#40E0D0] text-[#054A47] hover:bg-[#5ce8da]"
            } ${isRTL ? "font-arabic" : ""}`}
            aria-label={t.contact.copy}
          >
            {copied ? (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            )}
            <span>{copied ? t.contact.copied : t.contact.copy}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
