# APEX Unique ID Registry — Security Specification (Phase 0)

## 1. Data Invariants
1. **Bounded 100-ID Namespace**: Document IDs in `/unique_ids/{uniqueId}` must match `^APEX-2026-(00[1-9]|0[1-9][0-9]|100)$`. No IDs below `001`, above `100`, or arbitrary strings may exist.
2. **Slot-to-ID Equivalence**: `data.uniqueId == uniqueId` and `uniqueId == formatApexId(data.slotNumber)`, guaranteeing `slotNumber` (`1..100`) matches the document ID.
3. **Immutability After Claim**: Once a Unique ID is created, it cannot be updated (`allow update: if false`) or deleted (`allow delete: if false`).
4. **No Collection Scraping (`list`)**: `allow list: if false` on both `/unique_ids` and `/registry_meta`. Public lookup uses single-document `get` by exact Unique ID only.
5. **Atomic Allocation**: Creating `/unique_ids/{uniqueId}` must atomically initialize or increment `/registry_meta/apex_pool` (`getAfter`/`existsAfter`), and `apex_pool` can only advance `nextSlot` by `+1` when the matching `/unique_ids` doc is created in the same batch/transaction.
6. **Temporal & Structural Integrity**: `acceptedAt` and `updatedAt` must equal `request.time`. All strings enforce strict min/max lengths, and `keys().hasOnly(...)` blocks shadow fields.

## 2. "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Out-of-Range ID (`APEX-2026-101`)**: Attempt creating slot 101 beyond the 100-ID cap.
2. **Zero ID (`APEX-2026-000`)**: Attempt creating invalid slot 000.
3. **ID Poisoning**: Attempt creating a 1KB junk document ID in `/unique_ids/{junk}`.
4. **Shadow Field Injection**: Include `{ ..., "isAdmin": true }` or `"verified": true` in `/unique_ids/APEX-2026-001`.
5. **Empty or Oversized `realName`**: Send `realName: ""` or 120-char `realName` exceeding `maxLength: 80`.
6. **Unaccepted Claim**: Send `accepted: false` when creating a record.
7. **Spoofed Timestamp**: Send client-side `new Date()` instead of `serverTimestamp()` (`acceptedAt != request.time`).
8. **Slot/ID Mismatch**: Create `/unique_ids/APEX-2026-005` with `slotNumber: 1`.
9. **Overwrite Existing Claim**: Call `update` on an already claimed `/unique_ids/APEX-2026-001`.
10. **Non-Atomic Pool Tampering**: Increment `/registry_meta/apex_pool` without creating the corresponding `/unique_ids/{id}` doc in the same transaction.
11. **Collection List Scraping**: Execute `getDocs(collection(db, 'unique_ids'))` (`list` query).
12. **Deletion Attempt**: Call `deleteDoc(doc(db, 'unique_ids', 'APEX-2026-001'))`.
