"use server"

import prisma from "@/lib/prisma"
import { requireRole } from "@/lib/auth-helpers"

/**
 * Get all unique paycodes (employeeIds) from the PunchLog table.
 * These are the device-enrolled IDs — they may or may not have a User account.
 */
export async function getKnownPaycodes() {
  await requireRole("admin")

  // Get distinct employeeIds from PunchLog
  const logs = await prisma.punchLog.findMany({
    select: { employeeId: true },
    distinct: ['employeeId'],
    orderBy: { employeeId: 'asc' }
  })

  const paycodes = logs.map(l => l.employeeId)

  // Try to match each paycode to a User (if one exists)
  const users = await prisma.user.findMany({
    where: { employeeId: { in: paycodes } },
    select: { employeeId: true, name: true, email: true }
  })

  const userMap = new Map(users.map(u => [u.employeeId, u]))

  return paycodes.map(code => ({
    paycode: code,
    name: userMap.get(code)?.name || null,
    email: userMap.get(code)?.email || null,
    hasAccount: userMap.has(code)
  }))
}

/**
 * Compute attendance from PunchLog data for a given paycode + date range.
 * This works even if the employee has no User account.
 */
export async function getAttendanceByPaycode(paycode: string, startDate: string, endDate: string) {
  await requireRole("admin")

  const start = new Date(`${startDate}T00:00:00.000Z`)
  const end = new Date(`${endDate}T23:59:59.999Z`)

  // Get all punch logs for this paycode in the date range
  const logs = await prisma.punchLog.findMany({
    where: {
      employeeId: paycode,
      punchTime: { gte: start, lte: end }
    },
    orderBy: { punchTime: 'asc' },
    include: { device: { select: { name: true, location: true } } }
  })

  // Group by logical date
  const dayGroups = new Map<string, typeof logs>()
  for (const log of logs) {
    const dateKey = log.punchTime.toISOString().split('T')[0]
    if (!dayGroups.has(dateKey)) dayGroups.set(dateKey, [])
    dayGroups.get(dateKey)!.push(log)
  }

  // Also check if there's a linked user + existing Attendance records
  const user = await prisma.user.findFirst({
    where: { employeeId: paycode },
    select: { id: true, name: true, email: true }
  })

  // Build attendance report per day
  const report = []
  for (const [dateKey, dayLogs] of dayGroups) {
    const sorted = dayLogs.sort((a, b) => a.punchTime.getTime() - b.punchTime.getTime())

    const clockIn = sorted[0].punchTime
    const clockOut = sorted.length >= 2 ? sorted[sorted.length - 1].punchTime : null

    // Middle punches → breaks
    const middlePunches = sorted.length >= 3 ? sorted.slice(1, -1) : []
    const breaks: { startTime: Date; endTime: Date | null }[] = []
    for (let i = 0; i < middlePunches.length; i += 2) {
      breaks.push({
        startTime: middlePunches[i].punchTime,
        endTime: i + 1 < middlePunches.length ? middlePunches[i + 1].punchTime : null,
      })
    }

    let totalBreakMinutes = 0
    for (const b of breaks) {
      if (b.endTime) {
        totalBreakMinutes += Math.round((b.endTime.getTime() - b.startTime.getTime()) / 60000)
      }
    }

    let totalWorkMinutes: number | null = null
    if (clockOut) {
      totalWorkMinutes = Math.round((clockOut.getTime() - clockIn.getTime()) / 60000) - totalBreakMinutes
    }

    report.push({
      date: dateKey,
      clockIn: clockIn.toISOString(),
      clockOut: clockOut?.toISOString() || null,
      totalPunches: sorted.length,
      breaks: breaks.map(b => ({
        startTime: b.startTime.toISOString(),
        endTime: b.endTime?.toISOString() || null,
      })),
      totalWorkMinutes,
      totalBreakMinutes,
      punchLogs: sorted.map(l => ({
        id: l.id,
        punchTime: l.punchTime.toISOString(),
        deviceName: l.device?.name || "Unknown",
        deviceLocation: l.device?.location || "",
        isProcessed: l.isProcessed,
        processingError: l.processingError,
      }))
    })
  }

  // Sort by date descending
  report.sort((a, b) => b.date.localeCompare(a.date))

  return {
    paycode,
    userName: user?.name || null,
    userEmail: user?.email || null,
    hasAccount: !!user,
    records: report
  }
}

/**
 * Get all paycodes that punched on a specific date.
 */
export async function getAttendanceForDate(date: string) {
  await requireRole("admin")

  const logicalDate = new Date(`${date}T00:00:00.000Z`)
  const nextDay = new Date(logicalDate.getTime() + 86400000)

  // Get all logs for this date
  const logs = await prisma.punchLog.findMany({
    where: {
      punchTime: { gte: logicalDate, lt: nextDay }
    },
    orderBy: { punchTime: 'asc' },
    include: { device: { select: { name: true, location: true } } }
  })

  // Group by paycode
  const groups = new Map<string, typeof logs>()
  for (const log of logs) {
    if (!groups.has(log.employeeId)) groups.set(log.employeeId, [])
    groups.get(log.employeeId)!.push(log)
  }

  // Get all matching users
  const paycodes = [...groups.keys()]
  const users = await prisma.user.findMany({
    where: { employeeId: { in: paycodes } },
    select: { employeeId: true, name: true }
  })
  const userMap = new Map(users.map(u => [u.employeeId, u]))

  const results = []
  for (const [paycode, dayLogs] of groups) {
    const sorted = dayLogs.sort((a, b) => a.punchTime.getTime() - b.punchTime.getTime())
    const clockIn = sorted[0].punchTime
    const clockOut = sorted.length >= 2 ? sorted[sorted.length - 1].punchTime : null

    const middlePunches = sorted.length >= 3 ? sorted.slice(1, -1) : []
    let totalBreakMinutes = 0
    for (let i = 0; i < middlePunches.length; i += 2) {
      if (i + 1 < middlePunches.length) {
        totalBreakMinutes += Math.round((middlePunches[i + 1].punchTime.getTime() - middlePunches[i].punchTime.getTime()) / 60000)
      }
    }

    let totalWorkMinutes: number | null = null
    if (clockOut) {
      totalWorkMinutes = Math.round((clockOut.getTime() - clockIn.getTime()) / 60000) - totalBreakMinutes
    }

    results.push({
      paycode,
      name: userMap.get(paycode)?.name || null,
      hasAccount: userMap.has(paycode),
      clockIn: clockIn.toISOString(),
      clockOut: clockOut?.toISOString() || null,
      totalPunches: sorted.length,
      totalWorkMinutes,
      totalBreakMinutes,
    })
  }

  results.sort((a, b) => a.paycode.localeCompare(b.paycode))
  return results
}
