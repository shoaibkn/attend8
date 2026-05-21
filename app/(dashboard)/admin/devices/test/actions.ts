"use server"

// @ts-ignore
import ZKLib from "node-zklib"

export async function testDeviceConnection(ip: string, port: number) {
  let zkInstance = new ZKLib(ip, port, 5200, 5000)
  
  try {
    await zkInstance.createSocket()
    
    // Get device info as a test
    const users = await zkInstance.getUsers()
    const logs = await zkInstance.getAttendances()
    
    await zkInstance.disconnect()
    
    return {
      success: true,
      message: "Connected successfully",
      userCount: users.data?.length || 0,
      logCount: logs.data?.length || 0,
      allLogs: logs.data || []
    }
  } catch (error: any) {
    console.error("ZKLib Test Error:", error)
    return {
      success: false,
      error: error.message || "Connection failed. Make sure the device is reachable and the IP/Port are correct."
    }
  }
}
