import type { DatabaseSync } from 'node:sqlite'
export const practiceVersion: number
export const memoryVersion: number
export function migratePractice(db: DatabaseSync): { from: number; to: number }
export function migrateMemory(db: DatabaseSync): { from: number; to: number }
