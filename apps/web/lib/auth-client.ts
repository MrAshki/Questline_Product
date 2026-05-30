export type UserRole =
  | "ATHLETE"
  | "COACH"
  | "CLUB_ADMIN"
  | "PARENT"
  | "SUPER_ADMIN"
  | "MODERATOR";

export type SafeUser = {
  id: string;
  mobile: string;
  email: string | null;
  role: UserRole | null;
  status: string;
  displayName: string | null;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  user: SafeUser;
};

export type ProfileVisibility = "PUBLIC" | "PRIVATE";

export type FollowStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "BLOCKED"
  | "CANCELLED";

export type VisibilityLevel = "OWNER" | "PUBLIC" | "PRIVATE_PREVIEW";

export type ProfilePreview = {
  userId: string;
  role: UserRole | null;
  profileVisibility: ProfileVisibility;
  visibilityLevel: VisibilityLevel;
  displayName: string | null;
  avatarUrl?: string | null;
  publicName: string | null;
  city: string | null;
  coachProfileId: string | null;
  athleteProfileId: string | null;
};

export type OwnCoachProfile = {
  userId: string;
  role: UserRole | null;
  profileVisibility: ProfileVisibility;
  visibilityLevel: "OWNER";
  displayName: string | null;
  avatarUrl: string | null;
  publicName: string | null;
  city: string | null;
  coachProfileId: string;
  bio: string | null;
};

export type OwnAthleteProfile = {
  userId: string;
  role: UserRole | null;
  profileVisibility: ProfileVisibility;
  visibilityLevel: "OWNER";
  displayName: string | null;
  avatarUrl: string | null;
  publicName: string | null;
  city: string | null;
  athleteProfileId: string;
};

export type CoachPublicProfile = {
  userId: string;
  role: UserRole | null;
  profileVisibility: ProfileVisibility;
  visibilityLevel: VisibilityLevel;
  displayName: string | null;
  avatarUrl: string | null;
  publicName: string | null;
  city: string | null;
  coachProfileId: string;
  viewerFollow: {
    id: string;
    status: FollowStatus;
  } | null;
  bio?: string | null;
};

export type CoachAthleteProfilePreview = {
  userId: string;
  athleteProfileId: string;
  role: "ATHLETE";
  displayName: string | null;
  avatarUrl: string | null;
  publicName: string | null;
  city: string | null;
  profileVisibility: ProfileVisibility;
  visibilityLevel: "PUBLIC" | "PRIVATE_PREVIEW";
  viewerFollowRequest: {
    id: string;
    status: FollowStatus;
    direction: "INCOMING";
  } | null;
};

export type FollowUserSummary = {
  userId: string;
  displayName: string | null;
  avatarUrl: string | null;
  athleteProfileId?: string | null;
  coachProfileId?: string | null;
  publicName: string | null;
  city: string | null;
};

export type FollowItem = {
  id: string;
  status: FollowStatus;
  requestedAt: string;
  acceptedAt: string | null;
  rejectedAt: string | null;
  cancelledAt: string | null;
  follower: FollowUserSummary;
  target: FollowUserSummary;
};

export type FollowListResponse = {
  items: FollowItem[];
};

export type FollowSummaryResponse = {
  followingAccepted: number;
  followingPending: number;
  followersAccepted: number;
  followersPending: number;
};

export type CoachVerificationStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "NEEDS_MORE_INFO"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED";

export type CoachVerificationDocumentType =
  | "NATIONAL_ID"
  | "SPORT_CERTIFICATE"
  | "CREDENTIAL"
  | "BANK_INFO"
  | "OTHER";

export type CoachSportDisciplineApprovalStatus =
  | "PENDING_REVIEW"
  | "NEEDS_MORE_INFO"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED";

export type CoachAthleteConnectionStatus =
  | "DRAFT"
  | "INVITED"
  | "PENDING_ACCEPTANCE"
  | "PENDING_SETUP"
  | "ACTIVE"
  | "PAUSED"
  | "ENDED"
  | "REJECTED"
  | "CANCELLED";

export type RenewalAlertType =
  | "ACCESS_LIMITED"
  | "ACCESS_ENDED"
  | "RENEWAL_REQUIRED"
  | "NEAR_END"
  | "PERIOD_ENDED"
  | "LOW_SESSIONS";

export type RenewalAlertSeverity = "info" | "warning" | "danger";

export type RenewalStatus =
  | "ACTIVE"
  | "NEAR_END"
  | "RENEWAL_REQUIRED"
  | "ENDED";

export type AccessStatus = "ACTIVE" | "LIMITED" | "ENDED";

export type SessionStatus =
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export type QuestSessionStatus =
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type AttendanceStatus =
  | "PRESENT"
  | "ABSENT"
  | "LATE"
  | "CANCELLED"
  | "EXCUSED";

export type QuestAttendanceVerificationStatus =
  | "PENDING"
  | "VERIFIED"
  | "DISPUTED"
  | "REJECTED"
  | "ADMIN_REVIEW";

export type CoachQuestVisibility = "PUBLIC" | "PRIVATE";

export type CoachQuestStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "ACTIVE"
  | "COMPLETED"
  | "CLOSED"
  | "CANCELLED";

export type QuestParticipantSource =
  | "PUBLIC_REGISTRATION"
  | "PRIVATE_INVITE"
  | "COACH_ADDED";

export type QuestParticipantStatus =
  | "INVITED"
  | "PENDING_PAYMENT"
  | "ACTIVE"
  | "PAUSED"
  | "COMPLETED"
  | "CANCELLED"
  | "REJECTED";

export type QuestParticipantPaymentStatus =
  | "PENDING"
  | "PAID"
  | "WAIVED"
  | "CANCELLED";

export type SportDisciplineOption = {
  id: string;
  code: string;
  nameFa: string;
  nameEn: string | null;
};

export type CoachVerificationDocumentPayload = {
  type: CoachVerificationDocumentType;
  storageKey: string;
  fileName?: string;
  mimeType?: string;
  sportDisciplineId?: string;
};

export type SubmitCoachVerificationPayload = {
  legalFirstName: string;
  legalLastName: string;
  nationalId: string;
  address: string;
  phone: string;
  shebaNumber: string;
  sportDisciplineIds: string[];
  documents: CoachVerificationDocumentPayload[];
};

