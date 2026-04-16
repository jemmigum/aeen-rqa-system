import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import {
  getServerCollectionRef,
  getServerDocRef,
} from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import type {
  RewardDefinition,
  StudentRewardOverview,
  UserReward,
} from "@/types/reward";
import {
  DEFAULT_REWARD_DEFINITIONS,
  buildUserReward,
  computeRewardOverview,
  sortRewardsByMonths,
} from "@/lib/modules/rewards/reward-helpers";

type RawDoc = Record<string, unknown> & { id?: string };

function toIso(value: unknown) {
  if (typeof value === "string" && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
    return value;
  }

  if (
    value &&
    typeof value === "object" &&
    "toDate" in (value as Record<string, unknown>) &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }

  return "";
}

function toNumber(value: unknown) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function normalizeRewardDefinition(doc: RawDoc): RewardDefinition {
  return {
    id: String(doc.id || ""),
    name: String(doc.name || "Reward"),
    type: (String(doc.type || "ebook") as RewardDefinition["type"]),
    requiredMonths: toNumber(doc.requiredMonths || 0),
    description: String(doc.description || ""),
    deliverableLabel: String(doc.deliverableLabel || "Akses Bonus"),
    assetUrl: String(doc.assetUrl || ""),
    createdAt: toIso(doc.createdAt || ""),
    updatedAt: toIso(doc.updatedAt || ""),
  };
}

function normalizeUserReward(doc: RawDoc): UserReward {
  return {
    id: String(doc.id || ""),
    studentId: String(doc.studentId || ""),
    rewardId: String(doc.rewardId || ""),
    rewardType: String(doc.rewardType || "ebook") as UserReward["rewardType"],
    rewardName: String(doc.rewardName || "Reward"),
    requiredMonths: toNumber(doc.requiredMonths || 0),
    unlockedAt: toIso(doc.unlockedAt || doc.createdAt || ""),
    source: "payment",
    status: "active",
    assetUrl: String(doc.assetUrl || ""),
    createdAt: toIso(doc.createdAt || ""),
    updatedAt: toIso(doc.updatedAt || ""),
  };
}

async function listRewardDefinitionsFromFirestore(
  tenantId = DEFAULT_TENANT_ID
): Promise<RewardDefinition[]> {
  if (!isAdminConfigured()) {
    return [];
  }

  const collectionRef = getServerCollectionRef("rewards", tenantId);
  if (!collectionRef) {
    return [];
  }

  try {
    const snapshot = await collectionRef.orderBy("requiredMonths", "asc").limit(50).get();

    return snapshot.docs.map((doc) =>
      normalizeRewardDefinition({
        id: doc.id,
        ...(doc.data() as RawDoc),
      })
    );
  } catch {
    const snapshot = await collectionRef.limit(50).get();

    return snapshot.docs
      .map((doc) =>
        normalizeRewardDefinition({
          id: doc.id,
          ...(doc.data() as RawDoc),
        })
      )
      .sort((a, b) => a.requiredMonths - b.requiredMonths);
  }
}

export async function listRewardDefinitions(
  tenantId = DEFAULT_TENANT_ID
): Promise<RewardDefinition[]> {
  const firestoreRewards = await listRewardDefinitionsFromFirestore(tenantId);

  if (firestoreRewards.length > 0) {
    return sortRewardsByMonths(firestoreRewards);
  }

  return sortRewardsByMonths(DEFAULT_REWARD_DEFINITIONS);
}

export async function seedDefaultRewardsIfMissing(
  tenantId = DEFAULT_TENANT_ID
) {
  if (!isAdminConfigured()) {
    return;
  }

  const existingRewards = await listRewardDefinitionsFromFirestore(tenantId);
  if (existingRewards.length > 0) {
    return;
  }

  await Promise.all(
    DEFAULT_REWARD_DEFINITIONS.map(async (reward) => {
      const ref = getServerDocRef("rewards", reward.id, tenantId);
      if (!ref) return;

      const now = new Date().toISOString();

      await ref.set(
        {
          ...reward,
          createdAt: now,
          updatedAt: now,
        },
        { merge: true }
      );
    })
  );
}

