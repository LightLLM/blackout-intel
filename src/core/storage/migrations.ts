export const DB_NAME = 'fieldvault-blackout'
export const DB_VERSION = 1

export const STORES = {
  observations: 'observations',
  consents: 'consents',
  audit: 'audit',
  meta: 'meta',
} as const

export type StoreName = (typeof STORES)[keyof typeof STORES]
