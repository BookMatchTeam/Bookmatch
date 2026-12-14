-- Liga cada usuário a uma cidade do IBGE (docs/specs/localidades-ibge/spec.md).
--
-- Só existem contas de teste, que são apagadas com seus códigos e aceites
-- (RN-21). As sessões abertas deixam de valer: GET /api/auth/session responde
-- 401 quando o usuário da sessão não existe mais.
DELETE FROM `verification_codes`;
DELETE FROM `terms_acceptances`;
DELETE FROM `users`;

-- AlterTable
ALTER TABLE `users` DROP COLUMN `city`,
    DROP COLUMN `state`,
    ADD COLUMN `city_id` INTEGER UNSIGNED NOT NULL;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_city_id_fkey` FOREIGN KEY (`city_id`) REFERENCES `cities`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
