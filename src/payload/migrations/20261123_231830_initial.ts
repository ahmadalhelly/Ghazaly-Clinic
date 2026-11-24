import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."_locales" AS ENUM('ar', 'en');
  CREATE TYPE "public"."enum_roles_permissions" AS ENUM('bookings', 'patientData', 'content', 'publish', 'schedule', 'appearance', 'noor', 'marketing', 'notifications', 'integrations', 'team', 'settings');
  CREATE TYPE "public"."enum_procedures_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__procedures_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__procedures_v_published_locale" AS ENUM('ar', 'en');
  CREATE TYPE "public"."enum_procedure_categories_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__procedure_categories_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__procedure_categories_v_published_locale" AS ENUM('ar', 'en');
  CREATE TYPE "public"."enum_case_studies_branch" AS ENUM('tanta', 'tagamoa');
  CREATE TYPE "public"."enum_case_studies_consent_status" AS ENUM('pending', 'granted', 'revoked', 'expired');
  CREATE TYPE "public"."enum_case_studies_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__case_studies_v_version_branch" AS ENUM('tanta', 'tagamoa');
  CREATE TYPE "public"."enum__case_studies_v_version_consent_status" AS ENUM('pending', 'granted', 'revoked', 'expired');
  CREATE TYPE "public"."enum__case_studies_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__case_studies_v_published_locale" AS ENUM('ar', 'en');
  CREATE TYPE "public"."enum_reels_source" AS ENUM('upload', 'instagram', 'tiktok', 'youtube');
  CREATE TYPE "public"."enum_reels_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__reels_v_version_source" AS ENUM('upload', 'instagram', 'tiktok', 'youtube');
  CREATE TYPE "public"."enum__reels_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__reels_v_published_locale" AS ENUM('ar', 'en');
  CREATE TYPE "public"."enum_articles_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__articles_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__articles_v_published_locale" AS ENUM('ar', 'en');
  CREATE TYPE "public"."enum_faqs_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__faqs_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__faqs_v_published_locale" AS ENUM('ar', 'en');
  CREATE TYPE "public"."enum_media_purpose" AS ENUM('site', 'caseStudy', 'consent');
  CREATE TYPE "public"."enum_booking_drafts_branch" AS ENUM('tanta', 'tagamoa', 'online');
  CREATE TYPE "public"."enum_booking_drafts_status" AS ENUM('open', 'contacted', 'booked', 'dismissed');
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'recoverBookingDrafts', 'expireConsents', 'schedulePublish');
  CREATE TYPE "public"."enum_payload_jobs_log_state" AS ENUM('failed', 'succeeded');
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'recoverBookingDrafts', 'expireConsents', 'schedulePublish');
  CREATE TYPE "public"."enum_home_sections_section" AS ENUM('hero', 'counters', 'specialties', 'reels', 'results', 'branches', 'doctor', 'faq');
  CREATE TYPE "public"."enum_home_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__home_v_version_sections_section" AS ENUM('hero', 'counters', 'specialties', 'reels', 'results', 'branches', 'doctor', 'faq');
  CREATE TYPE "public"."enum__home_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__home_v_published_locale" AS ENUM('ar', 'en');
  CREATE TYPE "public"."enum_appearance_default_mode" AS ENUM('system', 'light', 'dark');
  CREATE TYPE "public"."enum__appearance_v_version_default_mode" AS ENUM('system', 'light', 'dark');
  CREATE TYPE "public"."enum_marketing_events" AS ENUM('ViewContent', 'InitiateCheckout', 'Schedule', 'Contact', 'Lead');
  CREATE TYPE "public"."enum_marketing_popups_trigger" AS ENUM('delay', 'exit', 'scroll');
  CREATE TYPE "public"."enum__marketing_v_version_events" AS ENUM('ViewContent', 'InitiateCheckout', 'Schedule', 'Contact', 'Lead');
  CREATE TYPE "public"."enum__marketing_v_version_popups_trigger" AS ENUM('delay', 'exit', 'scroll');
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"role_id" integer,
  	"is_owner" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "roles_permissions" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_roles_permissions",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "roles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "procedures_faqs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "procedures_faqs_locales" (
  	"question" varchar,
  	"answer" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "procedures" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"category_id" integer,
  	"notion_price_name" varchar,
  	"image_id" integer,
  	"slug" varchar,
  	"seo_image_id" integer,
  	"seo_no_index" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_procedures_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "procedures_locales" (
  	"title" varchar,
  	"summary" varchar,
  	"body" jsonb,
  	"duration" varchar,
  	"recovery" varchar,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_procedures_v_version_faqs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_procedures_v_version_faqs_locales" (
  	"question" varchar,
  	"answer" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_procedures_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_category_id" integer,
  	"version_notion_price_name" varchar,
  	"version_image_id" integer,
  	"version_slug" varchar,
  	"version_seo_image_id" integer,
  	"version_seo_no_index" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__procedures_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__procedures_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_procedures_v_locales" (
  	"version_title" varchar,
  	"version_summary" varchar,
  	"version_body" jsonb,
  	"version_duration" varchar,
  	"version_recovery" varchar,
  	"version_seo_title" varchar,
  	"version_seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "procedure_categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"term" varchar,
  	"image_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_procedure_categories_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "procedure_categories_locales" (
  	"name" varchar,
  	"summary" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_procedure_categories_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_term" varchar,
  	"version_image_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__procedure_categories_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__procedure_categories_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_procedure_categories_v_locales" (
  	"version_name" varchar,
  	"version_summary" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "case_studies" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"label" varchar,
  	"procedure_id" integer,
  	"branch" "enum_case_studies_branch",
  	"before_id" integer,
  	"after_id" integer,
  	"consent_status" "enum_case_studies_consent_status" DEFAULT 'pending',
  	"consent_patient_phone" varchar,
  	"consent_granted_at" timestamp(3) with time zone,
  	"consent_expires_at" timestamp(3) with time zone,
  	"consent_signed_form_id" integer,
  	"consent_token" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_case_studies_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_case_studies_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_label" varchar,
  	"version_procedure_id" integer,
  	"version_branch" "enum__case_studies_v_version_branch",
  	"version_before_id" integer,
  	"version_after_id" integer,
  	"version_consent_status" "enum__case_studies_v_version_consent_status" DEFAULT 'pending',
  	"version_consent_patient_phone" varchar,
  	"version_consent_granted_at" timestamp(3) with time zone,
  	"version_consent_expires_at" timestamp(3) with time zone,
  	"version_consent_signed_form_id" integer,
  	"version_consent_token" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__case_studies_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__case_studies_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "reels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"source" "enum_reels_source" DEFAULT 'upload',
  	"video_id" integer,
  	"external_url" varchar,
  	"cover_id" integer,
  	"procedure_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_reels_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "reels_locales" (
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_reels_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_source" "enum__reels_v_version_source" DEFAULT 'upload',
  	"version_video_id" integer,
  	"version_external_url" varchar,
  	"version_cover_id" integer,
  	"version_procedure_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__reels_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__reels_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_reels_v_locales" (
  	"version_title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "articles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"cover_id" integer,
  	"procedure_id" integer,
  	"published_at" timestamp(3) with time zone,
  	"slug" varchar,
  	"seo_image_id" integer,
  	"seo_no_index" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_articles_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "articles_locales" (
  	"title" varchar,
  	"excerpt" varchar,
  	"body" jsonb,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_articles_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_cover_id" integer,
  	"version_procedure_id" integer,
  	"version_published_at" timestamp(3) with time zone,
  	"version_slug" varchar,
  	"version_seo_image_id" integer,
  	"version_seo_no_index" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__articles_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__articles_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_articles_v_locales" (
  	"version_title" varchar,
  	"version_excerpt" varchar,
  	"version_body" jsonb,
  	"version_seo_title" varchar,
  	"version_seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "faqs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_faqs_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "faqs_locales" (
  	"question" varchar,
  	"answer" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_faqs_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__faqs_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__faqs_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_faqs_v_locales" (
  	"version_question" varchar,
  	"version_answer" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"purpose" "enum_media_purpose" DEFAULT 'site',
  	"meets_imagery_rules" boolean DEFAULT false NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumb_url" varchar,
  	"sizes_thumb_width" numeric,
  	"sizes_thumb_height" numeric,
  	"sizes_thumb_mime_type" varchar,
  	"sizes_thumb_filesize" numeric,
  	"sizes_thumb_filename" varchar,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar,
  	"sizes_hero_url" varchar,
  	"sizes_hero_width" numeric,
  	"sizes_hero_height" numeric,
  	"sizes_hero_mime_type" varchar,
  	"sizes_hero_filesize" numeric,
  	"sizes_hero_filename" varchar
  );
  
  CREATE TABLE "booking_drafts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"draft_key" varchar NOT NULL,
  	"phone" varchar NOT NULL,
  	"patient_name" varchar,
  	"branch" "enum_booking_drafts_branch",
  	"procedure" varchar,
  	"status" "enum_booking_drafts_status" DEFAULT 'open',
  	"contacted_at" timestamp(3) with time zone,
  	"utm_source" varchar,
  	"utm_campaign" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_jobs_log" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"executed_at" timestamp(3) with time zone NOT NULL,
  	"completed_at" timestamp(3) with time zone NOT NULL,
  	"task_slug" "enum_payload_jobs_log_task_slug" NOT NULL,
  	"task_i_d" varchar NOT NULL,
  	"input" jsonb,
  	"output" jsonb,
  	"state" "enum_payload_jobs_log_state" NOT NULL,
  	"error" jsonb
  );
  
  CREATE TABLE "payload_jobs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"input" jsonb,
  	"completed_at" timestamp(3) with time zone,
  	"total_tried" numeric DEFAULT 0,
  	"has_error" boolean DEFAULT false,
  	"error" jsonb,
  	"task_slug" "enum_payload_jobs_task_slug",
  	"queue" varchar DEFAULT 'default',
  	"wait_until" timestamp(3) with time zone,
  	"processing" boolean DEFAULT false,
  	"meta" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer,
  	"roles_id" integer,
  	"procedures_id" integer,
  	"procedure_categories_id" integer,
  	"case_studies_id" integer,
  	"reels_id" integer,
  	"articles_id" integer,
  	"faqs_id" integer,
  	"media_id" integer,
  	"booking_drafts_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "home_counters" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" numeric,
  	"suffix" varchar,
  	"visible" boolean DEFAULT true
  );
  
  CREATE TABLE "home_counters_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "home_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"section" "enum_home_sections_section",
  	"visible" boolean DEFAULT true
  );
  
  CREATE TABLE "home" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"hero_background_id" integer,
  	"dial_sound" boolean DEFAULT true,
  	"dial_haptics" boolean DEFAULT true,
  	"_status" "enum_home_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "home_locales" (
  	"hero_eyebrow" varchar,
  	"hero_title" varchar,
  	"hero_text" varchar,
  	"hero_primary_cta" varchar DEFAULT 'احجز كشف',
  	"hero_secondary_cta" varchar DEFAULT 'شوف النتائج',
  	"results_gate_text" varchar,
  	"footer_question" varchar DEFAULT 'عندك سؤال قبل ما تحجز؟',
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_home_v_version_counters" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"value" numeric,
  	"suffix" varchar,
  	"visible" boolean DEFAULT true,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_home_v_version_counters_locales" (
  	"label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_home_v_version_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"section" "enum__home_v_version_sections_section",
  	"visible" boolean DEFAULT true,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_home_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_hero_background_id" integer,
  	"version_dial_sound" boolean DEFAULT true,
  	"version_dial_haptics" boolean DEFAULT true,
  	"version__status" "enum__home_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__home_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_home_v_locales" (
  	"version_hero_eyebrow" varchar,
  	"version_hero_title" varchar,
  	"version_hero_text" varchar,
  	"version_hero_primary_cta" varchar DEFAULT 'احجز كشف',
  	"version_hero_secondary_cta" varchar DEFAULT 'شوف النتائج',
  	"version_results_gate_text" varchar,
  	"version_footer_question" varchar DEFAULT 'عندك سؤال قبل ما تحجز؟',
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "site_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slogan" varchar DEFAULT 'Be Natural, Be True',
  	"whatsapp" varchar DEFAULT '+201044378856' NOT NULL,
  	"instagram" varchar DEFAULT '@ghazaly.clinic',
  	"tiktok" varchar DEFAULT '@ghazaly.clinic',
  	"youtube" varchar DEFAULT '@ghazaly.clinic',
  	"facebook" varchar DEFAULT 'https://www.facebook.com/Ghazaly.Clinics',
  	"announcement_enabled" boolean DEFAULT false,
  	"announcement_link" varchar,
  	"announcement_starts_at" timestamp(3) with time zone,
  	"announcement_ends_at" timestamp(3) with time zone,
  	"maintenance_enabled" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "site_settings_locales" (
  	"clinic_name" varchar DEFAULT 'عيادات د. محمد الغزالي' NOT NULL,
  	"doctor_title" varchar DEFAULT 'مدرس واستشاري جراحات التجميل بكلية الطب',
  	"response_hours" varchar,
  	"announcement_text" varchar,
  	"maintenance_message" varchar,
  	"privacy_policy" jsonb,
  	"terms" jsonb,
  	"image_consent_policy" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_site_settings_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_slogan" varchar DEFAULT 'Be Natural, Be True',
  	"version_whatsapp" varchar DEFAULT '+201044378856' NOT NULL,
  	"version_instagram" varchar DEFAULT '@ghazaly.clinic',
  	"version_tiktok" varchar DEFAULT '@ghazaly.clinic',
  	"version_youtube" varchar DEFAULT '@ghazaly.clinic',
  	"version_facebook" varchar DEFAULT 'https://www.facebook.com/Ghazaly.Clinics',
  	"version_announcement_enabled" boolean DEFAULT false,
  	"version_announcement_link" varchar,
  	"version_announcement_starts_at" timestamp(3) with time zone,
  	"version_announcement_ends_at" timestamp(3) with time zone,
  	"version_maintenance_enabled" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_site_settings_v_locales" (
  	"version_clinic_name" varchar DEFAULT 'عيادات د. محمد الغزالي' NOT NULL,
  	"version_doctor_title" varchar DEFAULT 'مدرس واستشاري جراحات التجميل بكلية الطب',
  	"version_response_hours" varchar,
  	"version_announcement_text" varchar,
  	"version_maintenance_message" varchar,
  	"version_privacy_policy" jsonb,
  	"version_terms" jsonb,
  	"version_image_consent_policy" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "appearance" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"default_mode" "enum_appearance_default_mode" DEFAULT 'system',
  	"show_theme_toggle" boolean DEFAULT true,
  	"motion" boolean DEFAULT true,
  	"glass_blur" numeric DEFAULT 22,
  	"light_background" varchar DEFAULT '#F4F1EC',
  	"light_text" varchar DEFAULT '#141210',
  	"light_accent" varchar DEFAULT '#7A5A36',
  	"dark_background" varchar DEFAULT '#0B0B0C',
  	"dark_text" varchar DEFAULT '#F3EFE8',
  	"dark_accent" varchar DEFAULT '#D4B88C',
  	"logo_light_id" integer,
  	"logo_dark_id" integer,
  	"favicon_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_appearance_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_default_mode" "enum__appearance_v_version_default_mode" DEFAULT 'system',
  	"version_show_theme_toggle" boolean DEFAULT true,
  	"version_motion" boolean DEFAULT true,
  	"version_glass_blur" numeric DEFAULT 22,
  	"version_light_background" varchar DEFAULT '#F4F1EC',
  	"version_light_text" varchar DEFAULT '#141210',
  	"version_light_accent" varchar DEFAULT '#7A5A36',
  	"version_dark_background" varchar DEFAULT '#0B0B0C',
  	"version_dark_text" varchar DEFAULT '#F3EFE8',
  	"version_dark_accent" varchar DEFAULT '#D4B88C',
  	"version_logo_light_id" integer,
  	"version_logo_dark_id" integer,
  	"version_favicon_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "noor_suggested_questions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "noor_suggested_questions_locales" (
  	"question" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "noor" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"enabled_on_site" boolean DEFAULT true,
  	"can_book" boolean DEFAULT true,
  	"can_quote_prices" boolean DEFAULT false,
  	"handoff_on_final_price" boolean DEFAULT true,
  	"handoff_on_complaint" boolean DEFAULT true,
  	"handoff_on_post_op_question" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "noor_locales" (
  	"greeting" varchar,
  	"consent_text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_noor_v_version_suggested_questions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_noor_v_version_suggested_questions_locales" (
  	"question" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_noor_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_enabled_on_site" boolean DEFAULT true,
  	"version_can_book" boolean DEFAULT true,
  	"version_can_quote_prices" boolean DEFAULT false,
  	"version_handoff_on_final_price" boolean DEFAULT true,
  	"version_handoff_on_complaint" boolean DEFAULT true,
  	"version_handoff_on_post_op_question" boolean DEFAULT true,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_noor_v_locales" (
  	"version_greeting" varchar,
  	"version_consent_text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "marketing_events" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_marketing_events",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "marketing_offers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"procedure_id" integer,
  	"starts_at" timestamp(3) with time zone NOT NULL,
  	"ends_at" timestamp(3) with time zone NOT NULL,
  	"enabled" boolean DEFAULT true
  );
  
  CREATE TABLE "marketing_offers_locales" (
  	"title" varchar NOT NULL,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "marketing_popups" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"trigger" "enum_marketing_popups_trigger" DEFAULT 'delay',
  	"delay_seconds" numeric DEFAULT 40,
  	"enabled" boolean DEFAULT false
  );
  
  CREATE TABLE "marketing_popups_locales" (
  	"title" varchar NOT NULL,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "marketing" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"meta_pixel_id" varchar,
  	"gtm_id" varchar,
  	"ga4_id" varchar,
  	"tiktok_pixel_id" varchar,
  	"snap_pixel_id" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "marketing_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "_marketing_v_version_events" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__marketing_v_version_events",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_marketing_v_version_offers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"procedure_id" integer,
  	"starts_at" timestamp(3) with time zone NOT NULL,
  	"ends_at" timestamp(3) with time zone NOT NULL,
  	"enabled" boolean DEFAULT true,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_marketing_v_version_offers_locales" (
  	"title" varchar NOT NULL,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_marketing_v_version_popups" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"trigger" "enum__marketing_v_version_popups_trigger" DEFAULT 'delay',
  	"delay_seconds" numeric DEFAULT 40,
  	"enabled" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_marketing_v_version_popups_locales" (
  	"title" varchar NOT NULL,
  	"text" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_marketing_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_meta_pixel_id" varchar,
  	"version_gtm_id" varchar,
  	"version_ga4_id" varchar,
  	"version_tiktok_pixel_id" varchar,
  	"version_snap_pixel_id" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_marketing_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "notifications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"telegram_new_booking" boolean DEFAULT true,
  	"telegram_cancellation" boolean DEFAULT true,
  	"telegram_decided_patient" boolean DEFAULT true,
  	"telegram_integration_down" boolean DEFAULT true,
  	"telegram_weekly_report" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "notifications_locales" (
  	"whatsapp_booking_confirmed" varchar DEFAULT 'أهلاً {الاسم}، حجزك اتأكد يوم {اليوم} الساعة {الساعة} في {الفرع}. العنوان: {الخريطة}' NOT NULL,
  	"whatsapp_booking_rescheduled" varchar DEFAULT 'أهلاً {الاسم}، ميعادك اتنقل ليوم {اليوم} الساعة {الساعة} في {الفرع}.' NOT NULL,
  	"whatsapp_booking_cancelled" varchar DEFAULT 'أهلاً {الاسم}، حجزك يوم {اليوم} اتلغى. لو حابب تحجز ميعاد تاني ابعتلنا هنا.' NOT NULL,
  	"whatsapp_reminder_day_before" varchar DEFAULT 'فكرة بس يا {الاسم}: ميعادك بكرة الساعة {الساعة} في {الفرع}.' NOT NULL,
  	"whatsapp_draft_recovery" varchar DEFAULT 'أهلاً {الاسم}، شفنا إنك كنت بتحجز كشف ومكملتش. تحب أكملك الحجز؟ أقرب ميعاد {اليوم}.' NOT NULL,
  	"whatsapp_consent_request" varchar DEFAULT 'أهلاً {الاسم}، الدكتور حابب ينشر صور قبل وبعد لحالتك من غير ما يبان وشك أو اسمك. تقدر توافق أو ترفض من هنا: {الرابط}' NOT NULL,
  	"whatsapp_post_op_day7" varchar DEFAULT 'إزيك يا {الاسم}؟ النهارده أسبوع من العملية. ابعتلنا لو عندك أي سؤال.' NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_notifications_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_telegram_new_booking" boolean DEFAULT true,
  	"version_telegram_cancellation" boolean DEFAULT true,
  	"version_telegram_decided_patient" boolean DEFAULT true,
  	"version_telegram_integration_down" boolean DEFAULT true,
  	"version_telegram_weekly_report" boolean DEFAULT true,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_notifications_v_locales" (
  	"version_whatsapp_booking_confirmed" varchar DEFAULT 'أهلاً {الاسم}، حجزك اتأكد يوم {اليوم} الساعة {الساعة} في {الفرع}. العنوان: {الخريطة}' NOT NULL,
  	"version_whatsapp_booking_rescheduled" varchar DEFAULT 'أهلاً {الاسم}، ميعادك اتنقل ليوم {اليوم} الساعة {الساعة} في {الفرع}.' NOT NULL,
  	"version_whatsapp_booking_cancelled" varchar DEFAULT 'أهلاً {الاسم}، حجزك يوم {اليوم} اتلغى. لو حابب تحجز ميعاد تاني ابعتلنا هنا.' NOT NULL,
  	"version_whatsapp_reminder_day_before" varchar DEFAULT 'فكرة بس يا {الاسم}: ميعادك بكرة الساعة {الساعة} في {الفرع}.' NOT NULL,
  	"version_whatsapp_draft_recovery" varchar DEFAULT 'أهلاً {الاسم}، شفنا إنك كنت بتحجز كشف ومكملتش. تحب أكملك الحجز؟ أقرب ميعاد {اليوم}.' NOT NULL,
  	"version_whatsapp_consent_request" varchar DEFAULT 'أهلاً {الاسم}، الدكتور حابب ينشر صور قبل وبعد لحالتك من غير ما يبان وشك أو اسمك. تقدر توافق أو ترفض من هنا: {الرابط}' NOT NULL,
  	"version_whatsapp_post_op_day7" varchar DEFAULT 'إزيك يا {الاسم}؟ النهارده أسبوع من العملية. ابعتلنا لو عندك أي سؤال.' NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "booking_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"bookings_data_source_id" varchar NOT NULL,
  	"horizon_days" numeric DEFAULT 21,
  	"same_day_cutoff_hours" numeric DEFAULT 2,
  	"recovery_enabled" boolean DEFAULT true,
  	"recovery_delay_minutes" numeric DEFAULT 60,
  	"consent_valid_months" numeric DEFAULT 24,
  	"consent_warn_days_before" numeric DEFAULT 14,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_booking_settings_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_bookings_data_source_id" varchar NOT NULL,
  	"version_horizon_days" numeric DEFAULT 21,
  	"version_same_day_cutoff_hours" numeric DEFAULT 2,
  	"version_recovery_enabled" boolean DEFAULT true,
  	"version_recovery_delay_minutes" numeric DEFAULT 60,
  	"version_consent_valid_months" numeric DEFAULT 24,
  	"version_consent_warn_days_before" numeric DEFAULT 14,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "integrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"meta_conversions_token" varchar,
  	"tiktok_events_token" varchar,
  	"google_business_token" varchar,
  	"paymob_api_key" varchar,
  	"cloudflare_api_token" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_jobs_stats" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"stats" jsonb,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users" ADD CONSTRAINT "users_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "roles_permissions" ADD CONSTRAINT "roles_permissions_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."roles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "procedures_faqs" ADD CONSTRAINT "procedures_faqs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "procedures_faqs_locales" ADD CONSTRAINT "procedures_faqs_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."procedures_faqs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "procedures" ADD CONSTRAINT "procedures_category_id_procedure_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."procedure_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "procedures" ADD CONSTRAINT "procedures_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "procedures" ADD CONSTRAINT "procedures_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "procedures_locales" ADD CONSTRAINT "procedures_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v_version_faqs" ADD CONSTRAINT "_procedures_v_version_faqs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_procedures_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v_version_faqs_locales" ADD CONSTRAINT "_procedures_v_version_faqs_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_procedures_v_version_faqs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedures_v" ADD CONSTRAINT "_procedures_v_parent_id_procedures_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."procedures"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_procedures_v" ADD CONSTRAINT "_procedures_v_version_category_id_procedure_categories_id_fk" FOREIGN KEY ("version_category_id") REFERENCES "public"."procedure_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_procedures_v" ADD CONSTRAINT "_procedures_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_procedures_v" ADD CONSTRAINT "_procedures_v_version_seo_image_id_media_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_procedures_v_locales" ADD CONSTRAINT "_procedures_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_procedures_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "procedure_categories" ADD CONSTRAINT "procedure_categories_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "procedure_categories_locales" ADD CONSTRAINT "procedure_categories_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."procedure_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_procedure_categories_v" ADD CONSTRAINT "_procedure_categories_v_parent_id_procedure_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."procedure_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_procedure_categories_v" ADD CONSTRAINT "_procedure_categories_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_procedure_categories_v_locales" ADD CONSTRAINT "_procedure_categories_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_procedure_categories_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_before_id_media_id_fk" FOREIGN KEY ("before_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_after_id_media_id_fk" FOREIGN KEY ("after_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_consent_signed_form_id_media_id_fk" FOREIGN KEY ("consent_signed_form_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_parent_id_case_studies_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."case_studies"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_procedure_id_procedures_id_fk" FOREIGN KEY ("version_procedure_id") REFERENCES "public"."procedures"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_before_id_media_id_fk" FOREIGN KEY ("version_before_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_after_id_media_id_fk" FOREIGN KEY ("version_after_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_case_studies_v" ADD CONSTRAINT "_case_studies_v_version_consent_signed_form_id_media_id_fk" FOREIGN KEY ("version_consent_signed_form_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reels" ADD CONSTRAINT "reels_video_id_media_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reels" ADD CONSTRAINT "reels_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reels" ADD CONSTRAINT "reels_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reels_locales" ADD CONSTRAINT "reels_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reels"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reels_v" ADD CONSTRAINT "_reels_v_parent_id_reels_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."reels"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reels_v" ADD CONSTRAINT "_reels_v_version_video_id_media_id_fk" FOREIGN KEY ("version_video_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reels_v" ADD CONSTRAINT "_reels_v_version_cover_id_media_id_fk" FOREIGN KEY ("version_cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reels_v" ADD CONSTRAINT "_reels_v_version_procedure_id_procedures_id_fk" FOREIGN KEY ("version_procedure_id") REFERENCES "public"."procedures"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reels_v_locales" ADD CONSTRAINT "_reels_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_reels_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "articles" ADD CONSTRAINT "articles_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles" ADD CONSTRAINT "articles_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles" ADD CONSTRAINT "articles_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles_locales" ADD CONSTRAINT "articles_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_parent_id_articles_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_cover_id_media_id_fk" FOREIGN KEY ("version_cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_procedure_id_procedures_id_fk" FOREIGN KEY ("version_procedure_id") REFERENCES "public"."procedures"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_seo_image_id_media_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v_locales" ADD CONSTRAINT "_articles_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_articles_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "faqs_locales" ADD CONSTRAINT "faqs_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."faqs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_faqs_v" ADD CONSTRAINT "_faqs_v_parent_id_faqs_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."faqs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_faqs_v_locales" ADD CONSTRAINT "_faqs_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_faqs_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_jobs_log" ADD CONSTRAINT "payload_jobs_log_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."payload_jobs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_roles_fk" FOREIGN KEY ("roles_id") REFERENCES "public"."roles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_procedures_fk" FOREIGN KEY ("procedures_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_procedure_categories_fk" FOREIGN KEY ("procedure_categories_id") REFERENCES "public"."procedure_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_case_studies_fk" FOREIGN KEY ("case_studies_id") REFERENCES "public"."case_studies"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reels_fk" FOREIGN KEY ("reels_id") REFERENCES "public"."reels"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_faqs_fk" FOREIGN KEY ("faqs_id") REFERENCES "public"."faqs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_booking_drafts_fk" FOREIGN KEY ("booking_drafts_id") REFERENCES "public"."booking_drafts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_counters" ADD CONSTRAINT "home_counters_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_counters_locales" ADD CONSTRAINT "home_counters_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_counters"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_sections" ADD CONSTRAINT "home_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home" ADD CONSTRAINT "home_hero_background_id_media_id_fk" FOREIGN KEY ("hero_background_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_locales" ADD CONSTRAINT "home_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_v_version_counters" ADD CONSTRAINT "_home_v_version_counters_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_v_version_counters_locales" ADD CONSTRAINT "_home_v_version_counters_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_v_version_counters"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_v_version_sections" ADD CONSTRAINT "_home_v_version_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_v" ADD CONSTRAINT "_home_v_version_hero_background_id_media_id_fk" FOREIGN KEY ("version_hero_background_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_v_locales" ADD CONSTRAINT "_home_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_locales" ADD CONSTRAINT "site_settings_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_settings_v_locales" ADD CONSTRAINT "_site_settings_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_logo_light_id_media_id_fk" FOREIGN KEY ("logo_light_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_logo_dark_id_media_id_fk" FOREIGN KEY ("logo_dark_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "appearance" ADD CONSTRAINT "appearance_favicon_id_media_id_fk" FOREIGN KEY ("favicon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_logo_light_id_media_id_fk" FOREIGN KEY ("version_logo_light_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_logo_dark_id_media_id_fk" FOREIGN KEY ("version_logo_dark_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_appearance_v" ADD CONSTRAINT "_appearance_v_version_favicon_id_media_id_fk" FOREIGN KEY ("version_favicon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "noor_suggested_questions" ADD CONSTRAINT "noor_suggested_questions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."noor"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "noor_suggested_questions_locales" ADD CONSTRAINT "noor_suggested_questions_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."noor_suggested_questions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "noor_locales" ADD CONSTRAINT "noor_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."noor"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_noor_v_version_suggested_questions" ADD CONSTRAINT "_noor_v_version_suggested_questions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_noor_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_noor_v_version_suggested_questions_locales" ADD CONSTRAINT "_noor_v_version_suggested_questions_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_noor_v_version_suggested_questions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_noor_v_locales" ADD CONSTRAINT "_noor_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_noor_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "marketing_events" ADD CONSTRAINT "marketing_events_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."marketing"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "marketing_offers" ADD CONSTRAINT "marketing_offers_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "marketing_offers" ADD CONSTRAINT "marketing_offers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."marketing"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "marketing_offers_locales" ADD CONSTRAINT "marketing_offers_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."marketing_offers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "marketing_popups" ADD CONSTRAINT "marketing_popups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."marketing"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "marketing_popups_locales" ADD CONSTRAINT "marketing_popups_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."marketing_popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "marketing_texts" ADD CONSTRAINT "marketing_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."marketing"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_marketing_v_version_events" ADD CONSTRAINT "_marketing_v_version_events_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_marketing_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_marketing_v_version_offers" ADD CONSTRAINT "_marketing_v_version_offers_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_marketing_v_version_offers" ADD CONSTRAINT "_marketing_v_version_offers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_marketing_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_marketing_v_version_offers_locales" ADD CONSTRAINT "_marketing_v_version_offers_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_marketing_v_version_offers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_marketing_v_version_popups" ADD CONSTRAINT "_marketing_v_version_popups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_marketing_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_marketing_v_version_popups_locales" ADD CONSTRAINT "_marketing_v_version_popups_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_marketing_v_version_popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_marketing_v_texts" ADD CONSTRAINT "_marketing_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_marketing_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "notifications_locales" ADD CONSTRAINT "notifications_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."notifications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_notifications_v_locales" ADD CONSTRAINT "_notifications_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_notifications_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_role_idx" ON "users" USING btree ("role_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "roles_permissions_order_idx" ON "roles_permissions" USING btree ("order");
  CREATE INDEX "roles_permissions_parent_idx" ON "roles_permissions" USING btree ("parent_id");
  CREATE UNIQUE INDEX "roles_name_idx" ON "roles" USING btree ("name");
  CREATE INDEX "roles_updated_at_idx" ON "roles" USING btree ("updated_at");
  CREATE INDEX "roles_created_at_idx" ON "roles" USING btree ("created_at");
  CREATE INDEX "procedures_faqs_order_idx" ON "procedures_faqs" USING btree ("_order");
  CREATE INDEX "procedures_faqs_parent_id_idx" ON "procedures_faqs" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "procedures_faqs_locales_locale_parent_id_unique" ON "procedures_faqs_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "procedures_faqs_locales_parent_id_idx" ON "procedures_faqs_locales" USING btree ("_parent_id");
  CREATE INDEX "procedures__order_idx" ON "procedures" USING btree ("_order");
  CREATE INDEX "procedures_category_idx" ON "procedures" USING btree ("category_id");
  CREATE INDEX "procedures_image_idx" ON "procedures" USING btree ("image_id");
  CREATE UNIQUE INDEX "procedures_slug_idx" ON "procedures" USING btree ("slug");
  CREATE INDEX "procedures_seo_seo_image_idx" ON "procedures" USING btree ("seo_image_id");
  CREATE INDEX "procedures_updated_at_idx" ON "procedures" USING btree ("updated_at");
  CREATE INDEX "procedures_created_at_idx" ON "procedures" USING btree ("created_at");
  CREATE INDEX "procedures__status_idx" ON "procedures" USING btree ("_status");
  CREATE UNIQUE INDEX "procedures_locales_locale_parent_id_unique" ON "procedures_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "procedures_locales_parent_id_idx" ON "procedures_locales" USING btree ("_parent_id");
  CREATE INDEX "_procedures_v_version_faqs_order_idx" ON "_procedures_v_version_faqs" USING btree ("_order");
  CREATE INDEX "_procedures_v_version_faqs_parent_id_idx" ON "_procedures_v_version_faqs" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_procedures_v_version_faqs_locales_locale_parent_id_unique" ON "_procedures_v_version_faqs_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_procedures_v_version_faqs_locales_parent_id_idx" ON "_procedures_v_version_faqs_locales" USING btree ("_parent_id");
  CREATE INDEX "_procedures_v_parent_idx" ON "_procedures_v" USING btree ("parent_id");
  CREATE INDEX "_procedures_v_version_version__order_idx" ON "_procedures_v" USING btree ("version__order");
  CREATE INDEX "_procedures_v_version_version_category_idx" ON "_procedures_v" USING btree ("version_category_id");
  CREATE INDEX "_procedures_v_version_version_image_idx" ON "_procedures_v" USING btree ("version_image_id");
  CREATE INDEX "_procedures_v_version_version_slug_idx" ON "_procedures_v" USING btree ("version_slug");
  CREATE INDEX "_procedures_v_version_seo_version_seo_image_idx" ON "_procedures_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_procedures_v_version_version_updated_at_idx" ON "_procedures_v" USING btree ("version_updated_at");
  CREATE INDEX "_procedures_v_version_version_created_at_idx" ON "_procedures_v" USING btree ("version_created_at");
  CREATE INDEX "_procedures_v_version_version__status_idx" ON "_procedures_v" USING btree ("version__status");
  CREATE INDEX "_procedures_v_created_at_idx" ON "_procedures_v" USING btree ("created_at");
  CREATE INDEX "_procedures_v_updated_at_idx" ON "_procedures_v" USING btree ("updated_at");
  CREATE INDEX "_procedures_v_snapshot_idx" ON "_procedures_v" USING btree ("snapshot");
  CREATE INDEX "_procedures_v_published_locale_idx" ON "_procedures_v" USING btree ("published_locale");
  CREATE INDEX "_procedures_v_latest_idx" ON "_procedures_v" USING btree ("latest");
  CREATE INDEX "_procedures_v_autosave_idx" ON "_procedures_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_procedures_v_locales_locale_parent_id_unique" ON "_procedures_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_procedures_v_locales_parent_id_idx" ON "_procedures_v_locales" USING btree ("_parent_id");
  CREATE INDEX "procedure_categories__order_idx" ON "procedure_categories" USING btree ("_order");
  CREATE INDEX "procedure_categories_image_idx" ON "procedure_categories" USING btree ("image_id");
  CREATE INDEX "procedure_categories_updated_at_idx" ON "procedure_categories" USING btree ("updated_at");
  CREATE INDEX "procedure_categories_created_at_idx" ON "procedure_categories" USING btree ("created_at");
  CREATE INDEX "procedure_categories__status_idx" ON "procedure_categories" USING btree ("_status");
  CREATE UNIQUE INDEX "procedure_categories_locales_locale_parent_id_unique" ON "procedure_categories_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "procedure_categories_locales_parent_id_idx" ON "procedure_categories_locales" USING btree ("_parent_id");
  CREATE INDEX "_procedure_categories_v_parent_idx" ON "_procedure_categories_v" USING btree ("parent_id");
  CREATE INDEX "_procedure_categories_v_version_version__order_idx" ON "_procedure_categories_v" USING btree ("version__order");
  CREATE INDEX "_procedure_categories_v_version_version_image_idx" ON "_procedure_categories_v" USING btree ("version_image_id");
  CREATE INDEX "_procedure_categories_v_version_version_updated_at_idx" ON "_procedure_categories_v" USING btree ("version_updated_at");
  CREATE INDEX "_procedure_categories_v_version_version_created_at_idx" ON "_procedure_categories_v" USING btree ("version_created_at");
  CREATE INDEX "_procedure_categories_v_version_version__status_idx" ON "_procedure_categories_v" USING btree ("version__status");
  CREATE INDEX "_procedure_categories_v_created_at_idx" ON "_procedure_categories_v" USING btree ("created_at");
  CREATE INDEX "_procedure_categories_v_updated_at_idx" ON "_procedure_categories_v" USING btree ("updated_at");
  CREATE INDEX "_procedure_categories_v_snapshot_idx" ON "_procedure_categories_v" USING btree ("snapshot");
  CREATE INDEX "_procedure_categories_v_published_locale_idx" ON "_procedure_categories_v" USING btree ("published_locale");
  CREATE INDEX "_procedure_categories_v_latest_idx" ON "_procedure_categories_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_procedure_categories_v_locales_locale_parent_id_unique" ON "_procedure_categories_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_procedure_categories_v_locales_parent_id_idx" ON "_procedure_categories_v_locales" USING btree ("_parent_id");
  CREATE INDEX "case_studies__order_idx" ON "case_studies" USING btree ("_order");
  CREATE INDEX "case_studies_procedure_idx" ON "case_studies" USING btree ("procedure_id");
  CREATE INDEX "case_studies_before_idx" ON "case_studies" USING btree ("before_id");
  CREATE INDEX "case_studies_after_idx" ON "case_studies" USING btree ("after_id");
  CREATE INDEX "case_studies_consent_consent_signed_form_idx" ON "case_studies" USING btree ("consent_signed_form_id");
  CREATE INDEX "case_studies_consent_consent_token_idx" ON "case_studies" USING btree ("consent_token");
  CREATE INDEX "case_studies_updated_at_idx" ON "case_studies" USING btree ("updated_at");
  CREATE INDEX "case_studies_created_at_idx" ON "case_studies" USING btree ("created_at");
  CREATE INDEX "case_studies__status_idx" ON "case_studies" USING btree ("_status");
  CREATE INDEX "_case_studies_v_parent_idx" ON "_case_studies_v" USING btree ("parent_id");
  CREATE INDEX "_case_studies_v_version_version__order_idx" ON "_case_studies_v" USING btree ("version__order");
  CREATE INDEX "_case_studies_v_version_version_procedure_idx" ON "_case_studies_v" USING btree ("version_procedure_id");
  CREATE INDEX "_case_studies_v_version_version_before_idx" ON "_case_studies_v" USING btree ("version_before_id");
  CREATE INDEX "_case_studies_v_version_version_after_idx" ON "_case_studies_v" USING btree ("version_after_id");
  CREATE INDEX "_case_studies_v_version_consent_version_consent_signed_f_idx" ON "_case_studies_v" USING btree ("version_consent_signed_form_id");
  CREATE INDEX "_case_studies_v_version_consent_version_consent_token_idx" ON "_case_studies_v" USING btree ("version_consent_token");
  CREATE INDEX "_case_studies_v_version_version_updated_at_idx" ON "_case_studies_v" USING btree ("version_updated_at");
  CREATE INDEX "_case_studies_v_version_version_created_at_idx" ON "_case_studies_v" USING btree ("version_created_at");
  CREATE INDEX "_case_studies_v_version_version__status_idx" ON "_case_studies_v" USING btree ("version__status");
  CREATE INDEX "_case_studies_v_created_at_idx" ON "_case_studies_v" USING btree ("created_at");
  CREATE INDEX "_case_studies_v_updated_at_idx" ON "_case_studies_v" USING btree ("updated_at");
  CREATE INDEX "_case_studies_v_snapshot_idx" ON "_case_studies_v" USING btree ("snapshot");
  CREATE INDEX "_case_studies_v_published_locale_idx" ON "_case_studies_v" USING btree ("published_locale");
  CREATE INDEX "_case_studies_v_latest_idx" ON "_case_studies_v" USING btree ("latest");
  CREATE INDEX "reels__order_idx" ON "reels" USING btree ("_order");
  CREATE INDEX "reels_video_idx" ON "reels" USING btree ("video_id");
  CREATE INDEX "reels_cover_idx" ON "reels" USING btree ("cover_id");
  CREATE INDEX "reels_procedure_idx" ON "reels" USING btree ("procedure_id");
  CREATE INDEX "reels_updated_at_idx" ON "reels" USING btree ("updated_at");
  CREATE INDEX "reels_created_at_idx" ON "reels" USING btree ("created_at");
  CREATE INDEX "reels__status_idx" ON "reels" USING btree ("_status");
  CREATE UNIQUE INDEX "reels_locales_locale_parent_id_unique" ON "reels_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "reels_locales_parent_id_idx" ON "reels_locales" USING btree ("_parent_id");
  CREATE INDEX "_reels_v_parent_idx" ON "_reels_v" USING btree ("parent_id");
  CREATE INDEX "_reels_v_version_version__order_idx" ON "_reels_v" USING btree ("version__order");
  CREATE INDEX "_reels_v_version_version_video_idx" ON "_reels_v" USING btree ("version_video_id");
  CREATE INDEX "_reels_v_version_version_cover_idx" ON "_reels_v" USING btree ("version_cover_id");
  CREATE INDEX "_reels_v_version_version_procedure_idx" ON "_reels_v" USING btree ("version_procedure_id");
  CREATE INDEX "_reels_v_version_version_updated_at_idx" ON "_reels_v" USING btree ("version_updated_at");
  CREATE INDEX "_reels_v_version_version_created_at_idx" ON "_reels_v" USING btree ("version_created_at");
  CREATE INDEX "_reels_v_version_version__status_idx" ON "_reels_v" USING btree ("version__status");
  CREATE INDEX "_reels_v_created_at_idx" ON "_reels_v" USING btree ("created_at");
  CREATE INDEX "_reels_v_updated_at_idx" ON "_reels_v" USING btree ("updated_at");
  CREATE INDEX "_reels_v_snapshot_idx" ON "_reels_v" USING btree ("snapshot");
  CREATE INDEX "_reels_v_published_locale_idx" ON "_reels_v" USING btree ("published_locale");
  CREATE INDEX "_reels_v_latest_idx" ON "_reels_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_reels_v_locales_locale_parent_id_unique" ON "_reels_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_reels_v_locales_parent_id_idx" ON "_reels_v_locales" USING btree ("_parent_id");
  CREATE INDEX "articles_cover_idx" ON "articles" USING btree ("cover_id");
  CREATE INDEX "articles_procedure_idx" ON "articles" USING btree ("procedure_id");
  CREATE UNIQUE INDEX "articles_slug_idx" ON "articles" USING btree ("slug");
  CREATE INDEX "articles_seo_seo_image_idx" ON "articles" USING btree ("seo_image_id");
  CREATE INDEX "articles_updated_at_idx" ON "articles" USING btree ("updated_at");
  CREATE INDEX "articles_created_at_idx" ON "articles" USING btree ("created_at");
  CREATE INDEX "articles__status_idx" ON "articles" USING btree ("_status");
  CREATE UNIQUE INDEX "articles_locales_locale_parent_id_unique" ON "articles_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "articles_locales_parent_id_idx" ON "articles_locales" USING btree ("_parent_id");
  CREATE INDEX "_articles_v_parent_idx" ON "_articles_v" USING btree ("parent_id");
  CREATE INDEX "_articles_v_version_version_cover_idx" ON "_articles_v" USING btree ("version_cover_id");
  CREATE INDEX "_articles_v_version_version_procedure_idx" ON "_articles_v" USING btree ("version_procedure_id");
  CREATE INDEX "_articles_v_version_version_slug_idx" ON "_articles_v" USING btree ("version_slug");
  CREATE INDEX "_articles_v_version_seo_version_seo_image_idx" ON "_articles_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_articles_v_version_version_updated_at_idx" ON "_articles_v" USING btree ("version_updated_at");
  CREATE INDEX "_articles_v_version_version_created_at_idx" ON "_articles_v" USING btree ("version_created_at");
  CREATE INDEX "_articles_v_version_version__status_idx" ON "_articles_v" USING btree ("version__status");
  CREATE INDEX "_articles_v_created_at_idx" ON "_articles_v" USING btree ("created_at");
  CREATE INDEX "_articles_v_updated_at_idx" ON "_articles_v" USING btree ("updated_at");
  CREATE INDEX "_articles_v_snapshot_idx" ON "_articles_v" USING btree ("snapshot");
  CREATE INDEX "_articles_v_published_locale_idx" ON "_articles_v" USING btree ("published_locale");
  CREATE INDEX "_articles_v_latest_idx" ON "_articles_v" USING btree ("latest");
  CREATE INDEX "_articles_v_autosave_idx" ON "_articles_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_articles_v_locales_locale_parent_id_unique" ON "_articles_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_articles_v_locales_parent_id_idx" ON "_articles_v_locales" USING btree ("_parent_id");
  CREATE INDEX "faqs__order_idx" ON "faqs" USING btree ("_order");
  CREATE INDEX "faqs_updated_at_idx" ON "faqs" USING btree ("updated_at");
  CREATE INDEX "faqs_created_at_idx" ON "faqs" USING btree ("created_at");
  CREATE INDEX "faqs__status_idx" ON "faqs" USING btree ("_status");
  CREATE UNIQUE INDEX "faqs_locales_locale_parent_id_unique" ON "faqs_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "faqs_locales_parent_id_idx" ON "faqs_locales" USING btree ("_parent_id");
  CREATE INDEX "_faqs_v_parent_idx" ON "_faqs_v" USING btree ("parent_id");
  CREATE INDEX "_faqs_v_version_version__order_idx" ON "_faqs_v" USING btree ("version__order");
  CREATE INDEX "_faqs_v_version_version_updated_at_idx" ON "_faqs_v" USING btree ("version_updated_at");
  CREATE INDEX "_faqs_v_version_version_created_at_idx" ON "_faqs_v" USING btree ("version_created_at");
  CREATE INDEX "_faqs_v_version_version__status_idx" ON "_faqs_v" USING btree ("version__status");
  CREATE INDEX "_faqs_v_created_at_idx" ON "_faqs_v" USING btree ("created_at");
  CREATE INDEX "_faqs_v_updated_at_idx" ON "_faqs_v" USING btree ("updated_at");
  CREATE INDEX "_faqs_v_snapshot_idx" ON "_faqs_v" USING btree ("snapshot");
  CREATE INDEX "_faqs_v_published_locale_idx" ON "_faqs_v" USING btree ("published_locale");
  CREATE INDEX "_faqs_v_latest_idx" ON "_faqs_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_faqs_v_locales_locale_parent_id_unique" ON "_faqs_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_faqs_v_locales_parent_id_idx" ON "_faqs_v_locales" USING btree ("_parent_id");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_thumb_sizes_thumb_filename_idx" ON "media" USING btree ("sizes_thumb_filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE INDEX "media_sizes_hero_sizes_hero_filename_idx" ON "media" USING btree ("sizes_hero_filename");
  CREATE UNIQUE INDEX "booking_drafts_draft_key_idx" ON "booking_drafts" USING btree ("draft_key");
  CREATE INDEX "booking_drafts_status_idx" ON "booking_drafts" USING btree ("status");
  CREATE INDEX "booking_drafts_updated_at_idx" ON "booking_drafts" USING btree ("updated_at");
  CREATE INDEX "booking_drafts_created_at_idx" ON "booking_drafts" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_jobs_log_order_idx" ON "payload_jobs_log" USING btree ("_order");
  CREATE INDEX "payload_jobs_log_parent_id_idx" ON "payload_jobs_log" USING btree ("_parent_id");
  CREATE INDEX "payload_jobs_completed_at_idx" ON "payload_jobs" USING btree ("completed_at");
  CREATE INDEX "payload_jobs_total_tried_idx" ON "payload_jobs" USING btree ("total_tried");
  CREATE INDEX "payload_jobs_has_error_idx" ON "payload_jobs" USING btree ("has_error");
  CREATE INDEX "payload_jobs_task_slug_idx" ON "payload_jobs" USING btree ("task_slug");
  CREATE INDEX "payload_jobs_queue_idx" ON "payload_jobs" USING btree ("queue");
  CREATE INDEX "payload_jobs_wait_until_idx" ON "payload_jobs" USING btree ("wait_until");
  CREATE INDEX "payload_jobs_processing_idx" ON "payload_jobs" USING btree ("processing");
  CREATE INDEX "payload_jobs_updated_at_idx" ON "payload_jobs" USING btree ("updated_at");
  CREATE INDEX "payload_jobs_created_at_idx" ON "payload_jobs" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_roles_id_idx" ON "payload_locked_documents_rels" USING btree ("roles_id");
  CREATE INDEX "payload_locked_documents_rels_procedures_id_idx" ON "payload_locked_documents_rels" USING btree ("procedures_id");
  CREATE INDEX "payload_locked_documents_rels_procedure_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("procedure_categories_id");
  CREATE INDEX "payload_locked_documents_rels_case_studies_id_idx" ON "payload_locked_documents_rels" USING btree ("case_studies_id");
  CREATE INDEX "payload_locked_documents_rels_reels_id_idx" ON "payload_locked_documents_rels" USING btree ("reels_id");
  CREATE INDEX "payload_locked_documents_rels_articles_id_idx" ON "payload_locked_documents_rels" USING btree ("articles_id");
  CREATE INDEX "payload_locked_documents_rels_faqs_id_idx" ON "payload_locked_documents_rels" USING btree ("faqs_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_booking_drafts_id_idx" ON "payload_locked_documents_rels" USING btree ("booking_drafts_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "home_counters_order_idx" ON "home_counters" USING btree ("_order");
  CREATE INDEX "home_counters_parent_id_idx" ON "home_counters" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "home_counters_locales_locale_parent_id_unique" ON "home_counters_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "home_counters_locales_parent_id_idx" ON "home_counters_locales" USING btree ("_parent_id");
  CREATE INDEX "home_sections_order_idx" ON "home_sections" USING btree ("_order");
  CREATE INDEX "home_sections_parent_id_idx" ON "home_sections" USING btree ("_parent_id");
  CREATE INDEX "home_hero_hero_background_idx" ON "home" USING btree ("hero_background_id");
  CREATE INDEX "home__status_idx" ON "home" USING btree ("_status");
  CREATE UNIQUE INDEX "home_locales_locale_parent_id_unique" ON "home_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "home_locales_parent_id_idx" ON "home_locales" USING btree ("_parent_id");
  CREATE INDEX "_home_v_version_counters_order_idx" ON "_home_v_version_counters" USING btree ("_order");
  CREATE INDEX "_home_v_version_counters_parent_id_idx" ON "_home_v_version_counters" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_home_v_version_counters_locales_locale_parent_id_unique" ON "_home_v_version_counters_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_home_v_version_counters_locales_parent_id_idx" ON "_home_v_version_counters_locales" USING btree ("_parent_id");
  CREATE INDEX "_home_v_version_sections_order_idx" ON "_home_v_version_sections" USING btree ("_order");
  CREATE INDEX "_home_v_version_sections_parent_id_idx" ON "_home_v_version_sections" USING btree ("_parent_id");
  CREATE INDEX "_home_v_version_hero_version_hero_background_idx" ON "_home_v" USING btree ("version_hero_background_id");
  CREATE INDEX "_home_v_version_version__status_idx" ON "_home_v" USING btree ("version__status");
  CREATE INDEX "_home_v_created_at_idx" ON "_home_v" USING btree ("created_at");
  CREATE INDEX "_home_v_updated_at_idx" ON "_home_v" USING btree ("updated_at");
  CREATE INDEX "_home_v_snapshot_idx" ON "_home_v" USING btree ("snapshot");
  CREATE INDEX "_home_v_published_locale_idx" ON "_home_v" USING btree ("published_locale");
  CREATE INDEX "_home_v_latest_idx" ON "_home_v" USING btree ("latest");
  CREATE INDEX "_home_v_autosave_idx" ON "_home_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_home_v_locales_locale_parent_id_unique" ON "_home_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_home_v_locales_parent_id_idx" ON "_home_v_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "site_settings_locales_locale_parent_id_unique" ON "site_settings_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_settings_locales_parent_id_idx" ON "site_settings_locales" USING btree ("_parent_id");
  CREATE INDEX "_site_settings_v_created_at_idx" ON "_site_settings_v" USING btree ("created_at");
  CREATE INDEX "_site_settings_v_updated_at_idx" ON "_site_settings_v" USING btree ("updated_at");
  CREATE UNIQUE INDEX "_site_settings_v_locales_locale_parent_id_unique" ON "_site_settings_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_site_settings_v_locales_parent_id_idx" ON "_site_settings_v_locales" USING btree ("_parent_id");
  CREATE INDEX "appearance_logo_light_idx" ON "appearance" USING btree ("logo_light_id");
  CREATE INDEX "appearance_logo_dark_idx" ON "appearance" USING btree ("logo_dark_id");
  CREATE INDEX "appearance_favicon_idx" ON "appearance" USING btree ("favicon_id");
  CREATE INDEX "_appearance_v_version_version_logo_light_idx" ON "_appearance_v" USING btree ("version_logo_light_id");
  CREATE INDEX "_appearance_v_version_version_logo_dark_idx" ON "_appearance_v" USING btree ("version_logo_dark_id");
  CREATE INDEX "_appearance_v_version_version_favicon_idx" ON "_appearance_v" USING btree ("version_favicon_id");
  CREATE INDEX "_appearance_v_created_at_idx" ON "_appearance_v" USING btree ("created_at");
  CREATE INDEX "_appearance_v_updated_at_idx" ON "_appearance_v" USING btree ("updated_at");
  CREATE INDEX "noor_suggested_questions_order_idx" ON "noor_suggested_questions" USING btree ("_order");
  CREATE INDEX "noor_suggested_questions_parent_id_idx" ON "noor_suggested_questions" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "noor_suggested_questions_locales_locale_parent_id_unique" ON "noor_suggested_questions_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "noor_suggested_questions_locales_parent_id_idx" ON "noor_suggested_questions_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "noor_locales_locale_parent_id_unique" ON "noor_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "noor_locales_parent_id_idx" ON "noor_locales" USING btree ("_parent_id");
  CREATE INDEX "_noor_v_version_suggested_questions_order_idx" ON "_noor_v_version_suggested_questions" USING btree ("_order");
  CREATE INDEX "_noor_v_version_suggested_questions_parent_id_idx" ON "_noor_v_version_suggested_questions" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_noor_v_version_suggested_questions_locales_locale_parent_id" ON "_noor_v_version_suggested_questions_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_noor_v_version_suggested_questions_locales_parent_id_idx" ON "_noor_v_version_suggested_questions_locales" USING btree ("_parent_id");
  CREATE INDEX "_noor_v_created_at_idx" ON "_noor_v" USING btree ("created_at");
  CREATE INDEX "_noor_v_updated_at_idx" ON "_noor_v" USING btree ("updated_at");
  CREATE UNIQUE INDEX "_noor_v_locales_locale_parent_id_unique" ON "_noor_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_noor_v_locales_parent_id_idx" ON "_noor_v_locales" USING btree ("_parent_id");
  CREATE INDEX "marketing_events_order_idx" ON "marketing_events" USING btree ("order");
  CREATE INDEX "marketing_events_parent_idx" ON "marketing_events" USING btree ("parent_id");
  CREATE INDEX "marketing_offers_order_idx" ON "marketing_offers" USING btree ("_order");
  CREATE INDEX "marketing_offers_parent_id_idx" ON "marketing_offers" USING btree ("_parent_id");
  CREATE INDEX "marketing_offers_procedure_idx" ON "marketing_offers" USING btree ("procedure_id");
  CREATE UNIQUE INDEX "marketing_offers_locales_locale_parent_id_unique" ON "marketing_offers_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "marketing_offers_locales_parent_id_idx" ON "marketing_offers_locales" USING btree ("_parent_id");
  CREATE INDEX "marketing_popups_order_idx" ON "marketing_popups" USING btree ("_order");
  CREATE INDEX "marketing_popups_parent_id_idx" ON "marketing_popups" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "marketing_popups_locales_locale_parent_id_unique" ON "marketing_popups_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "marketing_popups_locales_parent_id_idx" ON "marketing_popups_locales" USING btree ("_parent_id");
  CREATE INDEX "marketing_texts_order_parent" ON "marketing_texts" USING btree ("order","parent_id");
  CREATE INDEX "_marketing_v_version_events_order_idx" ON "_marketing_v_version_events" USING btree ("order");
  CREATE INDEX "_marketing_v_version_events_parent_idx" ON "_marketing_v_version_events" USING btree ("parent_id");
  CREATE INDEX "_marketing_v_version_offers_order_idx" ON "_marketing_v_version_offers" USING btree ("_order");
  CREATE INDEX "_marketing_v_version_offers_parent_id_idx" ON "_marketing_v_version_offers" USING btree ("_parent_id");
  CREATE INDEX "_marketing_v_version_offers_procedure_idx" ON "_marketing_v_version_offers" USING btree ("procedure_id");
  CREATE UNIQUE INDEX "_marketing_v_version_offers_locales_locale_parent_id_unique" ON "_marketing_v_version_offers_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_marketing_v_version_offers_locales_parent_id_idx" ON "_marketing_v_version_offers_locales" USING btree ("_parent_id");
  CREATE INDEX "_marketing_v_version_popups_order_idx" ON "_marketing_v_version_popups" USING btree ("_order");
  CREATE INDEX "_marketing_v_version_popups_parent_id_idx" ON "_marketing_v_version_popups" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_marketing_v_version_popups_locales_locale_parent_id_unique" ON "_marketing_v_version_popups_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_marketing_v_version_popups_locales_parent_id_idx" ON "_marketing_v_version_popups_locales" USING btree ("_parent_id");
  CREATE INDEX "_marketing_v_created_at_idx" ON "_marketing_v" USING btree ("created_at");
  CREATE INDEX "_marketing_v_updated_at_idx" ON "_marketing_v" USING btree ("updated_at");
  CREATE INDEX "_marketing_v_texts_order_parent" ON "_marketing_v_texts" USING btree ("order","parent_id");
  CREATE UNIQUE INDEX "notifications_locales_locale_parent_id_unique" ON "notifications_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "notifications_locales_parent_id_idx" ON "notifications_locales" USING btree ("_parent_id");
  CREATE INDEX "_notifications_v_created_at_idx" ON "_notifications_v" USING btree ("created_at");
  CREATE INDEX "_notifications_v_updated_at_idx" ON "_notifications_v" USING btree ("updated_at");
  CREATE UNIQUE INDEX "_notifications_v_locales_locale_parent_id_unique" ON "_notifications_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_notifications_v_locales_parent_id_idx" ON "_notifications_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_booking_settings_v_created_at_idx" ON "_booking_settings_v" USING btree ("created_at");
  CREATE INDEX "_booking_settings_v_updated_at_idx" ON "_booking_settings_v" USING btree ("updated_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "roles_permissions" CASCADE;
  DROP TABLE "roles" CASCADE;
  DROP TABLE "procedures_faqs" CASCADE;
  DROP TABLE "procedures_faqs_locales" CASCADE;
  DROP TABLE "procedures" CASCADE;
  DROP TABLE "procedures_locales" CASCADE;
  DROP TABLE "_procedures_v_version_faqs" CASCADE;
  DROP TABLE "_procedures_v_version_faqs_locales" CASCADE;
  DROP TABLE "_procedures_v" CASCADE;
  DROP TABLE "_procedures_v_locales" CASCADE;
  DROP TABLE "procedure_categories" CASCADE;
  DROP TABLE "procedure_categories_locales" CASCADE;
  DROP TABLE "_procedure_categories_v" CASCADE;
  DROP TABLE "_procedure_categories_v_locales" CASCADE;
  DROP TABLE "case_studies" CASCADE;
  DROP TABLE "_case_studies_v" CASCADE;
  DROP TABLE "reels" CASCADE;
  DROP TABLE "reels_locales" CASCADE;
  DROP TABLE "_reels_v" CASCADE;
  DROP TABLE "_reels_v_locales" CASCADE;
  DROP TABLE "articles" CASCADE;
  DROP TABLE "articles_locales" CASCADE;
  DROP TABLE "_articles_v" CASCADE;
  DROP TABLE "_articles_v_locales" CASCADE;
  DROP TABLE "faqs" CASCADE;
  DROP TABLE "faqs_locales" CASCADE;
  DROP TABLE "_faqs_v" CASCADE;
  DROP TABLE "_faqs_v_locales" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "booking_drafts" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_jobs_log" CASCADE;
  DROP TABLE "payload_jobs" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "home_counters" CASCADE;
  DROP TABLE "home_counters_locales" CASCADE;
  DROP TABLE "home_sections" CASCADE;
  DROP TABLE "home" CASCADE;
  DROP TABLE "home_locales" CASCADE;
  DROP TABLE "_home_v_version_counters" CASCADE;
  DROP TABLE "_home_v_version_counters_locales" CASCADE;
  DROP TABLE "_home_v_version_sections" CASCADE;
  DROP TABLE "_home_v" CASCADE;
  DROP TABLE "_home_v_locales" CASCADE;
  DROP TABLE "site_settings" CASCADE;
  DROP TABLE "site_settings_locales" CASCADE;
  DROP TABLE "_site_settings_v" CASCADE;
  DROP TABLE "_site_settings_v_locales" CASCADE;
  DROP TABLE "appearance" CASCADE;
  DROP TABLE "_appearance_v" CASCADE;
  DROP TABLE "noor_suggested_questions" CASCADE;
  DROP TABLE "noor_suggested_questions_locales" CASCADE;
  DROP TABLE "noor" CASCADE;
  DROP TABLE "noor_locales" CASCADE;
  DROP TABLE "_noor_v_version_suggested_questions" CASCADE;
  DROP TABLE "_noor_v_version_suggested_questions_locales" CASCADE;
  DROP TABLE "_noor_v" CASCADE;
  DROP TABLE "_noor_v_locales" CASCADE;
  DROP TABLE "marketing_events" CASCADE;
  DROP TABLE "marketing_offers" CASCADE;
  DROP TABLE "marketing_offers_locales" CASCADE;
  DROP TABLE "marketing_popups" CASCADE;
  DROP TABLE "marketing_popups_locales" CASCADE;
  DROP TABLE "marketing" CASCADE;
  DROP TABLE "marketing_texts" CASCADE;
  DROP TABLE "_marketing_v_version_events" CASCADE;
  DROP TABLE "_marketing_v_version_offers" CASCADE;
  DROP TABLE "_marketing_v_version_offers_locales" CASCADE;
  DROP TABLE "_marketing_v_version_popups" CASCADE;
  DROP TABLE "_marketing_v_version_popups_locales" CASCADE;
  DROP TABLE "_marketing_v" CASCADE;
  DROP TABLE "_marketing_v_texts" CASCADE;
  DROP TABLE "notifications" CASCADE;
  DROP TABLE "notifications_locales" CASCADE;
  DROP TABLE "_notifications_v" CASCADE;
  DROP TABLE "_notifications_v_locales" CASCADE;
  DROP TABLE "booking_settings" CASCADE;
  DROP TABLE "_booking_settings_v" CASCADE;
  DROP TABLE "integrations" CASCADE;
  DROP TABLE "payload_jobs_stats" CASCADE;
  DROP TYPE "public"."_locales";
  DROP TYPE "public"."enum_roles_permissions";
  DROP TYPE "public"."enum_procedures_status";
  DROP TYPE "public"."enum__procedures_v_version_status";
  DROP TYPE "public"."enum__procedures_v_published_locale";
  DROP TYPE "public"."enum_procedure_categories_status";
  DROP TYPE "public"."enum__procedure_categories_v_version_status";
  DROP TYPE "public"."enum__procedure_categories_v_published_locale";
  DROP TYPE "public"."enum_case_studies_branch";
  DROP TYPE "public"."enum_case_studies_consent_status";
  DROP TYPE "public"."enum_case_studies_status";
  DROP TYPE "public"."enum__case_studies_v_version_branch";
  DROP TYPE "public"."enum__case_studies_v_version_consent_status";
  DROP TYPE "public"."enum__case_studies_v_version_status";
  DROP TYPE "public"."enum__case_studies_v_published_locale";
  DROP TYPE "public"."enum_reels_source";
  DROP TYPE "public"."enum_reels_status";
  DROP TYPE "public"."enum__reels_v_version_source";
  DROP TYPE "public"."enum__reels_v_version_status";
  DROP TYPE "public"."enum__reels_v_published_locale";
  DROP TYPE "public"."enum_articles_status";
  DROP TYPE "public"."enum__articles_v_version_status";
  DROP TYPE "public"."enum__articles_v_published_locale";
  DROP TYPE "public"."enum_faqs_status";
  DROP TYPE "public"."enum__faqs_v_version_status";
  DROP TYPE "public"."enum__faqs_v_published_locale";
  DROP TYPE "public"."enum_media_purpose";
  DROP TYPE "public"."enum_booking_drafts_branch";
  DROP TYPE "public"."enum_booking_drafts_status";
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  DROP TYPE "public"."enum_payload_jobs_log_state";
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  DROP TYPE "public"."enum_home_sections_section";
  DROP TYPE "public"."enum_home_status";
  DROP TYPE "public"."enum__home_v_version_sections_section";
  DROP TYPE "public"."enum__home_v_version_status";
  DROP TYPE "public"."enum__home_v_published_locale";
  DROP TYPE "public"."enum_appearance_default_mode";
  DROP TYPE "public"."enum__appearance_v_version_default_mode";
  DROP TYPE "public"."enum_marketing_events";
  DROP TYPE "public"."enum_marketing_popups_trigger";
  DROP TYPE "public"."enum__marketing_v_version_events";
  DROP TYPE "public"."enum__marketing_v_version_popups_trigger";`)
}
