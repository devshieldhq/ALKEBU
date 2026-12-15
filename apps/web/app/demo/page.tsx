"use client";

import { useMemo, useState } from "react";

type Product = { id: string; name: string; category: string; price: number; emoji: string; description: string; stock: number };
const PRODUCTS: Product[] = [
  { id: "bottle", name: "Everyday Carry Bottle", category: "Lifestyle", price: 24, emoji: "🥤", description: "A durable bottle for daily use.", stock: 18 },
  { id: "headphones", name: "Studio Wireless Headphones", category: "Tech", price: 89, emoji: "🎧", description: "Immersive sound, all-day comfort.", stock: 7 },
  { id: "coffee", name: "Organic Coffee Blend", category: "Food", price: 16, emoji: "☕", description: "Small-batch roasted, rich and smooth.", stock: 32 },
  { id: "bag", name: "Everyday Canvas Tote", category: "Lifestyle", price: 32, emoji: "👜", description: "A simple carry-all for every day.", stock: 14 },
  { id: "speaker", name: "Portable Bluetooth Speaker", category: "Tech", price: 54, emoji: "🔊", description: "Big sound in a compact design.", stock: 9 },
  { id: "tea", name: "Botanical Tea Set", category: "Food", price: 21, emoji: "🍵", description: "A calming selection of herbal teas.", stock: 22 },
];
const money = (n: number) => "$" + n.toFixed(2);
type Cart = Record<string, number>;

