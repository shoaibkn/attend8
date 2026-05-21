"use server"

import prisma from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { LeaveType, LeaveStatus } from "@/lib/enums"

const leaveRequestSchema = z.object({
  type: z.enum(Object.values(LeaveType) as [string, ...string[]]),
  startDate: z.string().transform(val => new Date(val)),
  endDate: z.string().transform(val => new Date(val)),
  reason: z.string().optional(),
})

export async function submitLeaveRequest(data: any) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) throw new Error("Unauthorized")

  const parsed = leaveRequestSchema.safeParse(data)
  if (!parsed.success) throw new Error(parsed.error.issues[0].message)

  const { type, startDate, endDate, reason } = parsed.data
  const userId = session.user.id

  if (startDate > endDate) throw new Error("Start date must be before end date")

  if (type !== LeaveType.UNPAID) {
    const balance = await prisma.leaveBalance.findUnique({
      where: { userId_type_year: { userId, type, year: startDate.getFullYear() } }
    })
    
    const daysRequested = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24)) + 1
    if (!balance || balance.balance < daysRequested) {
      throw new Error(`Insufficient ${type.toLowerCase()} leave balance. Available: ${balance?.balance || 0} days.`)
    }
  }

  await prisma.leaveRequest.create({
    data: {
      userId,
      type,
      startDate,
      endDate,
      reason,
      status: LeaveStatus.PENDING,
    }
  })

  revalidatePath("/leave")
  return { success: true }
}

export async function updateLeaveStatus(requestId: string, status: string) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session || !["admin", "manager"].includes(session.user.role as string)) {
    throw new Error("Unauthorized")
  }

  const request = await prisma.leaveRequest.findUnique({
    where: { id: requestId }
  })

  if (!request) throw new Error("Request not found")

  await prisma.$transaction(async (tx) => {
    await tx.leaveRequest.update({
      where: { id: requestId },
      data: { status, approvedById: session.user.id }
    })

    if (status === LeaveStatus.APPROVED && request.type !== LeaveType.UNPAID) {
      const days = Math.ceil((request.endDate.getTime() - request.startDate.getTime()) / (1000 * 3600 * 24)) + 1
      await tx.leaveBalance.update({
        where: { userId_type_year: { userId: request.userId, type: request.type, year: request.startDate.getFullYear() } },
        data: { balance: { decrement: days } }
      })
    }
  })

  revalidatePath("/leave")
  revalidatePath("/admin/leave")
  return { success: true }
}

export async function initializeBalances(userId: string, year: number) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session || session.user.role !== "admin") throw new Error("Unauthorized")

  const defaultBalances = [
    { type: LeaveType.ANNUAL, balance: 20 },
    { type: LeaveType.SICK, balance: 10 },
    { type: LeaveType.CASUAL, balance: 10 },
  ]

  for (const b of defaultBalances) {
    await prisma.leaveBalance.upsert({
      where: { userId_type_year: { userId, type: b.type, year } },
      update: {},
      create: { userId, type: b.type, year, balance: b.balance }
    })
  }
  
  revalidatePath("/leave")
  return { success: true }
}
