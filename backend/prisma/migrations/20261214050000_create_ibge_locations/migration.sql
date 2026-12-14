-- CreateTable
CREATE TABLE `states` (
    `id` TINYINT UNSIGNED NOT NULL,
    `uf` CHAR(2) NOT NULL,
    `name` VARCHAR(50) NOT NULL,

    UNIQUE INDEX `states_uf_key`(`uf`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cities` (
    `id` INTEGER UNSIGNED NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `state_id` TINYINT UNSIGNED NOT NULL,

    INDEX `cities_state_id_name_idx`(`state_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `cities` ADD CONSTRAINT `cities_state_id_fkey` FOREIGN KEY (`state_id`) REFERENCES `states`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
