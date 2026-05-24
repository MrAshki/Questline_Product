const {
  CalendarEventAccessScope,
  CalendarEventSourceType,
  CalendarEventStatus,
  PrismaClient,
  QuestSessionStatus
} = require("@prisma/client");

const prisma = new PrismaClient();

const calendarEventStatusByQuestSessionStatus = {
  [QuestSessionStatus.SCHEDULED]: CalendarEventStatus.SCHEDULED,
  [QuestSessionStatus.IN_PROGRESS]: CalendarEventStatus.IN_PROGRESS,
  [QuestSessionStatus.COMPLETED]: CalendarEventStatus.COMPLETED,
  [QuestSessionStatus.CANCELLED]: CalendarEventStatus.CANCELLED
};

const questSessionInclude = {
  coachQuest: {
    select: {
      title: true
    }
  },
  coachProfile: {
    select: {
      userId: true
    }
  }
};

async function readQuestSessionsMissingCalendarEvents() {
  return prisma.questSession.findMany({
    where: {
      calendarEventId: null,
      deletedAt: null
    },
    include: questSessionInclude,
    orderBy: {
      createdAt: "asc"
    }
  });
}

async function backfillQuestSession(candidate) {
  return prisma.$transaction(async (tx) => {
    const session = await tx.questSession.findFirst({
      where: {
        id: candidate.id,
        deletedAt: null
      },
      include: questSessionInclude
    });

    if (!session || session.calendarEventId) {
      return { created: false };
    }

    const existingCalendarEvent = await tx.calendarEvent.findFirst({
      where: {
        sourceType: CalendarEventSourceType.QUEST_SESSION,
        sourceId: session.id,
        deletedAt: null
      },
      select: {
        id: true
      }
    });

    if (existingCalendarEvent) {
      await tx.questSession.update({
        where: {
          id: session.id
        },
        data: {
          calendarEventId: existingCalendarEvent.id
        }
      });

      return { created: false };
    }

    const calendarEvent = await tx.calendarEvent.create({
      data: {
        title: session.coachQuest.title,
        description: null,
        notes: session.considerations,
        startsAt: session.startsAt,
        endsAt: session.endsAt,
        locationText: session.locationText,
        addressText: session.addressText,
        status: calendarEventStatusByQuestSessionStatus[session.status],
        accessScope: CalendarEventAccessScope.PARTICIPANTS,
        ownerUserId: session.coachProfile?.userId ?? null,
        coachProfileId: session.coachProfileId,
        athleteProfileId: null,
        sourceType: CalendarEventSourceType.QUEST_SESSION,
        sourceId: session.id
      }
    });

    await tx.questSession.update({
      where: {
        id: session.id
      },
      data: {
        calendarEventId: calendarEvent.id
      }
    });

    return { created: true };
  });
}

async function main() {
  const sessions = await readQuestSessionsMissingCalendarEvents();
  const counts = {
    scanned: sessions.length,
    created: 0,
    skipped: 0,
    failed: 0
  };

  for (const session of sessions) {
    try {
      const result = await backfillQuestSession(session);

      if (result.created) {
        counts.created += 1;
      } else {
        counts.skipped += 1;
      }
    } catch (error) {
      counts.failed += 1;
      console.error(`Failed to backfill QuestSession ${session.id}`);
      console.error(error);
    }
  }

  console.info("CalendarEvent backfill complete");
  console.info(counts);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
