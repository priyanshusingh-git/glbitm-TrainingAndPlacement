import { cookies } from "next/headers";
import { parseRoleClaim } from "@/lib/auth-claims";
import { SESSION_COOKIE_NAME } from "@/lib/role-cookie";
import { verifyServerSession } from "@/lib/session";
import prisma from "@/lib/db";

export type ServerAuthUser = {
  id: string;
  email: string;
  role: "STUDENT" | "ADMIN" | "TRAINER" | "RECRUITER";
  mustChangePassword: boolean;
  name?: string | null;
  staffRole?: string | null;
  staffPost?: string | null;
  staffPermissions?: string[];
  staffDepartment?: string | null;
};

const staffMetaCache = new Map<
  string,
  {
    name: string | null;
    staffRole: string | null;
    staffPost: string | null;
    staffPermissions: string[];
    staffDepartment: string | null;
    expiresAt: number;
  }
>();
const STAFF_META_TTL_MS = 30_000;

export function invalidateServerStaffMetaCache(userId?: string) {
  if (userId) staffMetaCache.delete(userId);
  else staffMetaCache.clear();
}

/**
 * Reads and verifies the HTTP-only session cookie directly in Server Components.
 * For ADMIN/staff accounts, hydrates staffRole/staffPost/staffPermissions with a
 * short 30s cache so the sidebar and permission guards render accurately on SSR
 * with zero reload flash.
 */
export async function getServerAuthUser(): Promise<ServerAuthUser | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!sessionCookie) return null;

    const decoded = await verifyServerSession(sessionCookie);
    const role = parseRoleClaim(decoded.role);
    if (!role) return null;

    const base: ServerAuthUser = {
      id: decoded.uid,
      email: decoded.email,
      role,
      mustChangePassword: Boolean(decoded.mustChangePassword),
    };

    if (role === "ADMIN") {
      const now = Date.now();
      const cached = staffMetaCache.get(decoded.uid);
      if (cached && cached.expiresAt > now) {
        return {
          ...base,
          name: cached.name,
          staffRole: cached.staffRole,
          staffPost: cached.staffPost,
          staffPermissions: cached.staffPermissions,
          staffDepartment: cached.staffDepartment,
        };
      }

      const dbUser = await prisma.user.findUnique({
        where: { id: decoded.uid },
        select: {
          name: true,
          staffRole: true,
          staffPost: true,
          staffPermissions: true,
          staffDepartment: true,
        },
      });
      if (dbUser) {
        const meta = {
          name: dbUser.name ?? null,
          staffRole: dbUser.staffRole ?? "SUPER_ADMIN",
          staffPost: dbUser.staffPost ?? null,
          staffPermissions: dbUser.staffPermissions ?? [],
          staffDepartment: dbUser.staffDepartment ?? null,
          expiresAt: now + STAFF_META_TTL_MS,
        };
        if (staffMetaCache.size > 200) staffMetaCache.clear();
        staffMetaCache.set(decoded.uid, meta);
        return {
          ...base,
          name: meta.name,
          staffRole: meta.staffRole,
          staffPost: meta.staffPost,
          staffPermissions: meta.staffPermissions,
          staffDepartment: meta.staffDepartment,
        };
      }
    }

    return base;
  } catch {
    return null;
  }
}
