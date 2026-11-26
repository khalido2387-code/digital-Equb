import { sql, relations } from "drizzle-orm";
import {
  sqliteTable,
  text,
  integer,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

// Shared enum tuples for strict TypeScript + Drizzle inference
export const frequencyValues = ["daily", "weekly", "biweekly", "monthly"] as const;
export const languageValues = ["am", "en"] as const;
export const systemRoleValues = ["super_admin", "user"] as const;
export const equbStatusValues = ["active", "read_only", "paused", "completed"] as const;
export const sebsabiFeeTypeValues = ["none", "fixed", "percent"] as const;
export const latePenaltyTypeValues = ["none", "fixed", "daily"] as const;
export const penaltyDestinationValues = ["winner", "reserve", "sebsabi"] as const;
export const memberStatusValues = ["active", "removed"] as const;
export const roundStatusValues = ["open", "drawn", "completed"] as const;
export const selectionMethodValues = [
  "random_draw",
  "manual_draw",
  "priority_approved",
] as const;
export const paymentMethodValues = [
  "telebirr",
  "cbe",
  "bank_transfer",
  "cash",
] as const;
export const paymentStatusValues = ["pending", "approved", "rejected"] as const;
export const priorityStatusValues = ["pending", "approved", "declined"] as const;

const uuid = () => crypto.randomUUID();
const now = () => new Date();

// ============================================================================
// 1. USERS (Verified Telegram identities)
// ============================================================================
export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey().$defaultFn(uuid),
    telegramId: text("telegram_id").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name"),
    username: text("username"),
    phone: text("phone"),
    language: text("language", { enum: languageValues }).notNull().default("am"),
    botStarted: integer("bot_started", { mode: "boolean" }).notNull().default(false),
    systemRole: text("system_role", { enum: systemRoleValues })
      .notNull()
      .default("user"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(now),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(now),
  },
  (table) => [
    uniqueIndex("users_telegram_id_uidx").on(table.telegramId),
    index("users_system_role_idx").on(table.systemRole),
  ]
);

