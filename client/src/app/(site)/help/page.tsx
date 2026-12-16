import Link from 'next/link';

export const metadata = { title: 'Help & FAQ' };

const FAQ = [
  {
    q: 'How do I design my own T-shirt?',
    a: 'Open the Design Studio, choose a garment colour and size, then add icons, word-art or upload your own PNG/JPG graphic. Drag directly on the shirt to position it, and use the Layer panel to adjust size, rotation and stacking order. Save as a draft or place an order right away.',
  },
  {
    q: 'How is a custom T-shirt priced?',
    a: 'Plain white and black T-shirts have a lower base price than dyed colours, and each graphic layer adds a fixed print fee. You see the itemized cost live while designing, and the final total is always recalculated on our server when you order.',
  },
  {
    q: 'How does payment work?',
    a: 'All orders use cash on delivery (BDT ৳). You pay the courier in cash when your order arrives at your address.',
  },
  {
    q: 'Can I cancel an order after placing it?',
    a: 'Yes — while the order status is still Pending. Go to My Orders in your customer dashboard and select Cancel. Once a print shop or our team confirms the order, printing has started and it can no longer be cancelled online.',
  },
  {
    q: 'How do I sell my own T-shirts on PrintCraft?',
    a: 'Open "Apply as a print shop", fill in your business details, and upload a trade licence or valid ID document. Our admin team reviews every application manually before activating the storefront.',
  },
  {
    q: 'My seller application is pending. What happens next?',
    a: 'Applications are reviewed manually to keep the marketplace trustworthy. As soon as an admin approves your shop, you can sign in and start listing products. If an application is rejected, the reason is shown when you try to sign in.',
  },
  {
    q: 'How do I report a problem with an order or the site?',
    a: 'Sign in and open the Report page in your customer or seller dashboard. Describe what happened — our admin team reviews reports and posts replies directly on your ticket.',
  },
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="grid gap-12 lg:grid-cols-12">
        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-base-content/50">
              Support &amp; Policies
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
              Frequently asked questions
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-base-content/65">
              Straight answers on custom studio pricing, cash-on-delivery orders, and becoming a
              verified print seller.
            </p>

            <div className="mt-8 rounded-box border border-base-300 bg-base-100 p-5">
              <p className="font-display text-base font-bold">Need direct help?</p>
              <p className="mt-1 text-sm text-base-content/65">
                Sign in to your dashboard to submit an issue report directly to the PrintCraft team.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/login" className="btn btn-neutral btn-sm">
                  Sign in
                </Link>
                <Link href="/design" className="btn btn-outline btn-sm">
                  Open Studio
                </Link>
              </div>
            </div>
          </div>
        </aside>

        <section className="lg:col-span-8">
          <div className="divide-y divide-base-300 rounded-box border border-base-300 bg-base-100">
            {FAQ.map((item, i) => (
              <div key={item.q} className="collapse collapse-arrow rounded-none">
                <input
                  type="radio"
                  name="faq"
                  defaultChecked={i === 0}
                  aria-label={item.q}
                />
                <div className="collapse-title px-6 py-4 font-display text-base font-semibold text-base-content">
                  <span className="mr-3 font-mono text-xs text-primary">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {item.q}
                </div>
                <div className="collapse-content px-6 pb-5 pt-0 text-sm leading-relaxed text-base-content/70">
                  <p className="pl-7">{item.a}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
