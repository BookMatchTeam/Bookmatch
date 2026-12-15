-- AlterTable
ALTER TABLE `conversations` ADD COLUMN `trade_match_id` CHAR(36) NULL,
    MODIFY `loan_request_id` CHAR(36) NULL;

-- AlterTable
ALTER TABLE `messages` MODIFY `kind` ENUM('TEXT', 'LOAN_APPROVED', 'TRADE_MATCHED') NOT NULL;

-- CreateTable
CREATE TABLE `trade_likes` (
    `id` CHAR(36) NOT NULL,
    `book_id` CHAR(36) NOT NULL,
    `liker_id` CHAR(36) NOT NULL,
    `status` ENUM('PENDING', 'MATCHED', 'DISMISSED') NOT NULL,
    `matched_at` DATETIME(3) NULL,
    `dismissed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL,

    INDEX `trade_likes_book_id_status_created_at_idx`(`book_id`, `status`, `created_at`),
    INDEX `trade_likes_liker_id_status_created_at_idx`(`liker_id`, `status`, `created_at`),
    UNIQUE INDEX `trade_likes_book_id_liker_id_key`(`book_id`, `liker_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `trade_matches` (
    `id` CHAR(36) NOT NULL,
    `first_like_id` CHAR(36) NOT NULL,
    `second_like_id` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `trade_matches_first_like_id_key`(`first_like_id`),
    UNIQUE INDEX `trade_matches_second_like_id_key`(`second_like_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `conversations_trade_match_id_key` ON `conversations`(`trade_match_id`);

-- AddForeignKey
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_trade_match_id_fkey` FOREIGN KEY (`trade_match_id`) REFERENCES `trade_matches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trade_likes` ADD CONSTRAINT `trade_likes_book_id_fkey` FOREIGN KEY (`book_id`) REFERENCES `books`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trade_likes` ADD CONSTRAINT `trade_likes_liker_id_fkey` FOREIGN KEY (`liker_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trade_matches` ADD CONSTRAINT `trade_matches_first_like_id_fkey` FOREIGN KEY (`first_like_id`) REFERENCES `trade_likes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trade_matches` ADD CONSTRAINT `trade_matches_second_like_id_fkey` FOREIGN KEY (`second_like_id`) REFERENCES `trade_likes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
