import { auth } from "@/lib/auth"
import { headers } from "next/headers"

export async function requireRole(minRole: "admin" | "manager") {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) throw new Error("Unauthenticated")
  const role = session.user.role as string
  if (minRole === "admin" && role !== "admin") throw new Error("Forbidden")
  if (minRole === "manager" && !["admin", "manager"].includes(role)) throw new Error("Forbidden")
  return session
}