// ============================================================================
// 2. EQUBS (Multi-tenant workspaces + rules)
// ============================================================================
export const equbs = sqliteTable(
  "equbs",
  {
    id: text("id").primaryKey().$defaultFn(uuid),
    name: text("name").notNull(),
    managerId: text("manager_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    inviteCode: text("invite_code").notNull(),

    // Schedule & contribution structure (all ETB amounts are integers)
    contributionAmount: integer("contribution_amount").notNull(),
    contributionFrequency: text("contribution_frequency", {
      enum: frequencyValues,
    }).notNull(),
    drawFrequency: text("draw_frequency", { enum: frequencyValues }).notNull(),
    // e.g. 1 if daily-pay/daily-draw or weekly-pay/weekly-draw; 7 if daily-pay/weekly-draw
    contributionsPerRound: integer("contributions_per_round").notNull().default(1),
    cutoffTimeEat: text("cutoff_time_eat").notNull().default("18:00"),
    paymentInstructions: text("payment_instructions").notNull(),

    // Sebsabi Cut rules (shown before joining)
    sebsabiFeeType: text("sebsabi_fee_type", { enum: sebsabiFeeTypeValues })
      .notNull()
      .default("none"),
    // ETB when fixed; basis points when percent (e.g. 200 = 2.00%, 250 = 2.50%)
    sebsabiFeeValue: integer("sebsabi_fee_value").notNull().default(0),

    // Late Penalty (Qitat) rules (shown before joining)
    latePenaltyType: text("late_penalty_type", { enum: latePenaltyTypeValues })
      .notNull()
      .default("none"),
    latePenaltyAmount: integer("late_penalty_amount").notNull().default(0),
    lateGraceHours: integer("late_grace_hours").notNull().default(0),
    penaltyDestination: text("penalty_destination", {
      enum: penaltyDestinationValues,
    })
      .notNull()
      .default("winner"),

    // Optional Telegram group chat for automated round broadcasts
    telegramGroupChatId: text("telegram_group_chat_id"),

    // Super-Admin subscription controls
    status: text("status", { enum: equbStatusValues }).notNull().default("active"),
    subscriptionExpiresAt: integer("subscription_expires_at", {
      mode: "timestamp",
    }),

    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(now),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(now),
  },
  (table) => [
    uniqueIndex("equbs_invite_code_uidx").on(table.inviteCode),
    index("equbs_manager_idx").on(table.managerId),
    index("equbs_status_idx").on(table.status),
  ]
);

// ============================================================================
// 3. EQUB MEMBERS (Strictly 1 member = 1 full slot; supports offline members)
// ============================================================================
export const equbMembers = sqliteTable(
  "equb_members",
  {
    id: text("id").primaryKey().$defaultFn(uuid),
    equbId: text("equb_id")
      .notNull()
      .references(() => equbs.id, { onDelete: "cascade" }),
    // Nullable so Sebsabi can add members who don't use Telegram
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    offlineName: text("offline_name"),
    offlinePhone: text("offline_phone"),

    memberStatus: text("member_status", { enum: memberStatusValues })
      .notNull()
      .default("active"),
    hasWon: integer("has_won", { mode: "boolean" }).notNull().default(false),
    wonRoundNumber: integer("won_round_number"),

    // Proof that the member accepted Sebsabi cut, Qitat, and non-custodial terms
    agreedToRulesAt: integer("agreed_to_rules_at", { mode: "timestamp" }),
    joinedAt: integer("joined_at", { mode: "timestamp" }).notNull().$defaultFn(now),
  },
  (table) => [
    // Enforces 1 slot per Telegram user per Equb; SQLite permits multiple NULL userIds
    uniqueIndex("equb_members_equb_user_uidx").on(table.equbId, table.userId),
    index("equb_members_equb_idx").on(table.equbId),
    index("equb_members_user_idx").on(table.userId),
    index("equb_members_equb_eligible_idx").on(
      table.equbId,
      table.memberStatus,
      table.hasWon
    ),
  ]
);

// ============================================================================
// 4. ROUNDS (1 round = 1 draw & payout cycle)
// ============================================================================
export const rounds = sqliteTable(
  "rounds",
  {
    id: text("id").primaryKey().$defaultFn(uuid),
    equbId: text("equb_id")
      .notNull()
      .references(() => equbs.id, { onDelete: "cascade" }),
    roundNumber: integer("round_number").notNull(),
    startsAt: integer("starts_at", { mode: "timestamp" }).notNull(),
    dueAt: integer("due_at", { mode: "timestamp" }).notNull(),
    status: text("status", { enum: roundStatusValues }).notNull().default("open"),

    // Winner & draw audit
    winnerMemberId: text("winner_member_id").references(() => equbMembers.id, {
      onDelete: "restrict",
    }),
    selectionMethod: text("selection_method", { enum: selectionMethodValues }),
    drawnAt: integer("drawn_at", { mode: "timestamp" }),

    // Snapshot of round payout math (integer ETB)
    grossPotAmount: integer("gross_pot_amount").notNull().default(0),
    sebsabiFeeAmount: integer("sebsabi_fee_amount").notNull().default(0),
    totalPenaltyAmount: integer("total_penalty_amount").notNull().default(0),
    netPayoutAmount: integer("net_payout_amount").notNull().default(0),

    // Optional Guarantor (Was)
    guarantorName: text("guarantor_name"),
    guarantorPhone: text("guarantor_phone"),
    guarantorMemberId: text("guarantor_member_id").references(
      () => equbMembers.id,
      { onDelete: "set null" }
    ),

    // Payout proof + two-way winner confirmation
    payoutReference: text("payout_reference"),
    payoutReceiptUrl: text("payout_receipt_url"),
    payoutSentAt: integer("payout_sent_at", { mode: "timestamp" }),
    winnerConfirmedAt: integer("winner_confirmed_at", { mode: "timestamp" }),

    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(now),
  },
  (table) => [
    uniqueIndex("rounds_equb_number_uidx").on(table.equbId, table.roundNumber),
    index("rounds_equb_status_idx").on(table.equbId, table.status),
    index("rounds_winner_idx").on(table.winnerMemberId),
    index("rounds_guarantor_idx").on(table.guarantorMemberId),
  ]
);

// ============================================================================
// 5. PAYMENTS (Supports single or multi-installment contributions per round)
// ============================================================================
export const payments = sqliteTable(
  "payments",
  {
    id: text("id").primaryKey().$defaultFn(uuid),
    equbId: text("equb_id")
      .notNull()
      .references(() => equbs.id, { onDelete: "cascade" }),
    roundId: text("round_id")
      .notNull()
      .references(() => rounds.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => equbMembers.id, { onDelete: "cascade" }),

    // 1 for standard rounds; 1..contributionsPerRound for daily-pay / weekly-draw
    installmentNumber: integer("installment_number").notNull().default(1),
    installmentDueAt: integer("installment_due_at", { mode: "timestamp" }).notNull(),

    paymentMethod: text("payment_method", { enum: paymentMethodValues }).notNull(),
    baseAmount: integer("base_amount").notNull(),
    penaltyAmount: integer("penalty_amount").notNull().default(0),

    // Store trimmed uppercase Telebirr/CBE reference; NULL for cash
    referenceNumber: text("reference_number"),
    receiptUrl: text("receipt_url"),

    status: text("status", { enum: paymentStatusValues })
      .notNull()
      .default("pending"),
    rejectionReason: text("rejection_reason"),
    reviewedByUserId: text("reviewed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),

    submittedAt: integer("submitted_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now),
    reviewedAt: integer("reviewed_at", { mode: "timestamp" }),
  },
  (table) => [
    // Prevents recycling the same Telebirr/CBE transaction ID inside an Equb
    uniqueIndex("payments_equb_ref_uidx").on(table.equbId, table.referenceNumber),
    // Prevents paying the same installment twice while preserving rejected history
    uniqueIndex("payments_active_installment_uidx")
      .on(table.roundId, table.memberId, table.installmentNumber)
      .where(sql`${table.status} != 'rejected'`),
    index("payments_equb_status_idx").on(table.equbId, table.status),
    index("payments_round_status_idx").on(table.roundId, table.status),
    index("payments_member_idx").on(table.memberId),
  ]
);

// ============================================================================
// 6. PRIORITY REQUESTS (Private emergency turn requests reviewed by Sebsabi)
// ============================================================================
export const priorityRequests = sqliteTable(
  "priority_requests",
  {
    id: text("id").primaryKey().$defaultFn(uuid),
    equbId: text("equb_id")
      .notNull()
      .references(() => equbs.id, { onDelete: "cascade" }),
    roundId: text("round_id")
      .notNull()
      .references(() => rounds.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => equbMembers.id, { onDelete: "cascade" }),

    reason: text("reason").notNull(),
    status: text("status", { enum: priorityStatusValues })
      .notNull()
      .default("pending"),
    sebsabiNote: text("sebsabi_note"),
    reviewedByUserId: text("reviewed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),

    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(now),
    reviewedAt: integer("reviewed_at", { mode: "timestamp" }),
  },
  (table) => [
    // 1 priority request per member per round
    uniqueIndex("priority_requests_round_member_uidx").on(
      table.roundId,
      table.memberId
    ),
    index("priority_requests_equb_status_idx").on(table.equbId, table.status),
    index("priority_requests_round_idx").on(table.roundId),
    index("priority_requests_member_idx").on(table.memberId),
  ]
);

// ============================================================================
// DRIZZLE RELATIONS (For relational db.query.* calls)
// ============================================================================
export const usersRelations = relations(users, ({ many }) => ({
  managedEqubs: many(equbs),
  memberships: many(equbMembers),
  reviewedPayments: many(payments, { relationName: "reviewedPayments" }),
  reviewedPriorityRequests: many(priorityRequests, {
    relationName: "reviewedPriorityRequests",
  }),
}));

export const equbsRelations = relations(equbs, ({ one, many }) => ({
  manager: one(users, {
    fields: [equbs.managerId],
    references: [users.id],
  }),
  members: many(equbMembers),
  rounds: many(rounds),
  payments: many(payments),
  priorityRequests: many(priorityRequests),
}));

export const equbMembersRelations = relations(equbMembers, ({ one, many }) => ({
  equb: one(equbs, {
    fields: [equbMembers.equbId],
    references: [equbs.id],
  }),
  user: one(users, {
    fields: [equbMembers.userId],
    references: [users.id],
  }),
  payments: many(payments),
  priorityRequests: many(priorityRequests),
  wonRounds: many(rounds, { relationName: "roundWinner" }),
  guaranteedRounds: many(rounds, { relationName: "roundGuarantor" }),
}));

export const roundsRelations = relations(rounds, ({ one, many }) => ({
  equb: one(equbs, {
    fields: [rounds.equbId],
    references: [equbs.id],
  }),
  winner: one(equbMembers, {
    fields: [rounds.winnerMemberId],
    references: [equbMembers.id],
    relationName: "roundWinner",
  }),
  guarantor: one(equbMembers, {
    fields: [rounds.guarantorMemberId],
    references: [equbMembers.id],
    relationName: "roundGuarantor",
  }),
  payments: many(payments),
  priorityRequests: many(priorityRequests),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  equb: one(equbs, {
    fields: [payments.equbId],
    references: [equbs.id],
  }),
  round: one(rounds, {
    fields: [payments.roundId],
    references: [rounds.id],
  }),
  member: one(equbMembers, {
    fields: [payments.memberId],
    references: [equbMembers.id],
  }),
  reviewedBy: one(users, {
    fields: [payments.reviewedByUserId],
    references: [users.id],
    relationName: "reviewedPayments",
  }),
}));

export const priorityRequestsRelations = relations(
  priorityRequests,
  ({ one }) => ({
    equb: one(equbs, {
      fields: [priorityRequests.equbId],
      references: [equbs.id],
    }),
    round: one(rounds, {
      fields: [priorityRequests.roundId],
      references: [rounds.id],
    }),
    member: one(equbMembers, {
      fields: [priorityRequests.memberId],
      references: [equbMembers.id],
    }),
    reviewedBy: one(users, {
      fields: [priorityRequests.reviewedByUserId],
      references: [users.id],
      relationName: "reviewedPriorityRequests",
    }),
  })
);