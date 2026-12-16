"use client";

import { useEffect, useRef, useState } from "react";
import "./landing.css";

const PRODUCTS = [
  { id: "bottle", name: "Everyday Carry Bottle", price: 24, emoji: "🥤", stock: 18 },
  { id: "phones", name: "Studio Wireless Headphones", price: 89, emoji: "🎧", stock: 7 },
  { id: "coffee", name: "Organic Coffee Blend", price: 16, emoji: "☕", stock: 32 },
];
const usd = (n: number) => `${n.toFixed(2)} USD`;
const find = (id: string) => PRODUCTS.find((p) => p.id === id)!;

type View = "customer" | "merchant";
type Stage = "shop" | "confirm" | "invoice" | "paid";
type Msg = { who: "bot" | "me"; kind: "text" | "products" | "cart" | "confirm" | "invoice" | "step"; lines?: string[]; code?: string; total?: number };

const t = (...lines: string[]): Msg => ({ who: "bot", kind: "text", lines });
const START: Record<View, Msg[]> = {
  customer: [t("Hi! Welcome to Northstar Market. Tap a suggestion below or type a message.")],
  merchant: [t("Merchant assistant ready. Ask about sales, stock or orders. All figures here are sample data.")],
};
const INTENTS: Record<View, Array<[RegExp, string]>> = {
  customer: [[/product|show|catalog|menu|buy/i, "browse"], [/cart|basket/i, "cart"], [/order|checkout|pay/i, "checkout"]],
  merchant: [[/sale|revenue|today/i, "sales"], [/stock|inventory|low/i, "stock"], [/unpaid|pending|owe/i, "unpaid"]],
};

