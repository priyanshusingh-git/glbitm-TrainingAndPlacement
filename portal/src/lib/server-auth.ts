import { cookies } from "next/headers";
import { parseRoleClaim } from "@/lib/auth-claims";
import { SESSION_COOKIE_NAME } from "@/lib/role-cookie";
import { verifyServerSession } from "@/lib/session";

export type ServerAuthUser = {
  id: string;
  email: string;
  role: "STUDENT" | "ADMIN" | "TRAINER" | "RECRUITER";
  mustChangePassword: boolean;
};

/**
 * Reads and verifies the HTTP-only session cookie directly in Server Components
 * without making an extra database query or blocking client hydration.
 */
export async function getServerAuthUser(): Promise<ServerAuthUser | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!sessionCookie) return null;

    const decoded = await verifyServerSession(sessionCookie);
    const role = parseRoleClaim(decoded.role);
    if (!role) return null;

    return {
      id: decoded.uid,
      email: decoded.email,
      role,
      mustChangePassword: Boolean(decoded.mustChangePassword),
    };
  } catch {
    return null;
  }
}
