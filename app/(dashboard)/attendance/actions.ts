"use server"

import prisma from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { revalidatePath } from "next/cache"

export async function clockIn() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) throw new Error("Unauthorized")

  const userId = session.user.id
  const now = new Date()
  const dateStr = now.toISOString().split('T')[0]
  const logicalDate = new Date(`${dateStr}T00:00:00.000Z`)

  await prisma.attendance.upsert({
    where: { userId_date: { userId, date: logicalDate } },
    update: {
      clockIn: now,
    },
    create: {
      userId,
      date: logicalDate,
      clockIn: now,
      status: "PRESENT",
      source: "MANUAL",
    },
  })

  revalidatePath("/attendance")
  return { success: true }
}

export async function clockOut() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) throw new Error("Unauthorized")

  const userId = session.user.id
  const now = new Date()
  const dateStr = now.toISOString().split('T')[0]
  const logicalDate = new Date(`${dateStr}T00:00:00.000Z`)

  const attendance = await prisma.attendance.findUnique({
    where: { userId_date: { userId, date: logicalDate } },
    include: { breaks: true }
  })

  if (!attendance || !attendance.clockIn) throw new Error("Must clock in first")

  // Calculate totals
  let totalBreakMinutes = 0
  for (const b of attendance.breaks) {
    if (b.endTime) {
      totalBreakMinutes += Math.round((b.endTime.getTime() - b.startTime.getTime()) / 60000)
    }
  }
  const totalWorkMinutes = Math.round((now.getTime() - attendance.clockIn.getTime()) / 60000) - totalBreakMinutes

  await prisma.attendance.update({
    where: { userId_date: { userId, date: logicalDate } },
    data: {
      clockOut: now,
      totalWorkMinutes,
      totalBreakMinutes,
    },
  })

  revalidatePath("/attendance")
  return { success: true }
}

export async function startBreak(type: string = "BREAK") {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) throw new Error("Unauthorized")

  const userId = session.user.id
  const now = new Date()
  const dateStr = now.toISOString().split('T')[0]
  const logicalDate = new Date(`${dateStr}T00:00:00.000Z`)

  const attendance = await prisma.attendance.findUnique({
    where: { userId_date: { userId, date: logicalDate } },
  })

  if (!attendance) throw new Error("Must clock in first")

  await prisma.break.create({
    data: {
      attendanceId: attendance.id,
      startTime: now,
      type,
      source: "MANUAL",
    },
  })

  revalidatePath("/attendance")
  return { success: true }
}

export async function endBreak() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) throw new Error("Unauthorized")

  const userId = session.user.id
  const now = new Date()
  const dateStr = now.toISOString().split('T')[0]
  const logicalDate = new Date(`${dateStr}T00:00:00.000Z`)

  const attendance = await prisma.attendance.findUnique({
    where: { userId_date: { userId, date: logicalDate } },
    include: { breaks: { where: { endTime: null }, orderBy: { startTime: 'desc' }, take: 1 } }
  })

  if (!attendance || attendance.breaks.length === 0) throw new Error("No active break found")

  await prisma.break.update({
    where: { id: attendance.breaks[0].id },
    data: {
      endTime: now,
    },
  })

  revalidatePath("/attendance")
  return { success: true }
}