export type CoachVerificationStatusResponse = {
  coachProfile: {
    id: string;
    userId: string;
    publicName: string | null;
    legalFirstName: string | null;
    legalLastName: string | null;
    nationalId: string | null;
    bio: string | null;
    phone: string | null;
    city: string | null;
    address: string | null;
    shebaNumber: string | null;
    createdAt: string;
    updatedAt: string;
  };
  verification: {
    id: string;
    status: CoachVerificationStatus;
    submittedAt: string | null;
    reviewedAt: string | null;
    reviewedById: string | null;
    reviewReason: string | null;
    createdAt: string;
    updatedAt: string;
  };
  selectedDisciplines: Array<{
    id: string;
    sportDisciplineId: string;
    status: CoachSportDisciplineApprovalStatus;
    reviewedAt: string | null;
    reviewReason: string | null;
    sportDiscipline: SportDisciplineOption;
  }>;
  documents: Array<{
    id: string;
    type: CoachVerificationDocumentType;
    storageKey: string;
    fileName: string | null;
    mimeType: string | null;
    sportDisciplineId: string | null;
    uploadedAt: string;
  }>;
};

export type AdminCoachVerification = {
  id: string;
  status: CoachVerificationStatus;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewedById: string | null;
  reviewReason: string | null;
  createdAt: string;
  updatedAt: string;
  coachProfile: {
    id: string;
    userId: string;
    publicName: string | null;
    legalFirstName: string | null;
    legalLastName: string | null;
    nationalId: string | null;
    bio: string | null;
    phone: string | null;
    city: string | null;
    address: string | null;
    shebaNumber: string | null;
    createdAt: string;
    updatedAt: string;
  };
  user: SafeUser;
  selectedDisciplines: Array<{
    id: string;
    sportDisciplineId: string;
    status: CoachSportDisciplineApprovalStatus;
    reviewedAt: string | null;
    reviewedById: string | null;
    reviewReason: string | null;
    sportDiscipline: SportDisciplineOption;
  }>;
  documents: Array<{
    id: string;
    type: CoachVerificationDocumentType;
    storageKey: string;
    fileName: string | null;
    mimeType: string | null;
    sportDisciplineId: string | null;
    uploadedAt: string;
  }>;
};

export type AdminCoachVerificationsListResponse = {
  items: AdminCoachVerification[];
  page: number;
  limit: number;
  total: number;
};

export type ReviewAdminCoachVerificationPayload = {
  status: Extract<
    CoachVerificationStatus,
    "APPROVED" | "REJECTED" | "NEEDS_MORE_INFO" | "SUSPENDED"
  >;
  reviewReason?: string;
  disciplineDecisions?: Array<{
    sportDisciplineId: string;
    status: Extract<
      CoachSportDisciplineApprovalStatus,
      "APPROVED" | "REJECTED" | "NEEDS_MORE_INFO" | "SUSPENDED"
    >;
    reviewReason?: string;
  }>;
};

export type CoachAthleteConnection = {
  id: string;
  localDisplayName: string;
  phone: string;
  status: CoachAthleteConnectionStatus;
  invitedAt: string | null;
  acceptedAt: string | null;
  activatedAt: string | null;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
  sportDiscipline: SportDisciplineOption;
  athleteUser: SafeUser | null;
  athleteProfile: {
    id: string;
    userId: string;
    publicName: string | null;
    phone: string | null;
    city: string | null;
    birthDate: string | null;
    guardianName: string | null;
    guardianMobile: string | null;
    createdAt: string;
    updatedAt: string;
  } | null;
};

export type CoachAthletesListResponse = {
  items: CoachAthleteConnection[];
  page: number;
  limit: number;
  total: number;
};

export type CoachRenewalAlert = {
  id: string;
  relationshipId: string;
  type: RenewalAlertType;
  severity: RenewalAlertSeverity;
  title: string;
  description: string;
  athlete: {
    localDisplayName: string;
    phone: string;
    displayName?: string;
  };
  sportDiscipline: SportDisciplineOption;
  remainingSessions: number | null;
  currentPeriodEndsAt: string | null;
  renewalStatus: RenewalStatus;
  accessStatus: AccessStatus;
};

export type CoachRenewalAlertsListResponse = {
  items: CoachRenewalAlert[];
  total: number;
};

export type CoachTrainingSession = {
  id: string;
  status: SessionStatus;
  startsAt: string;
  endsAt: string;
  coachNote: string | null;
  cancellationReason: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  athleteUserId?: string | null;
  athleteProfileId?: string | null;
  relationship: {
    id: string;
    localDisplayName: string;
    phone: string;
    status: CoachAthleteConnectionStatus;
    accessStatus: AccessStatus;
    renewalStatus: RenewalStatus;
  };
  athlete: {
    userId: string | null;
    profileId: string | null;
    displayName: string | null;
    publicName: string | null;
  };
  sportDiscipline: SportDisciplineOption;
};

export type CoachSessionsListResponse = {
  items: CoachTrainingSession[];
  page: number;
  limit: number;
  total: number;
};

export type QuestSessionAttendanceSummary = {
  total: number;
  marked: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  cancelled: number;
  isComplete: boolean;
};

export type CalendarEventStatus =
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type CalendarEventSourceType =
  | "QUEST_SESSION"
  | "COACH_PRIVATE_SESSION"
  | "GUILD_QUEST"
  | "CLUB_EVENT"
  | "REMINDER";

export type CalendarEventAccessScope =
  | "OWNER_PRIVATE"
  | "PARTICIPANTS"
  | "PUBLIC";

export type CoachCalendarItem = {
  eventId: string;
  sourceType: CalendarEventSourceType;
  sourceId: string | null;
  questId: string | null;
  sessionId: string | null;
  title: string;
  startsAt: string;
  endsAt: string;
  locationText: string | null;
  addressText: string | null;
  status: CalendarEventStatus;
  accessScope: CalendarEventAccessScope;
  participantCount: number | null;
  attendanceSummary: QuestSessionAttendanceSummary | null;
  routeTarget: {
    kind: "QUEST_SESSION" | "EVENT_DETAIL";
    href: string;
  };
};

export type CoachCalendarResponse = {
  items: CoachCalendarItem[];
  from: string;
  to: string;
};

