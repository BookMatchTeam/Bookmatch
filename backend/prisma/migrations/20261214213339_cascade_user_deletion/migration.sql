-- Excluir a conta apaga aceites e livros junto com o usuário (excluir-conta RN-04).

-- DropForeignKey
ALTER TABLE `books` DROP FOREIGN KEY `books_owner_id_fkey`;

-- DropForeignKey
ALTER TABLE `terms_acceptances` DROP FOREIGN KEY `terms_acceptances_user_id_fkey`;

-- AddForeignKey
ALTER TABLE `terms_acceptances` ADD CONSTRAINT `terms_acceptances_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `books` ADD CONSTRAINT `books_owner_id_fkey` FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
