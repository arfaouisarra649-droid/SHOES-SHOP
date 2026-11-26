
import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export default {
  fetch: withSupabase(
    { auth: ["publishable", "secret"] },
    async (req, ctx) => {
      if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
      }

      if (req.method !== "POST") {
        return Response.json(
          { success: false, error: "Method not allowed" },
          { status: 405, headers: corsHeaders },
        );
      }

      try {
        const payload = await req.json();

        const {
          customer_name,
          customer_phone,
          customer_email,
          governorate,
          city,
          street_address,
          notes,
          items,
        } = payload;

        if (
          !customer_name ||
          !customer_phone ||
          !governorate ||
          !city ||
          !street_address ||
          !Array.isArray(items) ||
          items.length === 0
        ) {
          return Response.json(
            { success: false, error: "Missing required information" },
            { status: 400, headers: corsHeaders },
          );
        }

        // Only the server-side admin client can execute the SQL function.
        const { data, error } = await ctx.supabaseAdmin.rpc(
          "create_customer_order",
          {
            p_payload: {
              customer_name,
              customer_phone,
              customer_email: customer_email || null,
              governorate,
              city,
              street_address,
              notes: notes || null,
              items,
            },
          },
        );

        if (error) {
          console.error("Order creation failed:", error);

          return Response.json(
            { success: false, error: "Could not create order" },
            { status: 400, headers: corsHeaders },
          );
        }

        return Response.json(
          data,
          { status: 201, headers: corsHeaders },
        );
      } catch (error) {
        console.error("Request error:", error);

        return Response.json(
          { success: false, error: "Invalid request" },
          { status: 400, headers: corsHeaders },
        );
      }
    },
  ),
};
