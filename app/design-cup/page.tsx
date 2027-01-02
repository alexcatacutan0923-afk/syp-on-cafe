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

  
  const [quoteIndex, setQuoteIndex] = useState(0);
  
  const [qty, setQty] = useState(1);
  const [showQR, setShowQR] = useState(true);
  const quotes = [
"Good coffee, good company.",
"Take a sip and slow down.",
"Small moments, big smiles.",
"Your break starts here.",
"Made with care, shared with love.",
"Life tastes better with coffee.",
"Find joy in the little things.",
"One cup at a time.",
"Pause. Sip. Enjoy.",
"Today is a fresh start.",
"Coffee first, worries later.",
"A little sweetness goes a long way.",
"Good days begin with a sip.",
"Stay warm, stay kind.",
"Make time for a little joy.",
"Your moment, your cup.",
"Cheers to simple pleasures.",
"Enjoy the little things.",
"Freshly brewed for your day.",
"Take a break. You deserve it.",
"Good vibes, one sip away.",
"Here's to a brighter day.",
"Slow down and savor the moment.",
"Coffee tastes better together.",
"Made for your happy moments.",
"Let your day unfold gently.",
"Stay curious, keep sipping.",
"Every cup has a story.",
"Find your calm in a cup.",
"Share a smile, share a coffee.",
"One sip can make your day.",
"Enjoy the journey, not just the cup.",
"A good day is brewing.",
"Drink in the good moments.",
"Sweet moments are worth sharing.",
"Your daily dose of comfort.",
"Take today one sip at a time.",
"Kindness is always in season.",
"Make today a little sweeter.",
"Good things take time, like coffee.",
"Stay grounded, dream big.",
"A cup of comfort, just for you.",
"Your smile looks good today.",
"Keep it simple, keep it sweet.",
"Here's to good conversations.",
"Celebrate the little wins.",
"Brewing happiness in every cup.",
"Take a moment to enjoy this.",
"Coffee and a little me time.",
"Better days are brewing.",
"Made for moments like this.",
"Thanks for sharing this moment.",
"Enjoy your cup, KasYP!",
"Stay cozy, sip happy.",
"Good company makes the best memories.",
"May your day be full of little joys.",
"A little break can change your day.",
"Good moments are brewing.",
"Enjoy this pause in your day.",
"Take a breath and enjoy your drink.",
"Here's to making today count.",
"Your next sip is a fresh start.",
"A little comfort in every cup.",
"Make space for good things.",
"You deserve a moment of peace.",
"Sip slowly and enjoy the view.",
"A brighter day starts right here.",
"May your coffee be as kind as you.",
"Good conversations start with a cup.",
"A little joy to take along.",
"Here's to your daily ritual.",
"Find your happy in the everyday.",
"Every sip is a moment to enjoy.",
"A cup to brighten your day.",
"Enjoy the moment you're in.",
"Keep going, one sip at a time.",
"Your break is well earned.",
"A warm welcome in every cup.",
"Today is worth celebrating.",
"Take a sip of happiness.",
"Made to brighten your everyday.",
"A little pause, a lot of joy.",
"Here's to the moments we share.",
"Let the good times brew.",
"A smile goes well with this.",
"Your cup, your happy place.",
"Enjoy a little time for yourself.",
"The best moments are shared.",
"A good cup makes a good day.",
"Here's to the little things.",
"Your daily cup of sunshine.",
"Take your time, enjoy the sip.",
"May today bring you good news.",
"Brewed with care, served with a smile.",
"A fresh cup for a fresh start.",
"Cheers to being here.",
"A simple cup, a happy moment.",
"A sip of calm for your day.",
"Let your coffee break be a good one.",
"Find a reason to smile today.",
"Good energy starts with a little break.",
"Made for sipping and smiling.",
"A little sweetness for your journey.",
"Enjoy the company and the coffee.",
"Take a break from the busy.",
"Your day deserves a good cup.",
"A cup of joy, just for you.",
"Make memories over coffee.",
"Slow mornings, happy moments.",
"A moment of calm, wrapped to go.",
"Your favorite break starts here.",
"Sip, smile, repeat.",
"Stay kind and enjoy the ride.",
"Good things are on their way.",
"Enjoy the small wins today.",
"A little care in every sip.",
"Here's to the stories we share.",
"Make today a good memory.",
"A cup of comfort to go.",
"Take a moment to just be.",
"Enjoy the taste of today.",
"Your happy break is here.",
"Good days are made of moments like this.",
"Let your worries wait a little.",
"Here's to fresh starts and good cups.",
"A sip worth slowing down for.",
"Every day has a little magic.",
"Share the joy, pass the cup.",
"A little pick-me-up for your day.",
"Cheers to simple joys.",
"May your day flow smoothly.",
"Your cup is full of good intentions.",
"Make time for a coffee date.",
"A delicious pause in a busy day.",
"Here's to warm hearts and happy days.",
"Take a sip and feel at home.",
"A good cup, a better mood.",
"A moment of joy, made for you.",
"Let this cup make you smile.",
"Enjoy the journey, sip by sip.",
"Freshly made for your moment.",
"Your daily reminder to take a break.",
"A little sunshine in every sip.",
"Here's to good friends and great drinks.",
"Take your happiness to go.",
"A cup to share, a moment to remember.",
"May your day be wonderfully sweet.",
"Good vibes are always welcome here.",
"A sip of comfort on a busy day.",
"Enjoy your drink and your day.",
"Make room for a little magic.",
"Here's to smiles around the table.",
"A little break, a fresh perspective.",
"Sip something good today.",
"Made with love for your everyday.",
"Let the little things make you happy.",
"A cup of joy from SYP.",
"Your moment of comfort awaits.",
"Cheers to a lovely day.",
"Enjoy the little pause.",
"A good cup is a good start.",
"May your day be filled with smiles.",
"Take a sip, make a memory.",
"Your daily dose of happy.",
"Here's to a day well spent.",
"Good drinks, great memories.",
"A cup of calm in a busy world.",
"Made for your favorite moments.",
"Enjoy every sip of this.",
"Let the good moments linger.",
"A little joy goes a long way.",
"Here's to your next happy moment.",
"Take a break and recharge.",
"A sip of something special.",
"Your day just got sweeter.",
"Stay cozy and enjoy your cup.",
"A cup to brighten your afternoon.",
"Good company is always welcome.",
"Thanks for making us part of your day.",
"Enjoy your moment with SYP.",
"From our cup to your heart.",
"Made with care for our KaSYP.",
"Your smile is our favorite topping.",
"See you on your next coffee break.",
"A little note of thanks from SYP.",
"Thanks for stopping by, KaSYP.",
"Every visit makes our day.",
"Your support makes every cup special.",
"Here's to another lovely visit.",
"Enjoy your cup, and have a great day.",
"From SYP to you, with love.",
"Good moments taste better together."
];
  const quote = quotes[quoteIndex % quotes.length];
  const dimensions = size.split("x").map(Number);
  const width = dimensions[0];
  const height = dimensions[1];

  const [batch, setBatch] = useState<string[]>([]);
  const [printing, setPrinting] = useState(false);
  function renderSticker(quote: string) {
    return (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 500" style={{width:"100%",height:"100%"}} preserveAspectRatio="xMidYMid meet">
                <rect width="700" height="500" fill="white"/>
                <rect x="12" y="12" width="676" height="476" rx="12" fill="none" stroke="black" strokeWidth="4"/>
                <rect x="21" y="21" width="658" height="458" rx="7" fill="none" stroke="black" strokeWidth="1.5"/>
                <g fill="black" textAnchor="middle" fontFamily="Arial, sans-serif">
                  <text x="350" y="48" fontSize="15" letterSpacing="4" fontWeight="bold">ORANI, BATAAN • EST. 2026</text>
                  <text x="350" y="92" fontSize="42" fontWeight="900" letterSpacing="2">SYP ON CAFÉ</text>
                  <text x="350" y="117" fontSize="17" letterSpacing="3">STREET • ICED • BREWED</text>
                  <path d="M45 133 H655" stroke="black" strokeWidth="2"/>
                    <g transform="translate(48 146) scale(.34)" fill="black" fillRule="evenodd">
                    <path d="M249,339 L199,338 L181,344 L171,353 L166,361 L161,380 L162,390 L181,390 L183,372 L188,364 L196,358 L202,356 L249,355 Z M180,196 L178,198 L199,206 L210,216 L216,227 L219,245 L222,248 L230,234 L232,224 L227,208 L221,201 L211,195 L191,193 Z M65,139 L67,175 L77,215 L91,245 L113,276 L135,296 L169,316 L202,326 L254,328 L267,338 L271,347 L271,357 L263,368 L255,372 L203,373 L203,390 L259,390 L276,384 L285,376 L291,363 L292,350 L287,333 L276,321 L295,312 L318,297 L338,277 L351,260 L362,239 L372,212 L381,159 L399,158 L408,162 L415,173 L415,188 L410,203 L401,216 L385,230 L375,235 L369,254 L388,249 L406,238 L418,226 L426,214 L434,191 L434,168 L431,158 L422,146 L411,140 L263,139 L280,158 L358,159 L359,171 L351,209 L343,229 L331,250 L322,262 L297,285 L285,293 L260,304 L240,308 L218,308 L193,303 L168,292 L139,271 L126,257 L111,236 L99,212 L91,188 L87,160 L91,158 L198,159 L208,157 L190,139 Z M254,30 L232,30 L207,41 L192,58 L185,77 L186,104 L196,126 L209,141 L244,167 L258,181 L262,189 L263,198 L260,208 L236,237 L227,254 L223,270 L224,296 L240,295 L240,279 L243,266 L251,251 L275,222 L283,204 L283,189 L275,170 L260,155 L231,134 L216,119 L206,99 L206,77 L213,62 L231,49 L250,48 L257,50 L270,61 L275,73 L275,84 L271,93 L265,98 L252,99 L243,92 L239,74 L225,74 L224,89 L231,107 L245,117 L266,119 L281,112 L289,103 L295,88 L295,71 L292,61 L285,49 L275,39 Z"/>
                  </g>
                  <text x="435" y="178" fontSize="15" letterSpacing="3" fontWeight="bold">A NOTE FROM SYP</text>
                  <g fill="black" fontFamily="Georgia, serif" fontStyle="italic" fontWeight="bold" textAnchor="middle">
                    {(() => {
                      const words = ("“" + quote + "”").split(" ");
                      const lines: string[] = [];
                      let line = "";
                      for (const word of words) {
                        if (line && (line + " " + word).length > 27) { lines.push(line); line = word; }
                        else { line = line ? line + " " + word : word; }
                      }
                      if (line) lines.push(line);
                      const font = lines.length > 2 ? 21 : 26;
                      return lines.map((part, i) => <text key={i} x="435" y={228 + (i - (lines.length - 1) / 2) * 25} fontSize={font}>{part}</text>);
                    })()}
                  </g>
                  <path d="M45 290 H655" stroke="black" strokeWidth="3"/>
                  <text x="210" y="324" fontSize="16" letterSpacing="3" fontWeight="bold">CRAFTED WITH LOVE FOR</text>
                  <text x="210" y="357" fontSize={27} fontWeight="900">KA-SYP</text>
                  <text x="210" y="388" fontSize="17" fontFamily="Georgia, serif" fontStyle="italic">Sip together, stay longer.</text>
                  <text x="210" y="424" fontSize="17" fontWeight="bold">@SYPONCAFE</text>
                  <path d="M45 442 H655" stroke="black" strokeWidth="2"/>
                  <text x="350" y="465" fontSize="15" fontWeight="bold" letterSpacing="3">SYP ON CAFÉ • ORANI, BATAAN</text>
                  {showQR && <><image href="https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=12&data=https%3A%2F%2Fwww.facebook.com%2FSypOnCafe" x="493" y="300" width="120" height="120"/><text x="553" y="434" fontSize="12" fontWeight="bold">SCAN TO VISIT</text></>}
                </g>
              </svg>);
  }
  useEffect(() => {
    if (!printing) return;
    const timer = window.setTimeout(() => {
      window.print();
      setPrinting(false);
      setBatch([]);
      setQuoteIndex(i => (i + 1) % quotes.length);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [printing]);
  function printBatch() {
    const pool = [...quotes];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    setBatch(Array.from({length:Math.floor(qty)}, (_, i) => pool[i % pool.length]));
    setPrinting(true);
  }
  return (
    <main className={"studio" + (printing ? " batch-printing" : "")}>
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
          html,body { width:${width}mm!important; height:auto!important; min-height:0!important; margin:0!important; padding:0!important; background:#fff!important; }
          body * { visibility:hidden!important; }
          .batch-printing { padding:0!important; margin:0!important; min-height:0!important; }
          .batch-printing .layout,.batch-printing .top { display:none!important; }
          .batch-pages,.batch-pages * { visibility:visible!important; }
          .batch-pages { display:block!important; position:static!important; margin:0!important; padding:0!important; }
          .batch-page svg { display:block; width:100%!important; height:100%!important; }
          .batch-page { width:${width}mm; height:${height}mm; break-after:page; page-break-after:always; overflow:hidden; }
          .batch-page:last-child { break-after:auto; page-break-after:auto; }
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
          <p className="sub">Permanent SYP branding • Random quotes per sticker • 70 × 50 mm landscape. Upload artwork only if needed.</p>

          
          <div className="field"><label>Random branding quote</label><p className="sub">{quote}</p><button className="action" onClick={()=>setQuoteIndex(i=>(i+1+Math.floor(Math.random()*(quotes.length-1)))%quotes.length)}>Shuffle quote</button></div>
          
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
          <div className="field"><label>Number of stickers</label><input className="edit" type="number" min={1} max={500} value={qty} onChange={e=>setQty(Math.max(1,Math.min(500,Number(e.target.value)||1)))} /><small>Random quotes per sticker; no repeats until the pool is exhausted.</small></div>
          <button className="action primary" onClick={printBatch}>Print {qty} Sticker(s)</button>
          <button className="action" onClick={() => { setArtwork(current => { if (current.startsWith("blob:")) URL.revokeObjectURL(current); return ""; }); setFileName(""); if (fileRef.current) fileRef.current.value = ""; }}>Use signature design</button>
          <div className="note">Recommended: piliin ang “Fit whole image” para walang maputol sa artwork. Sa printer settings, gamitin ang Actual Size / 100% at tamang paper size. Standalone page ito; hindi nito binabago ang POS printing.</div>
        </aside>

        <section className="preview">
          <div className="preview-head"><b>FULL IMAGE PREVIEW</b><span>{width} × {height} mm</span></div>
          {artwork ? (
            <div className="sheet print-sheet"><img src={artwork} alt="Full sticker artwork preview" /></div>
          ) : (
            <div className="sheet print-sheet">
              {renderSticker(quote)}
            </div>
          )}
          {fileName && <div className="file-name">{fileName}</div>}
        </section>
      </section>
    {printing && <div className="batch-pages" style={{display:"none"}}>{batch.map((q,i)=><div className="batch-page" key={i}>{artwork ? <img src={artwork} style={{width:"100%",height:"100%",objectFit:fit}} /> : renderSticker(q)}</div>)}</div>}
    </main>
  );
}
