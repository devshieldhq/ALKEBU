"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function BuyerLoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function requestCode(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const response = await fetch(API + "/api/v1/auth/whatsapp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.trim(), role: "buyer" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not send your code.");
      setChallengeId(data.challengeId); setStep("code");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your code.");
    } finally { setBusy(false); }
  }

  async function verifyCode(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const response = await fetch(API + "/api/v1/auth/whatsapp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId, code: code.trim(), ...(displayName.trim() ? { displayName: displayName.trim() } : {}) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Code verification failed.");
      if (!data.buyer || !data.token) throw new Error("The server did not return a buyer session.");
      sessionStorage.setItem("alkebu_access_token", data.token);
      sessionStorage.setItem("alkebu_account_role", "buyer");
      router.push("/buyer/wallet");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Code verification failed.");
    } finally { setBusy(false); }
  }

  return (
    <main className="merchant-auth-shell">
      <nav className="merchant-auth-nav">
        <a className="merchant-auth-brand" href="/"><span>✳</span> ALKEBU</a>
        <a href="/">Back to home ↗</a>
      </nav>
      <section className="merchant-auth-card">
        <div className="merchant-auth-kicker">BUYER ACCESS · PASSWORDLESS</div>
        <div className="merchant-auth-icon">↗</div>
        <h1>{step === "phone" ? "Your world. One conversation." : "Check your WhatsApp."}</h1>
        <p>{step === "phone"
          ? "Sign in or create your buyer account with your WhatsApp number. Your wallet identity will belong to you."
          : "We sent a six-digit code to " + phone + ". Enter it below to continue."}</p>
        {step === "phone" ? (
          <form onSubmit={requestCode}>
            <label htmlFor="buyer-phone">WhatsApp number</label>
            <input id="buyer-phone" type="tel" autoComplete="tel" placeholder="+254712345678" value={phone} onChange={(event) => setPhone(event.target.value)} required />
            <small>Include + and your country calling code.</small>
            <button className="merchant-auth-submit" disabled={busy || !phone.trim()}>{busy ? "Sending code…" : "Continue with WhatsApp →"}</button>
          </form>
        ) : (
          <form onSubmit={verifyCode}>
            <label htmlFor="buyer-code">6-digit verification code</label>
            <input id="buyer-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} required />
            <label htmlFor="buyer-name">Your name <span>(optional)</span></label>
            <input id="buyer-name" type="text" autoComplete="name" placeholder="How should we address you?" value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
            <button className="merchant-auth-submit" disabled={busy || code.length !== 6}>{busy ? "Verifying…" : "Verify and open wallet →"}</button>
            <button className="merchant-auth-back" type="button" onClick={() => { setStep("phone"); setCode(""); setError(""); }}>Use a different number</button>
          </form>
        )}
        {error && <div className="merchant-auth-error" role="alert">{error}</div>}
        <div className="merchant-auth-foot">Your buyer account and merchant accounts are separate identities.</div>
      </section>
      <footer className="merchant-auth-footer">ALKEBU · COMMERCE WITHOUT BORDERS</footer>
    </main>
  );
}
