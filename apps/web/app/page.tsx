import Link from "next/link";
import "./landing.css";

export default function Home() {
  return (
    <main className="lp">
      <header className="lp-nav">
        <div>
          <a className="lp-brand" href="#top" aria-label="ALKEBU home">
            <img src="/brand/alkebu-logo-dark.svg" alt="ALKEBU" />
          </a>
          <nav className="lp-links" aria-label="Main navigation">
            <a href="#experience">Experience</a>
            <a href="#status">Project status</a>
          </nav>
          <Link className="lp-btn pri sm" href="/simulator">Open browser demo ↗</Link>
        </div>
      </header>

      <section className="lp-hero" id="top">
        <div>
          <div className="lp-eyebrow"><i />COMMERCE WITHOUT BORDERS</div>
          <h1>One marketplace. <em>Every conversation.</em></h1>
          <p className="lp-sub">
            ALKEBU brings products, services and rides into one conversational
            commerce experience. Explore the buyer journey or step into the
            merchant workspace in your browser.
          </p>
          <div className="lp-actions">
            <Link className="lp-btn pri" href="/simulator?role=buyer">Explore as a buyer ↗</Link>
            <Link className="lp-btn" href="/simulator?role=merchant">Open merchant demo</Link>
          </div>
          <p className="lp-note">
            Interactive browser simulation with sample listings. Demo orders,
            merchant actions and checkout previews stay in this browser session.
            No real orders or payments are created.
          </p>
        </div>

        <div className="lp-demo" aria-label="ALKEBU marketplace preview">
          <div className="lp-phone">
            <div className="lp-head">
              <span className="lp-av">A</span>
              <div><b>ALKEBU Marketplace</b><small>Buyer and merchant workspace</small></div>
              <span className="lp-tag">BROWSER DEMO</span>
            </div>
            <div className="lp-chat">
              <div className="lp-b bot"><p>Welcome to ALKEBU. What are you looking for?</p></div>
              <div className="lp-b me"><p>Show me products and services nearby.</p></div>
              <div className="lp-b bot wide">
                <div className="lp-row"><span>☕</span><div><b>Single-origin coffee beans</b><small>Nomad Coffee · Sample listing</small></div></div>
                <div className="lp-row"><span>🧵</span><div><b>Custom clothing and alterations</b><small>Amani Studio · Sample service</small></div></div>
                <div className="lp-row"><span>🚗</span><div><b>City car ride</b><small>CityRide · Sample ride</small></div></div>
              </div>
              <div className="lp-b bot"><p>Choose an offer to view details, add it to your cart or send a demo request.</p></div>
            </div>
            <div className="lp-chips">
              <span className="lp-chip">Discover offers</span>
              <span className="lp-chip">Manage requests</span>
              <span className="lp-chip">Preview checkout</span>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-sec" id="experience">
        <div className="lp-kick">ONE EXPERIENCE, TWO SIDES</div>
        <h2>Explore the marketplace from <em>either side.</em></h2>
        <div className="lp-g3">
          <article className="lp-card">
            <span>01 · BUYER</span><h3>Discover and request</h3>
            <p>Search sample products, services and rides. Review details, add items to a cart and send a demo order request.</p>
            <p><Link href="/simulator?role=buyer">Enter buyer experience ↗</Link></p>
          </article>
          <article className="lp-card">
            <span>02 · MERCHANT</span><h3>Publish and respond</h3>
            <p>Create a sample listing in this browser, view incoming demo requests, then accept or decline them.</p>
            <p><Link href="/simulator?role=merchant">Enter merchant experience ↗</Link></p>
          </article>
          <article className="lp-card">
            <span>03 · CHECKOUT</span><h3>Understand the payment step</h3>
            <p>Preview the Fiber checkout hand-off. This marketplace simulation does not create a Fiber invoice or mark an order paid.</p>
            <p><Link href="/simulator">Explore the full demo ↗</Link></p>
          </article>
        </div>
      </section>

      <section className="lp-sec" id="status">
        <div className="lp-kick">CURRENT PROJECT STATUS</div>
        <h2>Clear about <em>what works today.</em></h2>
        <div className="lp-g3">
          <article className="lp-card live">
            <span>AVAILABLE · DEMO</span><h3>Browser marketplace</h3>
            <ul><li>Buyer and merchant modes</li><li>Sample products, services and rides</li><li>Cart, requests and merchant responses</li><li>Browser-only sample data</li></ul>
          </article>
          <article className="lp-card">
            <span>TESTNET · EXPERIMENTAL</span><h3>Fiber payments</h3>
            <ul><li>Fiber is the intended payment rail</li><li>Testnet invoice tooling is separate from marketplace checkout</li><li>End-to-end settlement is not yet verified</li><li>No real funds should be sent</li></ul>
          </article>
          <article className="lp-card">
            <span>PAUSED</span><h3>WhatsApp channel</h3>
            <ul><li>Meta has restricted the WhatsApp Business account</li><li>Business verification is outstanding</li><li>Browser demo development continues independently</li></ul>
          </article>
        </div>
      </section>

      <section className="lp-cta">
        <div><h2>Take ALKEBU for a spin.</h2><p>Explore the same marketplace as a buyer or merchant.</p></div>
        <Link className="lp-btn pri" href="/simulator">Launch browser demo ↗</Link>
      </section>

      <footer className="lp-foot">
        <a className="lp-brand" href="#top"><img src="/brand/alkebu-logo-dark.svg" alt="ALKEBU" /></a>
        <span>Commerce Without Borders.</span>
        <span>Sample data · No real orders · No real payments</span>
      </footer>
    </main>
  );
}
