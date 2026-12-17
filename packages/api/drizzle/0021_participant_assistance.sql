CREATE TABLE `participant_assistance` (
	`id` text PRIMARY KEY NOT NULL,
	`trip_id` text NOT NULL,
	`actor_user_id` text NOT NULL,
	`target_user_id` text NOT NULL,
	`kind` text NOT NULL,
	`created_at` integer NOT NULL,
	`redeemed_at` integer,
	`verification_id` text,
	`session_id` text,
	`opened_by_issuer` integer,
	FOREIGN KEY (`trip_id`) REFERENCES `trips`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`actor_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`target_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `participant_assistance_trip_index` ON `participant_assistance` (`trip_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `participant_assistance_verification_unique` ON `participant_assistance` (`verification_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `participant_assistance_session_unique` ON `participant_assistance` (`session_id`);