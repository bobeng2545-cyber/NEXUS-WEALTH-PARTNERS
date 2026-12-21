
import {
  generateRegistrationOptions,
} from "@simplewebauthn/server";

import { createClient } from "supabase";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const WEBAUTHN_RP_ID = Deno.env.get("WEBAUTHN_RP_ID")!;
const WEBAUTHN_ORIGIN = Deno.env.get("WEBAUTHN_ORIGIN")!;

const supabaseAdmin = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

const corsHeaders = {
  "Access-Control-Allow-Origin": WEBAUTHN_ORIGIN,
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function jsonResponse(
  data: Record<string, unknown>,
  status = 200,
) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return jsonResponse(
      { error: "Method not allowed." },
      405,
    );
  }

  const requestOrigin = req.headers.get("origin");

  if (
    !WEBAUTHN_RP_ID ||
    !WEBAUTHN_ORIGIN ||
    requestOrigin !== WEBAUTHN_ORIGIN
  ) {
    return jsonResponse(
      { error: "Request origin is not permitted." },
      403,
    );
  }

  try {
    if (
      !SUPABASE_URL ||
      !SUPABASE_SERVICE_ROLE_KEY
    ) {
      throw new Error("Server configuration is incomplete.");
    }

    const authorization =
      req.headers.get("Authorization") ?? "";

    const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);

    if (!tokenMatch) {
      return jsonResponse(
        { error: "You must sign in before registering a passkey." },
        401,
      );
    }

    const accessToken = tokenMatch[1];

    // Verify the actual Supabase user from the access token.
    const {
      data: { user },
      error: userError,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (userError || !user) {
      return jsonResponse(
        { error: "Your session is invalid or has expired." },
        401,
      );
    }

    // Load existing credentials belonging to this user.
    const {
      data: existingPasskeys,
      error: passkeyError,
    } = await supabaseAdmin
      .from("nexus_member_passkeys")
      .select("credential_id, transports")
      .eq("user_id", user.id);

    if (passkeyError) {
      throw new Error("Unable to load existing passkeys.");
    }

    const email = user.email ?? user.id;

    const displayName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      email;

    // Generate secure registration options.
    const options = await generateRegistrationOptions({
      rpName: "NEXUS WEALTH PARTNERS",
      rpID: WEBAUTHN_RP_ID,

      userID: new TextEncoder().encode(user.id),
      userName: email,
      userDisplayName: displayName,

      timeout: 300000,

      attestationType: "none",

      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "preferred",
      },

      supportedAlgorithmIDs: [-7, -257],

      excludeCredentials: (existingPasskeys ?? []).map(
        (credential) => ({
          id: credential.credential_id,
          transports: credential.transports ?? [],
        }),
      ),
    });

    // Remove expired challenges.
    const { error: cleanupError } = await supabaseAdmin
      .from("nexus_webauthn_challenges")
      .delete()
      .lt("expires_at", new Date().toISOString());

    if (cleanupError) {
      throw new Error("Unable to prepare the security challenge.");
    }

    // Store the new challenge for this authenticated user.
    const expiresAt = new Date(
      Date.now() + 5 * 60 * 1000,
    ).toISOString();

    const { error: challengeError } = await supabaseAdmin
      .from("nexus_webauthn_challenges")
      .insert({
        user_id: user.id,
        challenge: options.challenge,
        challenge_type: "registration",
        expires_at: expiresAt,
      });

    if (challengeError) {
      throw new Error("Unable to save the registration challenge.");
    }

    return jsonResponse({
      success: true,
      options,
    });
  } catch (error) {
    console.error(
      "NEXUS WebAuthn registration options error:",
      error,
    );

    return jsonResponse(
      {
        error: "Unable to start passkey registration. Please try again.",
      },
      500,
    );
  }
});
