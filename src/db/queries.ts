import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { aiGenerations, projectBudgetItems, projects, users } from './schema.ts';

export interface ProjectInput {
  name: string;
  roomType: string;
  style: string;
  unit?: string;
  length?: string;
  width?: string;
  height?: string;
  targetBudgetInr: number;
  furniturePreferences?: string;
  preferredColors?: string;
  materialPreferences?: string;
  keepExistingFurniture?: boolean;
  additionalInstructions?: string;
  originalImage?: string;
  redesignedImage?: string;
  sourceType?: 'ai' | 'demo';
  conceptJson?: Record<string, unknown>;
}

export interface BudgetItemInput {
  category: string;
  name: string;
  estimatedCost: number;
  quantity?: number;
  notes?: string;
  isManualOverride?: boolean;
}

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    const safeEmail = email || '';
    const result = await db
      .insert(users)
      .values({
        uid,
        email: safeEmail,
        displayName: displayName || safeEmail.split('@')[0] || 'Designer',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: safeEmail,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Unable to load user profile right now.', { cause: error });
  }
}

export async function updateUserProfile(
  uid: string,
  patch: { displayName?: string; preferredUnit?: string; defaultBudgetInr?: number },
) {
  try {
    const updates: Partial<typeof users.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (typeof patch.displayName === 'string') {
      updates.displayName = patch.displayName.trim().slice(0, 80);
    }
    if (patch.preferredUnit === 'ft' || patch.preferredUnit === 'm') {
      updates.preferredUnit = patch.preferredUnit;
    }
    if (
      typeof patch.defaultBudgetInr === 'number' &&
      Number.isFinite(patch.defaultBudgetInr) &&
      patch.defaultBudgetInr >= 10000
    ) {
      updates.defaultBudgetInr = Math.round(patch.defaultBudgetInr);
    }

    const result = await db
      .update(users)
      .set(updates)
      .where(eq(users.uid, uid))
      .returning();
    return result[0] ?? null;
  } catch (error) {
    console.error('Database user profile update failed:', error);
    throw new Error('Unable to update profile right now.', { cause: error });
  }
}

export async function listProjectsForUid(uid: string) {
  try {
    const owner = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!owner[0]) return [];

    const projectRows = await db
      .select()
      .from(projects)
      .where(eq(projects.userId, owner[0].id))
      .orderBy(desc(projects.updatedAt));

    const results = await Promise.all(
      projectRows.map(async (proj) => {
        const items = await db
          .select()
          .from(projectBudgetItems)
          .where(eq(projectBudgetItems.projectId, proj.id));
        return {
          ...proj,
          budgetItems: items,
        };
      }),
    );

    return results;
  } catch (error) {
    console.error('Database project listing failed:', error);
    throw new Error('Unable to fetch saved projects right now.', { cause: error });
  }
}

export async function getProjectByIdForUid(uid: string, projectId: number) {
  try {
    const owner = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!owner[0]) return null;

    const rows = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, owner[0].id)))
      .limit(1);

    if (!rows[0]) return null;

    const items = await db
      .select()
      .from(projectBudgetItems)
      .where(eq(projectBudgetItems.projectId, rows[0].id));

    return {
      ...rows[0],
      budgetItems: items,
    };
  } catch (error) {
    console.error('Database project fetch failed:', error);
    throw new Error('Unable to load project right now.', { cause: error });
  }
}

