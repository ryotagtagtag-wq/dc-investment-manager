import { pgTable, serial, text, integer, timestamp, index, uniqueIndex } from 'drizzle-orm/pg-core'

export const transactions = pgTable(
  'transactions',
  {
    id: serial('id').primaryKey(),
    type: text('type', { enum: ['income', 'expense'] }).notNull(),
    amount: integer('amount').notNull(),
    date: timestamp('date', { withTimezone: false }).notNull(),
    category: text('category').notNull(),
    note: text('note'),
    source: text('source'),
    created_at: timestamp('created_at', { withTimezone: false }).defaultNow().notNull(),
    updated_at: timestamp('updated_at', { withTimezone: false }).defaultNow().notNull()
  },
  table => ({
    typeIdx: index('transactions_type_idx').on(table.type),
    dateIdx: index('transactions_date_idx').on(table.date),
    categoryIdx: index('transactions_category_idx').on(table.category)
  })
)

export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    type: text('type', { enum: ['income', 'expense'] }).notNull(),
    name: text('name').notNull(),
    sort_order: integer('sort_order').notNull().default(0)
  },
  table => ({
    typeIdx: index('categories_type_idx').on(table.type)
  })
)

export const goals = pgTable(
  'goals',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    target_amount: integer('target_amount'),
    current_amount: integer('current_amount').notNull().default(0),
    created_at: timestamp('created_at', { withTimezone: false }).defaultNow().notNull(),
    updated_at: timestamp('updated_at', { withTimezone: false }).defaultNow().notNull()
  }
)

export const cashbox_reconciliations = pgTable(
  'cashbox_reconciliations',
  {
    id: serial('id').primaryKey(),
    book_balance: integer('book_balance').notNull(),
    actual_balance: integer('actual_balance').notNull(),
    difference: integer('difference').notNull(),
    reconciled_at: timestamp('reconciled_at', { withTimezone: false }).defaultNow().notNull(),
    note: text('note')
  },
  table => ({
    reconciledAtIdx: index('cashbox_reconciliations_reconciled_at_idx').on(table.reconciled_at)
  })
)

export const investments = pgTable(
  'investments',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    manufacturer: text('manufacturer'),
    category: text('category', {
      enum: ['Server', 'CPU', 'RAM', 'Storage', 'Networking', 'Rack', 'Power / UPS', 'Cooling', 'Other']
    }).notNull(),
    purchase_date: timestamp('purchase_date', { withTimezone: false }).notNull(),
    purchase_amount: integer('purchase_amount').notNull(),
    purchase_place: text('purchase_place'),
    note: text('note'),
    transaction_id: integer('transaction_id').references(() => transactions.id),
    created_at: timestamp('created_at', { withTimezone: false }).defaultNow().notNull(),
    updated_at: timestamp('updated_at', { withTimezone: false }).defaultNow().notNull()
  },
  table => ({
    transactionIdIdx: index('investments_transaction_id_idx').on(table.transaction_id),
    categoryIdx: index('investments_category_idx').on(table.category)
  })
)

export const settings = pgTable(
  'settings',
  {
    id: serial('id').primaryKey(),
    key: text('key').notNull().unique(),
    value: text('value').notNull(),
    updated_at: timestamp('updated_at', { withTimezone: false }).defaultNow().notNull()
  },
  table => ({
    keyIdx: uniqueIndex('settings_key_idx').on(table.key)
  })
)
