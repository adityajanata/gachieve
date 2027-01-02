-- 0007_badge_style: how each badge looks, edited in Points Settings (PRD Decisions Log 95).
-- icon is a name from includes/content/badge-icons.json, without the "ph-" prefix.
-- color_to NULL means one plain color; gradient_angle (0 to 360 degrees) only counts with a second color.
-- The text color is not stored: BadgeStyle picks dark or light from the background.
-- The five default badges keep the look they had while it was fixed in the code.

ALTER TABLE badges
    ADD COLUMN icon           VARCHAR(64)       NOT NULL DEFAULT 'medal'   AFTER title,
    ADD COLUMN color_from     CHAR(7)           NOT NULL DEFAULT '#BAE6FD' AFTER icon,
    ADD COLUMN color_to       CHAR(7)           NULL                       AFTER color_from,
    ADD COLUMN gradient_angle SMALLINT UNSIGNED NOT NULL DEFAULT 90        AFTER color_to;

UPDATE badges SET icon = 'compass',               color_from = '#BAE6FD' WHERE badge_key = 'wayfinder';
UPDATE badges SET icon = 'path',                  color_from = '#7DD3FC' WHERE badge_key = 'trailblazer';
UPDATE badges SET icon = 'map-trifold',           color_from = '#38BDF8' WHERE badge_key = 'seasoned_guide';
UPDATE badges SET icon = 'globe-hemisphere-west', color_from = '#0369A1' WHERE badge_key = 'master_cartographer';
UPDATE badges SET icon = 'crown-simple',          color_from = '#075985' WHERE badge_key = 'legend_of_teyvat';

INSERT IGNORE INTO schema_migrations (version) VALUES ('0007_badge_style');
