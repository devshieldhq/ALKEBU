"use client";

const steps = [
  { number: "01", title: "Discover", copy: "Find products and ask questions in the conversations you already use." },
  { number: "02", title: "Order", copy: "Build a cart, confirm the details, and place an order without friction." },
  { number: "03", title: "Pay", copy: "Complete checkout with Fiber-powered payments and verified settlement." },
];

export default function Home() {
  return (
    <main>
      <nav className="nav">
        <a className="brand" href="#"><span className="brand-mark">A</span> ALKEBU</a>
        <span className="nav-note">COMMERCE WITHOUT BORDERS</span>
        <a className="nav-link" href="https://github.com/devshieldhq/ALKEBU" target="_blank" rel="noreferrer">GitHub ↗</a>
      </nav>
      <section className="hero">
        <div className="eyebrow"><span className="pulse" /> THE NEXT INTERFACE FOR COMMERCE</div>
        <h1>Great commerce<br />starts with a <em>conversation.</em></h1>
        <p className="hero-copy">Discover, order, and pay from the conversations you already have. One global commerce layer, connected by Fiber.</p>
        <div className="hero-actions">
          <a className="primary-button" href="/demo">Try the live demo <span>↗</span></a>
          <a className="secondary-button" href="#how-it-works">Explore the experience</a>
        </div>
        <div className="orbit orbit-one" /><div className="orbit orbit-two" />
        <div className="hero-glow" />
        <div className="chat-card">
          <div className="chat-top"><span className="shop-avatar">N</span><div><b>Northstar Market</b><small>Business account · Online</small></div><span className="dots">•••</span></div>
          <div className="chat-body">
            <div className="bubble incoming">Hey! What can I get for you today?</div>
            <div className="bubble outgoing">I need something for dinner.</div>
            <div className="bubble incoming">I've got you. Here are a few favourites.</div>
            <div className="product-mini"><div className="product-art">🥑</div><div><b>Market fresh bundle</b><small>Curated for tonight</small><strong>12.00 USD</strong></div><span>＋</span></div>
            <div className="typing"><i /><i /><i /></div>
          </div>
          <div className="chat-input">Message Northstar Market <span>➤</span></div>
        </div>
        <div className="floating-tag tag-top">✦ AI-assisted shopping</div>
        <div className="floating-tag tag-bottom"><span className="secure-dot" /> Fiber payment layer</div>
      </section>
      <section className="proof">
        <div><strong>01</strong><span>Conversation-first</span></div>
        <div><strong>∞</strong><span>Built for global commerce</span></div>
        <div><strong>↗</strong><span>Fiber-connected payments</span></div>
      </section>
      <section className="how" id="how-it-works">
        <div className="section-kicker">A NEW WAY TO BUY</div>
        <h2>From hello to<br /><em>order confirmed.</em></h2>
        <div className="steps">{steps.map((step) => <article className="step" key={step.number}><span>{step.number}</span><h3>{step.title}</h3><p>{step.copy}</p></article>)}</div>
      </section>
      <section className="demo-callout"><div><span>DON'T JUST TAKE OUR WORD FOR IT</span><h2>Take ALKEBU for a spin.</h2><p>Browse a sample shop, build your cart, and place a sandbox order.</p></div><a href="/demo">Launch interactive demo ↗</a></section>
      <footer><a className="brand" href="#"><span className="brand-mark">A</span> ALKEBU</a><span>Commerce Without Borders.</span><span>Built for everywhere.</span></footer>
      <style jsx>{`
        .nav{height:82px;max-width:1200px;margin:auto;padding:0 32px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);position:relative;z-index:2}
        .brand{font:700 19px 'Space Grotesk';letter-spacing:.04em;display:flex;align-items:center;gap:10px}.brand-mark{width:30px;height:30px;display:grid;place-items:center;background:var(--accent);color:#10170c;border-radius:9px;font-size:18px}
        .nav-note,.nav-link{font-size:10px;letter-spacing:.16em;color:var(--muted)}.nav-link{border:1px solid var(--line);padding:11px 15px;border-radius:30px;letter-spacing:.02em;color:var(--text);font-size:12px}
        .hero{min-height:690px;max-width:1200px;margin:auto;padding:105px 32px 80px;position:relative;overflow:hidden}
        .eyebrow,.section-kicker{font-size:10px;letter-spacing:.2em;color:var(--accent);font-weight:700;display:flex;align-items:center;gap:10px}.pulse{width:7px;height:7px;background:var(--accent);border-radius:50%;box-shadow:0 0 15px var(--accent)}
        h1,h2{font:600 clamp(48px,6.5vw,78px)/1.04 'Space Grotesk';letter-spacing:-.065em;margin:25px 0 20px;position:relative;z-index:1}h1 em,h2 em{font-style:normal;color:var(--accent)}
        .hero-copy{max-width:475px;color:#a5afbf;line-height:1.8;font-size:15px;position:relative;z-index:1}.hero-actions{display:flex;gap:12px;margin-top:30px;position:relative;z-index:1}
        .primary-button,.secondary-button{padding:14px 19px;border-radius:8px;font-size:12px;font-weight:700}.primary-button{background:var(--accent);color:#11190c}.primary-button span{margin-left:14px}.secondary-button{border:1px solid var(--line)}
        .hero-glow{position:absolute;width:470px;height:470px;right:95px;top:105px;background:radial-gradient(circle,rgba(139,239,87,.15),transparent 68%);filter:blur(12px)}
        .orbit{position:absolute;border:1px solid rgba(167,243,107,.13);border-radius:50%;right:50px;top:110px;width:530px;height:530px}.orbit-two{right:105px;top:165px;width:420px;height:420px;border-style:dashed;opacity:.55}
        .chat-card{position:absolute;right:105px;top:145px;width:320px;background:#f5f7f2;color:#182019;border-radius:18px;box-shadow:0 35px 100px #0009;transform:rotate(3deg);z-index:1;overflow:hidden}
        .chat-top{height:68px;padding:12px 15px;display:flex;align-items:center;gap:10px;border-bottom:1px solid #e6e9e1}.shop-avatar{width:36px;height:36px;background:#1c3321;color:#b8f58d;border-radius:50%;display:grid;place-items:center;font-weight:700}.chat-top b,.chat-top small,.product-mini b,.product-mini small,.product-mini strong{display:block}.chat-top b{font-size:12px}.chat-top small{font-size:9px;color:#768073;margin-top:3px}.dots{margin-left:auto;color:#71806e}
        .chat-body{padding:16px;background:#e9eee4;min-height:310px}.bubble{padding:10px 12px;border-radius:11px;font-size:10px;line-height:1.5;max-width:85%;margin-bottom:10px}.incoming{background:white;border-bottom-left-radius:3px}.outgoing{background:#d2f7b8;margin-left:auto;border-bottom-right-radius:3px}
        .product-mini{background:white;border-radius:10px;padding:9px;display:flex;align-items:center;gap:9px;margin:8px 0 12px}.product-art{width:45px;height:45px;background:#f0f5e9;border-radius:7px;display:grid;place-items:center;font-size:24px}.product-mini b{font-size:10px}.product-mini small{font-size:9px;color:#829080;margin:3px 0}.product-mini strong{font-size:10px;color:#3b7730}.product-mini>span{margin-left:auto;color:#57913b}.typing{display:flex;gap:4px;padding:6px 9px}.typing i{width:5px;height:5px;background:#aab4a5;border-radius:50%}
        .chat-input{height:45px;margin:0 12px;display:flex;align-items:center;justify-content:space-between;font-size:9px;color:#8a9387}.chat-input span{background:#5b9e3c;color:white;border-radius:50%;width:23px;height:23px;display:grid;place-items:center}
        .floating-tag{position:absolute;background:#151d27;border:1px solid #344239;padding:11px 14px;border-radius:8px;font-size:10px;box-shadow:0 10px 30px #0005;z-index:2}.tag-top{right:15px;top:175px;color:var(--accent)}.tag-bottom{right:35px;bottom:100px;color:#c4cfbf}.secure-dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--accent);margin-right:7px}
        .proof{border-top:1px solid var(--line);border-bottom:1px solid var(--line);max-width:1200px;margin:auto;padding:25px 32px;display:flex;justify-content:space-between}.proof div{display:flex;align-items:center;gap:13px}.proof strong{font:600 22px 'Space Grotesk';color:var(--accent)}.proof span{font-size:11px;color:var(--muted)}
        .how{max-width:1200px;margin:auto;padding:105px 32px 80px}.how h2{font-size:55px;margin:20px 0 55px}.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.step{border:1px solid var(--line);background:linear-gradient(145deg,#121a25,#0c111a);border-radius:12px;padding:26px;min-height:180px}.step>span{font-size:10px;color:var(--accent);letter-spacing:.12em}.step h3{font:600 23px 'Space Grotesk';margin:28px 0 8px}.step p{color:var(--muted);font-size:12px;line-height:1.7;margin:0}
        .demo-callout{max-width:1136px;margin:0 auto 90px;padding:28px 30px;border:1px solid #ffffff18;border-radius:13px;background:linear-gradient(110deg,#14211a,#111723);display:flex;align-items:center;justify-content:space-between;gap:20px}.demo-callout span{font-size:9px;letter-spacing:.16em;color:var(--accent)}.demo-callout h2{font-size:27px;margin:10px 0 5px}.demo-callout p{font-size:11px;color:var(--muted);margin:0}.demo-callout>a{background:var(--accent);color:#14200e;padding:13px 17px;border-radius:7px;font-size:11px;font-weight:700;white-space:nowrap}
        footer{max-width:1200px;margin:auto;border-top:1px solid var(--line);padding:25px 32px;display:flex;align-items:center;justify-content:space-between;color:var(--muted);font-size:10px}
        @media(max-width:850px){.hero{padding-top:75px;min-height:980px}.chat-card{top:530px;right:calc(50% - 160px)}.orbit{top:500px;right:calc(50% - 265px)}.orbit-two{top:555px;right:calc(50% - 210px)}.hero-glow{top:500px;right:calc(50% - 235px)}.tag-top{top:525px;right:5%}.tag-bottom{bottom:55px;right:5%}.proof{gap:20px;flex-wrap:wrap}.steps{grid-template-columns:1fr}.nav-note{display:none}.demo-callout{margin:0 22px 60px;align-items:flex-start;flex-direction:column}}
        @media(max-width:520px){.nav{padding:0 18px}.hero,.how{padding-left:20px;padding-right:20px}.hero{min-height:970px}.hero-copy{font-size:14px}.hero-actions{flex-wrap:wrap}.chat-card{top:540px}.orbit{top:510px}.orbit-two{top:565px}.hero-glow{top:510px}.proof{padding:22px 20px}.proof div{width:100%}.how{padding-top:75px;padding-bottom:65px}footer{padding:22px 20px;gap:12px;flex-wrap:wrap}footer span:last-child{display:none}}
      `}</style>
    </main>
  );
}