export type AthleteCalendarItem = {
  eventId: string;
  sourceType: CalendarEventSourceType;
  sourceId: string | null;
  questId: string | null;
  sessionId: string | null;
  title: string;
  startsAt: string;
  endsAt: string;
  locationText: string | null;
  addressText: string | null;
  status: CalendarEventStatus;
  accessScope: CalendarEventAccessScope;
  coach: {
    coachProfileId: string;
    displayName: string | null;
  } | null;
  myParticipant: {
    participantId: string;
    status: QuestParticipantStatus;
    paymentStatus: QuestParticipantPaymentStatus;
  } | null;
  myAttendance: {
    status: AttendanceStatus;
    verificationStatus: QuestAttendanceVerificationStatus | null;
    note: string | null;
  } | null;
  routeTarget: {
    kind: "ATHLETE_QUEST" | "EVENT_DETAIL";
    href: string;
  };
};

export type AthleteCalendarResponse = {
  items: AthleteCalendarItem[];
  from: string;
  to: string;
};

export type CoachQuestSession = {
  id: string;
  coachQuestId: string;
  startsAt: string;
  endsAt: string;
  locationText: string | null;
  addressText: string | null;
  considerations: string | null;
  status: QuestSessionStatus;
  startedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  createdAt: string;
  updatedAt: string;
  quest: {
    id: string;
    title: string;
    status: CoachQuestStatus;
    visibility: CoachQuestVisibility;
  };
  participantsCount: number;
  attendanceSummary: QuestSessionAttendanceSummary;
};

export type CoachQuestSessionsListResponse = {
  items: CoachQuestSession[];
  page: number;
  limit: number;
  total: number;
};

export type QuestSessionAttendanceRecord = {
  id: string;
  status: AttendanceStatus;
  note: string | null;
  excusedReason: string | null;
  markedByUserId: string | null;
  markedAt: string | null;
  verificationStatus: QuestAttendanceVerificationStatus;
  createdAt: string;
  updatedAt: string;
};

export type CoachQuestSessionParticipant = {
  questParticipantId: string;
  athleteUserId: string;
  athleteProfileId: string;
  displayName: string | null;
  phone: string;
  profilePhotoUrl: string | null;
  attendance: QuestSessionAttendanceRecord | null;
};

export type CoachQuestSessionDetailResponse = {
  session: CoachQuestSession;
  quest: CoachQuestSession["quest"];
  participants: CoachQuestSessionParticipant[];
};

