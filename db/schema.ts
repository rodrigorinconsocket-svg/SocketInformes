import { sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  text,
  integer,
  real,
  timestamp,
  date,
  jsonb,
  pgEnum,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const sessionStatus = pgEnum("session_status", [
  "draft",
  "ready",
  "delivered",
]);

export const trendDirection = pgEnum("trend_direction", ["up", "down", "flat"]);

export const students = pgTable(
  "students",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    email: text("email"),
    phone: text("phone"),
    hcp: real("hcp"),
    trackmanPlayerId: text("trackman_player_id"),
    photoUrl: text("photo_url"),
    bagSetup: jsonb("bag_setup"),
    objective: text("objective"),
    level: text("level"),
    privateNotes: text("private_notes"),
    driveFolderId: text("drive_folder_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    trackmanIdx: uniqueIndex("students_trackman_player_idx").on(
      t.trackmanPlayerId
    ),
    nameIdx: index("students_name_idx").on(t.lastName, t.firstName),
  })
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    sessionNumber: integer("session_number").notNull(),
    sessionDate: date("session_date").notNull(),
    trackmanReportId: uuid("trackman_report_id"),
    trackmanUrl: text("trackman_url"),
    focus: text("focus"),
    notes: text("notes"),
    rawJson: jsonb("raw_json"),
    optimizer: jsonb("optimizer"),
    publicToken: text("public_token"),
    status: sessionStatus("status").default("draft").notNull(),
    pdfDriveId: text("pdf_drive_id"),
    pdfDriveUrl: text("pdf_drive_url"),
    imagesDriveFolderId: text("images_drive_folder_id"),
    videoPath: text("video_path"),
    videoRenderedAt: timestamp("video_rendered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  },
  (t) => ({
    reportIdx: uniqueIndex("sessions_report_idx").on(t.trackmanReportId),
    studentDateIdx: index("sessions_student_date_idx").on(
      t.studentId,
      t.sessionDate
    ),
    publicTokenIdx: uniqueIndex("sessions_public_token_idx").on(t.publicToken),
  })
);

export const sessionClubs = pgTable(
  "session_clubs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    club: text("club").notNull(),
    shotCount: integer("shot_count").notNull(),
    avgCarry: real("avg_carry"),
    avgTotal: real("avg_total"),
    avgCurve: real("avg_curve"),
    avgBallSpeed: real("avg_ball_speed"),
    avgClubSpeed: real("avg_club_speed"),
    avgSmash: real("avg_smash"),
    avgSpin: real("avg_spin"),
    avgLaunchAngle: real("avg_launch_angle"),
    avgAttackAngle: real("avg_attack_angle"),
    avgClubPath: real("avg_club_path"),
    avgFaceToPath: real("avg_face_to_path"),
    stdevCarry: real("stdev_carry"),
    stdevTotal: real("stdev_total"),
    stdevSmash: real("stdev_smash"),
    stdevSpin: real("stdev_spin"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    sessionClubIdx: uniqueIndex("session_clubs_unique").on(t.sessionId, t.club),
  })
);

export const shots = pgTable(
  "shots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    club: text("club").notNull(),
    shotIndex: integer("shot_index").notNull(),
    time: timestamp("time", { withTimezone: true }),
    carry: real("carry"),
    total: real("total"),
    curve: real("curve"),
    ballSpeed: real("ball_speed"),
    clubSpeed: real("club_speed"),
    smash: real("smash"),
    spin: real("spin"),
    launchAngle: real("launch_angle"),
    launchDirection: real("launch_direction"),
    attackAngle: real("attack_angle"),
    clubPath: real("club_path"),
    faceToPath: real("face_to_path"),
    faceAngle: real("face_angle"),
    dynamicLoft: real("dynamic_loft"),
    spinAxis: real("spin_axis"),
    landingAngle: real("landing_angle"),
    maxHeight: real("max_height"),
    hangTime: real("hang_time"),
    carrySide: real("carry_side"),
    totalSide: real("total_side"),
    impactOffset: real("impact_offset"),
    impactHeight: real("impact_height"),
    trajectory: jsonb("trajectory"),
  },
  (t) => ({
    sessionClubIdx: index("shots_session_club_idx").on(t.sessionId, t.club),
  })
);

export const personalRecords = pgTable(
  "personal_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    club: text("club").notNull(),
    metric: text("metric").notNull(),
    value: real("value").notNull(),
    sessionId: uuid("session_id").references(() => sessions.id, {
      onDelete: "set null",
    }),
    achievedAt: timestamp("achieved_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    studentClubMetricIdx: uniqueIndex("prs_unique").on(
      t.studentId,
      t.club,
      t.metric
    ),
  })
);

