-- v1 baseline: the dev project's real schema as of 2026-09-29, taken from a
-- schema-only `pg_dump` (backup-pre-r1.sql). It replaces the hand-edited,
-- non-applying v1 files now kept in supabase/migrations_v1_archive/.
-- Only session SETs, OWNER TO and publication-owner lines were removed, and the
-- auth.users signup trigger (outside the public dump) was added.
-- On the dev project this version is recorded as applied (migration repair),
-- never re-run. The next migrations move v1 into `legacy` and build v2.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";

CREATE TYPE "public"."difficulty" AS ENUM (
    'easy',
    'medium',
    'hard',
    'boss'
);

CREATE TYPE "public"."progress_status" AS ENUM (
    'locked',
    'unlocked',
    'in_progress',
    'completed'
);

CREATE TYPE "public"."quest_kind" AS ENUM (
    'dart_cli',
    'flutter_ui',
    'quiz',
    'project_milestone'
);

CREATE TYPE "public"."user_role" AS ENUM (
    'student',
    'teacher',
    'admin'
);

CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name, avatar_url, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'user_name', 'user_' || substr(NEW.id::text, 1, 8)),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', 'New Student'),
    NEW.raw_user_meta_data->>'avatar_url',
    NEW.email,
    'student'::public.user_role
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION "public"."update_total_xp"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  UPDATE public.profiles
  SET 
    total_xp = COALESCE(total_xp, 0) + NEW.amount,
    streak_count = GREATEST(COALESCE(streak_count, 0), 1)
  WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$;

CREATE TABLE "public"."achievements" (
    "id" "text" NOT NULL,
    "title" "text",
    "description" "text",
    "icon" "text"
);

CREATE TABLE "public"."assignments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "class_id" "uuid",
    "quest_id" "uuid",
    "due_at" timestamp with time zone
);

CREATE TABLE "public"."class_members" (
    "class_id" "uuid" NOT NULL,
    "student_id" "uuid" NOT NULL,
    "joined_at" timestamp with time zone DEFAULT "now"()
);

CREATE TABLE "public"."classes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "teacher_id" "uuid",
    "name" "text",
    "join_code" "text",
    "created_at" timestamp with time zone DEFAULT "now"()
);

CREATE TABLE "public"."courses" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "slug" "text",
    "title" "text",
    "track" "text",
    "position" integer,
    "published" boolean DEFAULT false
);

CREATE TABLE "public"."enrollments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "class_id" "uuid",
    "track_name" "text" DEFAULT 'Dart Foundations'::"text" NOT NULL,
    "first_quest_id" "uuid",
    "enrolled_at" timestamp with time zone DEFAULT "now"()
);

CREATE TABLE "public"."levels" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "course_id" "uuid",
    "slug" "text",
    "title" "text",
    "position" integer
);

CREATE TABLE "public"."profiles" (
    "id" "uuid" NOT NULL,
    "username" "text",
    "display_name" "text",
    "avatar_url" "text",
    "role" "public"."user_role" DEFAULT 'student'::"public"."user_role" NOT NULL,
    "goal" "text",
    "experience" "text",
    "timezone" "text" DEFAULT 'UTC'::"text",
    "total_xp" integer DEFAULT 0 NOT NULL,
    "current_streak" integer DEFAULT 0 NOT NULL,
    "longest_streak" integer DEFAULT 0 NOT NULL,
    "last_active_date" "date",
    "streak_freezes" integer DEFAULT 1 NOT NULL,
    "public_profile" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "email" "text",
    "level" integer DEFAULT 1,
    "streak_count" integer DEFAULT 0,
    CONSTRAINT "profiles_username_check" CHECK (("username" ~ '^[a-z0-9_]{3,24}$'::"text"))
);

CREATE TABLE "public"."project_files" (
    "project_id" "uuid" NOT NULL,
    "path" "text" NOT NULL,
    "content" "text",
    CONSTRAINT "project_files_content_check" CHECK (("length"("content") < 100000))
);

CREATE TABLE "public"."projects" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "owner_id" "uuid",
    "title" "text",
    "template" "text",
    "is_public" boolean DEFAULT false,
    "forked_from" "uuid",
    "build_hash" "text",
    "build_url" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);

