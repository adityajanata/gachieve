-- 0003_ledger_achievement: which achievement each point entry belongs to (PRD Decisions Log 77).
-- Deleting a tutorial removes its versions, so version_id alone cannot name the achievement afterwards.
-- NULL means it is not known: an entry from before this migration whose tutorial is gone and whose
-- deletion could not be matched to exactly one audit log row.

ALTER TABLE point_ledger
    ADD COLUMN achievement_id INT UNSIGNED NULL AFTER version_id;

-- Entries whose tutorial still exists.
UPDATE point_ledger l
    JOIN tutorial_versions v ON v.id = l.version_id
    JOIN tutorials t ON t.id = v.tutorial_id
SET l.achievement_id = t.achievement_id;

-- Reversals: the deletion wrote its audit row in the same transaction, at most moments later.
UPDATE point_ledger l
    JOIN (
        SELECT r.id, MIN(CAST(JSON_EXTRACT(a.detail, '$.achievement_id') AS UNSIGNED)) AS achievement_id
        FROM point_ledger r
        JOIN admin_audit_log a
            ON a.action = 'tutorial_delete'
            AND a.created_at BETWEEN r.created_at AND r.created_at + INTERVAL 2 SECOND
        WHERE r.entry_type = 'reversal' AND r.achievement_id IS NULL
        GROUP BY r.id
        HAVING COUNT(*) = 1
    ) matched ON matched.id = l.id
SET l.achievement_id = matched.achievement_id;

-- The awards those reversals took back.
UPDATE point_ledger l
    JOIN point_ledger r ON r.version_id = l.version_id AND r.entry_type = 'reversal'
SET l.achievement_id = r.achievement_id
WHERE l.entry_type = 'award' AND l.achievement_id IS NULL;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0003_ledger_achievement');
