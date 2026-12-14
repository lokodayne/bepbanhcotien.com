import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { CART_COOKIE_NAME, getCurrentSession } from "@/lib/security/session";

export async function resolveOrCreateCart(createIfMissing = false) {
  const session = await getCurrentSession();
  const store = await cookies();
  const cartCookie = store.get(CART_COOKIE_NAME)?.value;

  if (session) {
    let userCart = await prisma.cart.findUnique({ where: { userId: session.userId } });
    if (!userCart && cartCookie) {
      const guestCart = await prisma.cart.findUnique({
        where: { sessionKey: cartCookie },
        include: { items: true },
      });
      if (guestCart) {
        userCart = await prisma.cart.create({ data: { userId: session.userId } });
        for (const gi of guestCart.items) {
          await prisma.cartItem.upsert({
            where: { cartId_productId: { cartId: userCart.id, productId: gi.productId } },
            create: { cartId: userCart.id, productId: gi.productId, quantity: gi.quantity },
            update: { quantity: { increment: gi.quantity } },
          });
        }
        await prisma.cart.delete({ where: { id: guestCart.id } });
      }
    }
    if (!userCart && createIfMissing) {
      userCart = await prisma.cart.create({ data: { userId: session.userId } });
    }
    return userCart;
  }

  if (cartCookie) {
    const guest = await prisma.cart.findUnique({ where: { sessionKey: cartCookie } });
    if (guest) return guest;
  }

  if (!createIfMissing) return null;

  const newKey = crypto.randomUUID();
  const created = await prisma.cart.create({ data: { sessionKey: newKey } });
  store.set(CART_COOKIE_NAME, newKey, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
  return created;
}
