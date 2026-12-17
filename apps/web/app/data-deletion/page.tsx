import type { CSSProperties } from "react";
const shell: React.CSSProperties = { minHeight: "100vh", background: "#090e13", color: "#f4f7f2", padding: "48px 20px", fontFamily: "Inter, system-ui, sans-serif" };
const article: React.CSSProperties = { maxWidth: 820, margin: "0 auto", lineHeight: 1.75, fontSize: 15 };
const muted: React.CSSProperties = { color: "#a6b1bf" };
const link: React.CSSProperties = { color: "#b8f36b", textDecoration: "underline" };

export const metadata = { title: "User Data Deletion | ALKEBU", description: "How to permanently delete your ALKEBU account and associated personal data." };
export default function DataDeletionPage() {
 return <main style={shell}><article style={article}>
 <header style={{ marginBottom: 42, borderBottom: "1px solid rgba(255,255,255,.12)", paddingBottom: 20 }}>
  <a href="/" style={{ color: "#b8f36b", fontWeight: 800, letterSpacing: ".12em" }}>ALKEBU</a>
  <p style={muted}>Commerce Without Borders</p>
 </header>
 <h1 style={{fontSize:42,lineHeight:1.1}}>User Data Deletion</h1>
 <p style={muted}>Last updated: 17 December 2026</p>
 <p>ALKEBU is designed to let buyers and merchants permanently delete their accounts from inside the product. You do not need to email us to request account deletion.</p>
 <h2>How to delete your account</h2>
 <ol>
 <li>Sign in to your ALKEBU buyer or merchant account.</li>
 <li>Open your account settings and choose <b>Delete account</b>.</li>
 <li>Review the deletion notice and confirm that you want to permanently delete your account.</li>
 <li>Complete the identity confirmation shown in the app. This helps prevent someone else from deleting your account.</li>
 </ol>
 <p><b>Availability:</b> The in-app permanent-deletion control is being implemented and is not yet available in every ALKEBU account. We will update this page when the control is live. We do not want to imply that an account can already be deleted through a control that has not shipped.</p>
 <h2>What deletion means</h2>
 <p>When the feature is available and your deletion is confirmed, ALKEBU will remove your account profile and associated personal information from active systems where it can lawfully do so, and revoke access to the account. This includes personal contact details and user-managed content associated with the account, subject to the exceptions below.</p>
 <h2>Information that may be retained</h2>
 <p>Some limited records may need to be retained where required by law or reasonably necessary for accounting, payment and transaction integrity, fraud prevention, security, or resolving disputes. Where possible, retained records will be de-identified so they are no longer associated with your account. Protected backup copies may remain until the normal backup rotation removes them.</p>
 <h2>WhatsApp and Meta data</h2>
 <p>Deleting your ALKEBU account covers information held by ALKEBU. It does not automatically delete information held by Meta or WhatsApp. Use the privacy and account controls provided by those services to manage data they hold.</p>
 <h2>Questions</h2>
 <p>Read our <a href="/privacy" style={link}>Privacy Policy</a> for more information about how ALKEBU handles personal data.</p>
 <footer style={{ marginTop: 48, paddingTop: 20, borderTop: "1px solid rgba(255,255,255,.12)", ...muted }}>
  <a href="/privacy" style={link}>Privacy</a> · <a href="/terms" style={link}>Terms</a> · <a href="/data-deletion" style={link}>Data deletion</a>
 </footer>
 </article></main>;
}
