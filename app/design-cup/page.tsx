"use client";

import { useEffect, useRef, useState } from "react";

type StickerSize = "50x70" | "70x50" | "50x40";

export default function DesignCupPage() {
  const [artwork, setArtwork] = useState("");
  const [fileName, setFileName] = useState("");
  const [size, setSize] = useState<StickerSize>("50x70");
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
        input[type=file], select { width:100%; padding:12px; border:1px solid #414141; border-radius:9px; background:#090909; color:#fff; }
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
          <h1>Print Cup Sticker</h1>
          <p className="sub">I-upload ang buong sticker artwork. Buong image mismo ang ipi-print—walang dagdag na text, logo overlay, o binagong design.</p>

          <div className="field">
            <label>Sticker artwork image</label>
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
          <button className="action primary" disabled={!artwork} onClick={() => window.print()}>Print Sticker</button>
          <button className="action" onClick={() => { setArtwork(current => { if (current.startsWith("blob:")) URL.revokeObjectURL(current); return ""; }); setFileName(""); if (fileRef.current) fileRef.current.value = ""; }}>Remove Image</button>
          <div className="note">Recommended: piliin ang “Fit whole image” para walang maputol sa artwork. Sa printer settings, gamitin ang Actual Size / 100% at tamang paper size. Standalone page ito; hindi nito binabago ang POS printing.</div>
        </aside>

        <section className="preview">
          <div className="preview-head"><b>FULL IMAGE PREVIEW</b><span>{width} × {height} mm</span></div>
          {artwork ? (
            <div className="sheet print-sheet"><img src={artwork} alt="Full sticker artwork preview" /></div>
          ) : (
            <div className="empty">Pumili ng buong sticker image para makita ang preview dito.</div>
          )}
          {fileName && <div className="file-name">{fileName}</div>}
        </section>
      </section>
    </main>
  );
}
