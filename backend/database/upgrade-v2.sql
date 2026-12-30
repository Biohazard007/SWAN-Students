-- Upgrades the original SWAN student database to version 2.
-- 1. Back up first:  mariadb-dump swannepa_student > backup-before-v2.sql
-- 2. Run once:       mariadb swannepa_student < database/upgrade-v2.sql
-- Adds columns and one table, and never deletes a student or a file record. Safe to run again.

SET SESSION sql_mode = '';  -- the original holds '0000-00-00' dates, which strict mode refuses to touch

-- "No date" was stored as a zero date
UPDATE student SET birthDate = NULL WHERE CAST(birthDate AS CHAR) LIKE '0000%';
UPDATE student SET sponsorStartDate = NULL WHERE CAST(sponsorStartDate AS CHAR) LIKE '0000%';
UPDATE student SET sponsorEndDate = NULL WHERE CAST(sponsorEndDate AS CHAR) LIKE '0000%';

-- The old upload forms saved blank boxes as the word "undefined"
UPDATE report_card SET year = '' WHERE year = 'undefined';
UPDATE report_card SET semester = NULL WHERE semester IN ('undefined', '');
UPDATE photo SET caption = '' WHERE caption = 'undefined';
UPDATE sponsor SET caption = '' WHERE caption = 'undefined';

-- latin1 cannot store Devanagari. These also give the case-insensitive ordering the lists rely on.
ALTER TABLE admin CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE student CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE report_card CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE photo CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE sponsor CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Calendar dates, not moments: storing a time made them shift by a day between time zones
ALTER TABLE student
  MODIFY birthDate date DEFAULT NULL,
  MODIFY sponsorStartDate date DEFAULT NULL,
  MODIFY sponsorEndDate date DEFAULT NULL;

-- Everyone who can sign in today keeps full access. New accounts default to the least.
ALTER TABLE admin ADD COLUMN IF NOT EXISTS role varchar(16) NOT NULL DEFAULT 'admin';
ALTER TABLE admin ALTER COLUMN role SET DEFAULT 'viewer';
ALTER TABLE admin
  ADD COLUMN IF NOT EXISTS isActive tinyint(4) NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS tokenVersion int(11) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS lastSignIn datetime DEFAULT NULL;

CREATE TABLE IF NOT EXISTS audit_log (
  id bigint(20) NOT NULL AUTO_INCREMENT PRIMARY KEY,
  adminName varchar(255) NOT NULL,
  action varchar(40) NOT NULL,
  subject varchar(255) NOT NULL,
  studentId bigint(20) DEFAULT NULL,
  changes text DEFAULT NULL,
  createdAt datetime NOT NULL,
  KEY audit_log_student (studentId),
  KEY audit_log_created (createdAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
