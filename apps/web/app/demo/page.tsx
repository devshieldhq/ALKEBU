"use client";

import { useMemo, useState } from "react";

const products = [
  { id: "p1", name: "Everyday Carry Bottle", category: "Lifestyle", price: 24, currency: "USD", emoji: "🥤", description: "Insulated stainless steel. Keeps drinks cold for hours.", stock: 18 },
  { id: "p2", name: "Studio Wireless Headphones", category: "Technology", price: 89, currency: "USD", emoji: "🎧", description: "Comfort-fit audio with clear calls and long battery life.", stock: 7 },
  { id: "p3", name: "Organic Coffee Blend", category: "Food", price: 16, currency: "USD", emoji: "☕", description: "A balanced medium roast for slow mornings.", stock: 32 },
  { id: "p4", name: "Canvas Weekender", category: "Lifestyle", price: 58, currency: "USD", emoji: "👜", description: "A durable carry-all for short trips and everyday use.", stock: 11 },
];

type CartLine = { id: string; quantity: number };
const money = (amount: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);

export default function DemoPage() {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("Welcome! Ask me for a product, or explore the collection.");
  const [step, setStep] = useState<"shop" | "checkout" | "confirmed">("shop");
  const [customer, setCustomer] = useState({ name: "", email: "" });
  const [orderId, setOrderId] = useState("");
  const [category, setCategory] = useState("All");

  const categories = ["All", ...Array.from(new Set(products.map((p) => p.category)))];
  const filtered = useMemo(() => products.filter((p) =>
    (category === "All" || p.category === category) &&
    (p.name + " " + p.description + " " + p.category).toLowerCase().includes(query.toLowerCase())
  ), [category, query]);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const total = cart.reduce((sum, line) => sum + products.find((p) => p.id === line.id)!.price * line.quantity, 0);

  function add(id: string) {
    setCart((current) => {
      const found = current.find((line) => line.id === id);
      return found ? current.map((line) => line.id === id ? { ...line, quantity: line.quantity + 1 } : line) : [...current, { id, quantity: 1 }];
    });
    setNotice("Added to your cart. Want anything else?");
  }
  function changeQuantity(id: string, delta: number) {
    setCart((current) => current.map((line) => line.id === id ? { ...line, quantity: line.quantity + delta } : line).filter((line) => line.quantity > 0));
  }
  function sendMessage() {
    const text = message.trim();
    if (!text) return;
    const match = products.filter((p) => (p.name + " " + p.category + " " + p.description).toLowerCase().includes(text.toLowerCase()));
    if (/cart|basket|checkout|order/i.test(text)) setNotice(count ? `You have ${count} item(s) in your cart, totalling ${money(total)}. You can review it on the right.` : "Your cart is empty. Add a product to get started.");
    else if (match.length) setNotice(`I found ${match.map((p) => p.name).join(", ")}. Select Add to cart to include it in your order.`);
    else setNotice("I can help you explore the collection. Try “headphones”, “coffee”, “bag”, or “show my cart”.");
    setMessage("");
  }
  function placeDemoOrder() {
    if (!customer.name.trim() || !customer.email.trim()) return;
    setOrderId("ALK-" + Math.random().toString(36).slice(2, 8).toUpperCase());
    setStep("confirmed");
  }

  return (
    <main className="demo-shell">
      <header className="demo-nav">
        <a className="demo-brand" href="/"><span className="demo-mark">A</span> ALKEBU</a>
        <div className="demo-nav-right"><span className="demo-mode"><i /> INTERACTIVE PRODUCT DEMO</span><a href="/">← Back to overview</a></div>
      </header>
      <section className="demo-intro">
        <div><div className="demo-kicker">JUDGE EXPERIENCE / 01</div><h1>Commerce, in a <em>conversation.</em></h1><p>Explore a sample global storefront. Discover products, ask questions, build a cart, and place a demo order.</p></div>
        <div className="demo-badge">SANDBOX · NO REAL CHARGE</div>
      </section>

      {step === "confirmed" ? (
        <section className="confirmation">
          <div className="success-icon">✓</div><div className="demo-kicker">ORDER CREATED</div><h2>You’re all set.</h2><p>Your demo order <strong>{orderId}</strong> has been created for {customer.name}.</p>
          <div className="receipt"><div><span>Order total</span><strong>{money(total)}</strong></div><div><span>Payment status</span><strong className="pending">Demo only · Not paid</strong></div><div><span>Items</span><strong>{count}</strong></div></div>
          <p className="fine-print">This sandbox does not charge a card or send a Fiber payment. A real Fiber checkout will be enabled after testnet node and invoice verification are connected.</p>
          <button className="demo-primary" onClick={() => { setCart([]); setStep("shop"); setCustomer({ name: "", email: "" }); setNotice("Ready for another demo order."); }}>Start another order</button>
        </section>
      ) : (
        <div className="demo-grid">
          <section className="store-panel">
            <div className="panel-heading"><div><span className="store-overline">SAMPLE MERCHANT</span><h2>Northstar Market</h2><p>Thoughtful finds for everyday life.</p></div><span className="open-pill">● OPEN</span></div>
            <div className="search-row"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products or describe what you need..." aria-label="Search products" /></div>
            <div className="category-row">{categories.map((item) => <button key={item} className={category === item ? "category active" : "category"} onClick={() => setCategory(item)}>{item}</button>)}</div>
            <div className="product-grid">{filtered.map((product) => <article className="demo-product" key={product.id}><div className="product-visual"><span>{product.emoji}</span><small>{product.category}</small></div><div className="product-info"><h3>{product.name}</h3><p>{product.description}</p><div className="product-bottom"><strong>{money(product.price)}</strong><button onClick={() => add(product.id)}>＋ Add</button></div><small className="stock-note">{product.stock} available in demo inventory</small></div></article>)}</div>
            {filtered.length === 0 && <div className="empty-state">No matches yet. Try another search.</div>}
          </section>

          <aside className="right-rail">
            <section className="conversation-panel">
              <div className="conversation-head"><div className="avatar">N</div><div><strong>Northstar assistant</strong><small><i /> Ready to help</small></div><span className="ai-label">AI SHOPPING</span></div>
              <div className="conversation-body"><div className="assistant-message">{notice}</div><div className="quick-prompts"><button onClick={() => { setMessage("headphones"); setNotice("Try searching for headphones in the shop catalogue."); }}>Find headphones</button><button onClick={() => { setMessage("show my cart"); setNotice(count ? `Your cart has ${count} item(s), total ${money(total)}.` : "Your cart is empty so far."); }}>Show my cart</button></div></div>
              <form className="message-form" onSubmit={(e) => { e.preventDefault(); sendMessage(); }}><input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ask about a product..." /><button type="submit" aria-label="Send message">↑</button></form>
              <div className="assistant-disclaimer">Demo assistant · Catalogue-backed responses</div>
            </section>

            <section className="cart-panel">
              <div className="cart-title"><h3>Your cart</h3><span>{count} items</span></div>
              {cart.length === 0 ? <div className="cart-empty"><span>＋</span><p>Your cart is waiting.</p><small>Add something from the collection.</small></div> : <div className="cart-lines">{cart.map((line) => { const p = products.find((item) => item.id === line.id)!; return <div className="cart-line" key={line.id}><span className="cart-emoji">{p.emoji}</span><div className="cart-product"><strong>{p.name}</strong><small>{money(p.price)} each</small><div className="quantity"><button onClick={() => changeQuantity(p.id, -1)} aria-label="Decrease quantity">−</button><span>{line.quantity}</span><button onClick={() => changeQuantity(p.id, 1)} aria-label="Increase quantity">＋</button></div></div><strong>{money(p.price * line.quantity)}</strong></div>; })}</div>}
              <div className="cart-total"><span>Subtotal</span><strong>{money(total)}</strong></div><div className="cart-total muted-total"><span>Shipping</span><span>Calculated by merchant</span></div>
              <button className="checkout-button" disabled={!cart.length} onClick={() => setStep("checkout")}>Continue to checkout <span>→</span></button>
              <small className="cart-safe">Secure checkout experience · Sandbox only</small>
            </section>
          </aside>
        </div>
      )}

      {step === "checkout" && <div className="modal-backdrop"><section className="checkout-modal"><button className="modal-close" onClick={() => setStep("shop")} aria-label="Close checkout">×</button><div className="demo-kicker">CHECKOUT / TEST MODE</div><h2>One last step.</h2><p>Enter sample details to create your demo order. No real payment will be taken.</p><form onSubmit={(e) => { e.preventDefault(); placeDemoOrder(); }}><label>Name<input required value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} placeholder="Your name" /></label><label>Email<input required type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} placeholder="you@example.com" /></label><div className="checkout-summary"><span>{count} item(s)</span><strong>{money(total)}</strong></div><button className="demo-primary" type="submit">Create demo order <span>→</span></button></form><small className="fine-print">This creates a sandbox order only. Fiber payment settlement is not simulated as a real transaction.</small></section></div>}
      <footer className="demo-footer"><span>ALKEBU · COMMERCE WITHOUT BORDERS</span><span>Interactive sandbox · Sample products and inventory</span></footer>
    </main>
  );
}
