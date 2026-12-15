"use client";

import { useEffect, useMemo, useState } from "react";

type Listing = { id: string; merchant: string; kind: string; title: string; description: string; price: number; area: string; emoji: string; image?: string; status: string };
type Chat = { id: number; from: "bot" | "you"; text: string };
const seed: Listing[] = [
  { id: "a1", merchant: "Amani Studio", kind: "Service", title: "Custom clothing & alterations", description: "Made-to-measure outfits, repairs and alterations. Message to discuss your design.", price: 35, area: "Nairobi, Kenya", emoji: "🧵", status: "Available" },
  { id: "a2", merchant: "Nomad Coffee", kind: "Product", title: "Single-origin coffee beans", description: "Freshly roasted 500g beans. Rich notes of chocolate and citrus.", price: 18, area: "Worldwide shipping", emoji: "☕", status: "Available" },
  { id: "a3", merchant: "CityRide", kind: "Ride", title: "Local car ride", description: "Reliable city trips. Share your pickup and destination to arrange a ride.", price: 12, area: "Nairobi, Kenya", emoji: "🚗", status: "Available" },
];
const money = (n: number) => `₣ ${n.toFixed(2)} CKB`;
const base: React.CSSProperties = { minHeight: "100vh", background: "#07130f", color: "#edf6ee", fontFamily: "Inter,system-ui,sans-serif" };
const panel: React.CSSProperties = { background: "#10221b", border: "1px solid #244335", borderRadius: 18 };
const field: React.CSSProperties = { width: "100%", padding: "13px 14px", borderRadius: 10, border: "1px solid #31513f", background: "#091a13", color: "#edf6ee", outline: "none", fontSize: 13 };
const btn: React.CSSProperties = { border: 0, borderRadius: 10, padding: "12px 16px", background: "#b8f36b", color: "#12200e", fontWeight: 800, cursor: "pointer", fontSize: 12 };

