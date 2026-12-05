"use client";

import { useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import "./delivery-pin.css";

type SavedPin = {
  id: string;
  token: string;
  customer_name: string;
  customer_mobile: string | null;
  address_text: string | null;
  latitude: number;
  longitude: number;
};

export default function DeliveryPinPage() {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<SavedPin | null>(null);

  const mapUrl = useMemo(() => coords
    ? `https://www.google.com/maps?q=${coords.lat},${coords.lng}`
    : "", [coords]);

  const getLocation = () => {
    setError("");
    if (!navigator.geolocation) {
      setError("Hindi supported ng browser ang location. Subukan ang updated Safari o Chrome.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: Number(position.coords.latitude.toFixed(7)),
          lng: Number(position.coords.longitude.toFixed(7)),
          accuracy: Math.round(position.coords.accuracy),
        });
        setLocating(false);
      },
      (geoError) => {
        setLocating(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setError("Kailangan payagan ang Location Access sa browser para makuha ang pin.");
        } else if (geoError.code === geoError.TIMEOUT) {
          setError("Hindi nakuha ang location sa oras. Lumipat sa mas open na lugar at subukan ulit.");
        } else {
          setError("Hindi makuha ang location. I-on ang GPS/Location Services at subukan ulit.");
        }
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  };

  const submit = async () => {
    if (!coords) {
      setError("Kunin muna ang exact pin location bago mag-submit.");
      return;
    }
    setSaving(true);
    setError("");
    const { data, error: submitError } = await supabase.rpc("submit_customer_delivery_pin", {
      p_latitude: coords.lat,
      p_longitude: coords.lng,
      p_customer_name: name.trim() || null,
      p_customer_mobile: mobile.trim() || null,
      p_address_text: address.trim() || null,
    });
    setSaving(false);
    if (submitError) {
      setError(submitError.message || "Hindi na-save ang location. Pakisubukan ulit.");
      return;
    }
    const row = Array.isArray(data) ? data[0] : data;
    if (!row?.id) {
      setError("Walang confirmation na natanggap. Pakisubukan ulit.");
      return;
    }
    setSaved(row as SavedPin);
  };

  const sharePin = async () => {
    if (!saved) return;
    const url = `https://www.google.com/maps?q=${saved.latitude},${saved.longitude}`;
    const text = `SYP ON CAFÉ delivery location: ${url}`;
    if (navigator.share) {
      try { await navigator.share({ title: "Delivery Location", text, url }); } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(url);
        alert("Google Maps link copied!");
      } catch {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    }
  };

  if (saved) {
    const savedMap = `https://www.google.com/maps?q=${saved.latitude},${saved.longitude}`;
    return (
      <main className="dp-page">
        <section className="dp-card dp-success">
          <img className="dp-logo" src="/brand/syp-logo-glow-v2.webp" alt="Syp On Café" />
          <div className="dp-success-icon">✓</div>
          <span className="dp-eyebrow">LOCATION RECEIVED</span>
          <h1>Salamat!</h1>
          <p>Naipadala na sa Syp On Café ang iyong delivery pin. Gagamitin ito ng rider para mahanap ka.</p>
          <div className="dp-coordinates"><b>{saved.latitude.toFixed(6)}, {saved.longitude.toFixed(6)}</b></div>
          <a className="dp-button dp-secondary" href={savedMap} target="_blank" rel="noreferrer">OPEN GOOGLE MAPS</a>
          <button className="dp-button dp-primary" onClick={sharePin}>SHARE PIN TO RIDER</button>
          <small>Keep your phone available in case the rider needs to contact you.</small>
        </section>
      </main>
    );
  }

  return (
    <main className="dp-page">
      <section className="dp-card">
        <header className="dp-header">
          <img className="dp-logo" src="/brand/syp-logo-glow-v2.webp" alt="Syp On Café" />
          <span className="dp-eyebrow">SYP ON CAFÉ · DELIVERY</span>
          <h1>Send your exact location</h1>
          <p>Para madaling mahanap ng rider, i-pin ang mismong lugar kung saan ka tatanggap ng order.</p>
        </header>

        <div className="dp-location">
          <div className="dp-step"><span>1</span><div><b>Exact pin location</b><small>Required · Allow location access when asked</small></div></div>
          <button className="dp-button dp-primary" onClick={getLocation} disabled={locating}>
            <span className="dp-pin">⌖</span>{locating ? "GETTING YOUR LOCATION…" : coords ? "UPDATE MY LOCATION" : "PIN MY CURRENT LOCATION"}
          </button>
          {coords && (
            <>
              <div className="dp-map">
                <iframe title="Your selected delivery location" src={`https://maps.google.com/maps?q=${coords.lat},${coords.lng}&z=17&output=embed`} loading="lazy" />
              </div>
              <div className="dp-coordinates"><span>PIN SAVED ON THIS DEVICE</span><b>{coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}</b>{coords.accuracy ? <small>GPS accuracy: about {coords.accuracy} meters</small> : null}</div>
              <a className="dp-map-link" href={mapUrl} target="_blank" rel="noreferrer">Check pin in Google Maps ↗</a>
            </>
          )}
        </div>

        <div className="dp-divider"><span>OPTIONAL DETAILS</span></div>
        <div className="dp-fields">
          <label>Customer name <span>Optional</span><input value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" maxLength={120}/></label>
          <label>Mobile number <span>Optional</span><input value={mobile} onChange={e=>setMobile(e.target.value)} placeholder="09XX XXX XXXX" inputMode="tel" maxLength={30}/></label>
          <label>Complete address <span>Optional</span><textarea value={address} onChange={e=>setAddress(e.target.value)} placeholder="House no., street, barangay, or nearby landmark" rows={2} maxLength={500}/></label>
        </div>

        {error && <div className="dp-error" role="alert">{error}</div>}
        <button className="dp-button dp-submit" onClick={submit} disabled={!coords || saving}>{saving ? "SENDING LOCATION…" : "SEND LOCATION TO SYP ON CAFÉ"}</button>
        <p className="dp-privacy">Your location is shared with Syp On Café for delivery purposes only. Name, mobile number, and address are optional.</p>
      </section>
      <footer className="dp-footer">SYP ON CAFÉ · National Rd. Apollo, Orani, Bataan</footer>
    </main>
  );
}
