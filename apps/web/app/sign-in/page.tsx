"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import "./sign-in.css";

export default function SignInPage() {
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = phone.trim();
    if (!normalized) {
      setMessage("Enter your WhatsApp number, including the country code.");
      return;
    }
    setMessage("WhatsApp verification is not connected yet. No code has been sent and no account has been signed in. You can still explore the demo.");
  }

  return (
    <main className="wa-auth">
      <header className="wa-nav">
        <Link href="/" className="wa-brand"><span>A</span> ALKEBU</Link>
        <Link href="/simulator" className="wa-demo-link">Try demo ↗</Link>
      </header>
      <section className="wa-card">
        <div className="wa-icon" aria-hidden="true">◉</div>
        <p className="wa-eyebrow">WELCOME TO ALKEBU</p>
        <h1>Sign in with<br /><em>WhatsApp.</em></h1>
        <p className="wa-intro">Use the WhatsApp number you want associated with your ALKEBU account. We will use it to verify your sign-in when verification is available.</p>
        <form onSubmit={submit}>
          <label htmlFor="whatsapp-number">WhatsApp phone number</label>
          <input id="whatsapp-number" type="tel" inputMode="tel" autoComplete="tel" placeholder="+254 7XX XXX XXX" value={phone} onChange={event => { setPhone(event.target.value); setMessage(""); }} required />
          <button type="submit">Continue with WhatsApp <span>→</span></button>
        </form>
        {message && <p className="wa-message" role="status">{message}</p>}
        <p className="wa-disclaimer">WhatsApp one-time-code verification is not active yet. This page does not send messages or create a session.</p>
        <div className="wa-divider"><span>OR</span></div>
        <Link className="wa-demo-button" href="/simulator">Explore the demo without signing in</Link>
        <Link className="wa-home" href="/">← Back to ALKEBU</Link>
      </section>
      <footer className="wa-footer">ALKEBU · Commerce Without Borders</footer>
    </main>
  );
}