export const pdfAction = pgEnum("pdf_action", ["drive", "email", "download"]);

export const sessionPdfs = pgTable(
  "session_pdfs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    templateKey: text("template_key").notNull(),
    templateLabel: text("template_label"),
    action: pdfAction("action").notNull(),
    emailTo: text("email_to"),
    emailSubject: text("email_subject"),
    gmailMessageId: text("gmail_message_id"),
    driveFileId: text("drive_file_id"),
    driveUrl: text("drive_url"),
    filename: text("filename"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    sessionIdx: index("session_pdfs_session_idx").on(t.sessionId, t.createdAt),
    studentIdx: index("session_pdfs_student_idx").on(t.studentId, t.createdAt),
  })
);

export const sessionViews = pgTable(
  "session_views",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    viewedAt: timestamp("viewed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    userAgent: text("user_agent"),
    referrer: text("referrer"),
    source: text("source").default("landing").notNull(),
    ipHash: text("ip_hash"),
  },
  (t) => ({
    sessionIdx: index("session_views_session_idx").on(t.sessionId, t.viewedAt),
    studentIdx: index("session_views_student_idx").on(t.studentId, t.viewedAt),
  })
);

export const sessionImages = pgTable(
  "session_images",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    driveFileId: text("drive_file_id"),
    driveUrl: text("drive_url"),
    thumbnailUrl: text("thumbnail_url"),
    caption: text("caption"),
    position: integer("position").default(0).notNull(),
    mimeType: text("mime_type"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    sessionIdx: index("session_images_session_idx").on(t.sessionId, t.position),
  })
);

export const sessionRecommendations = pgTable(
  "session_recommendations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    goal: text("goal").notNull(),
    presetKey: text("preset_key"),
    summary: text("summary"),
    diagnosis: text("diagnosis"),
    exercises: jsonb("exercises"),
    metricTargets: jsonb("metric_targets"),
    coachScript: text("coach_script"),
    model: text("model"),
    rawResponse: jsonb("raw_response"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    sessionIdx: index("session_recs_session_idx").on(t.sessionId, t.createdAt),
    studentIdx: index("session_recs_student_idx").on(t.studentId, t.createdAt),
  })
);

export const wrappedReports = pgTable(
  "wrapped_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    periodType: text("period_type").notNull(), // 'month' | 'year' | 'range'
    periodKey: text("period_key").notNull(),   // '2026-12' | '2026' | '2026-12-01_2026-12-31'
    periodStart: date("period_start").notNull(),
    periodEnd: date("period_end").notNull(),
    title: text("title"),
    publicToken: text("public_token").notNull(),
    stats: jsonb("stats").notNull(),
    status: text("status").default("draft").notNull(), // 'draft' | 'published'
    publishedAt: timestamp("published_at", { withTimezone: true }),
    videoPath: text("video_path"),
    videoRenderedAt: timestamp("video_rendered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => ({
    tokenIdx: uniqueIndex("wrapped_public_token_idx").on(t.publicToken),
    studentPeriodIdx: uniqueIndex("wrapped_student_period_idx").on(
      t.studentId,
      t.periodType,
      t.periodKey
    ),
    studentIdx: index("wrapped_student_idx").on(t.studentId, t.periodStart),
  })
);

export const wrappedViews = pgTable(
  "wrapped_views",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    wrappedId: uuid("wrapped_id")
      .notNull()
      .references(() => wrappedReports.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    viewedAt: timestamp("viewed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    userAgent: text("user_agent"),
    referrer: text("referrer"),
    ipHash: text("ip_hash"),
  },
  (t) => ({
    wrappedIdx: index("wrapped_views_wrapped_idx").on(t.wrappedId, t.viewedAt),
    studentIdx: index("wrapped_views_student_idx").on(t.studentId, t.viewedAt),
  })
);

export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const focusTemplates = pgTable("focus_templates", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  guionBase: text("guion_base"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type Student = typeof students.$inferSelect;
export type NewStudent = typeof students.$inferInsert;
export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
export type SessionClub = typeof sessionClubs.$inferSelect;
export type NewSessionClub = typeof sessionClubs.$inferInsert;
export type Shot = typeof shots.$inferSelect;
export type NewShot = typeof shots.$inferInsert;
export type WrappedReport = typeof wrappedReports.$inferSelect;
export type NewWrappedReport = typeof wrappedReports.$inferInsert;
