"use client";

import { useEffect, useState } from "react";

type Wallet = {
  id: string;
  ownerType: "buyer" | "merchant";
  network: "testnet" | "mainnet";
  walletPublicKey: string;
  fiberNodePublicKey: string | null;
  walletAddress: string | null;
  fiberTenantId: string | null;
  fiberInvoicePublicKey: string | null;
  fiberTenantExpiresAt: number | string | null;
  fiberRegisteredAt: string | null;
  status: "provisioning" | "active" | "suspended" | "recovery_required";
  createdAt: string;
};
type Transaction = {
  id: string;
  direction: "inbound" | "outbound";
  status: string;
  amountShannons: string;
  assetId: string;
  description: string | null;
  createdAt: string;
  settledAt: string | null;
};

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function WalletPortal({ role }: { role: "buyer" | "merchant" }) {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const token = sessionStorage.getItem("alkebu_access_token");
      const savedRole = sessionStorage.getItem("alkebu_account_role");
      if (!token || (savedRole && savedRole !== role)) {
        window.location.replace(role === "buyer" ? "/buyer" : "/merchant");
        return;
      }
      const base = role === "buyer" ? "/api/v1/buyer/wallets" : "/api/v1/wallets";
      try {
        const response = await fetch(API + base + "/me", { headers: { Authorization: "Bearer " + token } });
        if (response.status === 404) {
          if (!cancelled) setMissing(true);
          return;
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Unable to load wallet.");
        if (cancelled) return;
        setWallet(data.wallet);
        const txResponse = await fetch(API + base + "/me/transactions?limit=25", { headers: { Authorization: "Bearer " + token } });
        if (txResponse.ok) {
          const txData = await txResponse.json();
          if (!cancelled) setTransactions(txData.transactions ?? []);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to load wallet.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [role]);

  function signOut() {
    sessionStorage.removeItem("alkebu_access_token");
    sessionStorage.removeItem("alkebu_account_role");
    window.location.replace(role === "buyer" ? "/buyer" : "/merchant");
  }

  return (
    <main className="wallet-shell">
      <nav className="wallet-nav">
        <a className="merchant-auth-brand" href="/"><span>✳</span> ALKEBU</a>
        <div>{role === "merchant" ? <a className="wallet-workspace-link" href="/merchant/dashboard">Merchant workspace</a> : null}<span className="wallet-role">{role.toUpperCase()} WALLET</span><button onClick={signOut}>Sign out</button></div>
      </nav>
      <section className="wallet-content">
        <div className="wallet-kicker">YOUR PERSONAL FIBER WALLET</div>
        <h1>Your money.<br /><em>Your keys.</em></h1>
        <p className="wallet-intro">A separate wallet identity for every ALKEBU buyer and merchant. Your private signing keys belong on your device, never in ALKEBU's database.</p>
        {loading ? <div className="wallet-panel">Loading your wallet…</div> : null}
        {error ? <div className="merchant-auth-error" role="alert">{error}</div> : null}
        {!loading && missing ? (
          <section className="wallet-panel">
            <span className="wallet-status">NOT PROVISIONED</span>
            <h2>Your wallet is not connected yet.</h2>
            <p>Your ALKEBU account is verified. The secure Fiber wallet signer and Hosted LSP registration are the next setup steps. We will not create a placeholder balance or claim that a wallet is funded.</p>
            <div className="wallet-steps">
              <div><b>01</b><span>Generate your wallet identity locally</span></div>
              <div><b>02</b><span>Back up your signing and recovery state</span></div>
              <div><b>03</b><span>Register your own Hosted LSP tenant</span></div>
              <div><b>04</b><span>Open and fund your private Fiber channel</span></div>
            </div>
          </section>
        ) : null}
        {!loading && wallet ? (
          <>
            <section className="wallet-overview">
              <div><span>WALLET STATUS</span><strong>{wallet.status.replace("_", " ").toUpperCase()}</strong></div>
              <div><span>NETWORK</span><strong>{wallet.network.toUpperCase()}</strong></div>
              <div><span>AVAILABLE BALANCE</span><strong>Not yet verified</strong></div>
            </section>
            <section className="wallet-panel">
              <h2>Hosted Fiber connection</h2>
              {wallet.fiberTenantId ? (
                <>
                  <span className="wallet-status">TENANT REGISTERED</span>
                  <p className="wallet-mono">{wallet.fiberTenantId}</p>
                  <small>Hosted LSP tenant ID · public account metadata</small>
                  {wallet.fiberInvoicePublicKey ? <p className="wallet-mono">{wallet.fiberInvoicePublicKey}</p> : null}
                  <small>Invoice public key · not a payment invoice</small>
                  {wallet.fiberRegisteredAt ? <p>Registered {new Date(wallet.fiberRegisteredAt).toLocaleString()}</p> : null}
                  {wallet.fiberTenantExpiresAt ? <p>Tenant session expires {new Date(wallet.fiberTenantExpiresAt).toLocaleString()}</p> : null}
                </>
              ) : (
                <p>Your account wallet identity is registered, but Hosted Fiber tenant registration has not been completed.</p>
              )}
            </section>
            <section className="wallet-panel">
              <h2>Wallet identity</h2>
              <p className="wallet-mono">{wallet.walletPublicKey}</p>
              <small>Public key · safe to share. This registration alone does not prove an LSP tenant or active channel.</small>
              {wallet.walletAddress ? <p className="wallet-mono">{wallet.walletAddress}</p> : null}
            </section>
            <section className="wallet-panel">
              <h2>Recent activity</h2>
              {transactions.length ? transactions.map((tx) => (
                <div className="wallet-tx" key={tx.id}>
                  <div><b>{tx.direction === "inbound" ? "Received" : "Sent"}</b><small>{tx.description ?? tx.assetId} · {new Date(tx.createdAt).toLocaleString()}</small></div>
                  <span>{tx.amountShannons} shannons</span><i>{tx.status}</i>
                </div>
              )) : <p>No verified transactions recorded yet.</p>}
            </section>
          </>
        ) : null}
        <p className="wallet-disclaimer">Testnet only. No deposits, withdrawals or payments are enabled from this screen yet. Never share your recovery phrase or private key with anyone.</p>
      </section>
    </main>
  );
}
