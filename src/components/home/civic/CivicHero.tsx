import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { formatVnd } from "@/lib/utils";
import { FadeInUp } from "@/components/ui/MotionWrappers";
import type { ProductCardData } from "@/components/ui/ProductCard";
import { SIMPLE_HERO_COPY } from "./homeData";

interface CivicHeroProps {
  showcaseProducts: ProductCardData[];
}

export function CivicHero({ showcaseProducts }: CivicHeroProps) {
  const featured = showcaseProducts.slice(0, 3);

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-6 sm:pt-8">
      <FadeInUp>
        <div className="overflow-hidden rounded-[26px] border border-[#EABAC2]/65 dark:border-white/15 bg-gradient-to-br from-[#FFFDFB] via-[#FDF2F4] to-[#FCE8EC] dark:from-[#1D1830] dark:via-[#231C38] dark:to-[#2B1F36] p-6 sm:p-10 lg:p-12 shadow-[var(--shadow-card)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Clear Message + 2 Direct Actions */}
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#10083F]/12 dark:border-white/15 bg-white/95 dark:bg-white/10 px-3.5 py-1.5 text-xs sm:text-[13px] font-bold text-[#10083F] dark:text-[#F8C9D0]">
                <span className="h-2 w-2 rounded-full bg-[#5C6621] dark:bg-[#A2AD55]" aria-hidden="true" />
                {SIMPLE_HERO_COPY.badge}
              </span>

              <h1 className="font-serif-heading text-[clamp(2.1rem,4.5vw,3.5rem)] font-bold leading-[1.08] text-[#10083F] dark:text-[#FAF6F8]">
                {SIMPLE_HERO_COPY.headline}
              </h1>

              <p className="text-[16px] sm:text-[17px] leading-[1.65] text-[#3E3752] dark:text-[#DCD4E2] max-w-[54ch]">
                {SIMPLE_HERO_COPY.description}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#thuc-don"
                  className="group inline-flex min-h-[50px] items-center gap-3 rounded-full bg-[#10083F] dark:bg-[#F6DDE0] pl-6 pr-2.5 py-2 text-[15.5px] font-bold text-white dark:text-[#10083F] hover:bg-[#1D125E] active:scale-[0.98] transition-[transform,background-color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10083F]"
                >
                  <span>{SIMPLE_HERO_COPY.primaryCta}</span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F6DDE0] text-[#10083F] dark:bg-[#10083F] dark:text-white transition-transform duration-200 group-hover:translate-y-0.5">
                    <ArrowDown className="h-4 w-4" />
                  </span>
                </a>

                <Link
                  href="/dashboard"
                  className="group inline-flex min-h-[50px] items-center gap-2 rounded-full border border-[#10083F]/20 dark:border-white/20 bg-white/95 dark:bg-white/10 px-5 text-[15px] font-bold text-[#10083F] dark:text-[#FAF6F8] hover:bg-[#F6DDE0]/55 active:scale-[0.98] transition-[transform,background-color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10083F]"
                >
                  <span>{SIMPLE_HERO_COPY.secondaryCta}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>

            {/* Right 3 Real Featured Cakes */}
            <div className="lg:col-span-5">
              {featured.length >= 3 ? (
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href={`/menu/${featured[0].slug}`}
                    className="group relative col-span-1 row-span-2 overflow-hidden rounded-[20px] border border-white bg-white shadow-xs aspect-[3/4] focus-visible:outline-2 focus-visible:outline-[#10083F]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={featured[0].primaryImage?.url || "/brand/logo.png"}
                      alt={featured[0].name}
                      className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#10083F]/92 via-[#10083F]/55 to-transparent p-3.5 text-white">
                      <div className="text-[14.5px] font-bold leading-snug">{featured[0].name}</div>
                      <div className="text-xs font-bold text-[#F6DDE0] tabular-nums mt-0.5">
                        {formatVnd(featured[0].priceVnd)}
                      </div>
                    </div>
                  </Link>

                  {featured.slice(1, 3).map((item) => (
                    <Link
                      key={item.id}
                      href={`/menu/${item.slug}`}
                      className="group relative overflow-hidden rounded-[18px] border border-white bg-white shadow-xs aspect-[4/3] focus-visible:outline-2 focus-visible:outline-[#10083F]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.primaryImage?.url || "/brand/logo.png"}
                        alt={item.name}
                        className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#10083F]/92 via-[#10083F]/55 to-transparent p-3 text-white">
                        <div className="text-[13.5px] font-bold leading-snug line-clamp-1">
                          {item.name}
                        </div>
                        <div className="text-xs font-bold text-[#F6DDE0] tabular-nums">
                          {formatVnd(item.priceVnd)}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </FadeInUp>
    </section>
  );
}
