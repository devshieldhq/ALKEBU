import type { CSSProperties } from "react";
const shell: React.CSSProperties = { minHeight: "100vh", background: "#090e13", color: "#f4f7f2", padding: "48px 20px", fontFamily: "Inter, system-ui, sans-serif" };
const article: React.CSSProperties = { maxWidth: 820, margin: "0 auto", lineHeight: 1.75, fontSize: 15 };
const muted: React.CSSProperties = { color: "#a6b1bf" };
const link: React.CSSProperties = { color: "#b8f36b", textDecoration: "underline" };

export const metadata = { title: "Privacy Policy | ALKEBU", description: "How ALKEBU handles personal information." };
export default function PrivacyPage() {
 return <main style={shell}><article style={article}>
 <header style={{ marginBottom: 42, borderBottom: "1px solid rgba(255,255,255,.12)", paddingBottom: 20 }}>
  <a href="/" style={{ color: "#b8f36b", fontWeight: 800, letterSpacing: ".12em" }}>ALKEBU</a>
  <p style={muted}>Commerce Without Borders</p>
</header>
 <h1 style={{fontSize:42,lineHeight:1.1}}>Privacy Policy</h1>
 <p style={muted}>Last updated: 17 December 2026</p>
 <p>ALKEBU is an early-stage conversational commerce project. This policy explains what information may be processed when you visit the ALKEBU website or interact with ALKEBU through WhatsApp, why it is used, and how you can request its deletion.</p>
 <h2>1. Information we process</h2>
 <ul>
 <li><b>Contact and account details:</b> WhatsApp phone number, display name, and buyer or merchant role.</li>
 <li><b>Messages and content:</b> information you send to the assistant, including product or service descriptions, listing details, booking requests, and images or image references you choose to share. WhatsApp message content is processed to respond; our current message log stores message identifiers, sender numbers and message types rather than a full copy of every message.</li>
 <li><b>Location:</b> approximate or precise location coordinates and location labels when you choose to share them, used for nearby discovery and service areas.</li>
 <li><b>Order and payment references:</b> listing and booking details, order status, Fiber invoice references, payment hashes and amounts where a Fiber payment flow is enabled. ALKEBU does not ask for your wallet recovery phrase or private keys.</li>
 <li><b>Technical information:</b> basic service and security logs needed to operate, protect and troubleshoot the website and API.</li>
 </ul>
 <h2>2. How we use information</h2>
 <p>We use information to provide buyer and merchant features, show relevant listings, route booking requests, communicate order status, create and verify Fiber payment invoices when that feature is available, prevent abuse, secure the service, and respond to support or deletion requests.</p>
 <h2>3. WhatsApp and other service providers</h2>
 <p>If you contact ALKEBU on WhatsApp, Meta processes your interaction under its own terms and privacy policy. ALKEBU also relies on infrastructure providers to host the website, API and database. Fiber Network is used as the intended payment network when payment functionality is enabled. These providers may process information as needed to deliver their services. Their own terms and privacy notices also apply.</p>
 <h2>4. Sharing and sale of information</h2>
 <p>We do not sell personal information. Information may be shared with the buyer or merchant involved in a transaction when necessary to fulfil a request, with infrastructure providers that support ALKEBU, or when disclosure is required to comply with law, protect users, or address security and fraud concerns.</p>
 <h2>5. Retention and security</h2>
 <p>We keep information only for as long as reasonably needed for the purposes above, including service operation, security, dispute handling and legal obligations. Retention periods may vary by data type. We use access controls and server-side protections, but no online service can guarantee absolute security.</p>
 <h2>6. Your choices and rights</h2>
 <p>You can choose not to share optional profile details, images or location. Depending on the law that applies to you, you may have rights to access, correct, object to or request deletion of personal information. See our <a href="/data-deletion" style={link}>Data Deletion Instructions</a> to make a request.</p>
 <h2>7. Children</h2>
 <p>ALKEBU is not designed for children to independently enter into commercial transactions. If you believe a child has provided personal information, contact us so we can review the request.</p>
 <h2>8. Changes and contact</h2>
 <p>We may update this policy as the product changes. The latest version will be published on this page. For privacy questions or requests, email <a href="mailto:muenimary38@gmail.com" style={link}>muenimary38@gmail.com</a>.</p>
 <footer style={{ marginTop: 48, paddingTop: 20, borderTop: "1px solid rgba(255,255,255,.12)", ...muted }}>
  <a href="/privacy" style={link}>Privacy</a> · <a href="/terms" style={link}>Terms</a> · <a href="/data-deletion" style={link}>Data deletion</a> · <a href="mailto:muenimary38@gmail.com" style={link}>Contact</a>
</footer>
 </article></main>;
}