"use client"

import { useState } from "react"
import { testDeviceConnection } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Cpu, Wifi, WifiOff, Loader2, Play } from "lucide-react"

export default function DeviceTestPage() {
  const [ip, setIp] = useState("192.168.1.201")
  const [port, setPort] = useState("4370")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  const handleTest = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setResult(null)
    setCurrentPage(1)
    
    try {
      const res = await testDeviceConnection(ip, parseInt(port))
      if (res.success) {
        setResult(res)
      } else {
        setError(res.error || "Unknown error")
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const paginatedLogs = result?.allLogs?.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  ) || []

  const totalPages = Math.ceil((result?.logCount || 0) / itemsPerPage)

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Biometric Connection Test</h2>
        <p className="text-neutral-400">Test PULL mode connection to ZKTeco devices using ZK Protocol.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-1 bg-card border-border">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Target Device</CardTitle>
            <CardDescription>Enter machine network details.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleTest} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-neutral-500 uppercase">IP Address</label>
                <Input 
                  value={ip} 
                  onChange={e => setIp(e.target.value)} 
                  placeholder="192.168.1.201" 
                  className="bg-background border-input"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-neutral-500 uppercase">Port</label>
                <Input 
                  value={port} 
                  onChange={e => setPort(e.target.value)} 
                  placeholder="4370" 
                  className="bg-background border-input"
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-700">
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Test Connection
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="md:col-span-2 space-y-6">
          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-500">
              <WifiOff className="w-5 h-5 flex-shrink-0" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          {result && (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <Card className="bg-card border-border">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-emerald-500/10 rounded-lg text-emerald-500">
                        <Wifi className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs text-neutral-500 font-semibold uppercase">Status</p>
                        <p className="text-lg font-bold">Connected</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-card border-border">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-blue-500/10 rounded-lg text-blue-500">
                        <Cpu className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs text-neutral-500 font-semibold uppercase">Enrolled Users</p>
                        <p className="text-lg font-bold">{result.userCount}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="bg-card border-border">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-medium">Punch Data ({result.logCount} total logs)</CardTitle>
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="h-8 w-8 p-0"
                    >
                      &lt;
                    </Button>
                    <span className="text-xs font-mono">
                      Page {currentPage} of {totalPages}
                    </span>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="h-8 w-8 p-0"
                    >
                      &gt;
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="border border-border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border">
                          <TableHead>User ID</TableHead>
                          <TableHead>Time</TableHead>
                          <TableHead className="text-right">Type</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedLogs.map((log: any, i: number) => (
                          <TableRow key={i} className="border-border hover:bg-accent/50">
                            <TableCell className="font-mono text-xs">{log.deviceUserId}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {new Date(log.recordTime).toLocaleString()}
                            </TableCell>
                            <TableCell className="text-right">
                              <Badge variant="outline" className="text-[10px]">PULL_MODE</Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {!result && !error && !loading && (
            <div className="h-full flex flex-col items-center justify-center p-12 border-2 border-dashed border-border rounded-xl text-muted-foreground space-y-2">
              <Wifi className="w-8 h-8 opacity-20" />
              <p>Enter IP and Port to start testing</p>
              <p className="text-xs">Note: Your machine must be reachable via local network or public IP.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
