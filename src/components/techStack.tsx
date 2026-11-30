"use client";

import { useEffect, useState } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { ChevronDown } from "lucide-react";
import { useLocale } from "@/lib/localeContext";

type TechItem = {
  i: string;
  key: string;
  alt: string;
  customSrc?: string;
  textBadge?: string;
};

type ShieldItem = {
  src: string;
  key: string;
  alt: string;
};

const mainStack: TechItem[] = [
  { i: "ts", key: "ts", alt: "TypeScript" },
  { i: "go", key: "go", alt: "Go" },
  { i: "nextjs", key: "nextjs", alt: "Next.js" },
  { i: "postgres", key: "postgres", alt: "PostgreSQL" },
  { i: "tanstack", key: "tanstack", alt: "TanStack", customSrc: "https://cdn.simpleicons.org/tanstack" },
  { i: "aws", key: "aws", alt: "AWS" },
];

export const MAIN_TECH_ICON_URLS = mainStack.map(
  (tech) => tech.customSrc || `https://skillicons.dev/icons?i=${tech.i}`
);

function TechIconImg({
  src,
  alt,
  size,
  eager = false,
}: {
  src: string;
  alt: string;
  size: 35 | 40;
  eager?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  return (
    <span
      className="relative inline-flex items-center justify-center rounded-lg bg-[#045C5A]/60 overflow-hidden"
      style={{ minWidth: size, height: size }}
    >
      <img
        src={src}
        alt={alt}
        height={size}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => setLoaded(true)}
        ref={(el) => {
          if (el?.complete && el.naturalWidth > 0 && !loaded) {
            setLoaded(true);
          }
        }}
        className={`h-full w-auto transition-opacity duration-200 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </span>
  );
}

const workedWithStack: TechItem[] = [
  { i: "js", key: "js", alt: "JavaScript" },
  { i: "python", key: "python", alt: "Python" },
  { i: "java", key: "java", alt: "Java" },
  { i: "express", key: "express", alt: "Express" },
  { i: "angular", key: "angular", alt: "Angular" },
  { i: "sqlite", key: "sqlite", alt: "SQLite" },
  { i: "neon", key: "neon", alt: "Neon", customSrc: "https://cdn.simpleicons.org/neon/00E599" },
  { i: "supabase", key: "supabase", alt: "Supabase" },
  { i: "mongodb", key: "mongodb", alt: "MongoDB" },
  { i: "redis", key: "redis", alt: "Redis" },
  { i: "prisma", key: "prisma", alt: "Prisma" },
  { i: "cursor", key: "cursor", alt: "Cursor", customSrc: "https://www.cursor.com/assets/images/logo.svg" },
  { i: "claudecode", key: "claudecode", alt: "Claude Code", customSrc: "https://cdn.simpleicons.org/claude" },
  { i: "codex", key: "codex", alt: "Codex", customSrc: "https://api.iconify.design/simple-icons/openai.svg?color=%23F6E5C6" },
  { i: "postman", key: "postman", alt: "Postman" },
  { i: "docker", key: "docker", alt: "Docker" },
  { i: "kubernetes", key: "kubernetes", alt: "Kubernetes" },
  { i: "kafka", key: "kafka", alt: "Kafka" },
  { i: "gcp", key: "gcp", alt: "Google Cloud" },
  { i: "grafana", key: "grafana", alt: "Grafana" },
  { i: "ffmpeg", key: "ffmpeg", alt: "FFmpeg", customSrc: "https://cdn.simpleicons.org/ffmpeg/F6E5C6" },
  { i: "trpc", key: "trpc", alt: "tRPC", customSrc: "https://cdn.simpleicons.org/trpc/2596BE" },
  { i: "payfort", key: "payfort", alt: "Payfort / Amazon Payment Services", customSrc: "https://api.iconify.design/fa-brands/amazon-pay.svg?color=%23F6E5C6" },
  { i: "openai", key: "openai", alt: "OpenAI", customSrc: "https://api.iconify.design/simple-icons/openai.svg?color=%23F6E5C6" },
  { i: "llms", key: "llms", alt: "LLMs", textBadge: "LLM" },
  { i: "ttsstt", key: "ttsstt", alt: "TTS / STT", textBadge: "STT/TTS" },
  { i: "notion", key: "notion", alt: "Notion" },
  { i: "firebase", key: "firebase", alt: "Firebase" },
  { i: "tailwind", key: "tailwind", alt: "Tailwind" },
  { i: "react", key: "react", alt: "React" },
  { i: "nodejs", key: "nodejs", alt: "Node.js" },
  { i: "fastapi", key: "fastapi", alt: "FastAPI" },
  { i: "vercel", key: "vercel", alt: "Vercel" },
  { i: "cloudflare", key: "cloudflare", alt: "Cloudflare" },
  { i: "github", key: "github", alt: "GitHub" },
  { i: "githubactions", key: "githubactions", alt: "GitHub Actions" },
  { i: "figma", key: "figma", alt: "Figma" },
  { i: "drizzle", key: "drizzle", alt: "Drizzle ORM", customSrc: "https://cdn.simpleicons.org/drizzle" },
  { i: "digitalocean", key: "digitalocean", alt: "DigitalOcean", customSrc: "https://cdn.simpleicons.org/digitalocean" },
  { i: "fastify", key: "fastify", alt: "Fastify", customSrc: "https://cdn.simpleicons.org/fastify/F6E5C6" },
  { i: "huggingface", key: "huggingface", alt: "Hugging Face", customSrc: "https://huggingface.co/front/assets/huggingface_logo-noborder.svg" },
  { i: "tavily", key: "tavily", alt: "Tavily", customSrc: "https://www.google.com/s2/favicons?domain=tavily.com&sz=64" },
  { i: "zustand", key: "zustand", alt: "Zustand", customSrc: "https://www.google.com/s2/favicons?domain=zustand-demo.pmnd.rs&sz=64" },
  { i: "cranl", key: "cranl", alt: "CranL", customSrc: "https://app.cranl.com/cranl-ico.png" },
];

const shieldStack: ShieldItem[] = [
  { src: "https://img.shields.io/badge/jira-%230A0FFF.svg?style=for-the-badge&logo=jira&logoColor=white", key: "jira", alt: "Jira" },
  { src: "https://img.shields.io/badge/Jest-C21325?style=for-the-badge&logo=jest&logoColor=white", key: "jest", alt: "Jest" },
  { src: "https://img.shields.io/badge/CircleCI-343434?style=for-the-badge&logo=circleci&logoColor=white", key: "circleci", alt: "CircleCI" },
  { src: "https://img.shields.io/badge/jasmine-%238A4182.svg?style=for-the-badge&logo=jasmine&logoColor=white", key: "jasmine", alt: "Jasmine" },
  { src: "https://img.shields.io/badge/JWT-black?style=for-the-badge&logo=JSON%20web%20tokens", key: "jwt", alt: "JWT" },
  { src: "https://img.shields.io/badge/Microservices-gray?style=for-the-badge&logo=hexagonal-architecture&logoColor=white", key: "microservices", alt: "Microservices" },
  { src: "https://img.shields.io/badge/shadcn%2Fui-000000?style=for-the-badge&logo=shadcnui&logoColor=white", key: "shadcn", alt: "Shadcn/UI" },
];

export default function TechStack() {
  const [showWorkedWith, setShowWorkedWith] = useState(false);
  const [workedWithMounted, setWorkedWithMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const { t, isRTL } = useLocale();

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => {
      setIsDesktop(mq.matches);
      if (mq.matches) setWorkedWithMounted(true);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const handleWorkedWithToggle = (nextOpen: boolean) => {
    if (nextOpen) setWorkedWithMounted(true);
    setShowWorkedWith(nextOpen);
  };

  const handleTechClick = (alt: string, key: string) => {
    if (selectedTech === alt) {
      setSelectedTech(null);
      setSelectedKey(null);
    } else {
      setSelectedTech(alt);
      setSelectedKey(key);
    }
  };

  const getDescription = (key: string | null): string => {
    if (!key) return "";
    return t.tech[key as keyof typeof t.tech] || "";
  };

  const workedWithContent = workedWithMounted ? (
    <div className="text-center pt-1">
      <h3 className="serif text-xl font-bold mb-4 text-[#F6E5C6]">
        {t.techStack.workedWith}
      </h3>

      {/* Row 1: Skill Icons (lazy-loaded & only mounted when expanded on mobile) */}
      <div className="flex flex-wrap justify-center gap-1.5 mb-4">
        {workedWithStack.map((tech) => (
          <button
            key={tech.i}
            type="button"
            onClick={() => handleTechClick(tech.alt, tech.key)}
            className={`tactile-press hover-scale-icon cursor-pointer rounded-lg ${
              selectedTech === tech.alt ? "ring-2 ring-[#FFB703] scale-105" : ""
            }`}
          >
            {tech.textBadge ? (
              <span className="flex h-[35px] min-w-[46px] items-center justify-center rounded-lg border border-[#F6E5C6]/15 bg-[#013837]/45 px-2 font-mono text-[10px] font-semibold tracking-wide text-[#F6E5C6]/80">
                {tech.textBadge}
              </span>
            ) : (
              <TechIconImg
                src={tech.customSrc || `https://skillicons.dev/icons?i=${tech.i}`}
                size={35}
                alt={tech.alt}
              />
            )}
          </button>
        ))}
      </div>

      {/* Row 2: Shields */}
      <div className="flex flex-wrap justify-center gap-1.5">
        {shieldStack.map((shield) => (
          <button
            key={shield.alt}
            type="button"
            onClick={() => handleTechClick(shield.alt, shield.key)}
            className={`tactile-press cursor-pointer rounded ${
              selectedTech === shield.alt ? "ring-2 ring-[#FFB703]" : ""
            }`}
          >
            <img
              src={shield.src}
              alt={shield.alt}
              loading="lazy"
              decoding="async"
              height={28}
              className="h-[28px] w-auto"
            />
          </button>
        ))}
      </div>

      {/* Description Display for Worked With Stack */}
      {selectedTech && (workedWithStack.some(t => t.alt === selectedTech) || shieldStack.some(t => t.alt === selectedTech)) && (
        <div
          key={selectedTech}
          className={`mt-4 p-3 bg-[#F6E5C6]/8 rounded-lg border border-[#F6E5C6]/15 motion-hud-in origin-top ${isRTL ? "text-right" : "text-left"}`}
        >
          <p className="text-sm text-[#F6E5C6]/85">
            <span className="font-semibold text-[#FFB703]">{selectedTech}:</span> {getDescription(selectedKey)}
          </p>
        </div>
      )}
    </div>
  ) : null;

  return (
    <div className="py-4 md:py-6 border-t border-[#F6E5C6]/10 max-w-2xl mx-auto w-full space-y-6">
      {/* Stacked in these (Always Visible — 6 pre-warmed icons) */}
      <div className="text-center relative">
        <h3 className="serif text-xl font-bold mb-4 text-[#F6E5C6]">
          {t.techStack.stackedIn} <span className="text-[10px] font-normal text-[#F6E5C6]/45 italic mx-1">{t.techStack.clickToShow}</span>
        </h3>
        <div className="flex flex-wrap justify-center gap-1.5 md:gap-2">
          {mainStack.map((tech) => (
            <button
              key={tech.i}
              type="button"
              onClick={() => handleTechClick(tech.alt, tech.key)}
              className={`tactile-press hover-scale-icon cursor-pointer rounded-lg ${
                selectedTech === tech.alt ? "ring-2 ring-[#FFB703] scale-105" : ""
              }`}
            >
              <TechIconImg
                src={tech.customSrc || `https://skillicons.dev/icons?i=${tech.i}`}
                alt={tech.alt}
                size={40}
                eager
              />
            </button>
          ))}
        </div>
        
        {/* Description Display for Main Stack */}
        {selectedTech && mainStack.some(t => t.alt === selectedTech) && (
          <div
            key={selectedTech}
            className={`mt-4 p-3 bg-[#F6E5C6]/8 rounded-lg border border-[#F6E5C6]/15 motion-hud-in origin-top ${isRTL ? "text-right" : "text-left"}`}
          >
            <p className="text-sm text-[#F6E5C6]/85">
              <span className="font-semibold text-[#FFB703]">{selectedTech}:</span> {getDescription(selectedKey)}
            </p>
          </div>
        )}
      </div>

      {/* Mobile Base UI Collapsible for Worked With (only mounts 51 extra icons when opened) */}
      {!isDesktop ? (
        <div>
          <Collapsible.Root open={showWorkedWith} onOpenChange={handleWorkedWithToggle}>
            <div className="text-center">
              <Collapsible.Trigger className="tactile-press inline-flex items-center gap-1.5 text-xs text-[#FFB703] border border-[#FFB703]/35 bg-[#075B57]/60 px-4 py-2 rounded-full cursor-pointer">
                <span>{showWorkedWith ? t.techStack.showLess : t.techStack.viewWorkedWith}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${showWorkedWith ? "rotate-180" : ""}`} />
              </Collapsible.Trigger>
            </div>
            <Collapsible.Panel className="bui-collapsible-panel">
              <div className="pt-4">{workedWithContent}</div>
            </Collapsible.Panel>
          </Collapsible.Root>
        </div>
      ) : (
        <div>{workedWithContent}</div>
      )}
    </div>
  );
}
