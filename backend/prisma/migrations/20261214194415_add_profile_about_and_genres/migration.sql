-- AlterTable
ALTER TABLE `users` ADD COLUMN `bio` VARCHAR(300) NULL,
    ADD COLUMN `profile_prompt_seen_at` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `genres` (
    `id` VARCHAR(40) NOT NULL,
    `name` VARCHAR(60) NOT NULL,

    UNIQUE INDEX `genres_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_genres` (
    `user_id` CHAR(36) NOT NULL,
    `genre_id` VARCHAR(40) NOT NULL,

    INDEX `user_genres_genre_id_idx`(`genre_id`),
    PRIMARY KEY (`user_id`, `genre_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `user_genres` ADD CONSTRAINT `user_genres_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_genres` ADD CONSTRAINT `user_genres_genre_id_fkey` FOREIGN KEY (`genre_id`) REFERENCES `genres`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Catálogo inicial fixo (perfil-sobre RN-02).
INSERT INTO `genres` (`id`, `name`) VALUES
('autoajuda', 'Autoajuda'),
('biografias', 'Biografias e memórias'),
('classicos', 'Clássicos'),
('fantasia', 'Fantasia'),
('ficcao-cientifica', 'Ficção científica'),
('hqs-mangas', 'HQs e mangás'),
('infantojuvenil', 'Infantojuvenil'),
('nao-ficcao', 'Não ficção'),
('poesia', 'Poesia'),
('romance', 'Romance'),
('suspense-misterio', 'Suspense e mistério'),
('terror', 'Terror');
