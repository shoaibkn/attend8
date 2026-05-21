import prisma from "@/lib/prisma"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { SerialNumber, AuthToken, PunchLog: punch } = body.RealTime ?? {}

    if (!SerialNumber || !punch) {
      return new Response(null, { status: 400 })
    }

    // 1. Find device by serial number
    const device = await prisma.biometricDevice.findFirst({
      where: { serialNumber: SerialNumber },
    })

    // 2. Validate auth token — return 401 silently if invalid
    if (!device || (device.authToken && device.authToken !== AuthToken)) {
      return new Response(null, { status: 401 })
    }

    // 3. Parse and normalise punch time to UTC
    // The device usually sends "YYYY-MM-DD HH:MM:SS GMT +XXXX"
    const punchTime = new Date(punch.LogTime)

    // 4. Insert raw PunchLog — do NOT process Attendance inline
    await prisma.$transaction([
      prisma.punchLog.create({
        data: {
          deviceId:    device.id,
          employeeId:  punch.UserId,
          punchTime,
          punchType:   punch.Type === "CheckIn" ? "CHECKIN" : punch.Type === "CheckOut" ? "CHECKOUT" : "UNKNOWN",
          inputType:   punch.InputType?.toUpperCase() ?? "FINGERPRINT",
          temperature: punch.Temperature ? parseFloat(punch.Temperature) : null,
          rawPayload:  JSON.stringify(body),   // String, not Json
          isProcessed: false,
        },
      }),
      prisma.biometricDevice.update({
        where: { id: device.id },
        data:  { lastSeenAt: new Date(), status: "ONLINE" },
      }),
    ])

    return new Response(null, { status: 200 })
  } catch (error) {
    console.error("ADMS Webhook Error:", error)
    return new Response(null, { status: 500 })
  }
}
