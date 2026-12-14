import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { generateOpaqueToken } from "@/lib/security/password";

export const runtime = "nodejs";

function resolveAppOrigin(req: NextRequest): string {
  const configured = process.env.APP_URL?.trim();
  const origin = configured && configured.startsWith("http") ? configured : req.nextUrl.origin;
  return origin.replace(/\/+$/, "");
}

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const appUrl = resolveAppOrigin(req);

  if (!clientId) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", appUrl));
  }

  const state = generateOpaqueToken(16);
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");
  const secureCookie = appUrl.startsWith("https://");

  const store = await cookies();
  store.set("bbct_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookie,
    path: "/",
    maxAge: 600,
  });
  store.set("bbct_oauth_verifier", codeVerifier, {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookie,
    path: "/",
    maxAge: 600,
  });

  const redirectUri = `${appUrl}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });

  return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}