CREATE TABLE "public"."quest_progress" (
    "user_id" "uuid" NOT NULL,
    "quest_id" "uuid" NOT NULL,
    "status" "public"."progress_status" DEFAULT 'locked'::"public"."progress_status" NOT NULL,
    "draft_code" "text",
    "hints_used" integer DEFAULT 0,
    "attempts" integer DEFAULT 0,
    "completed_at" timestamp with time zone,
    "best_ms" integer
);

CREATE TABLE "public"."quests" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "level_id" "uuid",
    "slug" "text" NOT NULL,
    "title" "text" NOT NULL,
    "kind" "public"."quest_kind" NOT NULL,
    "difficulty" "public"."difficulty" NOT NULL,
    "xp" integer NOT NULL,
    "position" integer NOT NULL,
    "content_hash" "text" NOT NULL,
    "prerequisite_quest_id" "uuid",
    "published" boolean DEFAULT false,
    "starter_code" "text",
    "instructions_md" "text",
    "assertions" "jsonb",
    "module" "text",
    "order_in_module" integer,
    "prerequisite_id" "text",
    "xp_bounty" integer DEFAULT 20,
    "description" "text",
    "test_code" "text",
    "track" "text" DEFAULT 'A'::"text" NOT NULL,
    CONSTRAINT "quests_track_check" CHECK (("track" = ANY (ARRAY['A'::"text", 'B'::"text"])))
);

CREATE TABLE "public"."submissions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid",
    "quest_id" "uuid",
    "code" "text" NOT NULL,
    "passed" boolean NOT NULL,
    "results" "jsonb",
    "duration_ms" integer,
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "submissions_code_check" CHECK (("length"("code") < 50000))
);

CREATE TABLE "public"."teacher_invites" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "token" "text" NOT NULL,
    "email" "text",
    "created_by" "uuid",
    "used_by" "uuid",
    "used_at" timestamp with time zone,
    "expires_at" timestamp with time zone DEFAULT ("now"() + '7 days'::interval) NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);

CREATE TABLE "public"."user_achievements" (
    "user_id" "uuid" NOT NULL,
    "achievement_id" "text" NOT NULL,
    "earned_at" timestamp with time zone DEFAULT "now"()
);

CREATE TABLE "public"."xp_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid",
    "quest_id" "uuid",
    "reason" "text" NOT NULL,
    "amount" integer NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"()
);

ALTER TABLE ONLY "public"."achievements"
    ADD CONSTRAINT "achievements_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."assignments"
    ADD CONSTRAINT "assignments_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."class_members"
    ADD CONSTRAINT "class_members_pkey" PRIMARY KEY ("class_id", "student_id");

ALTER TABLE ONLY "public"."classes"
    ADD CONSTRAINT "classes_join_code_key" UNIQUE ("join_code");

ALTER TABLE ONLY "public"."classes"
    ADD CONSTRAINT "classes_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."courses"
    ADD CONSTRAINT "courses_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."courses"
    ADD CONSTRAINT "courses_slug_key" UNIQUE ("slug");

ALTER TABLE ONLY "public"."enrollments"
    ADD CONSTRAINT "enrollments_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."enrollments"
    ADD CONSTRAINT "enrollments_user_id_key" UNIQUE ("user_id");

ALTER TABLE ONLY "public"."levels"
    ADD CONSTRAINT "levels_course_id_slug_key" UNIQUE ("course_id", "slug");

ALTER TABLE ONLY "public"."levels"
    ADD CONSTRAINT "levels_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_username_key" UNIQUE ("username");

ALTER TABLE ONLY "public"."project_files"
    ADD CONSTRAINT "project_files_pkey" PRIMARY KEY ("project_id", "path");

ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."quest_progress"
    ADD CONSTRAINT "quest_progress_pkey" PRIMARY KEY ("user_id", "quest_id");

ALTER TABLE ONLY "public"."quests"
    ADD CONSTRAINT "quests_level_id_slug_key" UNIQUE ("level_id", "slug");

ALTER TABLE ONLY "public"."quests"
    ADD CONSTRAINT "quests_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."submissions"
    ADD CONSTRAINT "submissions_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."teacher_invites"
    ADD CONSTRAINT "teacher_invites_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."teacher_invites"
    ADD CONSTRAINT "teacher_invites_token_key" UNIQUE ("token");

