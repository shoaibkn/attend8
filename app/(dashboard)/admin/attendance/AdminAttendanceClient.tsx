"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Search, Download, Loader2, Clock, Coffee, Fingerprint, ChevronLeft, ChevronRight, UserCircle } from "lucide-react"
import { getKnownPaycodes, getAttendanceByPaycode, getAttendanceForDate } from "./actions"

type PaycodeEntry = { paycode: string; name: string | null; email: string | null; hasAccount: boolean }

export default function AdminAttendanceClient({ initialPaycodes }: { initialPaycodes: PaycodeEntry[] }) {
  const [mode, setMode] = useState<"paycode" | "date">("paycode")
  const [selectedPaycode, setSelectedPaycode] = useState<string>("")
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0])
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0])
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [records, setRecords] = useState<any[]>([])
  const [reportMeta, setReportMeta] = useState<{ paycode: string; userName: string | null; hasAccount: boolean } | null>(null)
  const [loading, setLoading] = useState(false)

  // Drill-down
  const [drillDown, setDrillDown] = useState<{ open: boolean; record: any | null }>({ open: false, record: null })

  // Pagination
  const [page, setPage] = useState(1)
  const perPage = 15
  const totalPages = Math.ceil(records.length / perPage)
  const pagedRecords = records.slice((page - 1) * perPage, page * perPage)

  const handleSearch = async () => {
    setLoading(true)
    setPage(1)
    setReportMeta(null)
    try {
      if (mode === "paycode" && selectedPaycode) {
        const data = await getAttendanceByPaycode(selectedPaycode, startDate, endDate)
        setRecords(data.records)
        setReportMeta({ paycode: data.paycode, userName: data.userName, hasAccount: data.hasAccount })
      } else if (mode === "date") {
        const data = await getAttendanceForDate(selectedDate)
        setRecords(data)
        setReportMeta(null)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = () => {
    if (records.length === 0) return

    if (mode === "paycode") {
      const headers = ["Date", "Clock In", "Clock Out", "Punches", "Work Time (min)", "Break Time (min)"]
      const csvContent = [
        headers.join(","),
        ...records.map((r: any) => {
          const clockIn = r.clockIn ? new Date(r.clockIn).toLocaleTimeString() : ""
          const clockOut = r.clockOut ? new Date(r.clockOut).toLocaleTimeString() : ""
          return `"${r.date}","${clockIn}","${clockOut}",${r.totalPunches},${r.totalWorkMinutes ?? ""},${r.totalBreakMinutes ?? ""}`
        })
      ].join("\n")

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
      const link = document.createElement("a")
      link.href = URL.createObjectURL(blob)
      link.download = `attendance_${selectedPaycode}_${startDate}_to_${endDate}.csv`
      link.click()
    } else {
      const headers = ["Paycode", "Name", "Clock In", "Clock Out", "Punches", "Work Time (min)", "Break Time (min)"]
      const csvContent = [
        headers.join(","),
        ...records.map((r: any) => {
          const clockIn = r.clockIn ? new Date(r.clockIn).toLocaleTimeString() : ""
          const clockOut = r.clockOut ? new Date(r.clockOut).toLocaleTimeString() : ""
          return `"${r.paycode}","${r.name || ""}","${clockIn}","${clockOut}",${r.totalPunches},${r.totalWorkMinutes ?? ""},${r.totalBreakMinutes ?? ""}`
        })
      ].join("\n")

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
      const link = document.createElement("a")
      link.href = URL.createObjectURL(blob)
      link.download = `attendance_all_${selectedDate}.csv`
      link.click()
    }
  }

  const formatTime = (d: string | null) => d ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "-"
  const formatMinutes = (m: number | null) => {
    if (m === null || m === undefined) return "-"
    const h = Math.floor(m / 60)
    const min = m % 60
    return `${h}h ${min}m`
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card className="bg-card border-border">
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase">View Mode</label>
              <Select value={mode} onValueChange={(v: "paycode" | "date") => { setMode(v); setRecords([]); setReportMeta(null); }}>
                <SelectTrigger className="w-[180px] bg-muted/50 border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="paycode">By Paycode</SelectItem>
                  <SelectItem value="date">By Date</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {mode === "paycode" ? (
              <>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-muted-foreground uppercase">Employee Paycode</label>
                  <Select value={selectedPaycode} onValueChange={setSelectedPaycode}>
                    <SelectTrigger className="w-[300px] bg-muted/50 border-border">
                      <SelectValue placeholder="Select paycode" />
                    </SelectTrigger>
                    <SelectContent>
                      {initialPaycodes.map(p => (
                        <SelectItem key={p.paycode} value={p.paycode}>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold">{p.paycode}</span>
                            {p.name && <span className="text-muted-foreground">— {p.name}</span>}
                            {!p.hasAccount && <Badge variant="outline" className="text-[9px] ml-1">No Account</Badge>}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-muted-foreground uppercase">From</label>
                  <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-muted/50 border-border w-[160px]" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-muted-foreground uppercase">To</label>
                  <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-muted/50 border-border w-[160px]" />
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-muted-foreground uppercase">Date</label>
                <Input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} className="bg-muted/50 border-border w-[180px]" />
              </div>
            )}

            <Button onClick={handleSearch} disabled={loading} className="bg-emerald-600 hover:bg-emerald-700 h-10">
              {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Search className="w-4 h-4 mr-2" />}
              Search
            </Button>

            {records.length > 0 && (
              <Button variant="outline" onClick={handleDownload} className="border-border h-10">
                <Download className="w-4 h-4 mr-2" />
                CSV
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Report meta info */}
      {reportMeta && (
        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <UserCircle className="w-10 h-10 text-muted-foreground" />
              <div>
                <p className="text-lg font-semibold">
                  Paycode: <span className="font-mono text-emerald-500">{reportMeta.paycode}</span>
                </p>
                {reportMeta.userName ? (
                  <p className="text-sm text-muted-foreground">{reportMeta.userName}</p>
                ) : (
                  <p className="text-sm text-yellow-500">No linked user account — attendance computed from raw punch logs.</p>
                )}
              </div>
              <div className="ml-auto">
                <Badge variant="outline" className={reportMeta.hasAccount ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"}>
                  {reportMeta.hasAccount ? "Linked Account" : "No Account"}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      <Card className="bg-card border-border overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
          <CardTitle className="text-lg">
            {records.length > 0 ? `${records.length} day${records.length > 1 ? "s" : ""} found` : "Attendance Records"}
          </CardTitle>
          {totalPages > 1 && (
            <div className="flex items-center gap-2 bg-muted/50 p-1 rounded-lg border border-border">
              <Button variant="ghost" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="h-7 w-7 p-0">
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-xs font-mono px-2">Page {page}/{totalPages}</span>
              <Button variant="ghost" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="h-7 w-7 p-0">
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 border-border">
              {mode === "date" && <TableHead>Paycode</TableHead>}
              {mode === "date" && <TableHead>Name</TableHead>}
              <TableHead>Date</TableHead>
              <TableHead>Clock In</TableHead>
              <TableHead>Clock Out</TableHead>
              <TableHead>Punches</TableHead>
              <TableHead>Work Time</TableHead>
              <TableHead className="text-right">Break Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagedRecords.map((record: any, idx: number) => (
              <TableRow
                key={idx}
                className="border-border hover:bg-accent/30 transition-colors cursor-pointer"
                onClick={() => mode === "paycode" ? setDrillDown({ open: true, record }) : null}
              >
                {mode === "date" && (
                  <TableCell>
                    <Badge variant="outline" className="font-mono text-xs">{record.paycode}</Badge>
                  </TableCell>
                )}
                {mode === "date" && (
                  <TableCell className="text-sm">
                    {record.name || <span className="text-muted-foreground italic">Unlinked</span>}
                  </TableCell>
                )}
                <TableCell className="font-medium">
                  {new Date(record.date + "T00:00:00").toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{formatTime(record.clockIn)}</TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{formatTime(record.clockOut)}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-xs font-mono bg-muted/30">{record.totalPunches}</Badge>
                </TableCell>
                <TableCell>
                  <span className="font-mono text-sm text-emerald-500 font-semibold">{formatMinutes(record.totalWorkMinutes)}</span>
                </TableCell>
                <TableCell className="text-right">
                  {record.totalBreakMinutes > 0 ? (
                    <Badge variant="outline" className="text-xs font-mono bg-orange-500/5 text-orange-500 border-orange-500/20">
                      {formatMinutes(record.totalBreakMinutes)}
                    </Badge>
                  ) : <span className="text-xs text-muted-foreground">—</span>}
                </TableCell>
              </TableRow>
            ))}
            {records.length === 0 && !loading && (
              <TableRow>
                <TableCell colSpan={mode === "date" ? 8 : 6} className="text-center py-12 text-muted-foreground">
                  <Clock className="w-8 h-8 mx-auto mb-2 opacity-20" />
                  <p>Select a paycode or date and click Search.</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Drill-down dialog for paycode mode */}
      <Dialog open={drillDown.open} onOpenChange={(open) => setDrillDown(prev => ({ ...prev, open }))}>
        <DialogContent className="bg-card border-border max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Punch Timeline — {reportMeta?.paycode || "Employee"} — {drillDown.record ? new Date(drillDown.record.date + "T00:00:00").toLocaleDateString() : ""}
            </DialogTitle>
          </DialogHeader>
          {drillDown.record && (
            <div className="space-y-4 pt-4">
              {/* Summary */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-muted/30 rounded-lg p-3">
                  <p className="text-xs text-muted-foreground uppercase font-semibold">Clock In</p>
                  <p className="font-mono text-lg">{formatTime(drillDown.record.clockIn)}</p>
                </div>
                <div className="bg-muted/30 rounded-lg p-3">
                  <p className="text-xs text-muted-foreground uppercase font-semibold">Clock Out</p>
                  <p className="font-mono text-lg">{formatTime(drillDown.record.clockOut)}</p>
                </div>
                <div className="bg-emerald-500/5 rounded-lg p-3 border border-emerald-500/20">
                  <p className="text-xs text-muted-foreground uppercase font-semibold">Net Work</p>
                  <p className="font-mono text-lg text-emerald-500">{formatMinutes(drillDown.record.totalWorkMinutes)}</p>
                </div>
              </div>

              {/* Breaks */}
              {drillDown.record.breaks?.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-muted-foreground mb-2 uppercase">Breaks</h4>
                  <div className="space-y-1">
                    {drillDown.record.breaks.map((b: any, i: number) => (
                      <div key={i} className="flex items-center justify-between bg-orange-500/5 rounded-lg p-2 border border-orange-500/10">
                        <div className="flex items-center gap-2">
                          <Coffee className="w-3 h-3 text-orange-400" />
                          <span className="text-sm font-mono">{formatTime(b.startTime)} → {b.endTime ? formatTime(b.endTime) : "ongoing"}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Raw punches */}
              {drillDown.record.punchLogs?.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-muted-foreground mb-2 uppercase">Raw Biometric Punches</h4>
                  <div className="border border-border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/30 border-border">
                          <TableHead className="w-[60px]">#</TableHead>
                          <TableHead>Time</TableHead>
                          <TableHead>Device</TableHead>
                          <TableHead className="text-right">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {drillDown.record.punchLogs.map((log: any, i: number) => (
                          <TableRow key={log.id} className="border-border">
                            <TableCell className="font-mono text-muted-foreground">{i + 1}</TableCell>
                            <TableCell className="font-mono text-sm">
                              {new Date(log.punchTime).toLocaleTimeString()}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Fingerprint className="w-3 h-3 text-muted-foreground" />
                                <span className="text-sm">{log.deviceName}</span>
                                {log.deviceLocation && <span className="text-xs text-muted-foreground">({log.deviceLocation})</span>}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              {log.isProcessed ? (
                                <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-xs">Processed</Badge>
                              ) : (
                                <Badge variant="outline" className="text-xs text-yellow-500 border-yellow-500/20 bg-yellow-500/5">Pending</Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
