"use client";

import { useMemo, useState } from "react";

type StickerSize = "50x70" | "70x50" | "50x40";

export default function DesignCupPage() {
  const [size, setSize] = useState<StickerSize>("50x70");
  const [drink, setDrink] = useState("SPANISH LATTE");
  const [quote, setQuote] = useState("A little cup of happy.");
  const [madeFor, setMadeFor] = useState("OUR KA-SYP");
  const [showQr, setShowQr] = useState(true);

  const [width, height] = useMemo(() => size.split("x").map(Number), [size]);
  const qrUrl = "https://syponcafe.shop/scan";
  const qrImage = "https://api.qrserver.com/v1/create-qr-code/?format=svg&size=220x220&margin=2&data=" + encodeURIComponent(qrUrl);

  return (
    <main className="studio">
      <style jsx global>{`
        * { box-sizing: border-box; }
        html, body { margin: 0; min-height: 100%; background: #090909; color: #f7f7f7; font-family: Arial, Helvetica, sans-serif; }
        .studio { min-height: 100vh; padding: 24px; }
        .top { max-width: 1120px; margin: 0 auto 22px; display:flex; align-items:center; justify-content:space-between; gap:16px; }
        .brand { display:flex; align-items:center; gap:12px; }
        .brand-mark { width:42px; height:42px; border:2px solid #fff; border-radius:50%; display:grid; place-items:center; }
        .brand strong { display:block; font-size:15px; letter-spacing:2.4px; }
        .brand small { display:block; margin-top:4px; color:#aaa; font-size:9px; letter-spacing:2px; }
        .top a { color:#bbb; text-decoration:none; font-size:13px; }
        .layout { max-width:1120px; margin:auto; display:grid; grid-template-columns:320px minmax(0,1fr); gap:22px; align-items:start; }
        .panel,.preview { background:#151515; border:1px solid #292929; border-radius:16px; padding:21px; }
        h1 { margin:0 0 8px; font-size:23px; }
        .sub { color:#aaa; font-size:13px; line-height:1.6; margin:0 0 20px; }
        .field { display:grid; gap:8px; margin:16px 0; }
        .field label { color:#bbb; font-size:10px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; }
        .field input,.field select { width:100%; padding:12px; border:1px solid #414141; border-radius:9px; background:#090909; color:#fff; font-size:14px; }
        .toggle { display:flex; align-items:center; gap:9px; color:#ccc; font-size:12px; margin:16px 0; }
        .action { width:100%; border:1px solid #fff; background:#fff; color:#080808; padding:14px; border-radius:9px; font-weight:800; font-size:12px; cursor:pointer; margin-top:8px; }
        .note { margin-top:15px; padding:12px; border-radius:9px; background:#202020; color:#aaa; font-size:11px; line-height:1.55; }
        .preview { min-height:620px; display:flex; flex-direction:column; align-items:center; }
        .preview-head { width:100%; display:flex; justify-content:space-between; gap:12px; color:#aaa; font-size:11px; margin-bottom:18px; }
        .sheet { width:min(100%, 420px); aspect-ratio: ${width} / ${height}; background:#fff; color:#080808; padding:4.5%; display:flex; flex-direction:column; align-items:center; position:relative; overflow:hidden; border:1px solid #ddd; box-shadow:0 12px 45px #0008; text-align:center; }
        .frame { position:absolute; inset:2.5%; width:95%; height:95%; pointer-events:none; display:block; }
        .micro { font-size:clamp(5px,1.2vw,8px); letter-spacing:.22em; font-weight:800; }
        .headline { font-family:Georgia, "Times New Roman", serif; font-weight:900; font-size:clamp(16px,4.4vw,31px); line-height:.9; letter-spacing:-.06em; margin-top:5%; max-width:95%; }
        .headline em { display:block; font-style:italic; font-weight:400; }
        .cup-art { width:48%; height:29%; min-height:70px; margin:2% 0 1%; }
        .drink-name { font-size:clamp(10px,2.5vw,18px); line-height:1; letter-spacing:.08em; font-weight:900; border-top:2px solid #111; border-bottom:2px solid #111; padding:3.5% 5%; max-width:90%; overflow-wrap:anywhere; }
        .quote { font-family:Georgia,serif; font-size:clamp(7px,1.7vw,12px); font-style:italic; margin-top:3%; }
        .bottom { width:100%; display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:auto; padding:2% 5% 1%; }
        .made { text-align:left; font-size:clamp(5px,1.15vw,8px); letter-spacing:.12em; line-height:1.5; font-weight:800; }
        .made b { display:block; font-size:1.25em; }
        .qr { width:21%; aspect-ratio:1; object-fit:contain; }
        .qr-caption { font-size:clamp(4px,.95vw,7px); letter-spacing:.12em; font-weight:800; margin-top:1px; }
        .footer { font-size:clamp(4px,.9vw,7px); letter-spacing:.14em; margin-top:2%; font-weight:800; }
        .fileless { color:#999; font-size:11px; margin-top:14px; text-align:center; }
        @media(max-width:760px) { .studio{padding:13px}.layout{grid-template-columns:1fr}.preview{min-height:470px}.brand-mark{width:36px;height:36px} }
        @media print {
          @page { size: ${width}mm ${height}mm; margin:0; }
          html,body { width:${width}mm!important; height:${height}mm!important; margin:0!important; padding:0!important; background:#fff!important; }
          body * { visibility:hidden!important; }
          .print-sheet,.print-sheet * { visibility:visible!important; }
          .print-sheet { position:fixed!important; inset:0!important; width:${width}mm!important; height:${height}mm!important; margin:0!important; padding:4.5%!important; border:0!important; box-shadow:none!important; print-color-adjust:exact; -webkit-print-color-adjust:exact; }
          .print-sheet .frame { inset:2.5%!important; width:95%!important; height:95%!important; }
        }
      `}</style>

      <header className="top">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 12h14l-1.5 13h-11L8 12Z" /><path d="M22 14h2a3 3 0 0 1 0 6h-3" /><path d="M11 8c-2-2 2-3 0-5M17 8c-2-2 2-3 0-5" />
            </svg>
          </span>
          <span><strong>SYP ON CAFÉ</strong><small>CUP STICKER DESIGN STUDIO</small></span>
        </div>
        <a href="/">← Back to website</a>
      </header>

      <section className="layout">
        <aside className="panel">
          <h1>Design your cup</h1>
          <p className="sub">Black-and-white typography at art style na gawa sa text at vector shapes. Walang flattened poster image kaya mas crisp ang print.</p>

          <div className="field">
            <label>Drink name</label>
            <input value={drink} maxLength={32} onChange={e => setDrink(e.target.value)} />
          </div>
          <div className="field">
            <label>Short quote</label>
            <input value={quote} maxLength={64} onChange={e => setQuote(e.target.value)} />
          </div>
          <div className="field">
            <label>Made for</label>
            <input value={madeFor} maxLength={28} onChange={e => setMadeFor(e.target.value)} />
          </div>
          <div className="field">
            <label>Sticker size</label>
            <select value={size} onChange={e => setSize(e.target.value as StickerSize)}>
              <option value="50x70">50 × 70 mm — Portrait</option>
              <option value="70x50">70 × 50 mm — Landscape</option>
              <option value="50x40">50 × 40 mm</option>
            </select>
          </div>
          <label className="toggle"><input type="checkbox" checked={showQr} onChange={e => setShowQr(e.target.checked)} /> Include Syp scan QR</label>
          <button className="action" onClick={() => window.print()}>Print Sticker</button>
          <div className="note">Tip: gamitin ang Actual Size / 100% sa print settings. Ang text at cup illustration ay vector-based. Ang QR ay SVG para manatiling sharp; kailangan ng internet habang nilo-load ang preview.</div>
        </aside>

        <section className="preview">
          <div className="preview-head"><b>LIVE VECTOR PREVIEW</b><span>{width} × {height} mm</span></div>
          <div className="sheet print-sheet">
            <svg className="frame" viewBox="0 0 1000 1400" preserveAspectRatio="none" aria-hidden="true"><rect x="8" y="8" width="984" height="1384" rx="30" fill="none" stroke="#111" strokeWidth="5"/><rect x="20" y="20" width="960" height="1360" rx="23" fill="none" stroke="#111" strokeWidth="2"/></svg>
            <div className="micro">SYP ON CAFÉ · ORANI, BATAAN</div>
            <div className="headline">YOU LOOK LIKE <em>you need</em> COFFEE.</div>
            <svg className="cup-art" viewBox="0 0 220 170" role="img" aria-label="Vector illustration of an iced coffee cup">
              <g fill="none" stroke="#090909" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M67 43h87l-10 112H78L67 43Z" fill="#fff"/>
                <path d="M154 57h13c17 0 17 34-3 34h-8"/>
                <path d="M89 43 83 19h69l-7 24"/>
                <path d="M111 18 126 2M128 19l14-14"/>
                <path d="M82 78c20 9 42 9 63 0M80 113c23 8 43 8 66 0"/>
                <path d="M96 62c-7 9-5 18 2 22M121 59c-6 9-4 17 3 21"/>
                <path d="M95 155h48"/>
              </g>
              <path d="M73 48h76l-2 17c-23 9-49 9-71 0Z" fill="#111"/>
              <path d="M82 90h57l-5 55H87Z" fill="#111"/>
              <path d="M93 101h35M91 116h38M90 131h36" stroke="#fff" strokeWidth="3" strokeLinecap="round"/>
              <path d="M177 24c-8-8-14 2-7 8 6 6 12 0 7-8ZM45 105c-8-8-14 2-7 8 6 6 12 0 7-8Z" fill="#111"/>
            </svg>
            <div className="drink-name">{drink || "YOUR DRINK NAME"}</div>
            <div className="quote">“{quote || "Made with love."}”</div>
            <div className="bottom">
              <div className="made">CRAFTED WITH LOVE FOR<b>{madeFor || "OUR KA-SYP"}</b><span>sip together, stay longer</span></div>
              {showQr && <div><img className="qr" src={qrImage} alt="Syp On Café scan QR" /><div className="qr-caption">SCAN ME</div></div>}
            </div>
            <div className="footer">COFFEE · MATCHA · GOOD COMPANY</div>
          </div>
          <div className="fileless">Editable vector layout · No uploaded artwork required</div>
        </section>
      </section>
    </main>
  );
}
