CREATE TABLE `duels` (
	`id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`expires` integer NOT NULL,
	`state` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `duel_expiry` ON `duels` (`expires`);