export type AttendanceRecordSummary = {
  id: string;
  status: AttendanceStatus;
  note: string | null;
  markedByUserId: string;
  markedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type CoachAttendanceSession = {
  session: Pick<
    CoachTrainingSession,
    "id" | "status" | "startsAt" | "endsAt" | "relationship" | "athlete" | "sportDiscipline"
  >;
  attendance: AttendanceRecordSummary | null;
};

export type CoachAttendanceListResponse = {
  items: CoachAttendanceSession[];
  page: number;
  limit: number;
  total: number;
};

export type CoachQuest = {
  id: string;
  visibility: CoachQuestVisibility;
  status: CoachQuestStatus;
  title: string;
  summary: string | null;
  description: string | null;
  locationText: string | null;
  startsAt: string | null;
  endsAt: string | null;
  capacity: number | null;
  plannedSessionCount: number;
  priceAmount: string | null;
  currencyCode: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  sportDiscipline: SportDisciplineOption;
  participantCount: number;
  activeParticipantCount: number;
  questSessionsCount: number;
  isSessionPlanComplete: boolean;
};

export type CoachQuestsListResponse = {
  items: CoachQuest[];
  page: number;
  limit: number;
  total: number;
};

export type QuestParticipant = {
  id: string;
  coachQuestId: string;
  phone: string;
  localDisplayName: string | null;
  source: QuestParticipantSource;
  status: QuestParticipantStatus;
  paymentStatus: QuestParticipantPaymentStatus;
  invitedAt: string | null;
  acceptedAt: string | null;
  activatedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  athleteUser: SafeUser | null;
  athleteProfile: {
    id: string;
    userId: string;
    publicName: string | null;
    phone: string | null;
    city: string | null;
    createdAt: string;
    updatedAt: string;
  } | null;
  relationship: {
    id: string;
    localDisplayName: string;
    phone: string;
    status: CoachAthleteConnectionStatus;
    accessStatus: AccessStatus;
    renewalStatus: RenewalStatus;
    sportDisciplineId: string;
  } | null;
};

export type QuestParticipantsListResponse = {
  items: QuestParticipant[];
  total: number;
};

export type CreateCoachQuestPayload = {
  title: string;
  sportDisciplineId: string;
  visibility?: CoachQuestVisibility;
  athletePhone?: string;
  summary?: string | null;
  description?: string | null;
  locationText?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  capacity?: number;
  plannedSessionCount: number;
  priceAmount?: string | null;
  currencyCode?: string;
};

export type UpdateCoachQuestPayload = Partial<CreateCoachQuestPayload>;

export type CreateQuestParticipantPayload = {
  phone: string;
  localDisplayName?: string;
  source?: Extract<QuestParticipantSource, "PRIVATE_INVITE" | "COACH_ADDED">;
};

export type CreateQuestParticipantResponse = {
  participant: QuestParticipant;
  inviteState: "EXISTING_USER" | "EXISTING_RELATIONSHIP" | "PHONE_ONLY_INVITE";
};

export type MarkSessionAttendancePayload = {
  status: AttendanceStatus;
  note?: string;
};

export type MarkQuestSessionAttendancePayload = {
  status: AttendanceStatus;
  note?: string;
  excusedReason?: string;
};

export type AthleteTrainingSession = {
  id: string;
  status: SessionStatus;
  startsAt: string;
  endsAt: string;
  coachNote: string | null;
  cancellationReason: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  relationship: {
    id: string;
    localDisplayName: string;
    status: CoachAthleteConnectionStatus;
    accessStatus: AccessStatus;
    renewalStatus: RenewalStatus;
  };
  coach: {
    id: string;
    publicName: string | null;
    displayName: string | null;
  };
  sportDiscipline: SportDisciplineOption;
};

export type AthleteSessionsListResponse = {
  items: AthleteTrainingSession[];
  page: number;
  limit: number;
  total: number;
};

export type AthleteQuestParticipantSummary = {
  id: string;
  status: QuestParticipantStatus;
  paymentStatus: QuestParticipantPaymentStatus;
  source: QuestParticipantSource;
  invitedAt: string | null;
  acceptedAt: string | null;
  termsAcceptedAt: string | null;
  activatedAt: string | null;
  cancelledAt: string | null;
};

export type AthleteQuest = {
  id: string;
  title: string;
  summary: string | null;
  description: string | null;
  visibility: CoachQuestVisibility;
  status: CoachQuestStatus;
  startsAt: string | null;
  endsAt: string | null;
  capacity: number | null;
  priceAmount: string | null;
  currencyCode: string;
  sportDiscipline: SportDisciplineOption;
  coach: {
    id: string;
    publicName: string | null;
    displayName: string | null;
  };
  participant: AthleteQuestParticipantSummary | null;
};

export type AthleteQuestListResponse = {
  items: AthleteQuest[];
  page: number;
  limit: number;
  total: number;
};

export type CreateCoachSessionPayload = {
  coachAthleteConnectionId: string;
  startsAt: string;
  endsAt: string;
  coachNote?: string;
};

export type CreateCoachQuestSessionPayload = {
  startsAt: string;
  endsAt: string;
  locationText?: string;
  addressText?: string;
  considerations?: string;
  coachNote?: string;
};

export type CreateCoachQuestSessionResponse = CoachQuestSession;

export type UpdateCoachSessionStatusPayload = {
  status: Extract<
    SessionStatus,
    "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "NO_SHOW"
  >;
  cancellationReason?: string;
};

export type UpdateCoachQuestSessionStatusPayload = {
  status: Extract<
    QuestSessionStatus,
    "IN_PROGRESS" | "COMPLETED" | "CANCELLED"
  >;
  cancellationReason?: string;
};

export type CreateCoachAthletePayload = {
  localDisplayName: string;
  phone: string;
  sportDisciplineId: string;
  message?: string;
};

export type CreateCoachAthleteResponse = {
  connection: CoachAthleteConnection;
  existingUser: boolean;
  delivery: "IN_APP" | "DEV_SMS_LINK";
  registrationLink?: string;
  devSmsText?: string;
};

export type AthleteInvite = {
  id: string;
  localDisplayName: string;
  status: CoachAthleteConnectionStatus;
  invitedAt: string | null;
  acceptedAt: string | null;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
  coach: {
    id: string;
    publicName: string | null;
    displayName: string | null;
  };
  sportDiscipline: SportDisciplineOption;
};

export type AthleteInvitesListResponse = {
  items: AthleteInvite[];
};

export type RespondAthleteInvitePayload = {
  decision: "ACCEPTED" | "REJECTED";
  reason?: string;
};

export type AthleteRelationshipExperienceLevel =
  | "BEGINNER"
  | "INTERMEDIATE"
  | "ADVANCED";

export type AthleteRelationshipSetupData = {
  goal: string;
  experienceLevel: AthleteRelationshipExperienceLevel;
  limitations: string | null;
  notes: string | null;
  persisted: boolean;
};

export type AthleteRelationshipSetup = {
  id: string;
  status: CoachAthleteConnectionStatus;
  localDisplayName: string;
  coach: {
    id: string;
    publicName: string | null;
    displayName: string | null;
  };
  sportDiscipline: SportDisciplineOption;
  setupData: AthleteRelationshipSetupData | null;
};

export type SubmitAthleteRelationshipSetupPayload = {
  goal: string;
  experienceLevel: AthleteRelationshipExperienceLevel;
  limitations?: string;
  notes?: string;
};

export type UpdateCoachAthletePayload = {
  localDisplayName?: string;
  status?: Extract<
    CoachAthleteConnectionStatus,
    "ACTIVE" | "PAUSED" | "ENDED" | "CANCELLED"
  >;
};

export type PaymentStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "OVERDUE"
  | "CANCELLED"
  | "REFUNDED";

export type Payment = {
  id: string;
  coachProfileId: string;
  athleteUserId: string | null;
  athleteProfileId: string | null;
  coachAthleteConnectionId: string | null;
  coachQuestId: string | null;
  questParticipantId: string | null;
  amount: string;
  currencyCode: string;
  status: PaymentStatus;
  dueAt: string | null;
  settledAt: string | null;
  cancelledAt: string | null;
  statusUpdatedAt: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  coach: {
    id: string;
    publicName: string | null;
    displayName: string | null;
  };
  athleteUser: {
    id: string;
    displayName: string | null;
  } | null;
  athleteProfile: {
    id: string;
    userId: string;
    publicName: string | null;
  } | null;
  relationship: {
    id: string;
    localDisplayName: string;
    status: CoachAthleteConnectionStatus;
    accessStatus: AccessStatus;
    renewalStatus: RenewalStatus;
    sportDisciplineId: string;
    sportDiscipline: SportDisciplineOption;
  } | null;
  quest: {
    id: string;
    title: string;
    status: CoachQuestStatus;
    visibility: CoachQuestVisibility;
    priceAmount: string | null;
    currencyCode: string;
    startsAt: string | null;
    endsAt: string | null;
    sportDiscipline: SportDisciplineOption;
  } | null;
  questParticipant: {
    id: string;
    coachQuestId: string;
    coachAthleteConnectionId: string | null;
    athleteUserId: string | null;
    athleteProfileId: string | null;
    localDisplayName: string | null;
    source: QuestParticipantSource;
    status: QuestParticipantStatus;
    paymentStatus: QuestParticipantPaymentStatus;
    acceptedAt: string | null;
    termsAcceptedAt: string | null;
  } | null;
};

export type PaymentListResponse = {
  items: Payment[];
  page: number;
  limit: number;
  total: number;
};

export type AcceptQuestTermsResponse = {
  quest: {
    id: string;
    title: string;
    priceAmount: string | null;
    currencyCode: string;
  };
  participant: {
    id: string;
    status: QuestParticipantStatus;
    paymentStatus: QuestParticipantPaymentStatus;
    acceptedAt: string | null;
    termsAcceptedAt: string | null;
    activatedAt: string | null;
  };
  paymentRequired: boolean;
  checkoutUrl: string | null;
};

export type CheckoutPayment = {
  id: string;
  amount: string;
  currencyCode: string;
  status: PaymentStatus;
  dueAt: string | null;
  settledAt: string | null;
  statusUpdatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  coach: {
    id: string;
    publicName: string | null;
    displayName: string | null;
  };
  athleteUser: {
    id: string;
    displayName: string | null;
  } | null;
  athleteProfile: {
    id: string;
    userId: string;
    publicName: string | null;
  } | null;
  quest: {
    id: string;
    title: string;
    priceAmount: string | null;
    currencyCode: string;
  } | null;
  questParticipant: {
    id: string;
    status: QuestParticipantStatus;
    paymentStatus: QuestParticipantPaymentStatus;
  } | null;
};

export type StartQuestCheckoutResponse = {
  payment: CheckoutPayment;
  checkoutUrl: string;
};

type ApiSuccess<T> = {
  success: true;
  data: T;
};

type ApiFailure = {
  success: false;
  error?: {
    message?: string;
    details?: unknown;
  };
};

type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:4000/api";

export type RegisterPayload = {
  mobile: string;
  password: string;
  email: string;
  displayName?: string;
};

export type LoginPayload = {
  identifier: string;
  mobile?: string;
  emailOrMobile?: string;
  password: string;
};

export type UpdateProfileVisibilityPayload = {
  visibility: ProfileVisibility;
};

export type UpdateOwnCoachProfilePayload = {
  displayName?: string | null;
  publicName?: string | null;
  bio?: string | null;
  city?: string | null;
  profileVisibility?: ProfileVisibility;
  avatarUrl?: string | null;
};

export type UpdateOwnAthleteProfilePayload = {
  displayName?: string | null;
  publicName?: string | null;
  city?: string | null;
  profileVisibility?: ProfileVisibility;
  avatarUrl?: string | null;
};

export async function register(payload: RegisterPayload) {
  return request<{ user: SafeUser }>("/auth/register", {
    method: "POST",
    body: payload
  });
}

export async function login(payload: LoginPayload) {
  return request<AuthSession>("/auth/login", {
    method: "POST",
    body: payload
  });
}

export async function getMe(accessToken: string) {
  return request<{ user: SafeUser }>("/auth/me", {
    accessToken
  });
}

export async function refresh(refreshToken: string) {
  return request<AuthSession>("/auth/refresh", {
    method: "POST",
    body: { refreshToken }
  });
}

export async function logout(refreshToken: string) {
  return request<{ loggedOut: boolean }>("/auth/logout", {
    method: "POST",
    body: { refreshToken }
  });
}

export async function selectRole(accessToken: string, role: "COACH" | "ATHLETE") {
  return request<{ user: SafeUser }>("/auth/select-role", {
    method: "POST",
    accessToken,
    body: { role }
  });
}

export async function getSportDisciplines() {
  return request<{ sportDisciplines: SportDisciplineOption[] }>(
    "/sport-disciplines"
  );
}

export async function getMyCoachProfile(accessToken: string) {
  return request<OwnCoachProfile>("/coaches/me/profile", {
    accessToken
  });
}

export async function updateMyCoachProfile(
  accessToken: string,
  payload: UpdateOwnCoachProfilePayload
) {
  return request<OwnCoachProfile>("/coaches/me/profile", {
    method: "PATCH",
    accessToken,
    body: payload
  });
}

export async function getMyAthleteProfile(accessToken: string) {
  return request<OwnAthleteProfile>("/athletes/me/profile", {
    accessToken
  });
}

export async function updateMyAthleteProfile(
  accessToken: string,
  payload: UpdateOwnAthleteProfilePayload
) {
  return request<OwnAthleteProfile>("/athletes/me/profile", {
    method: "PATCH",
    accessToken,
    body: payload
  });
}

export async function updateProfileVisibility(
  accessToken: string,
  payload: UpdateProfileVisibilityPayload
) {
  return request<{ profileVisibility: ProfileVisibility }>(
    "/me/profile-visibility",
    {
      method: "PATCH",
      accessToken,
      body: payload
    }
  );
}

export async function getUserProfilePreview(
  accessToken: string,
  userId: string
) {
  return request<ProfilePreview>(`/users/${userId}/profile-preview`, {
    accessToken
  });
}

export async function getCoachProfile(
  accessToken: string,
  coachProfileId: string
) {
  return request<CoachPublicProfile>(`/coaches/${coachProfileId}/profile`, {
    accessToken
  });
}

export async function getCoachAthleteProfilePreview(
  accessToken: string,
  athleteProfileId: string
) {
  return request<CoachAthleteProfilePreview>(
    `/coach/athlete-profiles/${athleteProfileId}/preview`,
    {
      accessToken
    }
  );
}

export async function requestFollow(accessToken: string, targetUserId: string) {
  return request<FollowItem>(`/follows/${targetUserId}/request`, {
    method: "POST",
    accessToken
  });
}

export async function acceptFollow(accessToken: string, followId: string) {
  return request<FollowItem>(`/follows/${followId}/accept`, {
    method: "POST",
    accessToken
  });
}

export async function rejectFollow(accessToken: string, followId: string) {
  return request<FollowItem>(`/follows/${followId}/reject`, {
    method: "POST",
    accessToken
  });
}

export async function deleteFollow(accessToken: string, followId: string) {
  return request<FollowItem>(`/follows/${followId}`, {
    method: "DELETE",
    accessToken
  });
}

export async function listFollowing(
  accessToken: string,
  status?: FollowStatus
) {
  const searchParams = new URLSearchParams();

  if (status) {
    searchParams.set("status", status);
  }

  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";

  return request<FollowListResponse>(`/me/following${suffix}`, {
    accessToken
  });
}

export async function listFollowers(
  accessToken: string,
  status?: FollowStatus
) {
  const searchParams = new URLSearchParams();

  if (status) {
    searchParams.set("status", status);
  }

  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";

  return request<FollowListResponse>(`/me/followers${suffix}`, {
    accessToken
  });
}

export async function getFollowSummary(accessToken: string) {
  return request<FollowSummaryResponse>("/me/follows", {
    accessToken
  });
}

export async function getCoachVerificationStatus(accessToken: string) {
  return request<CoachVerificationStatusResponse>("/coach/verification/status", {
    accessToken
  });
}

export async function submitCoachVerification(
  accessToken: string,
  payload: SubmitCoachVerificationPayload
) {
  return request<CoachVerificationStatusResponse>("/coach/verification", {
    method: "POST",
    accessToken,
    body: payload
  });
}

export async function listAdminCoachVerifications(
  accessToken: string,
  query: {
    status?: CoachVerificationStatus | "";
    page?: number;
    limit?: number;
  } = {}
) {
  const searchParams = new URLSearchParams();

  if (query.status) {
    searchParams.set("status", query.status);
  }

  if (query.page) {
    searchParams.set("page", String(query.page));
  }

  if (query.limit) {
    searchParams.set("limit", String(query.limit));
  }

  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";

  return request<AdminCoachVerificationsListResponse>(
    `/admin/coach-verifications${suffix}`,
    { accessToken }
  );
}

export async function getAdminCoachVerification(
  accessToken: string,
  id: string
) {
  return request<AdminCoachVerification>(`/admin/coach-verifications/${id}`, {
    accessToken
  });
}

export async function reviewAdminCoachVerification(
  accessToken: string,
  id: string,
  payload: ReviewAdminCoachVerificationPayload
) {
  return request<AdminCoachVerification>(
    `/admin/coach-verifications/${id}/review`,
    {
      method: "POST",
      accessToken,
      body: payload
    }
  );
}

export async function listCoachAthletes(
  accessToken: string,
  query: {
    status?: CoachAthleteConnectionStatus | "";
    sportDisciplineId?: string;
    page?: number;
    limit?: number;
  } = {}
) {
  const searchParams = new URLSearchParams();

  if (query.status) {
    searchParams.set("status", query.status);
  }

  if (query.sportDisciplineId) {
    searchParams.set("sportDisciplineId", query.sportDisciplineId);
  }

  if (query.page) {
    searchParams.set("page", String(query.page));
  }

  if (query.limit) {
    searchParams.set("limit", String(query.limit));
  }

  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";

  return request<CoachAthletesListResponse>(`/coach/athletes${suffix}`, {
    accessToken
  });
}

export async function listCoachRenewalAlerts(accessToken: string) {
  return request<CoachRenewalAlertsListResponse>("/coach/renewal-alerts", {
    accessToken
  });
}

export async function listCoachSessions(
  accessToken: string,
  query: {
    status?: SessionStatus | "";
    relationshipId?: string;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  } = {}
) {
  const searchParams = new URLSearchParams();

  if (query.status) {
    searchParams.set("status", query.status);
  }

  if (query.relationshipId) {
    searchParams.set("relationshipId", query.relationshipId);
  }

  if (query.from) {
    searchParams.set("from", query.from);
  }

  if (query.to) {
    searchParams.set("to", query.to);
  }

  if (query.page) {
    searchParams.set("page", String(query.page));
  }

  if (query.limit) {
    searchParams.set("limit", String(query.limit));
  }

  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";

  return request<CoachSessionsListResponse>(`/coach/sessions${suffix}`, {
    accessToken
  });
}

export async function listCoachCalendar(
  accessToken: string,
  query: {
    from: string;
    to: string;
    status?: CalendarEventStatus | "";
    sourceType?: CalendarEventSourceType | "";
    questId?: string;
    sessionId?: string;
  }
) {
  const searchParams = new URLSearchParams();

  searchParams.set("from", query.from);
  searchParams.set("to", query.to);

  if (query.status) {
    searchParams.set("status", query.status);
  }

  if (query.sourceType) {
    searchParams.set("sourceType", query.sourceType);
  }

  if (query.questId) {
    searchParams.set("questId", query.questId);
  }

  if (query.sessionId) {
    searchParams.set("sessionId", query.sessionId);
  }

  return request<CoachCalendarResponse>(
    `/coach/calendar?${searchParams.toString()}`,
    { accessToken }
  );
}

export async function listAthleteCalendar(
  accessToken: string,
  query: {
    from: string;
    to: string;
    status?: CalendarEventStatus | "";
    sourceType?: CalendarEventSourceType | "";
    questId?: string;
    sessionId?: string;
  }
) {
  const searchParams = new URLSearchParams();

  searchParams.set("from", query.from);
  searchParams.set("to", query.to);

  if (query.status) {
    searchParams.set("status", query.status);
  }

  if (query.sourceType) {
    searchParams.set("sourceType", query.sourceType);
  }

  if (query.questId) {
    searchParams.set("questId", query.questId);
  }

  if (query.sessionId) {
    searchParams.set("sessionId", query.sessionId);
  }

  return request<AthleteCalendarResponse>(
    `/athlete/calendar?${searchParams.toString()}`,
    { accessToken }
  );
}

export async function listCoachQuests(
  accessToken: string,
  query: {
    status?: CoachQuestStatus | "";
    visibility?: CoachQuestVisibility | "";
    sportDisciplineId?: string;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  } = {}
) {
  const searchParams = new URLSearchParams();

  if (query.status) {
    searchParams.set("status", query.status);
  }

  if (query.visibility) {
    searchParams.set("visibility", query.visibility);
  }

  if (query.sportDisciplineId) {
    searchParams.set("sportDisciplineId", query.sportDisciplineId);
  }

  if (query.from) {
    searchParams.set("from", query.from);
  }

  if (query.to) {
    searchParams.set("to", query.to);
  }

  if (query.page) {
    searchParams.set("page", String(query.page));
  }

  if (query.limit) {
    searchParams.set("limit", String(query.limit));
  }

  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";

  return request<CoachQuestsListResponse>(`/coach/quests${suffix}`, {
    accessToken
  });
}

export async function createCoachQuest(
  accessToken: string,
  payload: CreateCoachQuestPayload
) {
  return request<CoachQuest>("/coach/quests", {
    method: "POST",
    accessToken,
    body: payload
  });
}

export async function getCoachQuest(accessToken: string, id: string) {
  return request<CoachQuest>(`/coach/quests/${id}`, {
    accessToken
  });
}

export async function updateCoachQuest(
  accessToken: string,
  id: string,
  payload: UpdateCoachQuestPayload
) {
  return request<CoachQuest>(`/coach/quests/${id}`, {
    method: "PATCH",
    accessToken,
    body: payload
  });
}

export async function publishCoachQuest(accessToken: string, id: string) {
  return request<CoachQuest>(`/coach/quests/${id}/publish`, {
    method: "POST",
    accessToken
  });
}

export async function closeCoachQuest(accessToken: string, id: string) {
  return request<CoachQuest>(`/coach/quests/${id}/close`, {
    method: "POST",
    accessToken
  });
}

export async function cancelCoachQuest(accessToken: string, id: string) {
  return request<CoachQuest>(`/coach/quests/${id}/cancel`, {
    method: "POST",
    accessToken
  });
}

export async function listQuestParticipants(
  accessToken: string,
  questId: string
) {
  return request<QuestParticipantsListResponse>(
    `/coach/quests/${questId}/participants`,
    {
      accessToken
    }
  );
}

export async function addQuestParticipant(
  accessToken: string,
  questId: string,
  payload: CreateQuestParticipantPayload
) {
  return request<CreateQuestParticipantResponse>(
    `/coach/quests/${questId}/participants`,
    {
      method: "POST",
      accessToken,
      body: payload
    }
  );
}

export async function activateQuestParticipant(
  accessToken: string,
  questId: string,
  participantId: string
) {
  return request<QuestParticipant>(
    `/coach/quests/${questId}/participants/${participantId}/activate`,
    {
      method: "POST",
      accessToken
    }
  );
}

export async function cancelQuestParticipant(
  accessToken: string,
  questId: string,
  participantId: string
) {
  return request<QuestParticipant>(
    `/coach/quests/${questId}/participants/${participantId}/cancel`,
    {
      method: "POST",
      accessToken
    }
  );
}

export async function createCoachSession(
  accessToken: string,
  payload: CreateCoachSessionPayload
) {
  return request<CoachTrainingSession>("/coach/sessions", {
    method: "POST",
    accessToken,
    body: payload
  });
}

export async function listCoachQuestSessions(
  accessToken: string,
  questId: string,
  query: {
    status?: QuestSessionStatus | "";
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  } = {}
) {
  const searchParams = new URLSearchParams();

  if (query.status) {
    searchParams.set("status", query.status);
  }

  if (query.from) {
    searchParams.set("from", query.from);
  }

  if (query.to) {
    searchParams.set("to", query.to);
  }

  if (query.page) {
    searchParams.set("page", String(query.page));
  }

  if (query.limit) {
    searchParams.set("limit", String(query.limit));
  }

  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";

  return request<CoachQuestSessionsListResponse>(
    `/coach/quests/${questId}/sessions${suffix}`,
    { accessToken }
  );
}

export async function createCoachQuestSession(
  accessToken: string,
  questId: string,
  payload: CreateCoachQuestSessionPayload
) {
  return request<CreateCoachQuestSessionResponse>(
    `/coach/quests/${questId}/sessions`,
    {
      method: "POST",
      accessToken,
      body: payload
    }
  );
}

export async function getCoachQuestSession(
  accessToken: string,
  questId: string,
  sessionId: string
) {
  return request<CoachQuestSessionDetailResponse>(
    `/coach/quests/${questId}/sessions/${sessionId}`,
    { accessToken }
  );
}

export async function updateCoachQuestSessionStatus(
  accessToken: string,
  questId: string,
  sessionId: string,
  payload: UpdateCoachQuestSessionStatusPayload
) {
  return request<CoachQuestSession>(
    `/coach/quests/${questId}/sessions/${sessionId}/status`,
    {
      method: "PATCH",
      accessToken,
      body: payload
    }
  );
}

export async function getCoachQuestSessionAttendance(
  accessToken: string,
  questId: string,
  sessionId: string
) {
  return request<CoachQuestSessionDetailResponse>(
    `/coach/quests/${questId}/sessions/${sessionId}/attendance`,
    { accessToken }
  );
}

export async function markQuestSessionAttendance(
  accessToken: string,
  questId: string,
  sessionId: string,
  questParticipantId: string,
  payload: MarkQuestSessionAttendancePayload
) {
  return request<CoachQuestSessionDetailResponse>(
    `/coach/quests/${questId}/sessions/${sessionId}/attendance/${questParticipantId}`,
    {
      method: "PATCH",
      accessToken,
      body: payload
    }
  );
}

export async function getCoachSession(accessToken: string, id: string) {
  return request<CoachTrainingSession>(`/coach/sessions/${id}`, {
    accessToken
  });
}

export async function updateCoachSessionStatus(
  accessToken: string,
  id: string,
  payload: UpdateCoachSessionStatusPayload
) {
  return request<CoachTrainingSession>(`/coach/sessions/${id}/status`, {
    method: "PATCH",
    accessToken,
    body: payload
  });
}

export async function listCoachAttendance(
  accessToken: string,
  query: {
    status?: AttendanceStatus | "";
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  } = {}
) {
  const searchParams = new URLSearchParams();

  if (query.status) {
    searchParams.set("status", query.status);
  }

  if (query.from) {
    searchParams.set("from", query.from);
  }

  if (query.to) {
    searchParams.set("to", query.to);
  }

  if (query.page) {
    searchParams.set("page", String(query.page));
  }

  if (query.limit) {
    searchParams.set("limit", String(query.limit));
  }

  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";

  return request<CoachAttendanceListResponse>(`/coach/attendance${suffix}`, {
    accessToken
  });
}

export async function markSessionAttendance(
  accessToken: string,
  sessionId: string,
  payload: MarkSessionAttendancePayload
) {
  return request<CoachAttendanceSession>(`/sessions/${sessionId}/attendance`, {
    method: "POST",
    accessToken,
    body: payload
  });
}

export async function getSessionAttendance(
  accessToken: string,
  sessionId: string
) {
  return request<CoachAttendanceSession>(`/sessions/${sessionId}/attendance`, {
    accessToken
  });
}

export async function createCoachAthlete(
  accessToken: string,
  payload: CreateCoachAthletePayload
) {
  return request<CreateCoachAthleteResponse>("/coach/athletes", {
    method: "POST",
    accessToken,
    body: payload
  });
}

export async function getCoachAthlete(accessToken: string, id: string) {
  return request<CoachAthleteConnection>(`/coach/athletes/${id}`, {
    accessToken
  });
}

export async function updateCoachAthlete(
  accessToken: string,
  id: string,
  payload: UpdateCoachAthletePayload
) {
  return request<CoachAthleteConnection>(`/coach/athletes/${id}`, {
    method: "PATCH",
    accessToken,
    body: payload
  });
}

export async function deleteCoachAthlete(accessToken: string, id: string) {
  return request<{ deleted: boolean }>(`/coach/athletes/${id}`, {
    method: "DELETE",
    accessToken
  });
}

export async function listAthleteInvites(accessToken: string) {
  return request<AthleteInvitesListResponse>("/athlete/invites", {
    accessToken
  });
}

export async function listAthleteSessions(
  accessToken: string,
  query: {
    status?: SessionStatus | "";
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  } = {}
) {
  const searchParams = new URLSearchParams();

  if (query.status) {
    searchParams.set("status", query.status);
  }

  if (query.from) {
    searchParams.set("from", query.from);
  }

  if (query.to) {
    searchParams.set("to", query.to);
  }

  if (query.page) {
    searchParams.set("page", String(query.page));
  }

  if (query.limit) {
    searchParams.set("limit", String(query.limit));
  }

  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";

  return request<AthleteSessionsListResponse>(`/athlete/sessions${suffix}`, {
    accessToken
  });
}

export async function getAthleteSession(accessToken: string, id: string) {
  return request<AthleteTrainingSession>(`/athlete/sessions/${id}`, {
    accessToken
  });
}

export async function listAthleteQuests(
  accessToken: string,
  query: {
    sportDisciplineId?: string;
    page?: number;
    limit?: number;
  } = {}
) {
  const searchParams = new URLSearchParams();

  if (query.sportDisciplineId) {
    searchParams.set("sportDisciplineId", query.sportDisciplineId);
  }

  if (query.page) {
    searchParams.set("page", String(query.page));
  }

  if (query.limit) {
    searchParams.set("limit", String(query.limit));
  }

  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";

  return request<AthleteQuestListResponse>(`/athlete/quests${suffix}`, {
    accessToken
  });
}

export async function getAthleteQuest(
  accessToken: string,
  questId: string
) {
  return request<AthleteQuest>(`/athlete/quests/${questId}`, {
    accessToken
  });
}

export async function respondAthleteInvite(
  accessToken: string,
  id: string,
  payload: RespondAthleteInvitePayload
) {
  return request<AthleteInvite>(`/athlete/invites/${id}/respond`, {
    method: "POST",
    accessToken,
    body: payload
  });
}

export async function getAthleteRelationshipSetup(
  accessToken: string,
  id: string
) {
  return request<AthleteRelationshipSetup>(
    `/athlete/relationships/${id}/setup`,
    {
      accessToken
    }
  );
}

export async function submitAthleteRelationshipSetup(
  accessToken: string,
  id: string,
  payload: SubmitAthleteRelationshipSetupPayload
) {
  return request<AthleteRelationshipSetup>(
    `/athlete/relationships/${id}/setup`,
    {
      method: "POST",
      accessToken,
      body: payload
    }
  );
}

export async function acceptQuestTerms(accessToken: string, questId: string) {
  return request<AcceptQuestTermsResponse>(
    `/athlete/quests/${questId}/terms`,
    { method: "POST", accessToken }
  );
}

export async function startQuestCheckout(accessToken: string, questId: string) {
  return request<StartQuestCheckoutResponse>(
    `/athlete/quests/${questId}/checkout`,
    { method: "POST", accessToken }
  );
}

export async function listAthletePayments(
  accessToken: string,
  query: {
    status?: PaymentStatus;
    coachQuestId?: string;
    questParticipantId?: string;
    page?: number;
    limit?: number;
  } = {}
) {
  const searchParams = new URLSearchParams();

  if (query.status) searchParams.set("status", query.status);
  if (query.coachQuestId) searchParams.set("coachQuestId", query.coachQuestId);
  if (query.questParticipantId) {
    searchParams.set("questParticipantId", query.questParticipantId);
  }
  if (query.page) searchParams.set("page", String(query.page));
  if (query.limit) searchParams.set("limit", String(query.limit));

  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";

  return request<PaymentListResponse>(`/athlete/payments${suffix}`, {
    accessToken
  });
}

export async function getPayment(accessToken: string, id: string) {
  return request<Payment>(`/payments/${id}`, { accessToken });
}

export async function applyPlaceholderResult(
  accessToken: string,
  paymentId: string,
  result: "SUCCESS" | "FAILED"
) {
  return request<Payment>(
    `/athlete/payments/${paymentId}/placeholder-result`,
    { method: "POST", accessToken, body: { result } }
  );
}

export async function listCoachPayments(
  accessToken: string,
  query: {
    status?: PaymentStatus;
    coachAthleteConnectionId?: string;
    coachQuestId?: string;
    questParticipantId?: string;
    page?: number;
    limit?: number;
    from?: string;
    to?: string;
  } = {}
) {
  const searchParams = new URLSearchParams();

  if (query.status) searchParams.set("status", query.status);
  if (query.coachAthleteConnectionId) {
    searchParams.set("coachAthleteConnectionId", query.coachAthleteConnectionId);
  }
  if (query.coachQuestId) searchParams.set("coachQuestId", query.coachQuestId);
  if (query.questParticipantId) {
    searchParams.set("questParticipantId", query.questParticipantId);
  }
  if (query.page) searchParams.set("page", String(query.page));
  if (query.limit) searchParams.set("limit", String(query.limit));
  if (query.from) searchParams.set("from", query.from);
  if (query.to) searchParams.set("to", query.to);

  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : "";

  return request<PaymentListResponse>(`/coach/payments${suffix}`, {
    accessToken
  });
}

export async function updateCoachPaymentStatus(
  accessToken: string,
  id: string,
  payload: { status: PaymentStatus; note?: string }
) {
  return request<Payment>(`/coach/payments/${id}/status`, {
    method: "PATCH",
    accessToken,
    body: payload
  });
}

async function request<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    accessToken?: string;
  } = {}
): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.accessToken
        ? { Authorization: `Bearer ${options.accessToken}` }
        : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const result = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | null;

  if (!response.ok || !result?.success) {
    throw new Error(readApiError(result));
  }

  return result.data;
}

function readApiError(result: ApiResponse<unknown> | null): string {
  if (result && !result.success && result.error?.message) {
    return result.error.message;
  }

  return "درخواست انجام نشد. دوباره تلاش کن.";
}

