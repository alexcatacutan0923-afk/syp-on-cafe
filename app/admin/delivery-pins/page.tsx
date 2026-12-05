"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ProtectedRoute from "../../components/ProtectedRoute";

type DeliveryPin = {
  id: string;
  token: string;
  customer_name: string;
  phone?: string | null;
  customer_mobile?: string | null;
  order_ref?: string | null;
  address_text?: string | null;
  landmark?: string | null;
  latitude: number | null;
  longitude: number | null;
  status: string;
  created_at: string;
};

const mapLink = (row: DeliveryPin) => row.latitude != null && row.longitude != null
  ? `https://www.google.com/maps?q=${row.latitude},${row.longitude}`
  : "";

export default function AdminDeliveryPinsPage() {
  const [rows, setRows] = useState<DeliveryPin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data, error: rpcError } = await supabase.rpc("admin_list_delivery_pins");
    if (rpcError) {
      setError(rpcError.message || "Hindi ma-load ang delivery pins. Siguraduhing naka-login ang admin.");
      setRows([]);
    } else {
      setRows((data ?? []) as DeliveryPin[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  return (
    <ProtectedRoute>
    <main style={{ minHeight: "100vh", background: "#0c0c0b", color: "#f6f0e7", padding: "24px 16px", fontFamily: "Arial,sans-serif" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 24 }}>
          <div><small style={{ color: "#c8a77a", letterSpacing: 2 }}>SYP ON CAFÉ · DELIVERY</small><h1 style={{ margin: "8px 0", fontSize: 28 }}>Customer delivery pins</h1><p style={{ color: "#aaa", margin: 0 }}>Exact map locations submitted by customers.</p></div>
          <div style={{ display: "flex", gap: 8 }}><button onClick={() => void load()} style={{ padding: "11px 15px", borderRadius: 10, border: "1px solid #64513b", background: "#211c16", color: "#f4dfc2" }}>Refresh</button><Link href="/admin" style={{ padding: "11px 15px", borderRadius: 10, border: "1px solid #444", color: "#eee", textDecoration: "none" }}>Admin</Link></div>
        </header>
        {loading ? <p style={{ color: "#bbb" }}>Loading delivery pins…</p> : null}
        {error ? <p style={{ padding: 14, borderRadius: 10, background: "#3a1d1a", color: "#ffc7bc" }}>{error}</p> : null}
        {!loading && !error && rows.length === 0 ? <p style={{ padding: 20, border: "1px solid #333", borderRadius: 14, color: "#aaa" }}>Wala pang na-submit na customer location.</p> : null}
        <section style={{ display: "grid", gap: 12 }}>
          {rows.map(row => <article key={row.id} style={{ padding: 17, border: "1px solid #39332c", borderRadius: 15, background: "#171614" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <b style={{ fontSize: 17 }}>{row.customer_name || "Customer"}</b>
              <small style={{ color: "#c8a77a" }}>{new Date(row.created_at).toLocaleString("en-PH")}</small>
            </div>
            {row.customer_mobile || row.phone ? <p style={{ color: "#ddd", margin: "8px 0" }}>☎ {row.customer_mobile || row.phone}</p> : null}
            {row.address_text ? <p style={{ color: "#c9c1b7", margin: "8px 0" }}>{row.address_text}</p> : null}
            {row.order_ref ? <p style={{ color: "#c9c1b7", margin: "8px 0" }}>Order: {row.order_ref}</p> : null}
            <p style={{ color: "#8f877d", fontSize: 12, margin: "8px 0" }}>{row.latitude != null && row.longitude != null ? `${row.latitude.toFixed(6)}, ${row.longitude.toFixed(6)}` : "No pin yet"}</p>
            {mapLink(row) ? <a href={mapLink(row)} target="_blank" rel="noreferrer" style={{ display: "inline-block", padding: "11px 15px", borderRadius: 10, background: "#d0b18a", color: "#17120d", fontWeight: 800, textDecoration: "none", fontSize: 12 }}>OPEN RIDER MAP ↗</a> : <span style={{ color: "#a99d8d", fontSize: 12 }}>Awaiting customer pin</span>}
          </article>)}
        </section>
      </div>
    </main>
    </ProtectedRoute>
  );
}
