CREATE TABLE `scores` (
	`driver` text NOT NULL,
	`track` integer NOT NULL,
	`alias` text NOT NULL,
	`car` integer NOT NULL,
	`ms` integer NOT NULL,
	`speed` integer NOT NULL,
	`stamp` integer NOT NULL,
	PRIMARY KEY(`driver`, `track`)
);
--> statement-breakpoint
CREATE INDEX `fastest` ON `scores` (`track`,`ms`);