"use client";
import {useState,useEffect} from "react";
export default function CupStickers(){
 const [src,S]=useState(""); const [w,W]=useState(70),[h,H]=useState(50),[rot,R]=useState(90),[qty,Q]=useState(20),[mode,M]=useState("bw"),[fit,F]=useState("contain"),[contrast,C]=useState(100);
 useEffect(()=>{try{const saved=localStorage.getItem("cup-sticker-image");if(saved)S(saved)}catch{}},[]);
 function upload(file?:File){if(!file)return;const reader=new FileReader();reader.onload=()=>{const s=String(reader.result);S(s);try{localStorage.setItem("cup-sticker-image",s)}catch{alert("Hindi na-save sa browser. Paliitin ang image.")}};reader.readAsDataURL(file)}
 const n=Math.max(1,Math.min(100,Math.floor(qty)||1));
 const label={width:w+"mm",height:h+"mm",overflow:"hidden" as const,position:"relative" as const,background:"white"};
 const image={position:"absolute" as const,left:"50%",top:"50%",width:(rot%180===0?w:h)+"mm",height:(rot%180===0?h:w)+"mm",objectFit:fit as "contain"|"cover",transform:"translate(-50%, -50%) rotate("+rot+"deg)",filter:mode==="original"?"none":"grayscale(1) contrast("+(mode==="bw"?contrast*1.6:contrast)+"%)"};
 return <main className="studio"><style>{`
 .studio{background:#f5f5f5;color:#151515;min-height:100vh;padding:20px;font:16px system-ui}
 .studio .panel{max-width:700px;margin:auto;background:white;padding:20px;border-radius:14px}
 .studio label{display:block;margin:12px 0 4px;font-weight:600}
 .studio input,.studio select,.studio button{font:inherit;padding:8px;border:1px solid #aaa;border-radius:6px;color:#111;background:white}
 .studio button{cursor:pointer;margin:4px}
 .studio .preview{overflow:auto;padding:16px;background:#ddd;margin:12px 0}
 .studio .sheet{display:none}
 @media print{
 @page{size:${w}mm ${h}mm;margin:0}
 html,body{margin:0!important;padding:0!important;background:white!important}
 .studio{padding:0!important;margin:0!important;background:white!important;min-height:0!important}
 .studio .panel{display:none!important}
 .studio .sheet{display:block!important}
 .studio .label{break-after:page;page-break-after:always}
 .studio .label:last-child{break-after:auto;page-break-after:auto}
 }
 `}</style>
 <section className="panel"><h1>Syp On Café — Cup Sticker Studio</h1>
 <label>Upload / Replace design</label><input type="file" accept="image/*" onChange={e=>upload(e.target.files?.[0])}/>
 <label>Label width (mm)</label><input type="number" min="10" max="150" value={w} onChange={e=>W(Math.max(10,Math.min(150,Number(e.target.value)||10)))}/>
 <label>Label height (mm)</label><input type="number" min="10" max="150" value={h} onChange={e=>H(Math.max(10,Math.min(150,Number(e.target.value)||10)))}/>
 <label>Rotation</label><select value={rot} onChange={e=>R(Number(e.target.value))}>{[0,90,180,270].map(v=><option key={v} value={v}>{v}°</option>)}</select>
 <label>Image fit</label><select value={fit} onChange={e=>F(e.target.value)}><option value="contain">Fit — buong design</option><option value="cover">Fill — maaaring ma-crop</option></select>
 <label>Print quality</label><select value={mode} onChange={e=>M(e.target.value)}><option value="bw">High contrast B&W</option><option value="gray">Grayscale</option><option value="original">Original</option></select>
 <label>Contrast: {contrast}%</label><input type="range" min="50" max="200" value={contrast} onChange={e=>C(Number(e.target.value))}/>
 <label>Quantity (1–100)</label>{[20,50,100].map(v=><button key={v} onClick={()=>Q(v)}>{v} pcs</button>)}<input type="number" min="1" max="100" value={qty} onChange={e=>Q(Number(e.target.value))}/>
 <h3>Print preview</h3><div className="preview">{src?<div style={label}><img src={src} alt="Sticker preview" style={image}/></div>:<p>Mag-upload muna ng branding design.</p>}</div>
 <button disabled={!src} onClick={()=>window.print()}>Print {n} stickers</button>
 <p>Sa print dialog: copies 1, scale 100%, margins none, headers/footers off. I-set ang printer sa tamang label size at gap. Mag-test muna ng 2–3 labels.</p>
 <p>Ang design ay naka-save sa browser na ito kung available ang local storage.</p></section>
 <div className="sheet">{src&&Array.from({length:n},(_,i)=><div key={i} className="label" style={label}><img src={src} alt="" style={image}/></div>)}</div>
 </main>
}