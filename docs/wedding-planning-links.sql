-- Wedding planning short links for djmisha.com
-- Run this once on the existing MySQL database used by client-event-lib.php.

CREATE TABLE IF NOT EXISTS wedding_planning_links (
  slug VARCHAR(40) NOT NULL,
  name VARCHAR(100) NOT NULL,
  tier VARCHAR(16) NULL,
  message_id VARCHAR(64) NULL,
  email VARCHAR(254) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (slug),
  UNIQUE KEY wedding_planning_links_slug_unique (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
