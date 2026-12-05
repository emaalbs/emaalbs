-- Keep existing banners rotating unless the administrator explicitly pauses them.
ALTER TABLE hero_carousel_settings ADD COLUMN autoplay_enabled INTEGER NOT NULL DEFAULT 1 CHECK (autoplay_enabled IN (0, 1));
