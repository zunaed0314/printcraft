'use client';

import { useEffect, useState } from 'react';
import { ScrollReveal } from './ScrollReveal';

const WORKFLOW_STEPS = [
  {
    code: '01',
    title: 'Design or browse',
    metric: 'Live canvas + shop catalogs',
    text: 'Arrange graphics on a live garment canvas in the studio, or browse ready-to-print catalogs from verified local shops.',
  },
  {
    code: '02',
    title: 'See exact pricing',
    metric: 'Base tee + fixed per-graphic fee',
    text: 'No hidden setup fees. Plain or dyed garment base plus a fixed rate per graphic — re-checked on the server at checkout.',
  },
  {
    code: '03',
    title: 'Print & confirm',
    metric: 'Snapshot locked before press',
    text: 'Sellers review shop orders and our print team confirms custom designs before going to press.',
  },
  {
    code: '04',
    title: 'Pay at your door',
    metric: 'All 8 divisions · Cash on Delivery',
    text: 'Delivered across all eight divisions of Bangladesh. Pay in cash only when your shirt arrives.',
  },
];

const STEP_DURATION_MS = 3800;

/**
 * Interactive 4-step print press sequence with an animated hairline progress beam
 * sweeping across steps 01 -> 04. Pauses cleanly on hover and lets visitors click any stage.
 */
export function InteractiveWorkflow() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActive((prev) => (prev + 1) % WORKFLOW_STEPS.length);
    }, STEP_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [paused, active]);

  return (
    <ol
      className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {WORKFLOW_STEPS.map((step, index) => {
        const isCurrent = index === active;
        const isCompleted = index < active;

        return (
          <li key={step.code}>
            <ScrollReveal delay={index * 70} className="h-full">
              <button
                type="button"
                onClick={() => setActive(index)}
                onMouseEnter={() => setActive(index)}
                className={`group relative flex h-full w-full flex-col rounded-box border p-5 text-left transition duration-300 ${
                  isCurrent
                    ? 'border-primary/45 bg-base-200/80 shadow-[0_14px_30px_-22px_rgba(200,67,38,0.35)]'
                    : 'border-base-300 bg-base-100 hover:border-base-content/25 hover:bg-base-200/40'
                }`}
              >
                {/* Top Registration Progress Hairline */}
                <div className="mb-4 h-[2px] w-full overflow-hidden rounded-full bg-base-300">
                  {isCurrent ? (
                    <div
                      key={`step-bar-${active}`}
                      className={`progress-fill h-full bg-primary ${
                        paused ? 'progress-fill-paused' : ''
                      }`}
                      style={{ ['--progress-duration' as string]: `${STEP_DURATION_MS}ms` }}
                    />
                  ) : (
                    <div
                      className={`h-full transition-all duration-300 ${
                        isCompleted ? 'w-full bg-primary/40' : 'w-0 bg-primary'
                      }`}
                    />
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-xs font-semibold transition-colors ${
                      isCurrent ? 'text-primary' : 'text-base-content/45'
                    }`}
                  >
                    {step.code}
                  </span>
                  <span
                    className={`size-1.5 rounded-full transition-transform duration-300 ${
                      isCurrent ? 'scale-125 bg-primary' : 'bg-base-300'
                    }`}
                    aria-hidden="true"
                  />
                </div>

                <h3 className="mt-2.5 font-display text-lg font-bold text-base-content">
                  {step.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-base-content/65">
                  {step.text}
                </p>
                <p
                  className={`mt-4 border-t border-base-300/80 pt-3 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                    isCurrent ? 'text-primary' : 'text-base-content/45'
                  }`}
                >
                  {step.metric}
                </p>
              </button>
            </ScrollReveal>
          </li>
        );
      })}
    </ol>
  );
}
