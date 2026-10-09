export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      attempts: {
        Row: {
          code: string | null;
          course_id: string;
          created_at: string;
          exercise_id: string;
          id: number;
          passed: boolean;
          summary: string | null;
          topic_id: string;
          user_id: string;
        };
        Insert: {
          code?: string | null;
          course_id: string;
          created_at?: string;
          exercise_id: string;
          id?: never;
          passed: boolean;
          summary?: string | null;
          topic_id: string;
          user_id: string;
        };
        Update: {
          code?: string | null;
          course_id?: string;
          created_at?: string;
          exercise_id?: string;
          id?: never;
          passed?: boolean;
          summary?: string | null;
          topic_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'attempts_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'attempts_exercise_id_fkey';
            columns: ['exercise_id'];
            isOneToOne: false;
            referencedRelation: 'exercises';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'attempts_topic_id_fkey';
            columns: ['topic_id'];
            isOneToOne: false;
            referencedRelation: 'topics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'attempts_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      courses: {
        Row: {
          anonymize_questions: boolean;
          code_label: string | null;
          created_at: string;
          description: string | null;
          id: string;
          join_code: string | null;
          join_code_enabled: boolean;
          owner_id: string;
          status: Database['public']['Enums']['course_status'];
          term: string | null;
          title: string;
          tutor_daily_limit: number;
          updated_at: string;
        };
        Insert: {
          anonymize_questions?: boolean;
          code_label?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          join_code?: string | null;
          join_code_enabled?: boolean;
          owner_id: string;
          status?: Database['public']['Enums']['course_status'];
          term?: string | null;
          title: string;
          tutor_daily_limit?: number;
          updated_at?: string;
        };
        Update: {
          anonymize_questions?: boolean;
          code_label?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          join_code?: string | null;
          join_code_enabled?: boolean;
          owner_id?: string;
          status?: Database['public']['Enums']['course_status'];
          term?: string | null;
          title?: string;
          tutor_daily_limit?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'courses_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      enrollments: {
        Row: {
          course_id: string;
          enrolled_at: string;
          status: string;
          user_id: string;
        };
        Insert: {
          course_id: string;
          enrolled_at?: string;
          status?: string;
          user_id: string;
        };
        Update: {
          course_id?: string;
          enrolled_at?: string;
          status?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'enrollments_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'enrollments_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      exam_attempts: {
        Row: {
          correct: number;
          course_id: string;
          created_at: string;
          exam_id: string;
          id: string;
          results: NonNullable<Json>;
          total: number;
          user_id: string;
        };
        Insert: {
          correct: number;
          course_id: string;
          created_at?: string;
          exam_id: string;
          id?: string;
          results?: NonNullable<Json>;
          total: number;
          user_id: string;
        };
        Update: {
          correct?: number;
          course_id?: string;
          created_at?: string;
          exam_id?: string;
          id?: string;
          results?: NonNullable<Json>;
          total?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'exam_attempts_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'exam_attempts_exam_id_fkey';
            columns: ['exam_id'];
            isOneToOne: false;
            referencedRelation: 'exams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'exam_attempts_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      examples: {
        Row: {
          code: string;
          compile_error: string | null;
          compile_ok: boolean | null;
          course_id: string;
          created_at: string;
          id: string;
          origin: string;
          original_code: string | null;
          position: number;
          predict: Json | null;
          runtime: Database['public']['Enums']['code_runtime'];
          slides: number[];
          stdin: string;
          title: string;
          topic_id: string;
          updated_at: string;
          walkthrough: NonNullable<Json>;
        };
        Insert: {
          code: string;
          compile_error?: string | null;
          compile_ok?: boolean | null;
          course_id: string;
          created_at?: string;
          id?: string;
          origin?: string;
          original_code?: string | null;
          position?: number;
          predict?: Json | null;
          runtime?: Database['public']['Enums']['code_runtime'];
          slides?: number[];
          stdin?: string;
          title: string;
          topic_id: string;
          updated_at?: string;
          walkthrough?: NonNullable<Json>;
        };
        Update: {
          code?: string;
          compile_error?: string | null;
          compile_ok?: boolean | null;
          course_id?: string;
          created_at?: string;
          id?: string;
          origin?: string;
          original_code?: string | null;
          position?: number;
          predict?: Json | null;
          runtime?: Database['public']['Enums']['code_runtime'];
          slides?: number[];
          stdin?: string;
          title?: string;
          topic_id?: string;
          updated_at?: string;
          walkthrough?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: 'examples_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'examples_topic_id_fkey';
            columns: ['topic_id'];
            isOneToOne: false;
            referencedRelation: 'topics';
            referencedColumns: ['id'];
          },
        ];
      };
      exams: {
        Row: {
          course_id: string;
          created_at: string;
          exam_date: string | null;
          id: string;
          lecture_ids: string[];
          question_count: number;
          status: Database['public']['Enums']['content_status'];
          title: string;
          updated_at: string;
        };
        Insert: {
          course_id: string;
          created_at?: string;
          exam_date?: string | null;
          id?: string;
          lecture_ids?: string[];
          question_count?: number;
          status?: Database['public']['Enums']['content_status'];
          title: string;
          updated_at?: string;
        };
        Update: {
          course_id?: string;
          created_at?: string;
          exam_date?: string | null;
          id?: string;
          lecture_ids?: string[];
          question_count?: number;
          status?: Database['public']['Enums']['content_status'];
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'exams_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
        ];
      };
      exercise_secrets: {
        Row: {
          check_code: string;
          exercise_id: string;
          expected_output: string | null;
          hints: NonNullable<Json>;
          solution: string;
          updated_at: string;
        };
        Insert: {
          check_code?: string;
          exercise_id: string;
          expected_output?: string | null;
          hints?: NonNullable<Json>;
          solution?: string;
          updated_at?: string;
        };
        Update: {
          check_code?: string;
          exercise_id?: string;
          expected_output?: string | null;
          hints?: NonNullable<Json>;
          solution?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'exercise_secrets_exercise_id_fkey';
            columns: ['exercise_id'];
            isOneToOne: true;
            referencedRelation: 'exercises';
            referencedColumns: ['id'];
          },
        ];
      };
      exercises: {
        Row: {
          course_id: string;
          created_at: string;
          difficulty: number;
          id: string;
          kind: Database['public']['Enums']['exercise_kind'];
          origin: string;
          position: number;
          prompt: string;
          runtime: Database['public']['Enums']['code_runtime'];
          starter_code: string;
          stdin: string;
          title: string;
          topic_id: string;
          updated_at: string;
          verified: boolean;
        };
        Insert: {
          course_id: string;
          created_at?: string;
          difficulty?: number;
          id?: string;
          kind: Database['public']['Enums']['exercise_kind'];
          origin?: string;
          position?: number;
          prompt: string;
          runtime?: Database['public']['Enums']['code_runtime'];
          starter_code?: string;
          stdin?: string;
          title: string;
          topic_id: string;
          updated_at?: string;
          verified?: boolean;
        };
        Update: {
          course_id?: string;
          created_at?: string;
          difficulty?: number;
          id?: string;
          kind?: Database['public']['Enums']['exercise_kind'];
          origin?: string;
          position?: number;
          prompt?: string;
          runtime?: Database['public']['Enums']['code_runtime'];
          starter_code?: string;
          stdin?: string;
          title?: string;
          topic_id?: string;
          updated_at?: string;
          verified?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'exercises_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'exercises_topic_id_fkey';
            columns: ['topic_id'];
            isOneToOne: false;
            referencedRelation: 'topics';
            referencedColumns: ['id'];
          },
        ];
      };
      flags: {
        Row: {
          course_id: string;
          created_at: string;
          example_id: string | null;
          exercise_id: string | null;
          id: string;
          note: string;
          resolved_at: string | null;
          status: string;
          topic_id: string;
          user_id: string;
        };
        Insert: {
          course_id: string;
          created_at?: string;
          example_id?: string | null;
          exercise_id?: string | null;
          id?: string;
          note: string;
          resolved_at?: string | null;
          status?: string;
          topic_id: string;
          user_id: string;
        };
        Update: {
          course_id?: string;
          created_at?: string;
          example_id?: string | null;
          exercise_id?: string | null;
          id?: string;
          note?: string;
          resolved_at?: string | null;
          status?: string;
          topic_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'flags_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'flags_example_id_fkey';
            columns: ['example_id'];
            isOneToOne: false;
            referencedRelation: 'examples';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'flags_exercise_id_fkey';
            columns: ['exercise_id'];
            isOneToOne: false;
            referencedRelation: 'exercises';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'flags_topic_id_fkey';
            columns: ['topic_id'];
            isOneToOne: false;
            referencedRelation: 'topics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'flags_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      lecture_files: {
        Row: {
          course_id: string;
          created_at: string;
          id: string;
          kind: string;
          lecture_id: string;
          name: string;
          storage_path: string | null;
          text_content: string;
        };
        Insert: {
          course_id: string;
          created_at?: string;
          id?: string;
          kind?: string;
          lecture_id: string;
          name: string;
          storage_path?: string | null;
          text_content?: string;
        };
        Update: {
          course_id?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          lecture_id?: string;
          name?: string;
          storage_path?: string | null;
          text_content?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'lecture_files_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'lecture_files_lecture_id_fkey';
            columns: ['lecture_id'];
            isOneToOne: false;
            referencedRelation: 'lectures';
            referencedColumns: ['id'];
          },
        ];
      };
      lecture_slides: {
        Row: {
          lecture_id: string;
          number: number;
          text: string;
        };
        Insert: {
          lecture_id: string;
          number: number;
          text?: string;
        };
        Update: {
          lecture_id?: string;
          number?: number;
          text?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'lecture_slides_lecture_id_fkey';
            columns: ['lecture_id'];
            isOneToOne: false;
            referencedRelation: 'lectures';
            referencedColumns: ['id'];
          },
        ];
      };
      lectures: {
        Row: {
          course_id: string;
          created_at: string;
          id: string;
          import_error: string | null;
          import_status: string;
          label: string | null;
          position: number;
          published_at: string | null;
          slide_count: number | null;
          source_path: string | null;
          status: Database['public']['Enums']['content_status'];
          summary: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          course_id: string;
          created_at?: string;
          id?: string;
          import_error?: string | null;
          import_status?: string;
          label?: string | null;
          position?: number;
          published_at?: string | null;
          slide_count?: number | null;
          source_path?: string | null;
          status?: Database['public']['Enums']['content_status'];
          summary?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          course_id?: string;
          created_at?: string;
          id?: string;
          import_error?: string | null;
          import_status?: string;
          label?: string | null;
          position?: number;
          published_at?: string | null;
          slide_count?: number | null;
          source_path?: string | null;
          status?: Database['public']['Enums']['content_status'];
          summary?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'lectures_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          account_type: Database['public']['Enums']['account_type'] | null;
          avatar_url: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          institution: string | null;
          is_admin: boolean;
          onboarded_at: string | null;
          timezone: string;
          username: string | null;
          username_changed_at: string | null;
        };
        Insert: {
          account_type?: Database['public']['Enums']['account_type'] | null;
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          id: string;
          institution?: string | null;
          is_admin?: boolean;
          onboarded_at?: string | null;
          timezone?: string;
          username?: string | null;
          username_changed_at?: string | null;
        };
        Update: {
          account_type?: Database['public']['Enums']['account_type'] | null;
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          institution?: string | null;
          is_admin?: boolean;
          onboarded_at?: string | null;
          timezone?: string;
          username?: string | null;
          username_changed_at?: string | null;
        };
        Relationships: [];
      };
      pulse_reports: {
        Row: {
          content: NonNullable<Json>;
          course_id: string;
          created_at: string;
          id: string;
          period_end: string;
          period_start: string;
        };
        Insert: {
          content?: NonNullable<Json>;
          course_id: string;
          created_at?: string;
          id?: string;
          period_end: string;
          period_start: string;
        };
        Update: {
          content?: NonNullable<Json>;
          course_id?: string;
          created_at?: string;
          id?: string;
          period_end?: string;
          period_start?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'pulse_reports_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
        ];
      };
      topic_progress: {
        Row: {
          course_id: string;
          level: Database['public']['Enums']['topic_level'];
          opened_at: string;
          topic_id: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          course_id: string;
          level?: Database['public']['Enums']['topic_level'];
          opened_at?: string;
          topic_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          course_id?: string;
          level?: Database['public']['Enums']['topic_level'];
          opened_at?: string;
          topic_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'topic_progress_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'topic_progress_topic_id_fkey';
            columns: ['topic_id'];
            isOneToOne: false;
            referencedRelation: 'topics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'topic_progress_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      topics: {
        Row: {
          bridges: NonNullable<Json>;
          content: NonNullable<Json>;
          course_id: string;
          created_at: string;
          gen_error: string | null;
          gen_status: string;
          id: string;
          lecture_id: string;
          position: number;
          slide_from: number | null;
          slide_to: number | null;
          status: Database['public']['Enums']['content_status'];
          summary: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          bridges?: NonNullable<Json>;
          content?: NonNullable<Json>;
          course_id: string;
          created_at?: string;
          gen_error?: string | null;
          gen_status?: string;
          id?: string;
          lecture_id: string;
          position?: number;
          slide_from?: number | null;
          slide_to?: number | null;
          status?: Database['public']['Enums']['content_status'];
          summary?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          bridges?: NonNullable<Json>;
          content?: NonNullable<Json>;
          course_id?: string;
          created_at?: string;
          gen_error?: string | null;
          gen_status?: string;
          id?: string;
          lecture_id?: string;
          position?: number;
          slide_from?: number | null;
          slide_to?: number | null;
          status?: Database['public']['Enums']['content_status'];
          summary?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'topics_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'topics_lecture_id_fkey';
            columns: ['lecture_id'];
            isOneToOne: false;
            referencedRelation: 'lectures';
            referencedColumns: ['id'];
          },
        ];
      };
      tutor_messages: {
        Row: {
          content: string;
          course_id: string;
          created_at: string;
          exercise_id: string | null;
          id: number;
          role: string;
          topic_id: string | null;
          user_id: string;
        };
        Insert: {
          content: string;
          course_id: string;
          created_at?: string;
          exercise_id?: string | null;
          id?: never;
          role: string;
          topic_id?: string | null;
          user_id: string;
        };
        Update: {
          content?: string;
          course_id?: string;
          created_at?: string;
          exercise_id?: string | null;
          id?: never;
          role?: string;
          topic_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'tutor_messages_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'tutor_messages_exercise_id_fkey';
            columns: ['exercise_id'];
            isOneToOne: false;
            referencedRelation: 'exercises';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'tutor_messages_topic_id_fkey';
            columns: ['topic_id'];
            isOneToOne: false;
            referencedRelation: 'topics';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'tutor_messages_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      check_rate_limit: {
        Args: { p_key: string; p_max: number; p_window_seconds: number };
        Returns: boolean;
      };
      class_roster: {
        Args: { p_course_id: string };
        Returns: {
          avatar_url: string;
          display_name: string;
          enrolled_at: string;
          status: string;
          user_id: string;
          username: string;
        }[];
      };
      join_course_by_code: {
        Args: { p_code: string };
        Returns: {
          id: string;
          title: string;
        }[];
      };
      my_classes: {
        Args: Record<PropertyKey, never>;
        Returns: {
          code_label: string;
          id: string;
          is_owner: boolean;
          joined_at: string;
          status: Database['public']['Enums']['course_status'];
          students: number;
          teacher_name: string;
          term: string;
          title: string;
          topics_got_it: number;
          topics_learning: number;
          topics_published: number;
        }[];
      };
      open_topic: {
        Args: { p_topic_id: string };
        Returns: Database['public']['Enums']['topic_level'];
      };
      preview_course_by_code: {
        Args: { p_code: string };
        Returns: {
          code_label: string;
          teacher_name: string;
          title: string;
        }[];
      };
      record_attempt: {
        Args: {
          p_code: string;
          p_exercise_id: string;
          p_passed: boolean;
          p_summary: string;
        };
        Returns: Database['public']['Enums']['topic_level'];
      };
      record_exam_attempt: {
        Args: { p_exam_id: string; p_results: Json };
        Returns: string;
      };
      resolve_username_email: { Args: { p_username: string }; Returns: string };
      rotate_join_code: { Args: { p_course_id: string }; Returns: string };
      tutor_questions: {
        Args: { p_course_id: string; p_since?: string };
        Returns: {
          content: string;
          created_at: string;
          exercise_id: string;
          id: number;
          student: string;
          topic_id: string;
        }[];
      };
      usernames_taken: { Args: { p_names: string[] }; Returns: string[] };
    };
    Enums: {
      account_type: 'student' | 'teacher';
      code_runtime: 'dart' | 'flutter';
      content_status: 'draft' | 'published';
      course_status: 'draft' | 'published' | 'archived';
      exercise_kind: 'predict' | 'fix' | 'fill' | 'write' | 'build' | 'explain';
      topic_level: 'new' | 'learning' | 'got_it';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  'public'
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      account_type: ['student', 'teacher'],
      code_runtime: ['dart', 'flutter'],
      content_status: ['draft', 'published'],
      course_status: ['draft', 'published', 'archived'],
      exercise_kind: ['predict', 'fix', 'fill', 'write', 'build', 'explain'],
      topic_level: ['new', 'learning', 'got_it'],
    },
  },
} as const;
