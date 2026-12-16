/**
 * Payload-First Security Specification Verification Matrix for APEX Unique ID Registry.
 * Mirrors the 12 Dirty Dozen payloads in security_spec.md against firestore.rules constraints.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'delete' | 'list';
  path: string;
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Out-of-Range ID (101)',
    operation: 'create',
    path: 'unique_ids/APEX-2026-101',
    payload: { uniqueId: 'APEX-2026-101', slotNumber: 101, realName: 'Test User', accepted: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isValidApexUniqueId(uniqueId)',
  },
  {
    id: 2,
    name: 'Zero Slot ID (000)',
    operation: 'create',
    path: 'unique_ids/APEX-2026-000',
    payload: { uniqueId: 'APEX-2026-000', slotNumber: 0, realName: 'Test User', accepted: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isValidApexUniqueId(uniqueId)',
  },
  {
    id: 3,
    name: 'ID Poisoning (Arbitrary Key)',
    operation: 'create',
    path: 'unique_ids/' + 'A'.repeat(256),
    payload: { realName: 'Attacker' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isValidApexUniqueId(uniqueId)',
  },
  {
    id: 4,
    name: 'Shadow Field Injection',
    operation: 'create',
    path: 'unique_ids/APEX-2026-001',
    payload: {
      uniqueId: 'APEX-2026-001',
      slotNumber: 1,
      realName: 'Test User',
      accepted: true,
      documentVersion: 'v2026.1',
      language: 'en',
      isAdmin: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'data.keys().hasOnly([...])',
  },
  {
    id: 5,
    name: 'Oversized Real Name (>80 chars)',
    operation: 'create',
    path: 'unique_ids/APEX-2026-001',
    payload: {
      uniqueId: 'APEX-2026-001',
      slotNumber: 1,
      realName: 'X'.repeat(81),
      accepted: true,
      documentVersion: 'v2026.1',
      language: 'en',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'data.realName.size() >= 2 && data.realName.size() <= 80',
  },
  {
    id: 6,
    name: 'Unaccepted Flag (accepted: false)',
    operation: 'create',
    path: 'unique_ids/APEX-2026-001',
    payload: {
      uniqueId: 'APEX-2026-001',
      slotNumber: 1,
      realName: 'Test User',
      accepted: false,
      documentVersion: 'v2026.1',
      language: 'en',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'data.accepted == true',
  },
  {
    id: 7,
    name: 'Spoofed Client Timestamp',
    operation: 'create',
    path: 'unique_ids/APEX-2026-001',
    payload: {
      uniqueId: 'APEX-2026-001',
      slotNumber: 1,
      realName: 'Test User',
      accepted: true,
      documentVersion: 'v2026.1',
      language: 'en',
      acceptedAt: '2026-01-01T00:00:00Z',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'data.acceptedAt == request.time',
  },
  {
    id: 8,
    name: 'Slot Number / Document ID Mismatch',
    operation: 'create',
    path: 'unique_ids/APEX-2026-005',
    payload: {
      uniqueId: 'APEX-2026-005',
      slotNumber: 1,
      realName: 'Test User',
      accepted: true,
      documentVersion: 'v2026.1',
      language: 'en',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'uniqueId == formatApexId(data.slotNumber)',
  },
  {
    id: 9,
    name: 'Overwrite Claimed Unique ID',
    operation: 'update',
    path: 'unique_ids/APEX-2026-001',
    payload: { realName: 'Hijacked Name' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'allow update: if false;',
  },
  {
    id: 10,
    name: 'Non-Atomic Pool Tampering',
    operation: 'update',
    path: 'registry_meta/apex_pool',
    payload: { nextSlot: 99, claimedCount: 98 },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().nextSlot == existing().nextSlot + 1 && existsAfter(...)',
  },
  {
    id: 11,
    name: 'Collection List Scraping',
    operation: 'list',
    path: 'unique_ids',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'allow list: if false;',
  },
  {
    id: 12,
    name: 'Record Deletion',
    operation: 'delete',
    path: 'unique_ids/APEX-2026-001',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'allow delete: if false;',
  },
];
