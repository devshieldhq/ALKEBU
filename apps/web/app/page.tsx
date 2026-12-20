import Link from "next/link";
import "./landing.css";

const categories = [
  { icon: "✳", name: "Everyday goods", detail: "Products for daily life" },
  { icon: "⌘", name: "Digital services", detail: "Skills, creativity and support" },
  { icon: "↗", name: "Local mobility", detail: "Rides and on-demand journeys" },
  { icon: "◎", name: "Made by you", detail: "Independent merchants" },
];

const highlights = [
  { icon: "01", title: "Start with what you need", copy: "Find a product, service or ride without having to navigate a maze of separate apps." },
  { icon: "02", title: "Talk through the details", copy: "Ask questions, compare options and make the choice that works for you." },
  { icon: "03", title: "Move from interest to action", copy: "Keep the request and order journey connected, with clear next steps along the way." },
];

export default function Home() {
  return (
    <main className="site">
      <header className="site-nav">
        <div className="site-nav-inner">
          <Link className="site-logo" href="/" aria-label="ALKEBU home">
            <img src="/brand/alkebu-logo-dark.svg" alt="ALKEBU" />
          </Link>
          <nav className="site-nav-links" aria-label="Main navigation">
            <a href="#marketplace">Marketplace</a>
            <a href="#how-it-works">How it works</a>
            <a href="#merchants">For merchants</a>
          </nav>
          <div className="site-nav-actions">
            <Link className="site-button site-button-green" href="/sign-in">Try in Browser <span>↗</span></Link>
            <Link className="site-button site-button-dark" href="/simulator">Demo <span>↗</span></Link>
          </div>
        </div>
      </header>

      <section className="site-hero">
        <div className="site-hero-copy">
          <div className="site-eyebrow"><span /> THE ALKEBU MARKETPLACE</div>
          <h1>Find what you need.<br />Connect with the people <em>behind it.</em></h1>
          <p className="site-lead">Find products, services and rides in one place. ALKEBU is building a marketplace where customers can discover an offer, ask questions and connect with the business providing it.</p>
          <div className="site-hero-actions">
            <Link className="site-button site-button-green" href="/sign-in">Try in Browser <span>↗</span></Link>
            <Link className="site-button site-button-outline" href="/simulator">Explore Demo <span>↗</span></Link>
          </div>
          <div className="site-trustline"><span className="site-pulse" /> WhatsApp sign-in is being prepared; demo access is available now.</div>
        </div>
        <div className="site-hero-art" aria-label="Illustration of connected commerce">
          <div className="site-orbit site-orbit-one" />
          <div className="site-orbit site-orbit-two" />
          <div className="site-orbit-core"><img src="/brand/alkebu-mark.svg" alt="" /></div>
          <div className="site-float site-float-top"><span className="site-float-icon">✳</span><div><b>Find something good</b><small>Products · Services · Rides</small></div></div>
          <div className="site-float site-float-bottom"><span className="site-float-icon">↗</span><div><b>Make it happen</b><small>One connected journey</small></div></div>
          <div className="site-art-caption">ONE MARKETPLACE <i /> MANY POSSIBILITIES</div>
        </div>
      </section>

      <section className="site-ribbon" aria-label="ALKEBU marketplace categories">
        <span>DISCOVER</span><i /> <span>CONNECT</span><i /> <span>TRADE</span><i /> <span>GROW</span><i /> <span>WITHOUT BORDERS</span>
      </section>

      <section className="site-section site-market" id="marketplace">
        <div className="site-section-head">
          <div><div className="site-eyebrow">THE MARKETPLACE</div><h2>More than a place<br />to <em>shop.</em></h2></div>
          <p>From the things you use to the services you need, ALKEBU brings different kinds of commerce into one considered experience.</p>
        </div>
        <div className="site-category-grid">
          {categories.map((item) => <article className="site-category" key={item.name}><div className="site-category-icon">{item.icon}</div><div><h3>{item.name}</h3><p>{item.detail}</p></div><span className="site-category-arrow">↗</span></article>)}
        </div>
        <div className="site-preview-note"><span>PREVIEW CONTENT</span> The interactive demo contains illustrative sample listings. They are not live merchant offers.</div>
      </section>

      <section className="site-how" id="how-it-works">
        <div className="site-section site-how-inner">
          <div className="site-eyebrow">HOW ALKEBU WORKS</div>
          <div className="site-section-head site-how-head"><h2>From discovery<br />to <em>done.</em></h2><p>The idea is simple: make it easier to find an offer, discuss the details and send a request without jumping between separate services.</p></div>
          <div className="site-steps">
            {highlights.map((item) => <article className="site-step" key={item.icon}><span>{item.icon}</span><h3>{item.title}</h3><p>{item.copy}</p></article>)}
          </div>
        </div>
      </section>

      <section className="site-merchant" id="merchants">
        <div className="site-merchant-copy">
          <div className="site-eyebrow">BUILT FOR INDEPENDENT BUSINESS</div>
          <h2>Your business deserves<br />a bigger <em>conversation.</em></h2>
          <p>Merchants can use the demo to publish sample offers and respond to customer requests. The production tools for managing real customers and orders are still in development.</p>
          <Link className="site-button site-button-green" href="/simulator?role=merchant">Explore merchant demo <span>↗</span></Link>
        </div>
        <div className="site-merchant-visual">
          <div className="site-merchant-card"><div className="site-merchant-card-top"><span>MERCHANT SPACE</span><span className="site-live-dot" /></div><div className="site-store-avatar">A</div><h3>Your next customer<br />could be anywhere.</h3><div className="site-store-line" /><div className="site-store-stats"><div><b>Discover</b><small>Show what you offer</small></div><div><b>Connect</b><small>Respond to requests</small></div></div></div>
        </div>
      </section>

      <section className="site-final">
        <div className="site-eyebrow">TRY THE CURRENT BUILD</div>
        <h2>Commerce without<br /><em>the boundaries.</em></h2>
        <p>WhatsApp sign-in is not active yet. You can explore the marketplace using the demo.</p>
        <div className="site-hero-actions">
          <Link className="site-button site-button-green" href="/sign-in">Try in Browser <span>↗</span></Link>
          <Link className="site-button site-button-dark" href="/simulator">Open Demo <span>↗</span></Link>
        </div>
      </section>


      <section className="site-section site-market" id="project-status">
        <div className="site-section-head">
          <div><div className="site-eyebrow">CURRENT PROJECT STATUS</div><h2>What works.<br />What comes <em>next.</em></h2></div>
          <p>Here is what you can try now, and what still needs to be connected before ALKEBU is ready for real customers.</p>
        </div>
        <div className="site-category-grid">
          <article className="site-category"><div className="site-category-icon">✓</div><div><h3>Available in the demo</h3><p>Browse sample listings, search and filter, switch buyer and merchant views, create browser-only listings, manage demo requests and explore the checkout flow.</p></div></article>
          <article className="site-category"><div className="site-category-icon">◎</div><div><h3>Simulated payment journey</h3><p>Separate buyer and merchant demo wallets show illustrative balance changes. No real invoice, wallet signature, CKB transfer or blockchain settlement takes place.</p></div></article>
          <article className="site-category"><div className="site-category-icon">…</div><div><h3>Still in development</h3><p>WhatsApp one-time-code sign-in is not active. The sign-in page does not send a message or create an account. Production merchant onboarding and real order processing are not available yet.</p></div></article>
          <article className="site-category"><div className="site-category-icon">↗</div><div><h3>Open development</h3><p>Review the source, follow progress and inspect the implementation in the public ALKEBU repository.</p><a href="https://github.com/devshieldhq/ALKEBU" target="_blank" rel="noreferrer">View ALKEBU on GitHub ↗</a></div></article>
        </div>
        <div className="site-preview-note"><span>HONEST MVP STATUS</span> Sample listings are illustrative. Demo actions stay in your browser. Fiber Network is the intended payment rail, but the browser checkout is not connected to live Fiber settlement.</div>
      </section>

      <footer className="site-footer">
        <div className="site-footer-top"><Link className="site-logo" href="/"><img src="/brand/alkebu-logo-dark.svg" alt="ALKEBU" /></Link><span>Commerce Without Borders.</span><div><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/data-deletion">Data deletion</Link></div></div>
        <div className="site-footer-bottom"><span>© {new Date().getFullYear()} ALKEBU</span><span>Building a more connected commerce experience.</span><span>Interactive demo uses sample data. No real orders or payments.</span></div>
      </footer>
    </main>
  );
}
