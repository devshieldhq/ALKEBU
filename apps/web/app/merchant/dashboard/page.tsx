"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

type Merchant = { id: string; displayName: string; whatsappNumber: string };
type Store = { id: string; name: string; slug: string; base_currency: string };

export default function MerchantDashboardPage() {
  const router = useRouter();
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [stores, setStores] = useState<Store[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const token = sessionStorage.getItem("alkebu_access_token");
    if (!token) { router.replace("/merchant"); return; }
    const response = await fetch(API + "/api/v1/auth/me", { headers: { Authorization: "Bearer " + token } });
    if (!response.ok) {
      sessionStorage.removeItem("alkebu_access_token");
      router.replace("/merchant");
      return;
    }
    const data = await response.json();
    setMerchant(data.merchant);
  }

  useEffect(() => {
    load().catch(() => setError("Could not load your merchant account.")).finally(() => setBusy(false));
  }, []);

  async function createStore(event: FormEvent) {
    event.preventDefault();
    const token = sessionStorage.getItem("alkebu_access_token");
    if (!token) { router.replace("/merchant"); return; }
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch(API + "/api/v1/stores", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ name, slug, baseCurrency: currency }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not create your store.");
      setStores((current) => [...current, data.store]);
      setMessage("Your store has been created.");
      setName(""); setSlug("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create your store.");
    } finally { setSaving(false); }
  }

  if (busy) return <main className="merchant-dash-shell"><p>Loading your workspace…</p></main>;

  return (
    <main className="merchant-dash-shell">
      <nav className="merchant-auth-nav">
        <a className="merchant-auth-brand" href="/"><span>✳</span> ALKEBU</a>
        <button className="merchant-signout" onClick={() => { sessionStorage.removeItem("alkebu_access_token"); router.replace("/merchant"); }}>Sign out</button>
      </nav>
      <section className="merchant-dash-content">
        <div className="merchant-auth-kicker">MERCHANT WORKSPACE</div>
        <h1>Welcome, {merchant?.displayName ?? "merchant"}.</h1>
        <p className="merchant-dash-subtitle">Signed in with WhatsApp · {merchant?.whatsappNumber}</p>
        <div className="merchant-dash-panel">
          <div className="merchant-auth-kicker">YOUR STORES</div>
          <h2>Start selling with ALKEBU.</h2>
          <p>Create your first storefront. You can add products and connect payments next.</p>
          {stores.map((store) => <div className="merchant-store-row" key={store.id}><strong>{store.name}</strong><span>/{store.slug} · {store.base_currency}</span></div>)}
          <form onSubmit={createStore}>
            <label htmlFor="store-name">Store name</label>
            <input id="store-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Northstar Market" required minLength={2} maxLength={100} />
            <label htmlFor="store-slug">Store URL name</label>
            <input id="store-slug" value={slug} onChange={(event) => setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} placeholder="northstar-market" required minLength={3} maxLength={60} />
            <label htmlFor="store-currency">Store base currency (ISO 4217)</label>
            <input id="store-currency" value={currency} onChange={(event) => setCurrency(event.target.value.toUpperCase().slice(0, 3))} placeholder="USD" required minLength={3} maxLength={3} />
            <button className="merchant-auth-submit" disabled={saving}>{saving ? "Creating store…" : "Create my store →"}</button>
          </form>
          {error && <div className="merchant-auth-error" role="alert">{error}</div>}
          {message && <div className="merchant-auth-success">{message}</div>}
        </div>
      </section>
    </main>
  );
}