ALTER TABLE ONLY "public"."user_achievements"
    ADD CONSTRAINT "user_achievements_pkey" PRIMARY KEY ("user_id", "achievement_id");

ALTER TABLE ONLY "public"."xp_events"
    ADD CONSTRAINT "xp_events_pkey" PRIMARY KEY ("id");

ALTER TABLE ONLY "public"."xp_events"
    ADD CONSTRAINT "xp_events_user_id_quest_id_reason_key" UNIQUE ("user_id", "quest_id", "reason");

CREATE OR REPLACE TRIGGER "on_xp_event_inserted" AFTER INSERT ON "public"."xp_events" FOR EACH ROW EXECUTE FUNCTION "public"."update_total_xp"();

-- In dev this trigger lives in the auth schema, so the public-only dump missed it;
-- copied from `supabase db dump --linked -s auth` (2026-09-29).
CREATE OR REPLACE TRIGGER "on_auth_user_created" AFTER INSERT ON "auth"."users" FOR EACH ROW EXECUTE FUNCTION "public"."handle_new_user"();

ALTER TABLE ONLY "public"."assignments"
    ADD CONSTRAINT "assignments_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."assignments"
    ADD CONSTRAINT "assignments_quest_id_fkey" FOREIGN KEY ("quest_id") REFERENCES "public"."quests"("id");

ALTER TABLE ONLY "public"."class_members"
    ADD CONSTRAINT "class_members_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."class_members"
    ADD CONSTRAINT "class_members_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."classes"
    ADD CONSTRAINT "classes_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "public"."profiles"("id");

ALTER TABLE ONLY "public"."enrollments"
    ADD CONSTRAINT "enrollments_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE SET NULL;

ALTER TABLE ONLY "public"."enrollments"
    ADD CONSTRAINT "enrollments_first_quest_id_fkey" FOREIGN KEY ("first_quest_id") REFERENCES "public"."quests"("id") ON DELETE SET NULL;

ALTER TABLE ONLY "public"."enrollments"
    ADD CONSTRAINT "enrollments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."levels"
    ADD CONSTRAINT "levels_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."project_files"
    ADD CONSTRAINT "project_files_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_forked_from_fkey" FOREIGN KEY ("forked_from") REFERENCES "public"."projects"("id");

ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."quest_progress"
    ADD CONSTRAINT "quest_progress_quest_id_fkey" FOREIGN KEY ("quest_id") REFERENCES "public"."quests"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."quest_progress"
    ADD CONSTRAINT "quest_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."quests"
    ADD CONSTRAINT "quests_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "public"."levels"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."quests"
    ADD CONSTRAINT "quests_prerequisite_quest_id_fkey" FOREIGN KEY ("prerequisite_quest_id") REFERENCES "public"."quests"("id");

ALTER TABLE ONLY "public"."submissions"
    ADD CONSTRAINT "submissions_quest_id_fkey" FOREIGN KEY ("quest_id") REFERENCES "public"."quests"("id");

ALTER TABLE ONLY "public"."submissions"
    ADD CONSTRAINT "submissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."teacher_invites"
    ADD CONSTRAINT "teacher_invites_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id");

ALTER TABLE ONLY "public"."teacher_invites"
    ADD CONSTRAINT "teacher_invites_used_by_fkey" FOREIGN KEY ("used_by") REFERENCES "auth"."users"("id");

ALTER TABLE ONLY "public"."user_achievements"
    ADD CONSTRAINT "user_achievements_achievement_id_fkey" FOREIGN KEY ("achievement_id") REFERENCES "public"."achievements"("id");

ALTER TABLE ONLY "public"."user_achievements"
    ADD CONSTRAINT "user_achievements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."xp_events"
    ADD CONSTRAINT "xp_events_quest_id_fkey" FOREIGN KEY ("quest_id") REFERENCES "public"."quests"("id");

ALTER TABLE ONLY "public"."xp_events"
    ADD CONSTRAINT "xp_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;

CREATE POLICY "Anyone can read classes" ON "public"."classes" FOR SELECT USING (true);

CREATE POLICY "Public profiles are viewable by everyone." ON "public"."profiles" FOR SELECT USING (("public_profile" = true));

CREATE POLICY "Teachers manage own classes" ON "public"."classes" USING (("auth"."uid"() = "teacher_id")) WITH CHECK (("auth"."uid"() = "teacher_id"));

