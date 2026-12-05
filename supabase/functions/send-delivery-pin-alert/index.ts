import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  try {
    const { pin_id } = await request.json();
    if (typeof pin_id !== "string" || !/^[0-9a-f-]{36}$/i.test(pin_id)) {
      return Response.json({ ok: false, error: "Invalid delivery pin." }, { status: 400, headers: corsHeaders });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: pin, error: pinError } = await supabase
      .from("delivery_pin_links")
      .select("id, customer_name, customer_mobile, phone, address_text, latitude, longitude, created_at, messenger_notified_at")
      .eq("id", pin_id)
      .maybeSingle();

    if (pinError) throw pinError;
    if (!pin) {
      return Response.json({ ok: false, error: "Delivery pin not found." }, { status: 404, headers: corsHeaders });
    }
    if (pin.messenger_notified_at) {
      return Response.json({ ok: true, already_notified: true }, { headers: corsHeaders });
    }

    const pageId = Deno.env.get("MESSENGER_PAGE_ID");
    const pageToken = Deno.env.get("MESSENGER_PAGE_ACCESS_TOKEN");
    const recipient = Deno.env.get("MESSENGER_RECIPIENT_PSID");
    if (!pageId || !pageToken || !recipient) {
      return Response.json({ ok: false, error: "Messenger secrets are incomplete." }, { status: 503, headers: corsHeaders });
    }

    const mapUrl = pin.latitude != null && pin.longitude != null
      ? `https://www.google.com/maps?q=${pin.latitude},${pin.longitude}`
      : "No GPS pin available";
    const submittedAt = new Date(pin.created_at).toLocaleString("en-PH", {
      timeZone: "Asia/Manila",
      dateStyle: "medium",
      timeStyle: "short",
    });
    const message = [
      "📍 NEW SYP ON CAFÉ DELIVERY PIN",
      "",
      `👤 Customer: ${pin.customer_name || "Customer"}`,
      pin.customer_mobile || pin.phone ? `📱 Mobile: ${pin.customer_mobile || pin.phone}` : "",
      pin.address_text ? `🏠 Address: ${pin.address_text}` : "",
      `📌 GPS: ${pin.latitude}, ${pin.longitude}`,
      `🗺️ Google Maps: ${mapUrl}`,
      `🕒 Submitted: ${submittedAt}`,
      "",
      "👉 Open Delivery Pins",
      "https://syponcafe.shop/admin/delivery-pins",
    ].filter(Boolean).join("\n");

    const response = await fetch(
      `https://graph.facebook.com/v27.0/${pageId}/messages?access_token=${encodeURIComponent(pageToken)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: { id: recipient },
          messaging_type: "RESPONSE",
          message: { text: message },
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Delivery pin Messenger alert failed:", response.status, errorText);
      return Response.json({ ok: false, error: errorText }, { status: 502, headers: corsHeaders });
    }

    const { error: updateError } = await supabase
      .from("delivery_pin_links")
      .update({ messenger_notified_at: new Date().toISOString() })
      .eq("id", pin_id)
      .is("messenger_notified_at", null);
    if (updateError) console.error("Unable to mark delivery pin notification:", updateError);

    return Response.json({ ok: true }, { headers: corsHeaders });
  } catch (error) {
    console.error("send-delivery-pin-alert failed:", error);
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500, headers: corsHeaders },
    );
  }
});