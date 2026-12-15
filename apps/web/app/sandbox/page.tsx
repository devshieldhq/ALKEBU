"use client";

import { useCallback, useEffect, useState } from "react";
import "./sandbox.css";

const API = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:4000";
const ITEMS = [
  { id: "coffee", name: "Market coffee sample", detail: "A tiny testnet invoice", amount: "1000" },
  { id: "bottle", name: "Everyday bottle sample", detail: "A small testnet invoice", amount: "2500" },
  { id: "headphones", name: "Studio audio sample", detail: "A larger testnet invoice", amount: "5000" },
];

type NodeState = { status: "checking" | "connected" | "offline"; version?: string; peers?: string; error?: string };
type Invoice = { invoiceAddress: string; paymentHash: string; amountShannons: string; currency: string; status: string; expiresAt: string };

export default function FiberSandboxPage() {
  const [node, setNode] = useState<NodeState>({ status: "checking" });
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [paymentStatus, setPaymentStatus] = useState("NOT CREATED");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const checkNode = useCallback(async () => {
    setNode({ status: "checking" });
    try {
      const response = await fetch(API + "/api/v1/sandbox/fiber/status", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Fiber node is unavailable.");
      setNode({ status: "connected", version: data.node?.version, peers: String(data.node?.peersCount ?? "0") });
    } catch (e) {
      setNode({ status: "offline", error: e instanceof Error ? e.message : "Could not reach the local API." });
    }
  }, []);

  useEffect(() => { void checkNode(); }, [checkNode]);

  async function createInvoice(item: typeof ITEMS[number]) {
    setBusy(true);
    setError("");
    setNotice("");
    setInvoice(null);
    setPaymentStatus("CREATING");
    try {
      const response = await fetch(API + "/api/v1/sandbox/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountShannons: item.amount, description: "ALKEBU sandbox: " + item.name }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Invoice creation failed.");
      setInvoice(data);
      setPaymentStatus(data.status || "AWAITING_PAYMENT");
      setNotice("Fiber returned a real testnet invoice. No payment is marked complete yet.");
    } catch (e) {
      setPaymentStatus("NOT CREATED");
      setError(e instanceof Error ? e.message : "Invoice creation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyInvoice() {
    if (!invoice) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(API + "/api/v1/sandbox/invoices/" + encodeURIComponent(invoice.paymentHash), { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not verify invoice.");
      setPaymentStatus(data.status);
      setNotice(data.status === "Paid" ? "Fiber node confirms this invoice is paid." : "Fiber node checked the invoice. It is not paid yet.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  }

  async function copyInvoice() {
    if (!invoice) return;
    try {
      await navigator.clipboard.writeText(invoice.invoiceAddress);
      setNotice("Fiber invoice copied.");
    } catch {
      setError("Clipboard access was blocked. Select and copy the invoice text instead.");
    }
  }

  const paid = paymentStatus.toLowerCase() === "paid";

  return (
    <main className="fiber-sandbox">
      <header className="fs-nav">
        <a href="/" className="fs-brand"><span>A</span> ALKEBU</a>
        <div><a href="/marketplace">Explore marketplace</a><a href="/demo">Open simulated demo</a><a href="/">Back to home</a></div>
      </header>
      <section className="fs-hero">
        <p className="fs-kicker">LIVE FIBER TESTNET · SANDBOX</p>
        <h1>From checkout to <em>on-chain proof.</em></h1>
        <p>Create a real Fiber testnet invoice, then ask the Fiber node to verify its payment status. This sandbox uses testnet only and does not charge real money.</p>
        <div className={"fs-node " + node.status}>
          <span className="fs-dot" />
          <div><strong>{node.status === "connected" ? "Fiber node connected" : node.status === "checking" ? "Checking local Fiber node…" : "Fiber node unavailable"}</strong>
            <small>{node.status === "connected" ? "Testnet · version " + (node.version || "unknown") + " · peers " + (node.peers || "0") : node.error || "Waiting for local API."}</small>
          </div>
          <button onClick={() => void checkNode()} disabled={node.status === "checking"}>Refresh</button>
        </div>
      </section>

      <section className="fs-layout">
        <div className="fs-panel">
          <div className="fs-panel-head"><div><p className="fs-kicker">SAMPLE CATALOGUE</p><h2>Choose a test purchase</h2></div><span>CKB TESTNET</span></div>
          <div className="fs-items">
            {ITEMS.map((item, index) => <article className="fs-item" key={item.id}>
              <div className="fs-emoji">{["☕", "🥤", "🎧"][index]}</div>
              <div className="fs-item-copy"><h3>{item.name}</h3><p>{item.detail}</p><strong>{Number(item.amount).toLocaleString()} shannons</strong></div>
              <button onClick={() => void createInvoice(item)} disabled={busy || node.status !== "connected"}>{busy ? "Working…" : "Create invoice"}</button>
            </article>)}
          </div>
          <p className="fs-footnote">These are test values, not market prices. Invoice creation is real; the sample catalogue and cart are not a merchant order.</p>
        </div>

        <aside className="fs-panel fs-payment">
          <p className="fs-kicker">PAYMENT VERIFICATION</p>
          <h2>Fiber invoice</h2>
          {!invoice ? <div className="fs-empty"><span>↗</span><strong>No invoice yet</strong><p>Choose a sample purchase to request an invoice from your connected Fiber node.</p></div> : <>
            <div className={"fs-status " + (paid ? "paid" : "")}><span>{paid ? "✓" : "◷"}</span><div><small>NODE REPORTED STATUS</small><strong>{paymentStatus.toUpperCase()}</strong></div></div>
            <div className="fs-data"><small>Invoice amount</small><strong>{Number(invoice.amountShannons).toLocaleString()} shannons · {invoice.currency}</strong></div>
            <div className="fs-data"><small>Payment hash</small><code>{invoice.paymentHash}</code></div>
            <div className="fs-data"><small>Invoice address</small><textarea readOnly value={invoice.invoiceAddress} rows={4} /></div>
            <div className="fs-actions"><button className="fs-secondary" onClick={() => void copyInvoice()}>Copy invoice</button><button onClick={() => void verifyInvoice()} disabled={busy}>{busy ? "Checking…" : "Verify payment"}</button></div>
            <p className="fs-footnote">Only a Paid status returned by Fiber is treated as payment confirmation. An open invoice is not a successful payment.</p>
          </>}
          {notice && <p className="fs-notice">{notice}</p>}
          {error && <p className="fs-error">{error}</p>}
        </aside>
      </section>
      <footer className="fs-footer">ALKEBU · Commerce Without Borders · Testnet only</footer>
    </main>
  );
}
