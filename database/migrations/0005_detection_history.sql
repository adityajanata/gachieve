-- 0005_detection_history: Auto-Detect history and monitor sessions per account (PRD Decisions Log 83).
-- Guests keep both in localStorage. client_id is a UUID made in the browser, so saving the same entry again
-- (a retry, or the import after sign-in) updates its row instead of adding one.
-- The app keeps the newest 50 rows per user in each table.

CREATE TABLE IF NOT EXISTS detection_history (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id     BIGINT UNSIGNED NOT NULL,
    client_id   CHAR(36)        NOT NULL,
    detected_at DATETIME        NOT NULL,
    targets     JSON            NOT NULL,   -- [{"achievement_id": 80212, "stage_index": null}], what the banner can stand for
    stage_id    INT UNSIGNED    NULL,       -- the stage the user confirmed
    PRIMARY KEY (id),
    UNIQUE KEY uq_detection_client (user_id, client_id),
    KEY idx_detection_time (user_id, detected_at),
    CONSTRAINT fk_detection_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- A session without ended_at is running while last_seen_at is fresh. Once it is stale, the browser went away
-- without a word (crash, power or connection loss) and last_seen_at is the best known end.
CREATE TABLE IF NOT EXISTS detection_sessions (
    id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id      BIGINT UNSIGNED NOT NULL,
    client_id    CHAR(36)        NOT NULL,
    started_at   DATETIME        NOT NULL,
    last_seen_at DATETIME        NOT NULL,
    ended_at     DATETIME        NULL,
    stop_reason  ENUM('manual', 'share_ended', 'capture_error', 'load_failed', 'page_closed', 'signed_out') NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_detection_session_client (user_id, client_id),
    KEY idx_detection_session_time (user_id, started_at),
    CONSTRAINT fk_detection_session_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0005_detection_history');
