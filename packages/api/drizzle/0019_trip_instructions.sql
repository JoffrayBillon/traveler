ALTER TABLE `trips` ADD `instructions` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `trips` ADD `instructions_version` integer DEFAULT 0 NOT NULL;