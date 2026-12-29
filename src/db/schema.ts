import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').default('').notNull(),
  preferredUnit: text('preferred_unit').default('ft').notNull(),
  defaultBudgetInr: integer('default_budget_inr').default(250000).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  roomType: text('room_type').notNull(),
  style: text('style').notNull(),
  unit: text('unit').default('ft').notNull(),
  length: text('length').default('').notNull(),
  width: text('width').default('').notNull(),
  height: text('height').default('').notNull(),
  targetBudgetInr: integer('target_budget_inr').notNull(),
  furniturePreferences: text('furniture_preferences').default('').notNull(),
  preferredColors: text('preferred_colors').default('').notNull(),
  materialPreferences: text('material_preferences').default('').notNull(),
  keepExistingFurniture: boolean('keep_existing_furniture').default(false).notNull(),
  additionalInstructions: text('additional_instructions').default('').notNull(),
  originalImage: text('original_image').default('').notNull(),
  redesignedImage: text('redesigned_image').default('').notNull(),
  sourceType: text('source_type').default('demo').notNull(), // 'ai' | 'demo'
  conceptJson: jsonb('concept_json').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projectBudgetItems = pgTable('project_budget_items', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  category: text('category').notNull(),
  name: text('name').notNull(),
  estimatedCost: integer('estimated_cost').notNull(),
  quantity: integer('quantity').default(1).notNull(),
  notes: text('notes').default('').notNull(),
  isManualOverride: boolean('is_manual_override').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const aiGenerations = pgTable('ai_generations', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  projectId: integer('project_id').references(() => projects.id, {
    onDelete: 'set null',
  }),
  roomType: text('room_type').notNull(),
  style: text('style').notNull(),
  modelUsed: text('model_used').notNull(),
  imageGenerated: boolean('image_generated').default(false).notNull(),
  promptSummary: text('prompt_summary').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  projects: many(projects),
  aiGenerations: many(aiGenerations),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  owner: one(users, {
    fields: [projects.userId],
    references: [users.id],
  }),
  budgetItems: many(projectBudgetItems),
}));

export const projectBudgetItemsRelations = relations(projectBudgetItems, ({ one }) => ({
  project: one(projects, {
    fields: [projectBudgetItems.projectId],
    references: [projects.id],
  }),
}));
