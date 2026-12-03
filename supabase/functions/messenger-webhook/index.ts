// Facebook Messenger webhook for capturing the Page-scoped sender ID (PSID).
// Configure MESSENGER_VERIFY_TOKEN as a Supabase Edge Function secret and
// use the same value in Meta App > Messenger > Webhooks verification.
import { createClient } from "jsr:@supabase/supabase-js@2";

Deno.serve(async (request) => {
  const verifyToken = Deno.env.get("MESSENGER_VERIFY_TOKEN");

  if (request.method === "GET") {
    const url = new URL(request.url);
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");

    if (mode === "subscribe" && verifyToken && token === verifyToken && challenge) {
      return new Response(challenge, { status: 200 });
    }
    return new Response("Forbidden", { status: 403 });
  }

  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const payload = await request.json();
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      console.error("Missing Supabase service configuration.");
      return new Response("Server configuration error", { status: 500 });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const messages = (payload.entry ?? []).flatMap((entry: any) => entry.messaging ?? []);
    let captured = 0;

    for (const event of messages) {
      // Ignore Page echoes and non-message events.
      if (event.message?.is_echo || !event.message || !event.sender?.id) continue;

      const psid = String(event.sender.id);
      const messageText = String(event.message.text ?? "[attachment or non-text message]");

      console.log("Messenger Page-scoped sender ID received:", psid);

      const { error } = await supabase.from("admin_notification_log").insert({
        notification_type: "messenger_psid_capture",
        title: "Messenger recipient ID captured",
        body: "A person messaged the Syp On Café Facebook Page. Copy the PSID from the data field.",
        data: {
          messenger_sender_psid: psid,
          message_preview: messageText.slice(0, 120),
          captured_at: new Date().toISOString(),
        },
      });

      if (error) {
        console.error("Could not save Messenger PSID:", error.message);
        return new Response("Could not save sender ID", { status: 500 });
      }
      captured++;
    }

    return Response.json({ received: true, captured });
  } catch (error) {
    console.error("Messenger webhook error:", error);
    return new Response("Bad request", { status: 400 });
  }
});
