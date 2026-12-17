import { handleApiError, jsonOk } from "@/lib/api-utils";
import { getCurrentSession } from "@/lib/security/session";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return jsonOk({ user: null });
    }
    const { user } = session;
    return jsonOk({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        role: user.role,
        emailVerifiedAt: user.emailVerifiedAt,
        mustChangePassword: user.mustChangePassword,
        totpEnabled: user.totpEnabled,
        hasPassword: Boolean(user.passwordHash),
        hasOrderPin: Boolean(user.orderPinHash),
        pinLockedUntil: user.pinLockedUntil ? user.pinLockedUntil.toISOString() : null,
        hasBiometricPasskey: (user._count?.webAuthnCredentials || 0) > 0,
        providers: user.authAccounts.map((a) => a.provider),
        language: user.customerProfile?.language || "vi",
        appearance: user.customerProfile?.appearance || "light",
        rewardPoints: user.rewardAccount?.balancePoints || 0,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
