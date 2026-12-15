-- Excluir a conta apaga também as curtidas de troca feitas pela pessoa ou
-- recebidas nos livros dela, com os matches e as conversas da troca
-- (excluir-conta RN-04).

-- DropForeignKey
ALTER TABLE `conversations` DROP FOREIGN KEY `conversations_trade_match_id_fkey`;

-- DropForeignKey
ALTER TABLE `trade_likes` DROP FOREIGN KEY `trade_likes_book_id_fkey`;

-- DropForeignKey
ALTER TABLE `trade_likes` DROP FOREIGN KEY `trade_likes_liker_id_fkey`;

-- DropForeignKey
ALTER TABLE `trade_matches` DROP FOREIGN KEY `trade_matches_first_like_id_fkey`;

-- DropForeignKey
ALTER TABLE `trade_matches` DROP FOREIGN KEY `trade_matches_second_like_id_fkey`;

-- AddForeignKey
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_trade_match_id_fkey` FOREIGN KEY (`trade_match_id`) REFERENCES `trade_matches`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trade_likes` ADD CONSTRAINT `trade_likes_book_id_fkey` FOREIGN KEY (`book_id`) REFERENCES `books`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trade_likes` ADD CONSTRAINT `trade_likes_liker_id_fkey` FOREIGN KEY (`liker_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trade_matches` ADD CONSTRAINT `trade_matches_first_like_id_fkey` FOREIGN KEY (`first_like_id`) REFERENCES `trade_likes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trade_matches` ADD CONSTRAINT `trade_matches_second_like_id_fkey` FOREIGN KEY (`second_like_id`) REFERENCES `trade_likes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