export default function Home() {
  const [view, setView] = useState<View>("customer");
  const [msgs, setMsgs] = useState<Msg[]>(START.customer);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [stage, setStage] = useState<Stage>("shop");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const chat = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const total = Object.entries(cart).reduce((s, [id, q]) => s + find(id).price * q, 0);

  useEffect(() => { chat.current?.scrollTo({ top: chat.current.scrollHeight }); }, [msgs, busy]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    const root = document.querySelector(".lp");
    root?.classList.add("lp-js");
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))), { threshold: 0.15 });
    document.querySelectorAll(".lp-rv").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  function bot(list: Msg[], delay = 600) {
    setBusy(true);
    list.forEach((m, i) =>
      timers.current.push(window.setTimeout(() => {
        setMsgs((c) => [...c, m]);
        if (i === list.length - 1) setBusy(false);
      }, delay * (i + 1))),
    );
  }
  const me = (text: string) => setMsgs((c) => [...c, { who: "me", kind: "text", lines: [text] }]);

  function reset(v: View) {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setView(v); setMsgs(START[v]); setCart({}); setStage("shop"); setCode(""); setBusy(false); setInput("");
  }

  function go(intent: string) {
    if (busy) return;
    if (intent.startsWith("add:")) {
      const p = find(intent.slice(4));
      const next = (cart[p.id] ?? 0) + 1;
      me(`Add ${p.name}`);
      if (next > p.stock) return bot([t(`Only ${p.stock} in stock.`)]);
      setCart({ ...cart, [p.id]: next });
      return bot([t(`Added ${p.name}. Anything else?`)]);
    }
    switch (intent) {
      case "browse": me("Show me your products"); return bot([t("Here is what is in stock today:"), { who: "bot", kind: "products" }]);
      case "cart": me("What is in my cart?"); return bot([count ? { who: "bot", kind: "cart" } : t("Your cart is empty. Add something first.")]);
      case "checkout":
        me("I would like to order");
        if (!count) return bot([t("Your cart is empty. Add something first.")]);
        setStage("confirm");
        return bot([{ who: "bot", kind: "confirm" }]);
      case "confirm": {
        const c = "ALK-" + Math.random().toString(36).slice(2, 6).toUpperCase();
        me("Confirm order"); setCode(c); setStage("invoice");
        return bot([t(`Order ${c} placed.`), { who: "bot", kind: "invoice", code: c, total }]);
      }
      case "cancel": me("Not yet"); setStage("shop"); return bot([t("No problem. Nothing was ordered.")]);
      case "simulate":
        setStage("paid");
        return bot(
          ["Fiber node reports the invoice as paid", "Backend checks amount, asset and recipient", "Order marked paid and stock updated", "Receipt sent to you"].map((s) => ({ who: "bot" as const, kind: "step" as const, lines: [s] })),
          750,
        );
      case "track": me("Where is my order?"); return bot([t(`Order ${code} is paid and being prepared. (Sample status)`)]);
      case "reset": return reset("customer");
      case "sales": me("Show today's sales"); return bot([t("Today (sample data): 7 paid orders, 412.00 USD.", "2 orders are waiting for payment.")]);
      case "stock": me("Which products are almost out of stock?"); return bot([t("Low stock (sample data):", "Studio Wireless Headphones: 2 left", "Everyday Carry Bottle: 3 left")]);
      case "unpaid": me("Show unpaid orders"); return bot([t("Unpaid (sample data):", "ALK-4M9X, 58.00 USD, invoice open", "ALK-R2TK, 16.00 USD, invoice open")]);
    }
  }

  function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    const hit = INTENTS[view].find(([re]) => re.test(text));
    if (hit && !(hit[1] === "checkout" && stage !== "shop")) return go(hit[1]);
    me(text);
    bot([t(view === "customer" ? "In this preview I understand: products, cart, order." : "In this preview I understand: sales, stock, unpaid.")]);
  }

  const chips: Array<[string, string]> =
    view === "merchant" ? [["Today's sales", "sales"], ["Low stock", "stock"], ["Unpaid orders", "unpaid"]]
    : stage === "confirm" ? [["Confirm order", "confirm"], ["Not yet", "cancel"]]
    : stage === "invoice" ? [["Simulate: payment arrives", "simulate"]]
    : stage === "paid" ? [["Track my order", "track"], ["Start over", "reset"]]
    : [["Show products", "browse"], ["View cart", "cart"], ["Checkout", "checkout"]];

  function render(m: Msg, i: number) {
    const cls = `lp-b ${m.who}`;
    if (m.kind === "text") return <div key={i} className={cls}>{m.lines!.map((l, j) => <p key={j}>{l}</p>)}</div>;
    if (m.kind === "step") return <div key={i} className={cls}><p>✓ {m.lines![0]}</p></div>;
    if (m.kind === "products")
      return (
        <div key={i} className={`${cls} wide`}>
          {PRODUCTS.map((p) => (
            <div className="lp-row" key={p.id}>
              <span>{p.emoji}</span><div><b>{p.name}</b><small>{usd(p.price)} · {p.stock} in stock</small></div>
              <button className="lp-add" disabled={busy} onClick={() => go("add:" + p.id)}>Add</button>
            </div>
          ))}
        </div>
      );
    if (m.kind === "cart" || m.kind === "confirm")
      return (
        <div key={i} className={`${cls} wide`}>
          <p><b>{m.kind === "confirm" ? "Please confirm your order:" : "Your cart"}</b></p>
          {Object.entries(cart).map(([id, q]) => <p key={id}>{q} × {find(id).name}: {usd(find(id).price * q)}</p>)}
          <p><b>Total: {usd(total)}</b></p>
        </div>
      );
    return (
      <div key={i} className={`${cls} wide`}>
        <div className="lp-inv">
          <p><b>Order {m.code}</b> · {usd(m.total ?? 0)}</p>
          <span className={`lp-pill${stage === "paid" ? " ok" : ""}`}>{stage === "paid" ? "PAID (SIMULATED)" : "AWAITING PAYMENT"}</span>
          <p className="lp-fine">Preview only: no real invoice or payment exists. In the live flow an order becomes paid only after the backend verifies the invoice with the Fiber node. A screenshot or redirect never counts.</p>
        </div>
      </div>
    );
  }

  return (
    <main className="lp">
      <header className="lp-nav">
        <div>
          <a className="lp-brand" href="#top" aria-label="ALKEBU home"><img src="/brand/alkebu-logo-dark.svg" alt="ALKEBU" /></a>
          <nav className="lp-links"><a href="#how">How it works</a><a href="#design">Design</a><a href="#status">Status</a></nav>
          <a className="lp-btn pri sm" href="/simulator">Try the simulator ↗</a>
        </div>
      </header>

      <section className="lp-hero" id="top">
        <div>
          <div className="lp-eyebrow"><i />THE NEXT INTERFACE FOR COMMERCE</div>
          <h1>Great commerce starts with a <em>conversation.</em></h1>
          <p className="lp-sub">Customers discover, order and pay inside the chats they already use. Merchants run the shop with plain messages. Fiber is the payment rail.</p>
          <div className="lp-actions">
            <a className="lp-btn pri" href="/sandbox">Launch Fiber sandbox ↗</a>
            <a className="lp-btn" href="/merchant">Merchant sign-in</a>
            <a className="lp-btn" href="/buyer">Buyer sign-in</a>
          </div>
          <p className="lp-note">The chat on the right is a scripted preview with sample data. It makes no real orders and no real payments.</p>
        </div>

        <div className="lp-demo">
          <div className="lp-tabs" role="tablist" aria-label="Preview as">
            {(["customer", "merchant"] as View[]).map((v) => (
              <button key={v} role="tab" aria-selected={view === v} className={view === v ? "on" : ""} onClick={() => reset(v)}>{v === "customer" ? "Customer view" : "Merchant view"}</button>
            ))}
          </div>
          <div className="lp-phone">
            <div className="lp-head">
              <span className="lp-av">{view === "customer" ? "N" : "M"}</span>
              <div><b>{view === "customer" ? "Northstar Market" : "Store assistant"}</b><small>{view === "customer" ? "Business account" : "Staff only"}</small></div>
              <span className="lp-tag">PREVIEW</span>
            </div>
            <div className="lp-chat" ref={chat} aria-live="polite">
              {msgs.map(render)}
              {busy && <div className="lp-typing" aria-label="Typing"><i /><i /><i /></div>}
            </div>
            <div className="lp-chips">
              {chips.map(([label, intent]) => <button key={intent} className="lp-chip" disabled={busy} onClick={() => go(intent)}>{label}</button>)}
            </div>
            <form className="lp-form" onSubmit={send}>
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type a message" aria-label="Message" maxLength={120} />
              <button aria-label="Send">➤</button>
            </form>
          </div>
        </div>
      </section>

      <section className="lp-sec" id="how">
        <div className="lp-kick lp-rv">A NEW WAY TO BUY</div>
        <h2 className="lp-rv">From hello to <em>order confirmed.</em></h2>
        <div className="lp-g3">
          {[["01", "Discover", "Browse the catalogue, search and ask questions in natural language."],
            ["02", "Order", "Build a cart, review the exact total and confirm with a tap. Nothing is placed without it."],
            ["03", "Pay", "Receive a Fiber invoice. The order is marked paid only after the backend verifies it."]].map(([n, h, p]) => (
            <article className="lp-card lp-rv" key={n}><span>{n}</span><h3>{h}</h3><p>{p}</p></article>
          ))}
        </div>
      </section>

      <section className="lp-sec" id="design">
        <div className="lp-kick lp-rv">HOW IT IS DESIGNED</div>
        <h2 className="lp-rv">AI that acts, <em>software that verifies.</em></h2>
        <div className="lp-g3">
          {[["Verified payments", "Prices, stock and payment state come from the database and the Fiber node, never from the AI or the browser."],
            ["Tools, not guesses", "The assistant calls validated actions. Sensitive ones wait for an explicit confirmation."],
            ["Not tied to one place", "Currencies, languages and payment assets are configuration. Messaging channels plug into one core."]].map(([h, p]) => (
            <article className="lp-card lp-rv" key={h}><h3>{h}</h3><p>{p}</p></article>
          ))}
        </div>
      </section>

      <section className="lp-sec" id="status">
        <div className="lp-kick lp-rv">WHERE IT STANDS</div>
        <h2 className="lp-rv">Honest about <em>what works today.</em></h2>
        <div className="lp-g3">
          <article className="lp-card live lp-rv"><span>VERIFIED</span><h3>Fiber Testnet</h3>
            <ul><li>Node info request</li><li>Real Testnet invoice creation</li><li>Invoice lookup, status reported as Open</li></ul></article>
          <article className="lp-card lp-rv"><span>SANDBOX</span><h3>Interactive demo</h3>
            <ul><li>Sample catalogue and cart</li><li>Demo-only orders</li><li>No real charge, no settlement claimed</li></ul></article>
          <article className="lp-card lp-rv"><span>IN PROGRESS</span><h3>Next</h3>
            <ul><li>Channel opening and settlement on Testnet</li><li>Live messaging channel</li><li>Merchant operations by message</li></ul></article>
        </div>
      </section>

      <section className="lp-cta lp-rv">
        <div><h2>Take ALKEBU for a spin.</h2><p>Try the buyer and merchant conversations, discover offers and request a booking.</p></div>
        <a className="lp-btn pri" href="/simulator">Launch public simulator ↗</a>
      </section>

      <footer className="lp-foot"><a className="lp-brand" href="#top" aria-label="ALKEBU home"><img src="/brand/alkebu-logo-dark.svg" alt="ALKEBU" /></a><span>Commerce Without Borders.</span><span>Fiber Testnet only. Not for real funds.</span></footer>
    </main>
  );
}