CREATE POLICY "Users can insert their own profile" ON "public"."profiles" FOR INSERT WITH CHECK (("auth"."uid"() = "id"));

CREATE POLICY "Users can update their own profile." ON "public"."profiles" FOR UPDATE USING (("auth"."uid"() = "id"));

CREATE POLICY "Users can view their own profile." ON "public"."profiles" FOR SELECT USING (("auth"."uid"() = "id"));

CREATE POLICY "Users insert own enrollment" ON "public"."enrollments" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));

CREATE POLICY "Users read own enrollment" ON "public"."enrollments" FOR SELECT USING (("auth"."uid"() = "user_id"));

CREATE POLICY "Users update own enrollment" ON "public"."enrollments" FOR UPDATE USING (("auth"."uid"() = "user_id"));

ALTER TABLE "public"."classes" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."enrollments" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."teacher_invites" ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";

GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";

GRANT ALL ON FUNCTION "public"."update_total_xp"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_total_xp"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_total_xp"() TO "service_role";

GRANT ALL ON TABLE "public"."achievements" TO "anon";
GRANT ALL ON TABLE "public"."achievements" TO "authenticated";
GRANT ALL ON TABLE "public"."achievements" TO "service_role";

GRANT ALL ON TABLE "public"."assignments" TO "anon";
GRANT ALL ON TABLE "public"."assignments" TO "authenticated";
GRANT ALL ON TABLE "public"."assignments" TO "service_role";

GRANT ALL ON TABLE "public"."class_members" TO "anon";
GRANT ALL ON TABLE "public"."class_members" TO "authenticated";
GRANT ALL ON TABLE "public"."class_members" TO "service_role";

GRANT ALL ON TABLE "public"."classes" TO "anon";
GRANT ALL ON TABLE "public"."classes" TO "authenticated";
GRANT ALL ON TABLE "public"."classes" TO "service_role";

GRANT ALL ON TABLE "public"."courses" TO "anon";
GRANT ALL ON TABLE "public"."courses" TO "authenticated";
GRANT ALL ON TABLE "public"."courses" TO "service_role";

GRANT ALL ON TABLE "public"."enrollments" TO "anon";
GRANT ALL ON TABLE "public"."enrollments" TO "authenticated";
GRANT ALL ON TABLE "public"."enrollments" TO "service_role";

GRANT ALL ON TABLE "public"."levels" TO "anon";
GRANT ALL ON TABLE "public"."levels" TO "authenticated";
GRANT ALL ON TABLE "public"."levels" TO "service_role";

GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";

GRANT ALL ON TABLE "public"."project_files" TO "anon";
GRANT ALL ON TABLE "public"."project_files" TO "authenticated";
GRANT ALL ON TABLE "public"."project_files" TO "service_role";

GRANT ALL ON TABLE "public"."projects" TO "anon";
GRANT ALL ON TABLE "public"."projects" TO "authenticated";
GRANT ALL ON TABLE "public"."projects" TO "service_role";

GRANT ALL ON TABLE "public"."quest_progress" TO "anon";
GRANT ALL ON TABLE "public"."quest_progress" TO "authenticated";
GRANT ALL ON TABLE "public"."quest_progress" TO "service_role";

GRANT ALL ON TABLE "public"."quests" TO "anon";
GRANT ALL ON TABLE "public"."quests" TO "authenticated";
GRANT ALL ON TABLE "public"."quests" TO "service_role";

GRANT ALL ON TABLE "public"."submissions" TO "anon";
GRANT ALL ON TABLE "public"."submissions" TO "authenticated";
GRANT ALL ON TABLE "public"."submissions" TO "service_role";

GRANT ALL ON TABLE "public"."teacher_invites" TO "anon";
GRANT ALL ON TABLE "public"."teacher_invites" TO "authenticated";
GRANT ALL ON TABLE "public"."teacher_invites" TO "service_role";

GRANT ALL ON TABLE "public"."user_achievements" TO "anon";
GRANT ALL ON TABLE "public"."user_achievements" TO "authenticated";
GRANT ALL ON TABLE "public"."user_achievements" TO "service_role";

GRANT ALL ON TABLE "public"."xp_events" TO "anon";
GRANT ALL ON TABLE "public"."xp_events" TO "authenticated";
GRANT ALL ON TABLE "public"."xp_events" TO "service_role";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";

