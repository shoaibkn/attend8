import prisma from "@/lib/prisma"
import { NextResponse } from "next/server"

/**
 * Alternating Punch Model:
 * Given N punches in chronological order for one employee on one day:
 * - Punch 1          → clockIn
 * - Punch 2..N-1     → paired as Break start/end
 * - Punch N (if N≥2) → clockOut
 * 
 * If only 1 punch: clockIn only, no clockOut.
 * If 2 punches: clockIn + clockOut, no breaks.
 * If 3 punches: clockIn, break(2→3 treated as break start, 3 = break end but also clockOut → so clockIn=1, clockOut=3, no complete break)
 * 
 * More precisely for N punches sorted by time:
 *   clockIn  = punches[0]
 *   clockOut = punches[N-1] (if N >= 2)
 *   breaks   = pairs from punches[1..N-2] → (punches[1],punches[2]), (punches[3],punches[4]), ...
 *              If odd number of middle punches, last unpaired one has no endTime.
 */

function computeAttendanceFromPunches(punches: { punchTime: Date }[]) {
  if (punches.length === 0) return null

  const sorted = [...punches].sort((a, b) => a.punchTime.getTime() - b.punchTime.getTime())

  const clockIn = sorted[0].punchTime
  const clockOut = sorted.length >= 2 ? sorted[sorted.length - 1].punchTime : null

  // Middle punches (everything except first and last)
  const middlePunches = sorted.length >= 3 ? sorted.slice(1, -1) : []

  // Pair middle punches into breaks
  const breaks: { startTime: Date; endTime: Date | null }[] = []
  for (let i = 0; i < middlePunches.length; i += 2) {
    breaks.push({
      startTime: middlePunches[i].punchTime,
      endTime: i + 1 < middlePunches.length ? middlePunches[i + 1].punchTime : null,
    })
  }

  // Calculate durations
  let totalBreakMinutes = 0
  for (const b of breaks) {
    if (b.endTime) {
      totalBreakMinutes += Math.round((b.endTime.getTime() - b.startTime.getTime()) / 60000)
    }
  }

  let totalWorkMinutes: number | null = null
  if (clockOut) {
    const totalMinutes = Math.round((clockOut.getTime() - clockIn.getTime()) / 60000)
    totalWorkMinutes = totalMinutes - totalBreakMinutes
  }

  return { clockIn, clockOut, breaks, totalWorkMinutes, totalBreakMinutes }
}

export async function POST(request: Request) {
  try {
    // 1. Query all unprocessed logs
    const unprocessedLogs = await prisma.punchLog.findMany({
      where: { isProcessed: false },
      orderBy: { punchTime: 'asc' },
      take: 2000,
      include: { device: true }
    })

    if (unprocessedLogs.length === 0) {
      return NextResponse.json({ success: true, processed: 0 })
    }

    // 2. Group by (employeeId, logicalDate)
    const groups = new Map<string, typeof unprocessedLogs>()
    for (const log of unprocessedLogs) {
      const dateStr = log.punchTime.toISOString().split('T')[0]
      const key = `${log.employeeId}::${dateStr}`
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key)!.push(log)
    }

    let processedCount = 0

    for (const [key, logs] of groups) {
      const [employeeId, dateStr] = key.split("::")
      const logicalDate = new Date(`${dateStr}T00:00:00.000Z`)

      // 3. Find User by employeeId
      const user = await prisma.user.findFirst({
        where: { employeeId }
      })

      if (!user) {
        // Mark all logs in this group as error
        await prisma.punchLog.updateMany({
          where: { id: { in: logs.map(l => l.id) } },
          data: { isProcessed: true, processingError: "Employee not found" }
        })
        processedCount += logs.length
        continue
      }

      // 4. Fetch ALL punches for this employee+date (including previously processed ones)
      //    so we rebuild the full picture
      const allPunchesForDay = await prisma.punchLog.findMany({
        where: {
          employeeId,
          punchTime: {
            gte: logicalDate,
            lt: new Date(logicalDate.getTime() + 86400000) // +1 day
          }
        },
        orderBy: { punchTime: 'asc' }
      })

      // 5. Compute attendance using the alternating punch model
      const result = computeAttendanceFromPunches(allPunchesForDay)

      if (!result) {
        await prisma.punchLog.updateMany({
          where: { id: { in: logs.map(l => l.id) } },
          data: { isProcessed: true, processingError: "No valid punches" }
        })
        processedCount += logs.length
        continue
      }

      // 6. Upsert Attendance (delete old biometric breaks, recreate)
      await prisma.$transaction(async (tx) => {
        // Upsert the attendance record
        const attendance = await tx.attendance.upsert({
          where: { userId_date: { userId: user.id, date: logicalDate } },
          create: {
            userId: user.id,
            date: logicalDate,
            clockIn: result.clockIn,
            clockOut: result.clockOut,
            status: "PRESENT",
            source: "BIOMETRIC",
            totalWorkMinutes: result.totalWorkMinutes,
            totalBreakMinutes: result.totalBreakMinutes,
          },
          update: {
            clockIn: result.clockIn,
            clockOut: result.clockOut,
            source: "BIOMETRIC",
            totalWorkMinutes: result.totalWorkMinutes,
            totalBreakMinutes: result.totalBreakMinutes,
          }
        })

        // Delete existing biometric breaks for this attendance (idempotent rebuild)
        await tx.break.deleteMany({
          where: { attendanceId: attendance.id, source: "BIOMETRIC" }
        })

        // Create new breaks from the computed pairs
        if (result.breaks.length > 0) {
          await tx.break.createMany({
            data: result.breaks.map(b => ({
              attendanceId: attendance.id,
              startTime: b.startTime,
              endTime: b.endTime,
              type: "BREAK",
              source: "BIOMETRIC",
            }))
          })
        }

        // Mark all unprocessed logs as processed
        await tx.punchLog.updateMany({
          where: { id: { in: logs.map(l => l.id) } },
          data: { isProcessed: true, processingError: null }
        })
      })

      processedCount += logs.length
    }

    return NextResponse.json({ success: true, processed: processedCount })
  } catch (error: any) {
    console.error("Processor Error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// Allow GET for easy external cron triggering (e.g. Vercel Cron or cron-job.org)
export const GET = POST
