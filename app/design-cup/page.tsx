"use client";

import { useEffect, useRef, useState } from "react";

type StickerSize = "50x70" | "70x50" | "50x40";

export default function DesignCupPage() {
  const [artwork, setArtwork] = useState("");
  const [fileName, setFileName] = useState("");
  const [size, setSize] = useState<StickerSize>("70x50");
  const [fit, setFit] = useState<"contain" | "cover">("contain");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (artwork.startsWith("blob:")) URL.revokeObjectURL(artwork);
  }, [artwork]);

  function loadArtwork(file?: File) {
    if (!file || !file.type.startsWith("image/")) return;
    setArtwork(current => {
      if (current.startsWith("blob:")) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
    setFileName(file.name);
  }

  const [quote, setQuote] = useState("A little cup of happy.");
  const [drink, setDrink] = useState("SPANISH LATTE");
  const [recipient, setRecipient] = useState("OUR KA-SYP");
  const [qty, setQty] = useState(1);
  const [showQR, setShowQR] = useState(true);
  const dimensions = size.split("x").map(Number);
  const width = dimensions[0];
  const height = dimensions[1];

  return (
    <main className="studio">
      <style jsx global>{`
        * { box-sizing: border-box; }
        html, body { margin:0; min-height:100%; background:#090909; color:#f7f7f7; font-family:Arial,Helvetica,sans-serif; }
        .studio { min-height:100vh; padding:26px; }
        .top { max-width:1100px; margin:0 auto 24px; display:flex; align-items:center; justify-content:space-between; gap:16px; }
        .brand { display:flex; align-items:center; gap:12px; }
        .brand img { width:46px; height:46px; object-fit:contain; }
        .brand strong { display:block; font-size:15px; letter-spacing:2px; }
        .brand small { display:block; margin-top:4px; color:#999; font-size:10px; letter-spacing:1.5px; }
        .top a { color:#bbb; text-decoration:none; font-size:13px; }
        .layout { max-width:1100px; margin:auto; display:grid; grid-template-columns:320px minmax(0,1fr); gap:24px; align-items:start; }
        .panel,.preview { background:#151515; border:1px solid #292929; border-radius:16px; padding:22px; }
        h1 { margin:0 0 8px; font-size:23px; }
        .sub { color:#aaa; font-size:13px; line-height:1.6; margin:0 0 22px; }
        .field { display:grid; gap:9px; margin:18px 0; }
        .field label { color:#bbb; font-size:11px; font-weight:700; letter-spacing:1px; text-transform:uppercase; }
        input.edit, input[type=file], select { width:100%; padding:12px; border:1px solid #414141; border-radius:9px; background:#090909; color:#fff; }
        .choice { display:flex; gap:8px; }
        .choice button,.action { border:1px solid #444; background:#222; color:#fff; padding:11px 13px; border-radius:9px; font-weight:700; font-size:12px; cursor:pointer; }
        .choice button.active,.action.primary { background:#fff; color:#080808; border-color:#fff; }
        .action { width:100%; margin-top:9px; padding:14px; }
        .action:disabled { opacity:.4; cursor:not-allowed; }
        .note { margin-top:17px; padding:12px; border-radius:9px; background:#202020; color:#aaa; font-size:11px; line-height:1.55; }
        .preview { min-height:650px; display:flex; flex-direction:column; align-items:center; }
        .preview-head { width:100%; display:flex; justify-content:space-between; gap:12px; color:#aaa; font-size:11px; margin-bottom:18px; }
        .sheet { width:min(100%,430px); aspect-ratio:${width} / ${height}; background:#fff; display:flex; align-items:center; justify-content:center; overflow:hidden; box-shadow:0 12px 45px #0008; }
        .sheet img { display:block; width:100%; height:100%; object-fit:${fit}; }
        .empty { width:min(100%,430px); aspect-ratio:${width} / ${height}; border:1px dashed #777; display:flex; align-items:center; justify-content:center; text-align:center; padding:25px; color:#777; background:#101010; }
        .file-name { color:#999; font-size:11px; margin-top:14px; text-align:center; overflow-wrap:anywhere; }
        @media(max-width:760px) { .studio{padding:14px}.layout{grid-template-columns:1fr}.preview{min-height:480px}.top{align-items:flex-start}.brand img{width:38px;height:38px} }
        @media print {
          @page { size:${width}mm ${height}mm; margin:0; }
          html,body { width:${width}mm!important; height:${height}mm!important; margin:0!important; padding:0!important; background:#fff!important; }
          body * { visibility:hidden!important; }
          .print-sheet,.print-sheet * { visibility:visible!important; }
          .print-sheet { position:fixed!important; inset:0!important; width:${width}mm!important; height:${height}mm!important; margin:0!important; padding:0!important; box-shadow:none!important; border:0!important; background:#fff!important; }
          .print-sheet img { width:100%!important; height:100%!important; object-fit:${fit}!important; }
        }
      `}</style>

      <header className="top">
        <div className="brand">
          <img src="/brand/syp-logo-clean-v2.webp" alt="Syp On Café" />
          <span><strong>SYP ON CAFÉ</strong><small>CUP STICKER PRINT STUDIO</small></span>
        </div>
        <a href="/">← Back to website</a>
      </header>

      <section className="layout">
        <aside className="panel">
          <h1>Signature Cup Sticker</h1>
          <p className="sub">Permanent SYP design • Black & white • Vector artwork. Customize the drink name, dedication and quote, or upload your own artwork.</p>

          <div className="field"><label>Drink name</label><input className="edit" value={drink} onChange={e=>setDrink(e.target.value)} /></div>
          <div className="field"><label>Short quote</label><input className="edit" value={quote} onChange={e=>setQuote(e.target.value)} /></div>
          <div className="field"><label>Made for</label><input className="edit" value={recipient} onChange={e=>setRecipient(e.target.value)} /></div>
          <div className="field"><label><input type="checkbox" checked={showQR} onChange={e=>setShowQR(e.target.checked)} /> Include QR</label></div>
          <div className="field">
            <label>Optional custom artwork</label>
            <input ref={fileRef} type="file" accept="image/*" onChange={e => loadArtwork(e.target.files?.[0])} />
          </div>
          <div className="field">
            <label>Sticker size</label>
            <select value={size} onChange={e => setSize(e.target.value as StickerSize)}>
              <option value="50x70">50 × 70 mm — Portrait</option>
              <option value="70x50">70 × 50 mm — Landscape</option>
              <option value="50x40">50 × 40 mm</option>
            </select>
          </div>
          <div className="field">
            <label>Image fitting</label>
            <div className="choice">
              <button className={fit === "contain" ? "active" : ""} onClick={() => setFit("contain")}>Fit whole image</button>
              <button className={fit === "cover" ? "active" : ""} onClick={() => setFit("cover")}>Fill / crop</button>
            </div>
          </div>
          <button className="action primary" onClick={() => window.print()}>Print Sticker</button>
          <button className="action" onClick={() => { setArtwork(current => { if (current.startsWith("blob:")) URL.revokeObjectURL(current); return ""; }); setFileName(""); if (fileRef.current) fileRef.current.value = ""; }}>Use signature design</button>
          <div className="note">Recommended: piliin ang “Fit whole image” para walang maputol sa artwork. Sa printer settings, gamitin ang Actual Size / 100% at tamang paper size. Standalone page ito; hindi nito binabago ang POS printing.</div>
        </aside>

        <section className="preview">
          <div className="preview-head"><b>FULL IMAGE PREVIEW</b><span>{width} × {height} mm</span></div>
          {artwork ? (
            <div className="sheet print-sheet"><img src={artwork} alt="Full sticker artwork preview" /></div>
          ) : (
            <div className="sheet print-sheet">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 500" style={{width:"100%",height:"100%"}} preserveAspectRatio="xMidYMid meet">
                <rect width="700" height="500" fill="white"/>
                <rect x="12" y="12" width="676" height="476" rx="12" fill="none" stroke="black" strokeWidth="4"/>
                <rect x="21" y="21" width="658" height="458" rx="7" fill="none" stroke="black" strokeWidth="1.5"/>
                <g fill="black" textAnchor="middle" fontFamily="Arial, sans-serif">
                  <text x="350" y="48" fontSize="15" letterSpacing="4" fontWeight="bold">ORANI, BATAAN • EST. 2026</text>
                  <text x="350" y="92" fontSize="42" fontWeight="900" letterSpacing="2">SYP ON CAFÉ</text>
                  <text x="350" y="117" fontSize="17" letterSpacing="3">STREET • ICED • BREWED</text>
                  <path d="M45 133 H655" stroke="black" strokeWidth="2"/>
                  <g transform="translate(52 150)" fill="none" stroke="black" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 34 H126 Q120 112 70 112 Q20 112 12 34 Z M126 45 Q160 38 148 69 Q141 82 122 82 M30 122 H112 M52 23 Q36 8 53 0 M82 23 Q66 8 83 0"/>
                  </g>
                  <text x="435" y="181" fontSize="17" letterSpacing="3">YOUR CUP OF</text>
                  <text x="435" y="225" fontSize={Math.min(39, 440/Math.max(1,drink.length)*1.6)} fontWeight="900">{drink.toUpperCase().slice(0,40)}</text>
                  <text x="435" y="254" fontSize={Math.min(21, 440/Math.max(1,quote.length)*1.5)} fontFamily="Georgia, serif" fontStyle="italic">“{quote.slice(0,65)}”</text>
                  <path d="M45 290 H655" stroke="black" strokeWidth="3"/>
                  <text x="210" y="324" fontSize="16" letterSpacing="3" fontWeight="bold">CRAFTED WITH LOVE FOR</text>
                  <text x="210" y="357" fontSize={Math.min(27, 300/Math.max(1,recipient.length)*1.5)} fontWeight="900">{recipient.toUpperCase().slice(0,30)}</text>
                  <text x="210" y="388" fontSize="17" fontFamily="Georgia, serif" fontStyle="italic">Sip together, stay longer.</text>
                  <text x="210" y="424" fontSize="17" fontWeight="bold">@SYPONCAFE</text>
                  <path d="M45 442 H655" stroke="black" strokeWidth="2"/>
                  <text x="350" y="465" fontSize="15" fontWeight="bold" letterSpacing="3">COFFEE • MATCHA • GOOD COMPANY</text>
                  {showQR && <><image href="https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=12&data=https%3A%2F%2Fwww.facebook.com%2FSypOnCafe" x="493" y="300" width="120" height="120"/><text x="553" y="434" fontSize="12" fontWeight="bold">SCAN TO VISIT</text></>}
                </g>
              </svg>
            </div>
          )}
          {fileName && <div className="file-name">{fileName}</div>}
        </section>
      </section>
    </main>
  );
}
