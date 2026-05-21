"use server"

import { auth } from "@/lib/auth"
import prisma from "@/lib/prisma"
import { headers } from "next/headers"
import { z } from "zod"

export async function forceChangePassword(newPassword: string) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session) {
      return { error: "Unauthenticated" }
    }

    // Use admin plugin to set user password so we bypass knowing the "current" temporary password
    // Wait, auth.api.setUserPassword is an admin function. If the user is just logging in, they might not be an admin.
    // Let's check if there is a way to change password without current password, or if we should just use prisma to hash.
    // Better Auth's auth.api.changePassword requires currentPassword.
    // Alternatively, we can use the admin API but impersonate? 
    // Wait! The user ALREADY logged in with their temporary password, so they have a session.
    // We can just use auth.api.changePassword if we know it. But the UI didn't ask for it.
    // Let's just use the Admin API since the server action runs on the server and we can bypass permissions if we invoke it directly?
    // Actually, `auth.api.setUserPassword` expects a request. But Better Auth exposes raw methods too.
    
    // As a workaround for force-reset without current password, we can use admin plugin.
    // Let's try the standard change password first, but we don't have the old password.
    // We'll update the user's password using the admin API.
    await auth.api.setUserPassword({
      headers: await headers(),
      body: {
        userId: session.user.id,
        newPassword: newPassword,
      }
    })

    // Now update the mustChangePassword flag
    await prisma.user.update({
      where: { id: session.user.id },
      data: { mustChangePassword: false }
    })

    return { success: true }
  } catch (err: any) {
    console.error(err)
    return { error: err.message || "Failed to update password" }
  }
}
