import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import prisma from "@/lib/prisma"

export async function proxy(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers })
  const path = request.nextUrl.pathname

  const isPublic = path.startsWith("/auth") || path.startsWith("/api/auth")

  if (!session && !isPublic) {
    return NextResponse.redirect(new URL("/auth/login", request.url))
  }

  if (session?.user.mustChangePassword && !path.startsWith("/auth/change-password")) {
    // Double check database to avoid stale JWT redirect loops
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { mustChangePassword: true }
    })
    
    if (user?.mustChangePassword) {
      return NextResponse.redirect(new URL("/auth/change-password", request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
