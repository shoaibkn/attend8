import prisma from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import LeaveRequestClient from "./LeaveRequestClient"

export default async function LeavePage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return null

  const userId = session.user.id
  const year = new Date().getFullYear()

  const balances = await prisma.leaveBalance.findMany({
    where: { userId, year }
  })

  const myRequests = await prisma.leaveRequest.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: { approvedBy: { select: { name: true } } }
  })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Leave Management</h2>
        <p className="text-neutral-400">Request time off and track your leave balances.</p>
      </div>

      <LeaveRequestClient 
        balances={JSON.parse(JSON.stringify(balances))} 
        requests={JSON.parse(JSON.stringify(myRequests))} 
      />
    </div>
  )
}