export default function SimulatorPage() {
  const [role, setRole] = useState<"buyer" | "merchant" | "">("");
  const [name, setName] = useState("");
  const [listings, setListings] = useState<Listing[]>(seed);
  const [chats, setChats] = useState<Chat[]>([{ id: 1, from: "bot", text: "Welcome to ALKEBU. I can help you discover services, products and rides anywhere. First, are you here as a buyer or a merchant?" }]);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("");
  const [kind, setKind] = useState("Product");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("10");
  const [serviceArea, setServiceArea] = useState("");
  const [image, setImage] = useState("");
  const [selected, setSelected] = useState<Listing | null>(null);
  const [booking, setBooking] = useState<{ id: string; listing: Listing; status: string } | null>(null);
  const [notice, setNotice] = useState("");
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("alkebu-simulator-listings");
      if (saved) setListings([...seed, ...JSON.parse(saved)]);
    } catch {}
  }, []);
  const visible = useMemo(() => listings.filter(x => x.status === "Available" && (!search || [x.title, x.description, x.area, x.merchant, x.kind].join(" ").toLowerCase().includes(search.toLowerCase()))), [listings, search]);

  function say(text: string, reply: string) {
    setChats(old => [...old, { id: Date.now(), from: "you", text }, { id: Date.now() + 1, from: "bot", text: reply }]);
    setQuery("");
  }
  function chooseRole(next: "buyer" | "merchant") {
    setRole(next);
    say(next === "buyer" ? "I am a buyer" : "I am a merchant", next === "buyer"
      ? "Great. Tell me what you need, or browse the listings. You can share a location to find nearby options."
      : "Welcome, merchant. Add a product, service or ride below. Tell me what you offer, set your price and service area, then publish.");
  }
  function shareLocation() {
    if (!navigator.geolocation) { setNotice("Location is not supported by this browser. Enter your area manually."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(pos => {
      const value = `${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}`;
      setArea(value); setLocating(false); say("Share my location", `Location received (${value}). I will use it to prioritize nearby listings in this demo.`);
    }, () => { setLocating(false); setNotice("Location permission was not granted. You can type your city or area instead."); });
  }
  function sendMessage(e: React.FormEvent) {
    e.preventDefault(); const q = query.trim(); if (!q) return;
    const found = listings.filter(x => [x.title, x.description, x.area, x.kind].join(" ").toLowerCase().includes(q.toLowerCase()));
    if (role === "buyer") { setSearch(q); say(q, found.length ? `I found ${found.length} matching option(s). Take a look at the discovery list.` : "I couldn't find an exact match yet. Try a broader description or browse all available listings."); }
    else say(q, "Got it. Use the listing form to publish your offer. I can help buyers discover it by its description and service area.");
  }
  function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !serviceArea.trim() || Number(price) <= 0) return;
    const item: Listing = { id: "u" + Date.now(), merchant: name || "Your business", kind, title: title.trim(), description: description.trim(), price: Number(price), area: serviceArea.trim(), emoji: kind === "Ride" ? "🚙" : kind === "Service" ? "🛠️" : "📦", image, status: "Available" };
    const custom = [...listings.filter(x => !seed.some(s => s.id === x.id)), item];
    setListings([...seed, ...custom]);
    try { localStorage.setItem("alkebu-simulator-listings", JSON.stringify(custom)); } catch {}
    setTitle(""); setDescription(""); setPrice("10"); setServiceArea(""); setImage("");
    say("Publish my listing", `Your ${kind.toLowerCase()} “${item.title}” is now visible in this simulator. Buyers can discover it and request a booking.`);
    setNotice("Listing published in this browser simulator.");
  }
  function requestBooking(item: Listing) {
    const next = { id: "BK-" + Math.random().toString(36).slice(2, 7).toUpperCase(), listing: item, status: "Awaiting merchant" };
    setBooking(next); setSelected(item);
    say(`I want to book ${item.title}`, `Request ${next.id} sent to ${item.merchant}. In this sandbox, switch to Merchant to accept or decline it.`);
  }
  function updateBooking(status: string) {
    if (!booking) return;
    setBooking({ ...booking, status });
    say(status === "Accepted" ? "Accept booking" : "Decline booking", status === "Accepted" ? `Booking ${booking.id} accepted. A Fiber invoice preview is ready for ${money(booking.listing.price)}. No funds are being requested in this simulator.` : `Booking ${booking.id} declined. No payment was made.`);
  }
  function reset() {
    setRole(""); setName(""); setQuery(""); setSearch(""); setArea(""); setSelected(null); setBooking(null); setNotice("");
    setChats([{ id: Date.now(), from: "bot", text: "Welcome to ALKEBU. I can help you discover services, products and rides anywhere. First, are you here as a buyer or a merchant?" }]);
  }

  return <main style={base}>
    <header style={{ borderBottom: "1px solid #203d30", padding: "17px clamp(18px,5vw,70px)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
      <a href="/" style={{ fontWeight: 900, letterSpacing: ".12em", fontSize: 17 }}> <span style={{ color: "#b8f36b" }}>A</span> ALKEBU</a>
      <div style={{ display: "flex", gap: 18, alignItems: "center", fontSize: 11, color: "#a6b9aa" }}><span>● PUBLIC SIMULATOR</span><a href="/" style={{ color: "#d4e4d6" }}>Back to website ↗</a></div>
    </header>
    <section style={{ maxWidth: 1240, margin: "auto", padding: "42px clamp(16px,4vw,48px) 20px" }}>
      <div style={{ color: "#b8f36b", fontSize: 10, letterSpacing: ".18em", fontWeight: 800 }}>CONVERSATIONAL COMMERCE · SANDBOX</div>
      <h1 style={{ fontSize: "clamp(34px,5vw,58px)", lineHeight: 1.05, letterSpacing: "-.05em", margin: "13px 0" }}>Commerce starts with <span style={{ color: "#b8f36b", fontStyle: "italic" }}>hello.</span></h1>
      <p style={{ color: "#a7b8ac", maxWidth: 670, lineHeight: 1.7, fontSize: 13, margin: 0 }}>Experience the ALKEBU assistant before connecting a messaging channel. Register as a buyer or merchant, discover offers, publish listings and walk through a booking with a Fiber payment preview.</p>
      <div style={{ display: "inline-flex", marginTop: 17, border: "1px solid #4b633b", color: "#c5e8a5", borderRadius: 30, padding: "7px 11px", fontSize: 9, letterSpacing: ".1em" }}>DEMO DATA · NO REAL ORDERS OR PAYMENTS</div>
    </section>
    <section style={{ maxWidth: 1240, margin: "0 auto", padding: "12px clamp(16px,4vw,48px) 60px", display: "grid", gridTemplateColumns: "minmax(0,1.05fr) minmax(0,1fr)", gap: 18, alignItems: "start" }}>
      <div style={{ ...panel, overflow: "hidden" }}>
        <div style={{ padding: "17px 20px", borderBottom: "1px solid #244335", display: "flex", gap: 12, alignItems: "center" }}>
          <div style={{ width: 38, height: 38, borderRadius: "50%", background: "#b8f36b", color: "#15210f", display: "grid", placeItems: "center", fontWeight: 900 }}>A</div>
          <div><strong style={{ fontSize: 13 }}>ALKEBU assistant</strong><div style={{ color: "#91aa99", fontSize: 10, marginTop: 4 }}>● Online · simulator mode</div></div>
          <span style={{ marginLeft: "auto", fontSize: 9, color: "#b8f36b", letterSpacing: ".12em" }}>CHAT PREVIEW</span>
        </div>
        <div style={{ minHeight: 370, maxHeight: 470, overflowY: "auto", padding: 18, background: "#0b1b14", display: "flex", flexDirection: "column", gap: 10 }}>
          {chats.map(m => <div key={m.id} style={{ alignSelf: m.from === "you" ? "flex-end" : "flex-start", maxWidth: "86%", background: m.from === "you" ? "#244b32" : "#172b21", border: "1px solid #31523e", padding: "11px 13px", borderRadius: m.from === "you" ? "13px 4px 13px 13px" : "4px 13px 13px 13px", color: "#e4eee5", fontSize: 12, lineHeight: 1.6 }}>{m.text}</div>)}
        </div>
        {!role ? <div style={{ display: "flex", gap: 9, padding: 15 }}><button style={{ ...btn, flex: 1 }} onClick={() => chooseRole("buyer")}>I’m a buyer</button><button style={{ ...btn, flex: 1, background: "#203c2d", color: "#e4f1e5", border: "1px solid #42624a" }} onClick={() => chooseRole("merchant")}>I’m a merchant</button></div> :
          <form onSubmit={sendMessage} style={{ display: "flex", gap: 8, padding: 13, borderTop: "1px solid #244335" }}><input style={field} value={query} onChange={e => setQuery(e.target.value)} placeholder="Message ALKEBU..." /><button style={btn} aria-label="Send">➤</button></form>}
        <div style={{ padding: "0 16px 14px", color: "#82998a", fontSize: 9 }}>Scripted sandbox assistant. Conversations stay in this browser session.</div>
      </div>
      <div style={{ display: "grid", gap: 15 }}>
        {!role ? <div style={{ ...panel, padding: 22 }}><div style={{ color: "#b8f36b", fontSize: 10, letterSpacing: ".14em" }}>GET STARTED</div><h2 style={{ fontSize: 23, margin: "10px 0" }}>Who are you here as?</h2><p style={{ color: "#9db0a2", fontSize: 12, lineHeight: 1.7 }}>Choose your role in the conversation. Buyers can discover and book. Merchants can publish products, services or rides.</p></div> :
        <>
          <div style={{ ...panel, padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}><div><div style={{ color: "#b8f36b", fontSize: 9, letterSpacing: ".14em" }}>YOUR SIMULATED ACCOUNT</div><strong style={{ display: "block", marginTop: 7, fontSize: 14 }}>{role === "buyer" ? "Buyer account" : "Merchant account"}</strong></div><button onClick={() => { const next = role === "buyer" ? "merchant" : "buyer"; setRole(next); setChats(old => [...old, { id: Date.now(), from: "bot", text: next === "merchant" ? "Merchant view enabled. You can review and respond to the pending booking below." : "Buyer view enabled. Your booking status and Fiber preview are shown below." }]); }}>Switch role</button></div>
            <input style={{ ...field, marginTop: 13 }} value={name} onChange={e => setName(e.target.value)} placeholder={role === "buyer" ? "Your name (optional)" : "Business / merchant name"} />
          </div>
          {role === "merchant" ? <div style={{ ...panel, padding: 20 }}>
            <div style={{ color: "#b8f36b", fontSize: 9, letterSpacing: ".14em" }}>PUBLISH AN OFFER</div><h2 style={{ margin: "8px 0 16px", fontSize: 20 }}>What do you offer?</h2>
            <form onSubmit={publish} style={{ display: "grid", gap: 10 }}>
              <select style={field} value={kind} onChange={e => setKind(e.target.value)}><option>Product</option><option>Service</option><option>Ride</option></select>
              <input style={field} required value={title} onChange={e => setTitle(e.target.value)} placeholder="Listing title" />
              <textarea style={{ ...field, minHeight: 82, resize: "vertical" }} required value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe what you offer..." />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 9 }}><input style={field} required type="number" min="0.01" step="0.01" value={price} onChange={e => setPrice(e.target.value)} placeholder="Price in CKB" /><input style={field} required value={serviceArea} onChange={e => setServiceArea(e.target.value)} placeholder="City, country or Worldwide" /></div>
              <label style={{ color: "#9db0a2", fontSize: 10 }}>Add a listing photo (preview only)<input style={{ ...field, marginTop: 7 }} type="file" accept="image/*" onChange={e => { const file = e.target.files?.[0]; if (file && file.size < 1500000) { const reader = new FileReader(); reader.onload = () => setImage(String(reader.result)); reader.readAsDataURL(file); } else if (file) setNotice("Choose an image smaller than 1.5 MB."); }} /></label>
              {image && <img src={image} alt="Listing preview" style={{ width: 100, height: 80, objectFit: "cover", borderRadius: 9 }} />}
              <button style={btn}>Publish listing ↗</button>
            </form>
          </div> :
          <div style={{ ...panel, padding: 20 }}>
            <div style={{ color: "#b8f36b", fontSize: 9, letterSpacing: ".14em" }}>DISCOVER ANYWHERE</div><h2 style={{ margin: "8px 0 14px", fontSize: 20 }}>What are you looking for?</h2>
            <div style={{ display: "flex", gap: 8 }}><input style={field} value={search} onChange={e => setSearch(e.target.value)} placeholder="e.g. coffee, tailor, car ride..." /><button style={btn} onClick={() => say(search, `Searching listings for “${search || "everything"}”. Results are shown below.`)}>Find</button></div>
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}><input style={field} value={area} onChange={e => setArea(e.target.value)} placeholder="Your city or location" /><button style={{ ...btn, background: "#203c2d", color: "#e4f1e5", border: "1px solid #42624a", whiteSpace: "nowrap" }} onClick={shareLocation} disabled={locating}>{locating ? "Locating..." : "◎ Share location"}</button></div>
          </div>}
          {role === "buyer" && <div style={{ display: "grid", gap: 9 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><strong style={{ fontSize: 13 }}>Available near you</strong><span style={{ fontSize: 9, color: "#91aa99" }}>{visible.length} results</span></div>
            {visible.map(item => <article key={item.id} style={{ ...panel, padding: 14, display: "flex", gap: 12, alignItems: "center" }}>
              <div style={{ width: 54, height: 54, borderRadius: 11, background: "#1c3829", display: "grid", placeItems: "center", fontSize: 25, overflow: "hidden", flexShrink: 0 }}>{item.image ? <img src={item.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : item.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}><div style={{ color: "#b8f36b", fontSize: 8, letterSpacing: ".1em" }}>{item.kind.toUpperCase()} · {item.area}</div><strong style={{ display: "block", fontSize: 12, margin: "4px 0" }}>{item.title}</strong><div style={{ color: "#91aa99", fontSize: 10 }}>{item.merchant} · {money(item.price)}</div></div>
              <button style={{ ...btn, padding: "9px 11px" }} onClick={() => requestBooking(item)}>Book</button>
            </article>)}
            {visible.length === 0 && <div style={{ ...panel, padding: 18, color: "#9db0a2", fontSize: 12 }}>No matches yet. Try another search.</div>}
          </div>}
          {booking && <div style={{ ...panel, padding: 18 }}>
            <div style={{ color: "#b8f36b", fontSize: 9, letterSpacing: ".14em" }}>BOOKING {booking.id}</div><strong style={{ display: "block", margin: "7px 0" }}>{booking.listing.title}</strong><div style={{ color: "#a8bcae", fontSize: 11 }}>Status: {booking.status}</div>
            {booking.status === "Accepted" && <div style={{ marginTop: 13, border: "1px solid #506c3b", borderRadius: 12, padding: 13 }}><div style={{ color: "#b8f36b", fontSize: 10 }}>FIBER PAYMENT PREVIEW</div><strong style={{ display: "block", margin: "8px 0" }}>{money(booking.listing.price)}</strong><p style={{ color: "#9db0a2", fontSize: 10, lineHeight: 1.6 }}>In production, ALKEBU would request a Fiber invoice and verify its payment status with the Fiber node. This preview does not create an invoice or transfer funds.</p><button style={{ ...btn, width: "100%", background: "#203c2d", color: "#dcebdd", border: "1px solid #55734a" }} onClick={() => { setBooking({ ...booking, status: "Payment preview completed" }); say("Preview Fiber payment", "Demo complete. No invoice was created and no funds were transferred."); }}>Complete payment preview</button></div>}
          </div>}
          {role === "merchant" && booking && <div style={{ ...panel, padding: 18 }}><div style={{ color: "#b8f36b", fontSize: 9, letterSpacing: ".14em" }}>INCOMING BOOKING REQUEST</div><strong style={{ display: "block", margin: "8px 0" }}>{booking.id} · {booking.listing.title}</strong><div style={{ color: "#a8bcae", fontSize: 11 }}>Status: {booking.status}</div>{booking.status === "Awaiting merchant" && <div style={{ display: "flex", gap: 8, marginTop: 13 }}><button style={{ ...btn, flex: 1 }} onClick={() => updateBooking("Accepted")}>Accept</button><button style={{ ...btn, flex: 1, background: "#402a2a", color: "#ffdada" }} onClick={() => updateBooking("Declined")}>Decline</button></div>}</div>}
        </>}
        {notice && <div style={{ color: "#c9e7a8", fontSize: 10, padding: "3px 2px" }}>{notice}</div>}
      </div>
    </section>
    <footer style={{ borderTop: "1px solid #203d30", padding: "22px clamp(18px,5vw,70px)", color: "#81998a", fontSize: 9, display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><span>ALKEBU · COMMERCE WITHOUT BORDERS</span><span>Browser simulator only · Sample data · No real payment</span></footer>
    <style jsx global>{`@media(max-width:820px){section[style*="grid-template-columns"]{grid-template-columns:1fr!important}} input::placeholder,textarea::placeholder{color:#718779} button:disabled{opacity:.6;cursor:wait} select option{background:#10221b;color:#edf6ee}`}</style>
  </main>;
}
