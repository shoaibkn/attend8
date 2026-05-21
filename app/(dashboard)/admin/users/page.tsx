import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { requireRole } from "@/lib/auth-helpers"
import UserListClient from "./UserListClient"

export default async function AdminUsersPage() {
  await requireRole("admin")
  
  const res = await auth.api.listUsers({
    headers: await headers(),
    query: {}
  })
  
  const users = res?.users || []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">User Management</h2>
        <p className="text-neutral-400">Manage system users, roles, and access.</p>
      </div>

      <UserListClient initialUsers={users} />
    </div>
  )
}
