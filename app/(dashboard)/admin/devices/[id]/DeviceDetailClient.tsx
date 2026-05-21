"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { fetchDeviceLogs, syncDeviceLogs } from "./actions"
import { useRouter } from "next/navigation"
import { 
  Database, 
  MapPin, 
  Download, 
  RefreshCw, 
  Loader2, 
  HardDrive, 
  Clock, 
  Activity 
} from "lucide-react"

export default function DeviceDetailClient({ device }: { device: any }) {
  const router = useRouter()
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  const handleFetchLogs = async () => {
    setLoading(true)
    setError(null)
    setSuccess(null)
    try {
      const fetchedLogs = await fetchDeviceLogs(device.id)
      setLogs(fetchedLogs)
      setCurrentPage(1)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSync = async () => {
    setSyncing(true)
    setError(null)
    setSuccess(null)
    try {
      const res = await syncDeviceLogs(device.id)
      setSuccess(`Successfully synchronized ${res.count} new logs to the database.`)
      router.refresh()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSyncing(false)
    }
  }

  const handleDownload = () => {
    if (logs.length === 0) return

    const headers = ["ID (Serial Number)", "Paycode", "Time"]
    const csvContent = [
      headers.join(","),
      ...logs.map(log => `${log.id},${log.paycode},"${new Date(log.time).toLocaleString()}"`)
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute("download", `device_logs_${device.name}_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">{device.name}</h2>
          <p className="text-muted-foreground font-mono mt-1 text-sm">{device.serialNumber || "No Serial Number"}</p>
        </div>
        <div className="flex gap-2 items-center">
          {device.status === "ONLINE" ? (
            <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-sm py-1 px-3">ONLINE</Badge>
          ) : (
            <Badge variant="outline" className="text-muted-foreground text-sm py-1 px-3">OFFLINE</Badge>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <MapPin className="w-3 h-3" /> Location
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-medium">{device.location}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-3 h-3" /> Last Seen
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-medium">{device.lastSeenAt ? new Date(device.lastSeenAt).toLocaleString() : "Never"}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <Activity className="w-3 h-3" /> Usage Type
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-medium capitalize">{device.usageType.replace('_', ' ').toLowerCase()}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
          <div className="space-y-1">
            <CardTitle className="text-xl font-bold flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-emerald-500" />
              Machine Logs {logs.length > 0 && `(${logs.length} total)`}
            </CardTitle>
            <p className="text-sm text-muted-foreground">Pull logs directly from the terminal via local network.</p>
          </div>
          <div className="flex items-center gap-4">
            {logs.length > itemsPerPage && (
              <div className="flex items-center gap-2 bg-muted/50 p-1 rounded-lg border border-border">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="h-7 w-7 p-0"
                >
                  &lt;
                </Button>
                <span className="text-[10px] font-mono px-2">
                  Page {currentPage} of {Math.ceil(logs.length / itemsPerPage)}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(Math.ceil(logs.length / itemsPerPage), prev + 1))}
                  disabled={currentPage === Math.ceil(logs.length / itemsPerPage)}
                  className="h-7 w-7 p-0"
                >
                  &gt;
                </Button>
              </div>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleFetchLogs}
                disabled={loading || syncing}
                className="border-border hover:bg-accent"
              >
                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                Preview Logs
              </Button>
              <Button
                onClick={handleSync}
                disabled={loading || syncing}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {syncing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Database className="w-4 h-4 mr-2" />}
                Sync to DB
              </Button>
              {logs.length > 0 && (
                <Button onClick={handleDownload} className="bg-emerald-600 hover:bg-emerald-700">
                  <Download className="w-4 h-4 mr-2" />
                  CSV
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {error && (
            <div className="p-4 mb-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-lg text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="p-4 mb-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-lg text-sm">
              {success}
            </div>
          )}

          <div className="border border-border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 border-border">
                  <TableHead>ID (Serial Number)</TableHead>
                  <TableHead>Paycode</TableHead>
                  <TableHead className="text-right">Punch Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((log, i) => (
                  <TableRow key={i} className="border-border hover:bg-accent/30 transition-colors">
                    <TableCell className="font-mono text-muted-foreground">{log.id}</TableCell>
                    <TableCell className="font-semibold text-emerald-500">{log.paycode}</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {new Date(log.time).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
                {logs.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                      <HardDrive className="w-8 h-8 mx-auto mb-2 opacity-20" />
                      <p>No logs fetched yet. Click "Fetch Logs" to pull data from the machine.</p>
                    </TableCell>
                  </TableRow>
                )}
                {loading && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-12">
                      <Loader2 className="w-8 h-8 mx-auto animate-spin text-emerald-500 mb-2" />
                      <p className="text-sm text-muted-foreground">Establishing connection and pulling logs...</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
