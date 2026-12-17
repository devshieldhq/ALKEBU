import type { CSSProperties } from "react";
const shell: React.CSSProperties = { minHeight: "100vh", background: "#090e13", color: "#f4f7f2", padding: "48px 20px", fontFamily: "Inter, system-ui, sans-serif" };
const article: React.CSSProperties = { maxWidth: 820, margin: "0 auto", lineHeight: 1.75, fontSize: 15 };
const muted: React.CSSProperties = { color: "#a6b1bf" };
const link: React.CSSProperties = { color: "#b8f36b", textDecoration: "underline" };

export const metadata = { title: "Terms of Service | ALKEBU", description: "Terms for using ALKEBU." };
export default function TermsPage() {
 return <main style={shell}><article style={article}>
 <header style={{ marginBottom: 42, borderBottom: "1px solid rgba(255,255,255,.12)", paddingBottom: 20 }}>
  <a href="/" style={{ color: "#b8f36b", fontWeight: 800, letterSpacing: ".12em" }}>ALKEBU</a>
  <p style={muted}>Commerce Without Borders</p>
</header>
 <h1 style={{fontSize:42,lineHeight:1.1}}>Terms of Service</h1>
 <p style={muted}>Last updated: 17 December 2026</p>
 <p>These terms apply when you visit or use ALKEBU, including its website, demonstration experience and WhatsApp assistant. By using the service, you agree to these terms. If you do not agree, do not use ALKEBU.</p>
 <h2>1. What ALKEBU provides</h2>
 <p>ALKEBU is an early-stage conversational commerce platform intended to help buyers discover products, services, shops and rides, and help merchants publish offerings and manage enquiries. Features may change, be unavailable, or be limited while the service is being developed.</p>
 <h2>2. Demonstration features</h2>
 <p>The public web simulator and demo storefront use sample data. Orders, invoices, payment confirmations, balances, stock changes and merchant metrics shown in a demo are simulated and are not real transactions. A demo status marked paid is not evidence that money moved.</p>
 <h2>3. Fiber payments</h2>
 <p>Fiber Network is the intended and only payment rail for the ALKEBU MVP. A real order may be treated as paid only after ALKEBU's server verifies the matching invoice and settlement with the configured Fiber node. A screenshot, message, redirect or customer claim is not payment confirmation. Fiber functionality may be unavailable or experimental; do not send funds unless the live service clearly presents a valid invoice and you understand the network risks. ALKEBU does not request or need your wallet recovery phrase or private keys.</p>
 <h2>4. Buyer responsibilities</h2>
 <p>Review listing details, seller information, price, currency and terms before making a booking or payment. You are responsible for ensuring that a request is accurate and that you are legally permitted to purchase the item or service.</p>
 <h2>5. Merchant responsibilities</h2>
 <p>Merchants must provide accurate descriptions, prices, availability and service areas; have the rights and permissions needed to offer their goods or services; respond honestly to buyers; and fulfil accepted bookings. Merchants must not list unlawful, counterfeit, dangerous or prohibited goods or use ALKEBU to mislead, defraud, harass or harm others.</p>
 <h2>6. Acceptable use</h2>
 <p>Do not interfere with the service, attempt unauthorized access, submit malicious content, impersonate another person, misuse personal information, or use ALKEBU for unlawful activity. We may restrict access where reasonably necessary to protect users or the service.</p>
 <h2>7. Third-party services</h2>
 <p>WhatsApp, Meta, Fiber Network and infrastructure providers are independent services with their own terms, availability and privacy practices. ALKEBU is not responsible for outages or actions outside its reasonable control.</p>
 <h2>8. Availability and disclaimers</h2>
 <p>ALKEBU is provided on an evolving, as-available basis. To the extent permitted by law, we do not guarantee uninterrupted availability, listing accuracy, merchant performance, transaction completion or the suitability of the service for a particular purpose. Nothing in these terms removes consumer rights that cannot legally be excluded.</p>
 <h2>9. Liability</h2>
 <p>To the extent permitted by applicable law, ALKEBU is not liable for indirect or consequential loss arising from use of an experimental service, third-party networks or user-generated listings. This does not exclude liability where exclusion is prohibited by law, including liability for fraud or deliberate misconduct.</p>
 <h2>10. Changes and contact</h2>
 <p>We may update these terms as ALKEBU develops. Continued use after an update means the updated terms apply to future use. Questions can be sent to <a href="mailto:muenimary38@gmail.com" style={link}>muenimary38@gmail.com</a>.</p>
 <footer style={{ marginTop: 48, paddingTop: 20, borderTop: "1px solid rgba(255,255,255,.12)", ...muted }}>
  <a href="/privacy" style={link}>Privacy</a> · <a href="/terms" style={link}>Terms</a> · <a href="/data-deletion" style={link}>Data deletion</a> · <a href="mailto:muenimary38@gmail.com" style={link}>Contact</a>
</footer>
 </article></main>;
}