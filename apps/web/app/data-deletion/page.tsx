import type { CSSProperties } from "react";
const shell: React.CSSProperties = { minHeight: "100vh", background: "#090e13", color: "#f4f7f2", padding: "48px 20px", fontFamily: "Inter, system-ui, sans-serif" };
const article: React.CSSProperties = { maxWidth: 820, margin: "0 auto", lineHeight: 1.75, fontSize: 15 };
const muted: React.CSSProperties = { color: "#a6b1bf" };
const link: React.CSSProperties = { color: "#b8f36b", textDecoration: "underline" };

export const metadata = { title: "Data Deletion Instructions | ALKEBU", description: "How to request deletion of your ALKEBU data." };
export default function DataDeletionPage() {
 return <main style={shell}><article style={article}>
 <header style={{ marginBottom: 42, borderBottom: "1px solid rgba(255,255,255,.12)", paddingBottom: 20 }}>
  <a href="/" style={{ color: "#b8f36b", fontWeight: 800, letterSpacing: ".12em" }}>ALKEBU</a>
  <p style={muted}>Commerce Without Borders</p>
</header>
 <h1 style={{fontSize:42,lineHeight:1.1}}>Data Deletion Instructions</h1>
 <p style={muted}>Last updated: 17 December 2026</p>
 <p>You can ask ALKEBU to delete personal information associated with your use of the website or WhatsApp assistant. You do not need to have a Facebook account to make a request.</p>
 <h2>How to request deletion</h2>
 <ol>
 <li>Email <a href="mailto:muenimary38@gmail.com?subject=ALKEBU%20data%20deletion%20request" style={link}>muenimary38@gmail.com</a> with the subject <b>ALKEBU data deletion request</b>.</li>
 <li>Include the WhatsApp phone number you used with ALKEBU, including its country code. If you used a website account, include the account email address too.</li>
 <li>Tell us whether you want all associated personal information deleted or only specific information.</li>
 </ol>
 <p>Please do not email passwords, wallet private keys, recovery phrases, payment credentials or identity documents. We may ask for a proportionate way to verify that you control the phone number or account before acting.</p>
 <h2>What happens next</h2>
 <p>After verifying a request, we will delete or de-identify personal information from active ALKEBU systems where we are able to do so. We aim to complete requests within 30 days and will let you know if a request needs more time. Some records may be retained where required by law, to resolve disputes, prevent fraud or maintain essential transaction records. Residual copies in protected backups may remain until those backups are rotated out, after which they are deleted in the ordinary course.</p>
 <h2>WhatsApp and Meta data</h2>
 <p>This request covers information held by ALKEBU. To manage information held by Meta or WhatsApp, you may also need to use the privacy and account controls provided by those services.</p>
 <h2>Questions</h2>
 <p>For help with a deletion request, contact <a href="mailto:muenimary38@gmail.com" style={link}>muenimary38@gmail.com</a>.</p>
 <footer style={{ marginTop: 48, paddingTop: 20, borderTop: "1px solid rgba(255,255,255,.12)", ...muted }}>
  <a href="/privacy" style={link}>Privacy</a> · <a href="/terms" style={link}>Terms</a> · <a href="/data-deletion" style={link}>Data deletion</a> · <a href="mailto:muenimary38@gmail.com" style={link}>Contact</a>
</footer>
 </article></main>;
}