export async function createProjectForUid(
  uid: string,
  email: string,
  input: ProjectInput,
  budgetItems: BudgetItemInput[] = [],
) {
  try {
    const owner = await getOrCreateUser(uid, email);

    const [created] = await db
      .insert(projects)
      .values({
        userId: owner.id,
        name: input.name.trim().slice(0, 120),
        roomType: input.roomType.slice(0, 60),
        style: input.style.slice(0, 60),
        unit: input.unit === 'm' ? 'm' : 'ft',
        length: (input.length ?? '').slice(0, 20),
        width: (input.width ?? '').slice(0, 20),
        height: (input.height ?? '').slice(0, 20),
        targetBudgetInr: Math.max(10000, Math.round(input.targetBudgetInr)),
        furniturePreferences: (input.furniturePreferences ?? '').slice(0, 500),
        preferredColors: (input.preferredColors ?? '').slice(0, 300),
        materialPreferences: (input.materialPreferences ?? '').slice(0, 500),
        keepExistingFurniture: Boolean(input.keepExistingFurniture),
        additionalInstructions: (input.additionalInstructions ?? '').slice(0, 1000),
        originalImage: input.originalImage ?? '',
        redesignedImage: input.redesignedImage ?? '',
        sourceType: input.sourceType === 'ai' ? 'ai' : 'demo',
        conceptJson: input.conceptJson ?? {},
      })
      .returning();

    let savedItems: (typeof projectBudgetItems.$inferSelect)[] = [];
    if (budgetItems.length > 0) {
      savedItems = await db
        .insert(projectBudgetItems)
        .values(
          budgetItems.map((item) => ({
            projectId: created.id,
            category: String(item.category || 'Miscellaneous').slice(0, 50),
            name: String(item.name || 'Item').slice(0, 140),
            estimatedCost: Number.isFinite(item.estimatedCost)
              ? Math.max(0, Math.round(item.estimatedCost))
              : 0,
            quantity: Number.isFinite(item.quantity)
              ? Math.max(1, Math.round(item.quantity ?? 1))
              : 1,
            notes: (item.notes ?? '').slice(0, 300),
            isManualOverride: Boolean(item.isManualOverride),
          })),
        )
        .returning();
    }

    return { ...created, budgetItems: savedItems };
  } catch (error) {
    console.error('Database project creation failed:', error);
    throw new Error('Unable to save project right now.', { cause: error });
  }
}

export async function updateProjectForUid(
  uid: string,
  projectId: number,
  patch: Partial<ProjectInput>,
) {
  try {
    const owner = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!owner[0]) return null;

    const updates: Partial<typeof projects.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (typeof patch.name === 'string' && patch.name.trim()) {
      updates.name = patch.name.trim().slice(0, 120);
    }
    if (typeof patch.roomType === 'string') updates.roomType = patch.roomType.slice(0, 60);
    if (typeof patch.style === 'string') updates.style = patch.style.slice(0, 60);
    if (patch.unit === 'ft' || patch.unit === 'm') updates.unit = patch.unit;
    if (typeof patch.length === 'string') updates.length = patch.length.slice(0, 20);
    if (typeof patch.width === 'string') updates.width = patch.width.slice(0, 20);
    if (typeof patch.height === 'string') updates.height = patch.height.slice(0, 20);
    if (typeof patch.targetBudgetInr === 'number' && Number.isFinite(patch.targetBudgetInr)) {
      updates.targetBudgetInr = Math.max(10000, Math.round(patch.targetBudgetInr));
    }
    if (typeof patch.furniturePreferences === 'string') {
      updates.furniturePreferences = patch.furniturePreferences.slice(0, 500);
    }
    if (typeof patch.preferredColors === 'string') {
      updates.preferredColors = patch.preferredColors.slice(0, 300);
    }
    if (typeof patch.materialPreferences === 'string') {
      updates.materialPreferences = patch.materialPreferences.slice(0, 500);
    }
    if (typeof patch.keepExistingFurniture === 'boolean') {
      updates.keepExistingFurniture = patch.keepExistingFurniture;
    }
    if (typeof patch.additionalInstructions === 'string') {
      updates.additionalInstructions = patch.additionalInstructions.slice(0, 1000);
    }
    if (patch.conceptJson !== undefined) updates.conceptJson = patch.conceptJson;
    if (typeof patch.originalImage === 'string') updates.originalImage = patch.originalImage;
    if (typeof patch.redesignedImage === 'string') updates.redesignedImage = patch.redesignedImage;
    if (patch.sourceType === 'ai' || patch.sourceType === 'demo') {
      updates.sourceType = patch.sourceType;
    }

    const updated = await db
      .update(projects)
      .set(updates)
      .where(and(eq(projects.id, projectId), eq(projects.userId, owner[0].id)))
      .returning();

    if (!updated[0]) return null;

    const items = await db
      .select()
      .from(projectBudgetItems)
      .where(eq(projectBudgetItems.projectId, updated[0].id));

    return { ...updated[0], budgetItems: items };
  } catch (error) {
    console.error('Database project update failed:', error);
    throw new Error('Unable to update project right now.', { cause: error });
  }
}