export default function DemoPage() {
  const [cart, setCart] = useState<Cart>({});
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("Welcome to Northstar Market! Browse the catalogue, add products to your cart and try a sample checkout.");
  const [query, setQuery] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customer, setCustomer] = useState("");
  const [email, setEmail] = useState("");
  const [orderId, setOrderId] = useState("");
  const [ordered, setOrdered] = useState(false);

  const categories = ["All", "Tech", "Lifestyle", "Food"];
  const visible = useMemo(() => PRODUCTS.filter((p) =>
    (category === "All" || p.category === category) &&
    (p.name.toLowerCase().includes(search.toLowerCase()) || p.description.toLowerCase().includes(search.toLowerCase()))
  ), [category, search]);
  const count = Object.values(cart).reduce((sum, q) => sum + q, 0);
  const total = Object.entries(cart).reduce((sum, [id, q]) => sum + PRODUCTS.find((p) => p.id === id)!.price * q, 0);

  function add(id: string) {
    const product = PRODUCTS.find((p) => p.id === id)!;
    setCart((old) => ({ ...old, [id]: Math.min(product.stock, (old[id] || 0) + 1) }));
    setMessage(product.name + " added to your cart. Want anything else?");
  }
  function change(id: string, delta: number) {
    setCart((old) => {
      const next = (old[id] || 0) + delta;
      const copy = { ...old };
      if (next <= 0) delete copy[id];
      else copy[id] = Math.min(PRODUCTS.find((p) => p.id === id)!.stock, next);
      return copy;
    });
  }
  function ask(e: React.FormEvent) {
    e.preventDefault();
    const text = query.trim();
    if (!text) return;
    const lower = text.toLowerCase();
    if (lower.includes("product") || lower.includes("catalog") || lower.includes("show")) {
      setCategory("All"); setMessage("Here is our full sample catalogue. Choose a category or add any product to your cart.");
    } else if (lower.includes("cart") || lower.includes("basket")) {
      setMessage(count ? "You have " + count + " item(s) in your cart, totalling " + money(total) + "." : "Your cart is empty. Add a product and I will keep track of it here.");
    } else if (lower.includes("shipping") || lower.includes("deliver")) {
      setMessage("This is a sandbox experience. Delivery details would be confirmed by the merchant before a real order.");
    } else if (lower.includes("pay") || lower.includes("checkout") || lower.includes("order")) {
      setMessage(count ? "Your total is " + money(total) + ". Use the checkout button to review your sample order." : "Your cart is empty. Add a product before checkout.");
      if (count) setCheckoutOpen(true);
    } else {
      setMessage("I can help you browse products, check your cart, or start checkout. Try asking: Show products, View cart, or Checkout.");
    }
    setQuery("");
  }
  function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!customer.trim() || !email.trim() || !count) return;
    setOrderId("ALK-" + Math.random().toString(36).slice(2, 8).toUpperCase());
    setOrdered(true);
    setCheckoutOpen(false);
    setMessage("Your sample order has been created. No real payment was taken.");
  }
  function reset() {
    setCart({}); setOrdered(false); setOrderId(""); setCustomer(""); setEmail("");
    setMessage("Welcome back! Your sample cart has been reset. Browse the catalogue to start again.");
  }

  return (
    <main className="demo-shell">
      <header className="demo-nav">
        <a className="demo-brand" href="/"><span className="demo-mark">A</span> ALKEBU</a>
        <div className="demo-nav-right"><span className="demo-mode"><i /> INTERACTIVE SANDBOX</span><a href="/">Back to ALKEBU ↗</a></div>
      </header>

      <section className="demo-intro">
        <div><div className="demo-kicker">THE CONVERSATIONAL SHOPPING EXPERIENCE</div>
          <h1>Good things begin with <em>hello.</em></h1>
          <p>Explore a sample shop, ask the assistant for help, build a cart and complete a simulated checkout. No real orders or payments are made.</p>
        </div>
        <span className="demo-badge">DEMO MODE · SAMPLE DATA</span>
      </section>

      {ordered ? (
        <section className="confirmation">
          <div className="success-icon">✓</div>
          <div className="demo-kicker">SAMPLE ORDER CREATED</div>
          <h2>Thank you, {customer}.</h2>
          <p>Your sandbox order is ready. This is a demonstration only; no merchant was notified and no payment was processed.</p>
          <div className="receipt">
            <div><span>Order reference</span><strong>{orderId}</strong></div>
            <div><span>Customer</span><strong>{customer}</strong></div>
            <div><span>Email</span><strong>{email}</strong></div>
            <div><span>Items</span><strong>{count}</strong></div>
            <div><span>Total</span><strong>{money(total)}</strong></div>
            <div><span>Payment status</span><strong className="pending">NOT CHARGED · SIMULATED</strong></div>
          </div>
          <button className="demo-primary" onClick={reset}>Start a new sample order</button>
        </section>
      ) : (
        <section className="demo-grid">
          <div className="store-panel">
            <div className="panel-heading"><div><div className="store-overline">NORTHSTAR MARKET</div><h2>Find your next favourite.</h2><p>Thoughtful picks for everyday life.</p></div><span className="open-pill">● OPEN</span></div>
            <label className="search-row"><span>⌕</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products..." /></label>
            <div className="category-row">{categories.map((c) => <button key={c} className={"category" + (category === c ? " active" : "")} onClick={() => setCategory(c)}>{c}</button>)}</div>
            <div className="product-grid">
              {visible.map((p) => <article className="demo-product" key={p.id}>
                <div className="product-visual"><span>{p.emoji}</span><small>{p.category}</small></div>
                <div className="product-info"><h3>{p.name}</h3><p>{p.description}</p>
                  <div className="product-bottom"><strong>{money(p.price)}</strong><button onClick={() => add(p.id)}>{cart[p.id] ? "Add another +" : "Add to cart +"}</button></div>
                  <small className="stock-note">{p.stock} available in sample stock</small>
                </div>
              </article>)}
              {visible.length === 0 && <div className="empty-state">No products match that search.</div>}
            </div>
          </div>

          <aside className="right-rail">
            <section className="conversation-panel">
              <div className="conversation-head"><span className="avatar">A</span><div><strong>ALKEBU assistant</strong><small><i /> Online · sandbox assistant</small></div><span className="ai-label">PREVIEW</span></div>
              <div className="conversation-body"><div className="assistant-message">{message}</div>
                <div className="quick-prompts">
                  <button onClick={() => { setCategory("All"); setMessage("Here is the full sample catalogue. Add anything you like."); }}>Show products</button>
                  <button onClick={() => setMessage(count ? "Your cart has " + count + " item(s), total " + money(total) + "." : "Your cart is empty. Add a product to get started.")}>View cart</button>
                  <button onClick={() => count ? setCheckoutOpen(true) : setMessage("Add a product first, then I can take you to checkout.")}>Checkout</button>
                </div>
              </div>
              <form className="message-form" onSubmit={ask}><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ask about products or orders..." aria-label="Ask the assistant" /><button aria-label="Send message">➤</button></form>
              <div className="assistant-disclaimer">Scripted assistant preview. Responses use sample data.</div>
            </section>

            <section className="cart-panel">
              <div className="cart-title"><h3>Your cart</h3><span>{count} item{count === 1 ? "" : "s"}</span></div>
              {count === 0 ? <div className="cart-empty"><span>⌑</span><p>Your cart is waiting.</p><small>Add a product to see it here.</small></div> :
                <div className="cart-lines">{Object.entries(cart).map(([id, q]) => { const p = PRODUCTS.find((item) => item.id === id)!; return <div className="cart-line" key={id}><span className="cart-emoji">{p.emoji}</span><div className="cart-product"><strong>{p.name}</strong><small>{money(p.price)} each</small><div className="quantity"><button onClick={() => change(id, -1)} aria-label={"Remove one " + p.name}>−</button><span>{q}</span><button onClick={() => change(id, 1)} aria-label={"Add one " + p.name}>+</button></div></div><strong>{money(p.price * q)}</strong></div>; })}</div>}
              <div className="cart-total"><span>Subtotal</span><strong>{money(total)}</strong></div>
              <div className="muted-total">Taxes and delivery calculated by merchant in a real checkout.</div>
              <button className="checkout-button" disabled={!count} onClick={() => setCheckoutOpen(true)}>Continue to checkout <span>→</span></button>
              <small className="cart-safe">Sandbox only · no real charge</small>
            </section>
          </aside>
        </section>
      )}

      <footer className="demo-footer"><span>ALKEBU · COMMERCE WITHOUT BORDERS</span><span>Fiber-powered payment flow · simulated in this demo</span><a href="/">Return to homepage ↑</a></footer>

      {checkoutOpen && !ordered && <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setCheckoutOpen(false); }}>
        <section className="checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
          <button className="modal-close" onClick={() => setCheckoutOpen(false)} aria-label="Close checkout">×</button>
          <div className="demo-kicker">SANDBOX CHECKOUT</div><h2 id="checkout-title">Almost yours.</h2>
          <p>Enter sample details to create a demo order. No email is sent and no payment is taken.</p>
          <div className="checkout-summary"><span>{count} item(s)</span><strong>{money(total)}</strong></div>
          <form onSubmit={placeOrder}>
            <label>Your name<input required value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Alex Morgan" /></label>
            <label>Email address<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alex@example.com" /></label>
            <button className="demo-primary" type="submit">Create sample order · {money(total)}</button>
          </form>
          <small className="fine-print">This is a simulated checkout. It does not connect to a live payment provider or create a production order.</small>
        </section>
      </div>}
    </main>
  );
}
