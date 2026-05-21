// Single source of truth for all string-enum constants
export const Role = { ADMIN: "admin", MANAGER: "manager", EMPLOYEE: "employee" } as const
export type Role = typeof Role[keyof typeof Role]

export const LeaveType    = { ANNUAL: "ANNUAL", SICK: "SICK", CASUAL: "CASUAL", UNPAID: "UNPAID" } as const
export type LeaveType     = typeof LeaveType[keyof typeof LeaveType]

export const LeaveStatus  = { PENDING: "PENDING", APPROVED: "APPROVED", REJECTED: "REJECTED", CANCELLED: "CANCELLED" } as const
export type LeaveStatus   = typeof LeaveStatus[keyof typeof LeaveStatus]

export const DeviceType      = { FINGERPRINT: "FINGERPRINT", FACE: "FACE", CARD: "CARD", MULTIMODAL: "MULTIMODAL" } as const
export type DeviceType       = typeof DeviceType[keyof typeof DeviceType]

export const ConnectionMode  = { PUSH: "PUSH", PULL: "PULL" } as const
export type ConnectionMode   = typeof ConnectionMode[keyof typeof ConnectionMode]

export const DeviceStatus    = { ONLINE: "ONLINE", OFFLINE: "OFFLINE", ERROR: "ERROR", SYNCING: "SYNCING" } as const
export type DeviceStatus     = typeof DeviceStatus[keyof typeof DeviceStatus]

export const DeviceUsageType = { CHECKIN_ONLY: "CHECKIN_ONLY", CHECKOUT_ONLY: "CHECKOUT_ONLY", BOTH: "BOTH" } as const
export type DeviceUsageType  = typeof DeviceUsageType[keyof typeof DeviceUsageType]

export const PunchType  = { CHECKIN: "CHECKIN", CHECKOUT: "CHECKOUT", UNKNOWN: "UNKNOWN" } as const
export type PunchType   = typeof PunchType[keyof typeof PunchType]

export const InputType  = { FINGERPRINT: "FINGERPRINT", FACE: "FACE", CARD: "CARD", PIN: "PIN" } as const
export type InputType   = typeof InputType[keyof typeof InputType]

export const ShiftType  = { MORNING: "MORNING", AFTERNOON: "AFTERNOON", NIGHT: "NIGHT", FLEXIBLE: "FLEXIBLE" } as const
export type ShiftType   = typeof ShiftType[keyof typeof ShiftType]

export const AttendanceStatus = { PRESENT: "PRESENT", ABSENT: "ABSENT", LATE: "LATE", HALF_DAY: "HALF_DAY" } as const
export type AttendanceStatus   = typeof AttendanceStatus[keyof typeof AttendanceStatus]

export const AttendanceSource = { MANUAL: "MANUAL", BIOMETRIC: "BIOMETRIC" } as const
export type AttendanceSource   = typeof AttendanceSource[keyof typeof AttendanceSource]

export const BreakType = { BREAK: "BREAK", LUNCH: "LUNCH", TEA: "TEA" } as const
export type BreakType  = typeof BreakType[keyof typeof BreakType]
