const { PrismaClient, UserRole } = require("@prisma/client");

const prisma = new PrismaClient();

async function ensureCoachProfiles() {
  const users = await prisma.user.findMany({
    where: {
      role: UserRole.COACH,
      deletedAt: null
    },
    include: {
      coachProfile: true
    }
  });
  let created = 0;
  let restored = 0;

  for (const user of users) {
    if (!user.coachProfile) {
      await prisma.coachProfile.create({
        data: {
          userId: user.id,
          publicName: user.displayName,
          phone: user.mobile
        }
      });
      created += 1;
      continue;
    }

    if (user.coachProfile.deletedAt) {
      await prisma.coachProfile.update({
        where: { userId: user.id },
        data: {
          deletedAt: null,
          publicName: user.coachProfile.publicName ?? user.displayName,
          phone: user.coachProfile.phone ?? user.mobile
        }
      });
      restored += 1;
    }
  }

  return { created, restored };
}

async function ensureAthleteProfiles() {
  const users = await prisma.user.findMany({
    where: {
      role: UserRole.ATHLETE,
      deletedAt: null
    },
    include: {
      athleteProfile: true
    }
  });
  let created = 0;
  let restored = 0;

  for (const user of users) {
    if (!user.athleteProfile) {
      await prisma.athleteProfile.create({
        data: {
          userId: user.id,
          publicName: user.displayName,
          phone: user.mobile
        }
      });
      created += 1;
      continue;
    }

    if (user.athleteProfile.deletedAt) {
      await prisma.athleteProfile.update({
        where: { userId: user.id },
        data: {
          deletedAt: null,
          publicName: user.athleteProfile.publicName ?? user.displayName,
          phone: user.athleteProfile.phone ?? user.mobile
        }
      });
      restored += 1;
    }
  }

  return { created, restored };
}

async function readAthleteProfileByUserId() {
  const profiles = await prisma.athleteProfile.findMany({
    where: {
      deletedAt: null
    },
    select: {
      id: true,
      userId: true
    }
  });

  return new Map(profiles.map((profile) => [profile.userId, profile.id]));
}

async function backfillQuestParticipants(profileByUserId) {
  const participants = await prisma.questParticipant.findMany({
    where: {
      athleteProfileId: null,
      athleteUserId: {
        not: null
      },
      deletedAt: null
    },
    select: {
      id: true,
      athleteUserId: true
    }
  });
  let updated = 0;

  for (const participant of participants) {
    const athleteProfileId = profileByUserId.get(participant.athleteUserId);

    if (!athleteProfileId) {
      continue;
    }

    await prisma.questParticipant.update({
      where: { id: participant.id },
      data: { athleteProfileId }
    });
    updated += 1;
  }

  return updated;
}

async function backfillCoachAthleteConnections(profileByUserId) {
  const connections = await prisma.coachAthleteConnection.findMany({
    where: {
      athleteProfileId: null,
      athleteUserId: {
        not: null
      },
      deletedAt: null
    },
    select: {
      id: true,
      athleteUserId: true
    }
  });
  let updated = 0;

  for (const connection of connections) {
    const athleteProfileId = profileByUserId.get(connection.athleteUserId);

    if (!athleteProfileId) {
      continue;
    }

    await prisma.coachAthleteConnection.update({
      where: { id: connection.id },
      data: { athleteProfileId }
    });
    updated += 1;
  }

  return updated;
}

async function backfillTrainingSessions(profileByUserId) {
  const sessions = await prisma.trainingSession.findMany({
    where: {
      athleteProfileId: null,
      athleteUserId: {
        not: null
      },
      deletedAt: null
    },
    select: {
      id: true,
      athleteUserId: true
    }
  });
  let updated = 0;

  for (const session of sessions) {
    const athleteProfileId = profileByUserId.get(session.athleteUserId);

    if (!athleteProfileId) {
      continue;
    }

    await prisma.trainingSession.update({
      where: { id: session.id },
      data: { athleteProfileId }
    });
    updated += 1;
  }

  return updated;
}

async function main() {
  const coachProfiles = await ensureCoachProfiles();
  const athleteProfiles = await ensureAthleteProfiles();
  const profileByUserId = await readAthleteProfileByUserId();
  const questParticipants = await backfillQuestParticipants(profileByUserId);
  const coachAthleteConnections =
    await backfillCoachAthleteConnections(profileByUserId);
  const trainingSessions = await backfillTrainingSessions(profileByUserId);

  console.table({
    coachProfilesCreated: coachProfiles.created,
    coachProfilesRestored: coachProfiles.restored,
    athleteProfilesCreated: athleteProfiles.created,
    athleteProfilesRestored: athleteProfiles.restored,
    questParticipantsBackfilled: questParticipants,
    coachAthleteConnectionsBackfilled: coachAthleteConnections,
    trainingSessionsBackfilled: trainingSessions
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
