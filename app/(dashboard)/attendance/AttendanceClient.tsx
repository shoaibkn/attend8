"use client"

import { useState, useEffect } from "react"
import { clockIn, clockOut, startBreak, endBreak } from "./actions"
import { Button } from "@/components/ui/button"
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
import { Play, Square, Coffee, LogOut, Clock, Timer, Loader2 } from "lucide-react"

export default function AttendanceClient({ todayAttendance, recentAttendance }: { todayAttendance: any, recentAttendance: any[] }) {
  const [loading, setLoading] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const handleAction = async (action: () => Promise<any>) => {
    setLoading(true)
    try {
      await action()
    } catch (error: any) {
      alert(error.message)
    } finally {
      setLoading(false)
    }
  }

  const activeBreak = todayAttendance?.breaks?.find((b: any) => !b.endTime)
  const isClockedIn = !!todayAttendance?.clockIn && !todayAttendance?.clockOut

  const formatDuration = (start: string, end?: string) => {
    const startTime = new Date(start).getTime()
    const endTime = end ? new Date(end).getTime() : currentTime.getTime()
    const diff = endTime - startTime

    if (diff < 0) return "0h 0m"

    const hours = Math.floor(diff / 3600000)
    const minutes = Math.floor((diff % 3600000) / 60000)
    const seconds = Math.floor((diff % 60000) / 1000)
    return end ? `${hours}h ${minutes}m` : `${hours}h ${minutes}m ${seconds}s`
  }

  const formatMinutes = (mins: number | null) => {
    if (mins === null || mins === undefined) return "-"
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return `${h}h ${m}m`
  }

  const formatTime = (dateStr: string | null) => {
    if (!dateStr) return "-"
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  // Paginate recent attendance
  const [page, setPage] = useState(1)
  const perPage = 10
  const totalPages = Math.ceil(recentAttendance.length / perPage)
  const pagedRecords = recentAttendance.slice((page - 1) * perPage, page * perPage)

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Left column: Today's session */}
      <div className="space-y-6">
        <Card className="bg-card border-border shadow-lg">
          <CardHeader className="pb-3">
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg">Today's Session</CardTitle>
              <Badge 
                variant={isClockedIn ? "default" : "outline"} 
                className={isClockedIn ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : activeBreak ? "bg-orange-500/10 text-orange-500 border-orange-500/20" : ""}
              >
                {activeBreak ? "ON BREAK" : isClockedIn ? "ACTIVE" : todayAttendance?.clockOut ? "COMPLETED" : "NOT STARTED"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center py-2">
              <p className="text-4xl font-bold font-mono tracking-tighter">
                {currentTime.toLocaleTimeString()}
              </p>
              <p className="text-muted-foreground mt-1 text-sm">{currentTime.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {!todayAttendance?.clockIn ? (
                <Button onClick={() => handleAction(clockIn)} disabled={loading} className="col-span-2 bg-emerald-600 hover:bg-emerald-700 h-12">
                  {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Play className="w-4 h-4 mr-2" />} Clock In
                </Button>
              ) : !todayAttendance?.clockOut ? (
                <>
                  {activeBreak ? (
                    <Button onClick={() => handleAction(endBreak)} disabled={loading} variant="outline" className="col-span-2 border-orange-500/50 text-orange-500 hover:bg-orange-500/10 h-12">
                      {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Coffee className="w-4 h-4 mr-2" />} End Break
                    </Button>
                  ) : (
                    <>
                      <Button onClick={() => handleAction(() => startBreak())} disabled={loading} variant="outline" className="border-border hover:bg-accent h-12">
                        <Coffee className="w-4 h-4 mr-2" /> Break
                      </Button>
                      <Button onClick={() => handleAction(clockOut)} disabled={loading} variant="destructive" className="h-12">
                        <LogOut className="w-4 h-4 mr-2" /> Clock Out
                      </Button>
                    </>
                  )}
                </>
              ) : (
                <Button disabled className="col-span-2 opacity-50 cursor-not-allowed h-12">
                  <Square className="w-4 h-4 mr-2" /> Session Completed
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Live timer card */}
        {isClockedIn && todayAttendance.clockIn && (
          <Card className="bg-emerald-500/5 border-emerald-500/20">
            <CardContent className="pt-6">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Timer className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm text-muted-foreground">Active Time</span>
                </div>
                <span className="text-xl font-bold text-emerald-500 font-mono">
                  {formatDuration(todayAttendance.clockIn)}
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Today's breaks */}
        {todayAttendance?.breaks?.length > 0 && (
          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Today's Breaks</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {todayAttendance.breaks.map((b: any, i: number) => (
                <div key={i} className="flex justify-between items-center py-2 border-b border-border last:border-0">
                  <div className="flex items-center gap-2">
                    <Coffee className="w-3 h-3 text-orange-400" />
                    <span className="text-sm">
                      {formatTime(b.startTime)} → {b.endTime ? formatTime(b.endTime) : "ongoing..."}
                    </span>
                  </div>
                  <Badge variant="outline" className="text-xs font-mono">
                    {b.endTime ? formatDuration(b.startTime, b.endTime) : "active"}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Right column: History */}
      <div className="lg:col-span-2 space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-semibold">Attendance History</h3>
          {totalPages > 1 && (
            <div className="flex items-center gap-2 bg-muted/50 p-1 rounded-lg border border-border">
              <Button variant="ghost" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="h-7 w-7 p-0">&lt;</Button>
              <span className="text-xs font-mono px-2">Page {page}/{totalPages}</span>
              <Button variant="ghost" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="h-7 w-7 p-0">&gt;</Button>
            </div>
          )}
        </div>
        <Card className="bg-card border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 border-border">
                <TableHead>Date</TableHead>
                <TableHead>Clock In</TableHead>
                <TableHead>Clock Out</TableHead>
                <TableHead>Breaks</TableHead>
                <TableHead>Work Time</TableHead>
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagedRecords.map((record: any) => (
                <TableRow key={record.id} className="border-border hover:bg-accent/30 transition-colors">
                  <TableCell className="font-medium">
                    {new Date(record.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {formatTime(record.clockIn)}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {formatTime(record.clockOut)}
                  </TableCell>
                  <TableCell>
                    {record.breaks?.length > 0 ? (
                      <Badge variant="outline" className="text-xs font-mono bg-orange-500/5 text-orange-500 border-orange-500/20">
                        {record.breaks.length} break{record.breaks.length > 1 ? "s" : ""} · {formatMinutes(record.totalBreakMinutes)}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-sm text-emerald-500 font-semibold">
                      {formatMinutes(record.totalWorkMinutes)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      {record.source || "MANUAL"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge 
                      className={
                        record.status === "PRESENT" ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" :
                        record.status === "LATE" ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/20" :
                        record.status === "ABSENT" ? "bg-red-500/10 text-red-500 border-red-500/20" :
                        "bg-blue-500/10 text-blue-500 border-blue-500/20"
                      }
                    >
                      {record.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {recentAttendance.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                    <Clock className="w-8 h-8 mx-auto mb-2 opacity-20" />
                    <p>No attendance history found.</p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
    </div>
  )
}
