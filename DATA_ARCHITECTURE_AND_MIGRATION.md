# Data Architecture, Backup & V2 Migration Plan

## Storage isolation
- V2 historical storage key noted during audit: `stark_command_v3`.
- V3 key: `stark_financial_os_v3`.
- Never reuse, rename, clear or overwrite the V2 key from V3.
- No automatic migration at first launch.

## Safe migration workflow
1. User exports V2 data from the V2 application.
2. Preserve the original export as read-only backup in at least two safe locations.
3. Identify source schema and version; reject malformed or unknown structures.
4. Parse into a temporary staging object, never directly into active V3 storage.
5. Map transaction types, payment methods, statuses and account references.
6. Generate a migration preview: record counts, totals by status/type/method, unknown fields and exceptions.
7. Reconcile source totals against mapped totals. Do not continue if totals differ without an explained mapping.
8. User explicitly confirms migration.
9. Write to V3 namespace only; retain original V2 export unchanged.
10. Verify post-migration totals and representative records.
11. Keep rollback path: restore prior V3 backup or continue using V2.

## Backup format
JSON envelope should include:
- `app`: product and version
- `schemaVersion`
- `exportedAt`
- `data`
- optional integrity checksum in a future release

## Restore policy
- Validate format and schema before import.
- Show record count and date range before restore.
- Explicitly warn that restore replaces V3 data.
- Never restore V3 backup into V2 automatically.
- Never treat a repository ZIP as a user-data backup.

## Privacy
- No financial personal data in repository fixtures.
- Demo/test data must be synthetic.
- Local-first storage is the default for this initial release.
