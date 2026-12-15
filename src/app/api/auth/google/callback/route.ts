import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { generateOpaqueToken, hashToken } from "@/lib/security/password";
import { createSession, setSessionCookie } from "@/lib/security/session";
import { grantWelcomeGiftsOnce } from "@/lib/business/welcome-gifts";
import { getClientIp } from "@/lib/security/csrf";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

function resolveAppOrigin(req: NextRequest): string {
  const configured = process.env.APP_URL?.trim();
  const origin = configured && configured.startsWith("http") ? configured : req.nextUrl.origin;
  return origin.replace(/\/+$/, "");
}

export async function GET(req: NextRequest) {
  const appUrl = resolveAppOrigin(req);
  const url = req.nextUrl;
  const oauthError = url.searchParams.get("error");
  if (oauthError) {
    return NextResponse.redirect(
      new URL(oauthError === "access_denied" ? "/login?error=google_cancelled" : "/login?error=google_failed", appUrl)
    );
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const store = await cookies();
  const savedState = store.get("bbct_oauth_state")?.value;
  const codeVerifier = store.get("bbct_oauth_verifier")?.value;
  store.delete("bbct_oauth_state");
  store.delete("bbct_oauth_verifier");

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(new URL("/login?error=invalid_oauth_state", appUrl));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", appUrl));
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${appUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
        ...(codeVerifier ? { code_verifier: codeVerifier } : {}),
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/login?error=google_token_failed", appUrl));
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(new URL("/login?error=google_token_failed", appUrl));
    }

    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    if (!userInfoRes.ok) {
      return NextResponse.redirect(new URL("/login?error=google_userinfo_failed", appUrl));
    }

    const profile = (await userInfoRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    if (!profile.sub || !profile.email || !profile.email_verified) {
      return NextResponse.redirect(new URL("/login?error=google_unverified_email", appUrl));
    }

    const email = profile.email.trim().toLowerCase();
    const founderEmail = (process.env.FOUNDER_EMAIL || "admin@bepbanhcotien.com").trim().toLowerCase();

    // 1. Existing linked Google account
    const linked = await prisma.authAccount.findUnique({
      where: { provider_providerAccountId: { provider: "GOOGLE", providerAccountId: profile.sub } },
      include: { user: true },
    });

    if (linked) {
      if (linked.user.deletedAt || linked.user.status !== "ACTIVE") {
        return NextResponse.redirect(new URL("/login?error=account_disabled", appUrl));
      }
      const { rawToken, expiresAt } = await createSession({
        userId: linked.userId,
        rememberMe: true,
        userAgent: req.headers.get("user-agent"),
        ipAddress: getClientIp(req),
      });
      await setSessionCookie(rawToken, expiresAt);
      return NextResponse.redirect(new URL(linked.user.role === "CUSTOMER" ? "/account" : "/founder", appUrl));
    }

    // 2. Check if an account already exists with this email
    const existingByEmail = await prisma.user.findUnique({ where: { email } });
    if (existingByEmail) {
      // Never allow Founder registration/escalation via Google OAuth
      if (existingByEmail.role !== "CUSTOMER" || email === founderEmail) {
        return NextResponse.redirect(new URL("/login?error=founder_google_blocked", appUrl));
      }

      // Safe Account Linking: create PendingAccountLink and require user to confirm ownership with password
      const rawLinkToken = generateOpaqueToken(24);
      await prisma.pendingAccountLink.create({
        data: {
          userId: existingByEmail.id,
          provider: "GOOGLE",
          providerAccountId: profile.sub,
          email,
          tokenHash: hashToken(rawLinkToken),
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });
      return NextResponse.redirect(
        new URL(`/account/link?token=${encodeURIComponent(rawLinkToken)}`, appUrl)
      );
    }

    if (email === founderEmail) {
      return NextResponse.redirect(new URL("/login?error=founder_google_blocked", appUrl));
    }

    // 3. New Customer account via verified Google OAuth
    const newUser = await prisma.user.create({
      data: {
        email,
        name: profile.name?.trim() || email.split("@")[0],
        avatarUrl: profile.picture || null,
        role: "CUSTOMER",
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
      },
    });

    await prisma.authAccount.create({
      data: { userId: newUser.id, provider: "GOOGLE", providerAccountId: profile.sub },
    });
    await prisma.customerProfile.create({ data: { userId: newUser.id } });
    await prisma.rewardAccount.create({ data: { userId: newUser.id, balancePoints: 0 } });
    await prisma.notificationPreference.create({ data: { userId: newUser.id } });

    await grantWelcomeGiftsOnce(newUser.id);

    const { rawToken, expiresAt } = await createSession({
      userId: newUser.id,
      rememberMe: true,
      userAgent: req.headers.get("user-agent"),
      ipAddress: getClientIp(req),
    });
    await setSessionCookie(rawToken, expiresAt);

    await writeAuditLog({
      actorUserId: newUser.id,
      action: "CUSTOMER_REGISTERED_GOOGLE",
      targetType: "User",
      targetId: newUser.id,
      afterJson: { email },
      ipAddress: getClientIp(req),
    });

    return NextResponse.redirect(new URL("/account", appUrl));
  } catch (err) {
    console.error("[oauth/google/callback] Error:", err);
    return NextResponse.redirect(new URL("/login?error=google_failed", appUrl));
  }
}
