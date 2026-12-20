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
  displayName: text('display_name').notNull().default(''),
  role: text('role').notNull().default('viewer'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mediaAssets = pgTable('media_assets', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  filename: text('filename').notNull(),
  category: text('category').notNull().default('decorative'),
  mimeType: text('mime_type').notNull(),
  fileSize: integer('file_size').notNull().default(0),
  width: integer('width'),
  height: integer('height'),
  altText: text('alt_text').notNull().default(''),
  storageType: text('storage_type').notNull().default('database'),
  publicUrl: text('public_url').notNull(),
  version: integer('version').notNull().default(1),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const mediaBlobs = pgTable('media_blobs', {
  assetId: text('asset_id')
    .primaryKey()
    .references(() => mediaAssets.id, { onDelete: 'cascade' }),
  dataBase64: text('data_base64').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const mediaSlots = pgTable('media_slots', {
  slotKey: text('slot_key').primaryKey(),
  pageGroup: text('page_group').notNull(),
  label: text('label').notNull(),
  description: text('description').notNull(),
  recommendedAspect: text('recommended_aspect').notNull().default('16:9'),
  assetId: text('asset_id').references(() => mediaAssets.id, {
    onDelete: 'set null',
  }),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const studioStateStore = pgTable('studio_state_store', {
  key: text('key').primaryKey(),
  payload: jsonb('payload').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
