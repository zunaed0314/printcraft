import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { HeroShowcase } from '@/components/features/landing/HeroShowcase';
import { InteractiveWorkflow } from '@/components/features/landing/InteractiveWorkflow';
import { ModeShowcaseCards } from '@/components/features/landing/ModeShowcaseCards';
import { PressTicker } from '@/components/features/landing/PressTicker';
import { ScrollReveal } from '@/components/features/landing/ScrollReveal';
import { RatingStrip } from '@/components/features/RatingStrip';

export default function LandingPage() {
  return (
    <>
      {/* Editorial Hero with Kinetic Garment Stage */}
      <section className="relative overflow-hidden border-b border-base-300 bg-base-200">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-16">
          <div className="lg:col-span-5">
            <p className="rise flex items-center gap-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-base-content/60">
              <span
                className="hairline-draw inline-block h-[2px] w-6 bg-primary"
                aria-hidden="true"
              />
              Print Studio &amp; Local Makers · Bangladesh
            </p>

            <h1 className="rise rise-delay-1 mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight text-base-content sm:text-5xl lg:text-[3.35rem]">
              Custom T-shirts, printed with craft.
            </h1>

            <p className="rise rise-delay-2 mt-5 max-w-md text-base leading-relaxed text-base-content/70">
              Compose your own graphic tee in our browser print studio or order original designs
              from vetted print shops across Bangladesh — with cash on delivery.
            </p>

            <div className="rise rise-delay-3 mt-8 flex flex-wrap items-center gap-3">
              <Link href="/design" className="group btn btn-primary h-11 px-5 text-sm">
                Open Design Studio
                <ArrowRight
                  size={16}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </Link>
              <Link href="/shops" className="btn btn-outline h-11 px-5 text-sm">
                Browse Verified Shops
              </Link>
            </div>

            <div className="rise rise-delay-3 mt-6">
              <RatingStrip />
            </div>

            <dl className="rise rise-delay-4 mt-8 grid grid-cols-3 gap-4 border-t border-base-300 pt-6">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-widest text-base-content/50">
                  Custom base
                </dt>
                <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-base-content">
                  From ৳200
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-widest text-base-content/50">
                  Coverage
                </dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-base-content">
                  8 Divisions
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-widest text-base-content/50">
                  Payment
                </dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-base-content">
                  Cash on delivery
                </dd>
              </div>
            </dl>
          </div>

          {/* Interactive 3D Specimen & Live Dye Showcase */}
          <div className="lg:col-span-7">
            <HeroShowcase />
          </div>
        </div>
      </section>

      {/* Continuous Print-House Specification Ribbon */}
      <PressTicker />

      {/* Two Core Product Modes */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <ScrollReveal>
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-base-content/50">
                Two ways to print
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Build from scratch or buy ready-made
              </h2>
            </div>
            <p className="max-w-md text-sm text-base-content/65">
              Whether you have artwork ready or want something designed by an independent local
              shop, every order is tracked end to end.
            </p>
          </div>
        </ScrollReveal>

        <ModeShowcaseCards />
      </section>

      {/* How It Works — Interactive Print Press Sequence */}
      <section
        id="how-it-works"
        className="scroll-mt-16 border-y border-base-300 bg-base-100 py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <ScrollReveal>
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
              <div className="max-w-xl">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-base-content/50">
                  How it works
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  From screen to cotton in four steps
                </h2>
              </div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-base-content/45">
                Hover or tap any step to inspect
              </p>
            </div>
          </ScrollReveal>

          <InteractiveWorkflow />
        </div>
      </section>

      {/* Editorial Print-House Callout */}
      <section className="drafting-grid-dark relative overflow-hidden bg-neutral text-neutral-content">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 py-16 sm:px-6 lg:flex-row lg:items-center lg:py-20">
          <ScrollReveal className="max-w-xl">
            <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F09A84]">
              <span className="inline-block h-[2px] w-4 bg-primary" aria-hidden="true" />
              For creators &amp; print shops
            </p>
            <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#F6F4EF] sm:text-4xl">
              Run a print shop? Bring your storefront to PrintCraft.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#F6F4EF]/70 sm:text-base">
              List your T-shirt catalog, manage incoming orders from one dashboard, and reach buyers
              across Bangladesh without building an e-commerce store from scratch.
            </p>
          </ScrollReveal>

          <ScrollReveal delay={120}>
            <div className="flex flex-wrap gap-3">
              <Link href="/register-seller" className="group btn btn-primary h-11 px-6 text-sm">
                Apply as a Seller
                <ArrowRight
                  size={16}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </Link>
              <Link
                href="/register"
                className="btn h-11 border border-[#F6F4EF]/25 bg-transparent px-6 text-sm text-[#F6F4EF] hover:border-[#F6F4EF] hover:bg-[#F6F4EF]/10"
              >
                Join as a Customer
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
