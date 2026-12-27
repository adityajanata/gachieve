-- 0006_tutorial_views: how often each tutorial is opened, per language (PRD Decisions Log 88).
-- One counter per tutorial, language, place and UTC day. Nothing here says who opened it: the 5 minute
-- check per visitor lives in rate_limits as a hash that is purged.
-- achievement_id has no foreign key, like the other references to data/achievements.{id,en}.json.

CREATE TABLE IF NOT EXISTS tutorial_views (
    achievement_id INT UNSIGNED          NOT NULL,
    lang           ENUM('id', 'en')      NOT NULL,
    source         ENUM('modal', 'page') NOT NULL,   -- the tracker's modal, or the public tutorial page
    view_date      DATE                  NOT NULL,   -- UTC
    views          INT UNSIGNED          NOT NULL DEFAULT 0,
    PRIMARY KEY (achievement_id, lang, source, view_date),
    KEY idx_tutorial_views_date (view_date)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0006_tutorial_views');
