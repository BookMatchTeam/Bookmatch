-- Excluir a conta apaga também os pedidos de empréstimo feitos pela pessoa ou
-- recebidos nos livros dela, com as conversas e mensagens (excluir-conta RN-04).

-- DropForeignKey
ALTER TABLE `loan_requests` DROP FOREIGN KEY `loan_requests_book_id_fkey`;

-- DropForeignKey
ALTER TABLE `loan_requests` DROP FOREIGN KEY `loan_requests_requester_id_fkey`;

-- DropForeignKey
ALTER TABLE `conversations` DROP FOREIGN KEY `conversations_loan_request_id_fkey`;

-- DropForeignKey
ALTER TABLE `conversation_participants` DROP FOREIGN KEY `conversation_participants_conversation_id_fkey`;

-- DropForeignKey
ALTER TABLE `conversation_participants` DROP FOREIGN KEY `conversation_participants_user_id_fkey`;

-- DropForeignKey
ALTER TABLE `messages` DROP FOREIGN KEY `messages_conversation_id_fkey`;

-- AddForeignKey
ALTER TABLE `loan_requests` ADD CONSTRAINT `loan_requests_book_id_fkey` FOREIGN KEY (`book_id`) REFERENCES `books`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `loan_requests` ADD CONSTRAINT `loan_requests_requester_id_fkey` FOREIGN KEY (`requester_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_loan_request_id_fkey` FOREIGN KEY (`loan_request_id`) REFERENCES `loan_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversation_participants` ADD CONSTRAINT `conversation_participants_conversation_id_fkey` FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversation_participants` ADD CONSTRAINT `conversation_participants_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `messages` ADD CONSTRAINT `messages_conversation_id_fkey` FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

