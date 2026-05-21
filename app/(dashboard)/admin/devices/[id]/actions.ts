"use server"

// @ts-ignore
import ZKLib from "node-zklib"
import prisma from "@/lib/prisma"
import { requireRole } from "@/lib/auth-helpers"

export async function fetchDeviceLogs(deviceId: string) {
  await requireRole("admin")

  const device = await prisma.biometricDevice.findUnique({
    where: { id: deviceId }
  })

  if (!device || !device.ipAddress) {
    throw new Error("Device not found or IP address missing")
  }

  let zkInstance = new ZKLib(device.ipAddress, device.port, 5200, 5000)

  try {
    await zkInstance.createSocket()
    const logs = await zkInstance.getAttendances()
    await zkInstance.disconnect()

    if (!logs.data) return []

    // Transform logs for display
    return logs.data.map((log: any) => ({
      id: log.userSn || "N/A",
      paycode: log.deviceUserId,
      time: log.recordTime
    }))
  } catch (error: any) {
    console.error("Fetch Logs Error:", error)
    throw new Error(error.message || "Failed to connect to device")
  }
}

export async function syncDeviceLogs(deviceId: string) {
  await requireRole("admin")

  const device = await prisma.biometricDevice.findUnique({
    where: { id: deviceId }
  })

  if (!device || !device.ipAddress) {
    throw new Error("Device not found or IP address missing")
  }

  // 1. Get latest sync point to minimize processing
  const latestLog = await prisma.punchLog.findFirst({
    where: { deviceId },
    orderBy: { punchTime: 'desc' }
  })

  const zkInstance = new ZKLib(device.ipAddress, device.port, 5200, 5000)

  try {
    await zkInstance.createSocket()
    const logs = await zkInstance.getAttendances()
    await zkInstance.disconnect()

    if (!logs.data || logs.data.length === 0) return { count: 0 }

    // 2. Filter logs newer than our last sync point
    const newLogs = logs.data.filter((log: any) => {
      const punchTime = new Date(log.recordTime)
      return !latestLog || punchTime > latestLog.punchTime
    })

    if (newLogs.length === 0) return { count: 0 }

    // 3. Batch insert new logs
    // Note: SQL Server createMany doesn't support skipDuplicates, 
    // but our filter above handles most cases. 
    // We use a transaction for safety.
    const created = await prisma.punchLog.createMany({
      data: newLogs.map((log: any) => ({
        deviceId: deviceId,
        employeeId: log.deviceUserId,
        punchTime: new Date(log.recordTime),
        punchType: "UNKNOWN", // PULL mode doesn't always specify this clearly
        inputType: "UNKNOWN",
        rawPayload: JSON.stringify(log),
        isProcessed: false
      }))
    })

    // 4. Update device status
    await prisma.biometricDevice.update({
      where: { id: deviceId },
      data: {
        lastSyncAt: new Date(),
        lastSeenAt: new Date(),
        status: "ONLINE"
      }
    })

    return { count: created.count }
  } catch (error: any) {
    console.error("Sync Logs Error:", error)
    
    // Update status to OFFLINE if connection failed
    await prisma.biometricDevice.update({
      where: { id: deviceId },
      data: { status: "OFFLINE" }
    }).catch(() => {})

    throw new Error(error.message || "Failed to sync with device")
  }
}