async function listPaymentsByStudentId(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<RawDoc[]> {
  if (!isAdminConfigured()) {
    return [];
  }

  const collectionRef = getServerCollectionRef("payments", tenantId);
  if (!collectionRef) {
    return [];
  }

  try {
    const snapshot = await collectionRef
      .where("studentId", "==", studentId)
      .orderBy("createdAt", "desc")
      .limit(300)
      .get();

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as RawDoc),
    }));
  } catch {
    const snapshot = await collectionRef
      .where("studentId", "==", studentId)
      .limit(300)
      .get();

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as RawDoc),
    }));
  }
}

function estimatePaidMonthsFromPayments(payments: RawDoc[]) {
  const validPayments = payments.filter((payment) => {
    const status = String(payment.status || "").toLowerCase();
    return status === "paid" || status === "settled" || status === "success";
  });

  const explicitMonths = validPayments.reduce((total, payment) => {
    const months = toNumber(payment.months || payment.coveredMonths || 0);
    return total + months;
  }, 0);

  if (explicitMonths > 0) {
    return explicitMonths;
  }

  return validPayments.length;
}

export async function listUserRewardsByStudentId(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<UserReward[]> {
  if (!studentId) {
    return [];
  }

  if (!isAdminConfigured()) {
    return [];
  }

  const collectionRef = getServerCollectionRef("userRewards", tenantId);
  if (!collectionRef) {
    return [];
  }

  try {
    const snapshot = await collectionRef
      .where("studentId", "==", studentId)
      .orderBy("unlockedAt", "desc")
      .limit(100)
      .get();

    return snapshot.docs.map((doc) =>
      normalizeUserReward({
        id: doc.id,
        ...(doc.data() as RawDoc),
      })
    );
  } catch {
    const snapshot = await collectionRef
      .where("studentId", "==", studentId)
      .limit(100)
      .get();

    return snapshot.docs
      .map((doc) =>
        normalizeUserReward({
          id: doc.id,
          ...(doc.data() as RawDoc),
        })
      )
      .sort((a, b) =>
        String(b.unlockedAt || "").localeCompare(String(a.unlockedAt || ""), "id")
      );
  }
}

export async function syncStudentRewardsFromPayments(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<{
  overview: StudentRewardOverview;
  unlockedNow: UserReward[];
}> {
  await seedDefaultRewardsIfMissing(tenantId);

  const [rewardDefinitions, payments, existingUserRewards] = await Promise.all([
    listRewardDefinitions(tenantId),
    listPaymentsByStudentId(studentId, tenantId),
    listUserRewardsByStudentId(studentId, tenantId),
  ]);

  const paidMonths = estimatePaidMonthsFromPayments(payments);
  const existingRewardIds = new Set(existingUserRewards.map((item) => item.rewardId));

  const unlockableRewards = rewardDefinitions.filter(
    (reward) =>
      paidMonths >= reward.requiredMonths && !existingRewardIds.has(reward.id)
  );

  const now = new Date().toISOString();

  const unlockedNow = unlockableRewards.map((reward) =>
    buildUserReward({
      studentId,
      reward,
      unlockedAt: now,
    })
  );

  if (isAdminConfigured()) {
    await Promise.all(
      unlockedNow.map(async (reward) => {
        const ref = getServerDocRef("userRewards", reward.id, tenantId);
        if (!ref) return;

        await ref.set(reward, { merge: true });
      })
    );
  }

  const allUnlockedRewards = [...existingUserRewards, ...unlockedNow].sort((a, b) =>
    String(b.unlockedAt || "").localeCompare(String(a.unlockedAt || ""), "id")
  );

  const overview = computeRewardOverview({
    studentId,
    rewards: rewardDefinitions,
    unlockedRewards: allUnlockedRewards,
    paidMonths,
  });

  return {
    overview,
    unlockedNow,
  };
}

export async function getStudentRewardOverview(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<StudentRewardOverview> {
  const { overview } = await syncStudentRewardsFromPayments(studentId, tenantId);
  return overview;
}