"use client";

import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "cup-sticker-image-v2";
const DPI = 203;

export default function CupStickers() {
  const [src, setSrc] = useState("");
  const [width, setWidth] = useState(50);
  const [height, setHeight] = useState(40);
  const [rotation, setRotation] = useState(90);
  const [quantity, setQuantity] = useState(20);
  const [fit, setFit] = useState<"contain" | "cover">("contain");
  const [mode, setMode] = useState<"bw" | "gray">("bw");
  const [threshold, setThreshold] = useState(176);
  const [contrast, setContrast] = useState(125);
  const [processed, setProcessed] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("cup-sticker-image");
      if (saved) setSrc(saved);
    } catch {
      // Upload remains available even if browser storage is disabled.
    }
  }, []);

  const safeWidth = Math.max(20, Math.min(100, width || 50));
  const safeHeight = Math.max(20, Math.min(100, height || 40));
  const copies = Math.max(1, Math.min(500, Math.floor(quantity) || 1));
  const pixelWidth = Math.round((safeWidth / 25.4) * DPI);
  const pixelHeight = Math.round((safeHeight / 25.4) * DPI);

  useEffect(() => {
    if (!src) {
      setProcessed("");
      return;
    }
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      const rotated = rotation % 180 !== 0;
      const sourceW = rotated ? pixelHeight : pixelWidth;
      const sourceH = rotated ? pixelWidth : pixelHeight;
      const scale = fit === "cover"
        ? Math.max(sourceW / image.naturalWidth, sourceH / image.naturalHeight)
        : Math.min(sourceW / image.naturalWidth, sourceH / image.naturalHeight);
      const drawW = image.naturalWidth * scale;
      const drawH = image.naturalHeight * scale;

      ctx.save();
      ctx.translate(pixelWidth / 2, pixelHeight / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(image, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = frame.data;
      const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));
      for (let i = 0; i < data.length; i += 4) {
        const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        const adjusted = Math.max(0, Math.min(255, factor * (gray - 128) + 128));
        const value = mode === "bw" ? (adjusted < threshold ? 0 : 255) : Math.round(adjusted);
        data[i] = value;
        data[i + 1] = value;
        data[i + 2] = value;
        data[i + 3] = 255;
      }
      ctx.putImageData(frame, 0, 0);
      const result = canvas.toDataURL("image/png");
      if (!cancelled) setProcessed(result);
    };
    image.onerror = () => {
      if (!cancelled) setError("Hindi mabasa ang image. Subukan ang PNG o JPG file.");
    };
    image.src = src;
    return () => { cancelled = true; };
  }, [src, pixelWidth, pixelHeight, rotation, fit, mode, threshold, contrast]);

  function upload(file?: File) {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Image file lang ang puwedeng i-upload.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setError("Maximum 12 MB ang image. I-resize muna ang file bago i-upload.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const data = String(reader.result || "");
      setSrc(data);
      try {
        localStorage.setItem(STORAGE_KEY, data);
      } catch {
        setError("Na-upload ang image pero hindi ito ma-save sa browser. Mananatili ito habang bukas ang page.");
      }
    };
    reader.readAsDataURL(file);
  }

  const labelStyle = useMemo(() => ({
    width: safeWidth + "mm",
    height: safeHeight + "mm",
  }), [safeWidth, safeHeight]);

  function printBatch() {
    if (!processed) return;
    window.print();
  }

  return (
    <main className="cup-studio">
      <style>{`
        *{box-sizing:border-box}
        .cup-studio{min-height:100vh;background:#f3f3f3;color:#171717;padding:18px;font:15px/1.45 system-ui,-apple-system,sans-serif}
        .cup-wrap{max-width:760px;margin:0 auto}
        .cup-head{margin:4px 0 18px}
        .cup-head h1{font-size:25px;line-height:1.15;margin:0 0 6px;font-weight:850;letter-spacing:-.6px}
        .cup-head p{margin:0;color:#666}
        .cup-card{background:#fff;border:1px solid #e4e4e4;border-radius:16px;padding:18px;margin:12px 0;box-shadow:0 2px 10px #00000008}
        .cup-card h2{font-size:17px;margin:0 0 12px}
        .cup-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
        .cup-field{display:block;margin:11px 0}
        .cup-field span{display:block;font-weight:700;margin-bottom:5px;font-size:13px}
        .cup-studio input,.cup-studio select{width:100%;min-height:42px;padding:9px 11px;border:1px solid #c9c9c9;border-radius:9px;background:#fff;color:#111;font:inherit}
        .cup-studio input[type=range]{padding:0;accent-color:#111}
        .cup-studio input[type=file]{font-size:13px}
        .cup-actions{display:flex;flex-wrap:wrap;gap:8px}
        .cup-studio button{border:1px solid #222;border-radius:9px;background:#fff;color:#111;padding:10px 14px;font:700 14px system-ui;cursor:pointer}
        .cup-studio button.active{background:#111;color:#fff}
        .cup-studio button:disabled{opacity:.4;cursor:not-allowed}
        .cup-print{width:100%;background:#111!important;color:#fff!important;border-color:#111!important;padding:14px!important;font-size:16px!important;margin-top:12px}
        .cup-preview-area{overflow:auto;background:#e8e8e8;border-radius:12px;padding:18px;display:flex;justify-content:center;align-items:center;min-height:180px}
        .cup-preview{background:#fff;box-shadow:0 2px 10px #0002;flex:none;overflow:hidden}
        .cup-preview img{display:block;width:100%;height:100%;object-fit:fill}
        .cup-hint{font-size:12px;color:#666;margin:8px 0 0}
        .cup-error{color:#a01818;font-size:13px;margin-top:8px}
        .cup-count{font-size:13px;color:#555;margin-top:8px}
        .cup-sheet{display:none}
        @media(max-width:520px){.cup-studio{padding:12px}.cup-card{padding:14px}.cup-grid{gap:9px}.cup-head h1{font-size:22px}}
        @media print{
          @page{size:${safeWidth}mm ${safeHeight}mm;margin:0}
          html,body{width:${safeWidth}mm!important;margin:0!important;padding:0!important;background:#fff!important}
          body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
          .cup-studio{padding:0!important;margin:0!important;background:#fff!important;min-height:0!important}
          .cup-wrap,.cup-head,.cup-card{display:none!important}
          .cup-sheet{display:block!important;width:${safeWidth}mm!important}
          .cup-label{width:${safeWidth}mm!important;height:${safeHeight}mm!important;overflow:hidden!important;margin:0!important;padding:0!important;break-after:page;page-break-after:always}
          .cup-label:last-child{break-after:auto;page-break-after:auto}
          .cup-label img{display:block;width:${safeWidth}mm!important;height:${safeHeight}mm!important;object-fit:fill!important}
        }
      `}</style>

      <div className="cup-wrap">
        <header className="cup-head">
          <h1>SYP ON CAFÉ — Sticker Print</h1>
          <p>Bulk thermal sticker printing · Grozziie · 50 × 40 mm</p>
        </header>

        <section className="cup-card">
          <h2>1. Design</h2>
          <label className="cup-field"><span>Upload / Palitan ang sticker design</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => upload(e.target.files?.[0])} /></label>
          <p className="cup-hint">PNG ang recommended. Ise-save ang uploaded design sa browser para hindi na paulit-ulit mag-upload sa parehong device.</p>
          {error && <p className="cup-error">{error}</p>}
        </section>

        <section className="cup-card">
          <h2>2. Sticker size & layout</h2>
          <div className="cup-grid">
            <label className="cup-field"><span>Width (mm)</span><input type="number" min="20" max="100" value={width} onChange={(e) => setWidth(Number(e.target.value) || 50)} /></label>
            <label className="cup-field"><span>Height (mm)</span><input type="number" min="20" max="100" value={height} onChange={(e) => setHeight(Number(e.target.value) || 40)} /></label>
          </div>
          <div className="cup-grid">
            <label className="cup-field"><span>Rotation</span><select value={rotation} onChange={(e) => setRotation(Number(e.target.value))}><option value={0}>0°</option><option value={90}>90°</option><option value={180}>180°</option><option value={270}>270°</option></select></label>
            <label className="cup-field"><span>Image fit</span><select value={fit} onChange={(e) => setFit(e.target.value as "contain" | "cover")}><option value="contain">Fit — buong design</option><option value="cover">Fill — crop edges</option></select></label>
          </div>
        </section>

        <section className="cup-card">
          <h2>3. Thermal image quality</h2>
          <label className="cup-field"><span>Print mode</span><select value={mode} onChange={(e) => setMode(e.target.value as "bw" | "gray")}><option value="bw">Black & White — recommended</option><option value="gray">Grayscale</option></select></label>
          {mode === "bw" && <label className="cup-field"><span>Black threshold: {threshold}</span><input type="range" min="100" max="230" value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} /><p className="cup-hint">Taasan kung masyadong maputla; babaan kung nagsasama-sama ang maliliit na letra at QR modules.</p></label>}
          <label className="cup-field"><span>Contrast: {contrast}%</span><input type="range" min="70" max="180" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} /></label>
          <p className="cup-hint">Ginagawang 203 DPI PNG ang image bago i-print para tugma sa typical thermal resolution.</p>
        </section>

        <section className="cup-card">
          <h2>4. Quantity</h2>
          <div className="cup-actions">{[10,20,50,100,200,500].map((n) => <button type="button" key={n} className={quantity === n ? "active" : ""} onClick={() => setQuantity(n)}>{n} pcs</button>)}</div>
          <label className="cup-field"><span>Custom quantity (1–500)</span><input type="number" min="1" max="500" value={quantity} onChange={(e) => setQuantity(Math.max(1, Math.min(500, Number(e.target.value) || 1)))} /></label>
          <p className="cup-count">Print preview: {copies} stickers · {safeWidth} × {safeHeight} mm · {pixelWidth} × {pixelHeight} px</p>
          <div className="cup-preview-area">
            {processed ? <div className="cup-preview" style={labelStyle}><img src={processed} alt="Processed sticker preview" /></div> : <p>Mag-upload muna ng design.</p>}
          </div>
          <button type="button" className="cup-print" disabled={!processed} onClick={printBatch}>PRINT {copies} STICKERS</button>
          <p className="cup-hint">Sa print dialog: Copies = 1, Scale = 100% / Actual size, Margins = None, Headers & footers = Off. Huwag nang dagdagan ang image size sa printer app. Mag-test muna ng 2–3 pcs.</p>
        </section>
      </div>

      <div className="cup-sheet">
        {processed && Array.from({ length: copies }, (_, i) => (
          <div className="cup-label" key={i}><img src={processed} alt="" /></div>
        ))}
      </div>
    </main>
  );
}
