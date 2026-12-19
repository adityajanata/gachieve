-- 0004_feature_flags: features an Administrator switches on or off in Studio Settings (PRD Decisions Log 78).
-- A feature without a row counts as off, so the code never depends on this seed.

CREATE TABLE IF NOT EXISTS feature_flags (
    feature_key VARCHAR(64) NOT NULL,
    is_enabled  TINYINT(1)  NOT NULL DEFAULT 0,
    updated_at  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP
                            ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (feature_key)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

INSERT IGNORE INTO feature_flags (feature_key, is_enabled) VALUES ('achievement_detection', 0);

INSERT IGNORE INTO schema_migrations (version) VALUES ('0004_feature_flags');
