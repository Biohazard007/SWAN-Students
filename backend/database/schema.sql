-- Empty version 2 database for a new installation:  mariadb swannepa_student < database/schema.sql
SET FOREIGN_KEY_CHECKS = 0;
CREATE TABLE `admin` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `username` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `createdDate` datetime NOT NULL,
  `role` varchar(16) NOT NULL DEFAULT 'viewer',
  `isActive` tinyint(4) NOT NULL DEFAULT 1,
  `tokenVersion` int(11) NOT NULL DEFAULT 0,
  `lastSignIn` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_5e568e001f9d1b91f67815c580` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `student` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `sex` varchar(255) NOT NULL,
  `caste` varchar(255) NOT NULL,
  `permanentAddress` varchar(255) NOT NULL,
  `temporaryAddress` varchar(255) NOT NULL,
  `school` varchar(255) NOT NULL,
  `grade` varchar(255) NOT NULL,
  `majorSubject` varchar(255) NOT NULL,
  `disability` varchar(255) NOT NULL,
  `fatherName` varchar(255) NOT NULL,
  `motherName` varchar(255) NOT NULL,
  `fatherProfession` varchar(255) NOT NULL,
  `motherProfession` varchar(255) NOT NULL,
  `noOfSiblings` int(11) NOT NULL,
  `ownHomeOrLand` varchar(255) NOT NULL,
  `familyExpenditure` double NOT NULL,
  `recommendedBy` varchar(255) NOT NULL,
  `sponsorFullName` varchar(255) NOT NULL,
  `sponsorStartDate` date DEFAULT NULL,
  `sponsorEndDate` date DEFAULT NULL,
  `sponsorWhatsapp` varchar(255) NOT NULL,
  `sponsorEmail` varchar(255) NOT NULL,
  `sponsorAmount` double NOT NULL,
  `isDeleted` tinyint(4) NOT NULL,
  `profilePicture` varchar(255) DEFAULT NULL,
  `birthCertificate` varchar(255) DEFAULT NULL,
  `birthDateBs` varchar(255) DEFAULT NULL,
  `birthDate` date DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `photo` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `fileName` varchar(255) NOT NULL,
  `isDeleted` tinyint(4) NOT NULL,
  `caption` varchar(255) NOT NULL,
  `uploadDate` datetime NOT NULL,
  `studentId` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_2bd94d2a6b00e6d80598474a3d0` (`studentId`),
  CONSTRAINT `FK_2bd94d2a6b00e6d80598474a3d0` FOREIGN KEY (`studentId`) REFERENCES `student` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `report_card` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `year` varchar(255) NOT NULL,
  `semester` varchar(255) DEFAULT NULL,
  `fileName` varchar(255) NOT NULL,
  `isDeleted` tinyint(4) NOT NULL,
  `uploadDate` datetime NOT NULL,
  `studentId` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_6e0517d3b1d133f9e838b7dff1b` (`studentId`),
  CONSTRAINT `FK_6e0517d3b1d133f9e838b7dff1b` FOREIGN KEY (`studentId`) REFERENCES `student` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `sponsor` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `fileName` varchar(255) NOT NULL,
  `isDeleted` tinyint(4) NOT NULL,
  `caption` varchar(255) NOT NULL,
  `uploadDate` datetime NOT NULL,
  `studentId` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_dc7e084b1d6cd7119ae361b66df` (`studentId`),
  CONSTRAINT `FK_dc7e084b1d6cd7119ae361b66df` FOREIGN KEY (`studentId`) REFERENCES `student` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE `audit_log` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `adminName` varchar(255) NOT NULL,
  `action` varchar(40) NOT NULL,
  `subject` varchar(255) NOT NULL,
  `studentId` bigint(20) DEFAULT NULL,
  `changes` text DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `audit_log_student` (`studentId`),
  KEY `audit_log_created` (`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
SET FOREIGN_KEY_CHECKS = 1;
