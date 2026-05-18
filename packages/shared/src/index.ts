export const productName = "QuestLine";

export type HealthStatus = "ok";

export const USER_ROLES = {
  COACH: "COACH",
  ATHLETE: "ATHLETE",
  ADMIN: "ADMIN"
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const USER_STATUSES = {
  PENDING_ROLE_SELECTION: "PENDING_ROLE_SELECTION",
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
  DEACTIVATED: "DEACTIVATED",
  DELETED: "DELETED"
} as const;

export type UserStatus = (typeof USER_STATUSES)[keyof typeof USER_STATUSES];

export const COACH_VERIFICATION_STATUSES = {
  NOT_STARTED: "NOT_STARTED",
  DRAFT: "DRAFT",
  PENDING_REVIEW: "PENDING_REVIEW",
  NEEDS_MORE_INFO: "NEEDS_MORE_INFO",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  SUSPENDED: "SUSPENDED"
} as const;

export type CoachVerificationStatus =
  (typeof COACH_VERIFICATION_STATUSES)[keyof typeof COACH_VERIFICATION_STATUSES];

export const RELATIONSHIP_STATUSES = {
  INVITED: "INVITED",
  PENDING_SETUP: "PENDING_SETUP",
  ACTIVE: "ACTIVE",
  PAUSED: "PAUSED",
  ENDED: "ENDED",
  REJECTED: "REJECTED"
} as const;

export type RelationshipStatus =
  (typeof RELATIONSHIP_STATUSES)[keyof typeof RELATIONSHIP_STATUSES];

export const INVITE_STATUSES = {
  SENT: "SENT",
  ACCEPTED: "ACCEPTED",
  REJECTED: "REJECTED",
  EXPIRED: "EXPIRED",
  CANCELLED: "CANCELLED"
} as const;

export type InviteStatus =
  (typeof INVITE_STATUSES)[keyof typeof INVITE_STATUSES];

export const SESSION_STATUSES = {
  SCHEDULED: "SCHEDULED",
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
  NO_SHOW: "NO_SHOW"
} as const;

export type SessionStatus =
  (typeof SESSION_STATUSES)[keyof typeof SESSION_STATUSES];

export const ATTENDANCE_STATUSES = {
  PRESENT: "PRESENT",
  ABSENT: "ABSENT",
  LATE: "LATE",
  CANCELLED: "CANCELLED",
  EXCUSED: "EXCUSED"
} as const;

export type AttendanceStatus =
  (typeof ATTENDANCE_STATUSES)[keyof typeof ATTENDANCE_STATUSES];

export const PAYMENT_STATUSES = {
  PENDING: "PENDING",
  PAID: "PAID",
  FAILED: "FAILED",
  CANCELLED: "CANCELLED",
  REFUNDED: "REFUNDED",
  OVERDUE: "OVERDUE"
} as const;

export type PaymentStatus =
  (typeof PAYMENT_STATUSES)[keyof typeof PAYMENT_STATUSES];

export const MESSAGE_THREAD_STATUSES = {
  ACTIVE: "ACTIVE",
  ARCHIVED: "ARCHIVED",
  BLOCKED: "BLOCKED",
  REPORTED: "REPORTED"
} as const;

export type MessageThreadStatus =
  (typeof MESSAGE_THREAD_STATUSES)[keyof typeof MESSAGE_THREAD_STATUSES];

export const SPORT_DISCIPLINES = [
  "SWIMMING",
  "BODYBUILDING",
  "RUNNING",
  "FOOTBALL",
  "FUTSAL",
  "BASKETBALL",
  "VOLLEYBALL",
  "MARTIAL_ARTS",
  "TENNIS",
  "GENERAL_FITNESS",
  "OTHER"
] as const;

export type SportDiscipline = (typeof SPORT_DISCIPLINES)[number];

export const API_ERROR_CODES = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  RATE_LIMITED: "RATE_LIMITED",
  INTERNAL_ERROR: "INTERNAL_ERROR"
} as const;

export type ApiErrorCode =
  (typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];
