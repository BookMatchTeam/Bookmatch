-- AlterTable
ALTER TABLE `users` MODIFY `password_hash` VARCHAR(255) NULL,
    ADD COLUMN `google_subject` VARCHAR(255) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `users_google_subject_key` ON `users`(`google_subject`);
