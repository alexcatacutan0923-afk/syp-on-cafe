"use client";

import { useRef, useState } from "react";

export default function DesignCupPage() {
  const [drink, setDrink] = useState("SPANISH LATTE");
  const [tagline, setTagline] = useState("STREET • ICED • BREWED");
  const [customer, setCustomer] = useState("");
  const [layout, setLayout] = useState<"landscape" | "rotated">("rotated");
  const [uploadedLogo, setUploadedLogo] = useState("");
  const [showAddress, setShowAddress] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);

  const uploadLogo = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setUploadedLogo(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  return (
    <main className="cup-studio">
      <style jsx global>{`
        * { box-sizing: border-box; }
        body { margin: 0; background: #090909; color: #f5f5f5; font-family: Arial, Helvetica, sans-serif; }
        .cup-studio { min-height: 100vh; padding: 24px; }
        .cup-top { max-width: 1180px; margin: 0 auto 24px; display:flex; justify-content:space-between; align-items:center; gap:16px; }
        .cup-brand { display:flex; align-items:center; gap:12px; }
        .cup-brand img { width:48px; height:48px; object-fit:contain; }
        .cup-brand strong { display:block; letter-spacing:2px; font-size:16px; }
        .cup-brand small { color:#999; letter-spacing:2px; font-size:9px; }
        .cup-top a { color:#bbb; text-decoration:none; font-size:13px; }
        .cup-layout { max-width:1180px; margin:auto; display:grid; grid-template-columns: minmax(280px,360px) 1fr; gap:28px; align-items:start; }
        .cup-panel,.cup-preview-panel { background:#141414; border:1px solid #292929; border-radius:18px; padding:22px; }
        .cup-panel h1 { font-size:22px; margin:0 0 6px; }
        .cup-muted { color:#999; font-size:12px; line-height:1.5; margin:0 0 22px; }
        .cup-field { display:grid; gap:7px; margin:16px 0; }
        .cup-field label { color:#bbb; font-size:11px; font-weight:700; letter-spacing:1px; text-transform:uppercase; }
        .cup-field input { width:100%; border:1px solid #383838; background:#090909; color:#fff; padding:12px; border-radius:9px; font-size:14px; outline:none; }
        .cup-field input:focus { border-color:#aaa; }
        .cup-actions { display:flex; flex-wrap:wrap; gap:8px; margin-top:18px; }
        .cup-btn { border:1px solid #444; border-radius:9px; padding:11px 14px; background:#222; color:white; cursor:pointer; font-weight:700; font-size:12px; }
        .cup-btn.primary { background:#fff; color:#080808; border-color:#fff; }
        .cup-btn:disabled { opacity:.5; }
        .cup-note { margin-top:18px; padding:12px; background:#1d1d1d; border-radius:10px; color:#aaa; font-size:11px; line-height:1.5; }
        .cup-preview-panel { min-height:560px; display:flex; flex-direction:column; align-items:center; justify-content:center; overflow:hidden; }
        .cup-preview-head { width:100%; display:flex; justify-content:space-between; align-items:center; color:#aaa; font-size:11px; margin-bottom:28px; }
        .cup-preview-head b { color:#fff; letter-spacing:1px; }
        .cup-stage { width:100%; min-height:390px; display:flex; align-items:center; justify-content:center; }
        .cup-art { width:560px; height:400px; background:#fff; color:#000; flex:none; position:relative; overflow:hidden; border:1px solid #ddd; display:flex; align-items:center; justify-content:center; transform-origin:center; }
        .cup-art.rotated { transform:rotate(90deg); }
        .cup-art-inner { width:100%; height:100%; padding:27px 34px; display:grid; grid-template-columns:112px 1fr; align-items:center; gap:22px; }
        .cup-logo { width:108px; height:108px; object-fit:contain; filter:grayscale(1) contrast(1.25); }
        .cup-logo-fallback { width:108px; height:108px; border:3px solid #000; border-radius:50%; display:grid; place-items:center; font-weight:900; font-size:24px; letter-spacing:-2px; }
        .cup-copy { min-width:0; border-left:3px solid #000; padding-left:20px; }
        .cup-copy .eyebrow { font-size:12px; letter-spacing:3px; font-weight:900; }
        .cup-copy h2 { font-size:37px; line-height:1; margin:12px 0; font-weight:950; letter-spacing:-1.4px; overflow-wrap:anywhere; }
        .cup-copy .tag { font-size:12px; letter-spacing:2px; font-weight:800; }
        .cup-copy .customer { font-size:12px; font-weight:800; margin-top:13px; }
        .cup-copy .address { font-size:9px; letter-spacing:1px; margin-top:12px; font-weight:700; }
        .cup-preview-foot { color:#777; font-size:10px; margin-top:22px; text-align:center; }
        @media(max-width:800px) { .cup-studio{padding:14px}.cup-layout{grid-template-columns:1fr}.cup-preview-panel{min-height:450px}.cup-stage{min-height:320px}.cup-art{transform:scale(.72)}.cup-art.rotated{transform:rotate(90deg) scale(.72)}.cup-top{align-items:flex-start} }
        @media print {
          @page { size:70mm 50mm; margin:0; }
          html,body { width:70mm!important; height:50mm!important; margin:0!important; padding:0!important; background:#fff!important; }
          body * { visibility:hidden!important; }
          .cup-art,.cup-art * { visibility:visible!important; }
          .cup-art { position:fixed!important; left:0!important; top:0!important; width:70mm!important; height:50mm!important; border:0!important; transform:none!important; }
          .cup-art.rotated { transform:rotate(90deg)!important; transform-origin:top left!important; left:70mm!important; top:0!important; }
          .cup-art-inner { padding:3.3mm 4.2mm!important; grid-template-columns:14mm 1fr!important; gap:2.7mm!important; }
          .cup-logo,.cup-logo-fallback { width:13.5mm!important; height:13.5mm!important; }
          .cup-copy { border-left:0.4mm solid #000!important; padding-left:2.4mm!important; }
          .cup-copy .eyebrow { font-size:1.5mm!important; letter-spacing:.5mm!important; }
          .cup-copy h2 { font-size:4.6mm!important; margin:1.5mm 0!important; }
          .cup-copy .tag { font-size:1.5mm!important; letter-spacing:.3mm!important; }
          .cup-copy .customer { font-size:1.5mm!important; margin-top:1.5mm!important; }
          .cup-copy .address { font-size:1.1mm!important; margin-top:1.4mm!important; }
        }
      `}</style>

      <header className="cup-top">
        <div className="cup-brand">
          <img src="/brand/syp-logo-clean-v2.webp" alt="Syp On Café logo" />
          <span><strong>SYP ON CAFÉ</strong><small>CUP STICKER DESIGN STUDIO</small></span>
        </div>
        <a href="/">← Back to website</a>
      </header>

      <section className="cup-layout">
        <aside className="cup-panel">
          <h1>Cup Sticker Designer</h1>
          <p className="cup-muted">Gumawa ng malinaw na black-and-white design para sa thermal cup sticker.</p>

          <div className="cup-field">
            <label>Drink name</label>
            <input value={drink} maxLength={28} onChange={e => setDrink(e.target.value)} placeholder="e.g. Spanish Latte" />
          </div>
          <div className="cup-field">
            <label>Tagline</label>
            <input value={tagline} maxLength={36} onChange={e => setTagline(e.target.value)} placeholder="STREET • ICED • BREWED" />
          </div>
          <div className="cup-field">
            <label>Made for (optional)</label>
            <input value={customer} maxLength={28} onChange={e => setCustomer(e.target.value)} placeholder="Customer name" />
          </div>
          <div className="cup-field">
            <label>Logo image</label>
            <input ref={fileRef} type="file" accept="image/*" onChange={e => uploadLogo(e.target.files?.[0])} />
          </div>
          <div className="cup-field">
            <label>Print orientation</label>
            <div className="cup-actions" style={{marginTop:0}}>
              <button className={`cup-btn ${layout === "landscape" ? "primary" : ""}`} onClick={() => setLayout("landscape")}>Landscape</button>
              <button className={`cup-btn ${layout === "rotated" ? "primary" : ""}`} onClick={() => setLayout("rotated")}>Rotate 90°</button>
            </div>
          </div>
          <div className="cup-field">
            <label style={{display:"flex",alignItems:"center",gap:8}}>
              <input type="checkbox" checked={showAddress} onChange={e => setShowAddress(e.target.checked)} style={{width:16}} />
              Show Orani, Bataan
            </label>
          </div>
          <div className="cup-actions">
            <button className="cup-btn primary" onClick={() => window.print()}>Print Sticker</button>
            <button className="cup-btn" onClick={() => {setDrink("SPANISH LATTE");setTagline("STREET • ICED • BREWED");setCustomer("");setUploadedLogo("");setLayout("rotated");}}>Reset Design</button>
          </div>
          <div className="cup-note">Print setting: 70 × 50 mm, 100% scale / Actual Size, margins none. Gumamit ng black-and-white thermal mode. I-check muna ang printer paper size at orientation bago mag-print.</div>
        </aside>

        <section className="cup-preview-panel">
          <div className="cup-preview-head"><b>LIVE PRINT PREVIEW</b><span>70 × 50 mm • 90° ROTATION READY</span></div>
          <div className="cup-stage">
            <div className={`cup-art ${layout === "rotated" ? "rotated" : ""}`}>
              <div className="cup-art-inner">
                {uploadedLogo ? <img className="cup-logo" src={uploadedLogo} alt="Uploaded logo" /> : <img className="cup-logo" src="/brand/syp-logo-clean-v2.webp" alt="Syp On Café" />}
                <div className="cup-copy">
                  <div className="eyebrow">SYP ON CAFÉ</div>
                  <h2>{drink || "YOUR DRINK"}</h2>
                  <div className="tag">{tagline}</div>
                  {customer.trim() && <div className="customer">MADE FOR: {customer}</div>}
                  {showAddress && <div className="address">ORANI • BATAAN</div>}
                </div>
              </div>
            </div>
          </div>
          <div className="cup-preview-foot">Pure black text • White background • No gradients • Thermal-friendly layout</div>
        </section>
      </section>
    </main>
  );
}
