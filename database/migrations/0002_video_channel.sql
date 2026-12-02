-- 0002_video_channel: credit for tutorial videos (PRD Decisions Log 74).
-- The channel name and link come from YouTube's oEmbed when a version is saved
-- (VideoEmbed::fetchChannel); NULL when the lookup failed or there is no video.
-- Videos saved before this migration are filled by includes/cli/fill-video-channels.php.

ALTER TABLE tutorial_translations
    ADD COLUMN video_channel_name VARCHAR(100) NULL AFTER video_id,
    ADD COLUMN video_channel_url  VARCHAR(255) NULL AFTER video_channel_name;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0002_video_channel');