export async function replaceBudgetItemsForUid(
  uid: string,
  projectId: number,
  items: BudgetItemInput[],
) {
  try {
    const owner = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!owner[0]) return null;

    const projRows = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, owner[0].id)))
      .limit(1);

    if (!projRows[0]) return null;

    await db.delete(projectBudgetItems).where(eq(projectBudgetItems.projectId, projectId));

    let inserted: (typeof projectBudgetItems.$inferSelect)[] = [];
    if (items.length > 0) {
      inserted = await db
        .insert(projectBudgetItems)
        .values(
          items.map((item) => ({
            projectId,
            category: String(item.category || 'Miscellaneous').slice(0, 50),
            name: String(item.name || 'Item').slice(0, 140),
            estimatedCost: Number.isFinite(item.estimatedCost)
              ? Math.max(0, Math.round(item.estimatedCost))
              : 0,
            quantity: Number.isFinite(item.quantity)
              ? Math.max(1, Math.round(item.quantity ?? 1))
              : 1,
            notes: (item.notes ?? '').slice(0, 300),
            isManualOverride: Boolean(item.isManualOverride),
          })),
        )
        .returning();
    }

    await db
      .update(projects)
      .set({ updatedAt: new Date() })
      .where(and(eq(projects.id, projectId), eq(projects.userId, owner[0].id)));

    return inserted;
  } catch (error) {
    console.error('Database budget update failed:', error);
    throw new Error('Unable to update budget items right now.', { cause: error });
  }
}

export async function duplicateProjectForUid(uid: string, projectId: number) {
  try {
    const existing = await getProjectByIdForUid(uid, projectId);
    if (!existing) return null;

    const owner = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!owner[0]) return null;

    const [copied] = await db
      .insert(projects)
      .values({
        userId: owner[0].id,
        name: `${existing.name} (Copy)`.slice(0, 120),
        roomType: existing.roomType,
        style: existing.style,
        unit: existing.unit,
        length: existing.length,
        width: existing.width,
        height: existing.height,
        targetBudgetInr: existing.targetBudgetInr,
        furniturePreferences: existing.furniturePreferences,
        preferredColors: existing.preferredColors,
        materialPreferences: existing.materialPreferences,
        keepExistingFurniture: existing.keepExistingFurniture,
        additionalInstructions: existing.additionalInstructions,
        originalImage: existing.originalImage,
        redesignedImage: existing.redesignedImage,
        sourceType: existing.sourceType,
        conceptJson: existing.conceptJson ?? {},
      })
      .returning();

    let copiedItems: (typeof projectBudgetItems.$inferSelect)[] = [];
    if (existing.budgetItems.length > 0) {
      copiedItems = await db
        .insert(projectBudgetItems)
        .values(
          existing.budgetItems.map((item) => ({
            projectId: copied.id,
            category: item.category,
            name: item.name,
            estimatedCost: item.estimatedCost,
            quantity: item.quantity,
            notes: item.notes,
            isManualOverride: item.isManualOverride,
          })),
        )
        .returning();
    }

    return { ...copied, budgetItems: copiedItems };
  } catch (error) {
    console.error('Database project duplicate failed:', error);
    throw new Error('Unable to duplicate project right now.', { cause: error });
  }
}

export async function deleteProjectForUid(uid: string, projectId: number) {
  try {
    const owner = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!owner[0]) return false;

    const deleted = await db
      .delete(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, owner[0].id)))
      .returning({ id: projects.id });

    return deleted.length > 0;
  } catch (error) {
    console.error('Database project delete failed:', error);
    throw new Error('Unable to delete project right now.', { cause: error });
  }
}

export async function recordAiGeneration(params: {
  uid: string;
  email: string;
  roomType: string;
  style: string;
  modelUsed: string;
  imageGenerated: boolean;
  promptSummary: string;
}) {
  try {
    const owner = await getOrCreateUser(params.uid, params.email);
    await db.insert(aiGenerations).values({
      userId: owner.id,
      roomType: params.roomType.slice(0, 60),
      style: params.style.slice(0, 60),
      modelUsed: params.modelUsed.slice(0, 80),
      imageGenerated: params.imageGenerated,
      promptSummary: params.promptSummary.slice(0, 500),
    });
  } catch (error) {
    console.error('Failed to record AI generation history:', error);
  }
}
