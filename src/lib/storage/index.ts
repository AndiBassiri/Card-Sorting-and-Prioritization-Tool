import { SupabaseStorageAdapter } from './supabaseAdapter'

export const storage = new SupabaseStorageAdapter()

export type {
  ParticipantExperimentBundle,
  ParticipantSessionBundle,
  StorageAdapter,
} from './types'
