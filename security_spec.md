# Security Specification: MemoryVerse AI Firestore Rules

## 1. Data Invariants
- A user profile document (`/profiles/{profileId}`) represents a student identity record.
- Subcollection documents (`/profiles/{profileId}/documents/{docId}`) hold verified certificates, Github repositories, and career artifacts.
- Public/demo reads are allowed for active profile records to support shareable portfolios, while modifications require valid profile key/owner or authenticated state.

## 2. Dirty Dozen Test Scenarios
1. Unauthenticated malicious user attempts to overwrite profile data with shadow keys.
2. Malicious user attempts to write doc ID with special injection characters.
3. Malicious user attempts to wipe user documents subcollection.
4. Payload with invalid data types (e.g., number for name).
5. Exceeding field length limits (e.g., title > 200 chars).
6. Modifying immutable system creation fields.
7. Attempting to set negative score values.
8. Writing documents with missing required properties.
9. Impersonating another user's UID.
10. Spoofing verified state flags without matching payload attributes.
11. Attempting mass list query scraping without limits.
12. Attempting corrupt array injection.

## 3. Rules Strategy
- Validation helper `isValidProfile` and `isValidDocument`.
- Default-deny catch-all gate.
- Path ID hardening with `isValidId()`.
