-- ============================================================
-- PlagCheck - MySQL Workbench Setup Script
-- Paste and run this entire file in MySQL Workbench
-- ============================================================

-- 1) Create database
CREATE DATABASE IF NOT EXISTS plagiarism_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE plagiarism_db;

-- 2) Create application user
-- Change password if you want something other than root1234
CREATE USER IF NOT EXISTS 'plaguser'@'localhost' IDENTIFIED BY 'root1234';

-- Full access to this project's database
GRANT ALL PRIVILEGES ON plagiarism_db.* TO 'plaguser'@'localhost';

-- Optional: allows "npx prisma migrate dev" (shadow database)
GRANT CREATE ON *.* TO 'plaguser'@'localhost';

FLUSH PRIVILEGES;

-- ============================================================
-- 3) Application tables (matches Prisma schema)
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `CheckResult`;
DROP TABLE IF EXISTS `Document`;
DROP TABLE IF EXISTS `User`;
DROP TABLE IF EXISTS `_prisma_migrations`;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `role` ENUM('STUDENT', 'TEACHER') NOT NULL DEFAULT 'STUDENT',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Document` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `filename` VARCHAR(191) NOT NULL,
    `filePath` VARCHAR(191) NOT NULL,
    `uploadedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`id`),
    CONSTRAINT `Document_userId_fkey`
      FOREIGN KEY (`userId`) REFERENCES `User`(`id`)
      ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `CheckResult` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `documentId` VARCHAR(191) NOT NULL,
    `similarityScore` DOUBLE NOT NULL,
    `combinedScore` DOUBLE NOT NULL,
    `riskLevel` VARCHAR(191) NOT NULL,
    `matchedSections` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `CheckResult_userId_idx`(`userId`),
    INDEX `CheckResult_documentId_idx`(`documentId`),
    PRIMARY KEY (`id`),
    CONSTRAINT `CheckResult_userId_fkey`
      FOREIGN KEY (`userId`) REFERENCES `User`(`id`)
      ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `CheckResult_documentId_fkey`
      FOREIGN KEY (`documentId`) REFERENCES `Document`(`id`)
      ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ============================================================
-- Done. Use this in backend/.env:
-- DATABASE_URL=mysql://plaguser:root1234@localhost:3306/plagiarism_db
--
-- If you created tables manually (not via Prisma), also run in terminal:
-- cd backend
-- npx prisma migrate resolve --applied 20260522092731_init
-- ============================================================

SELECT 'PlagCheck database setup complete!' AS status;
