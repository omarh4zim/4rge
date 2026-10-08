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
      course_announcements: {
        Row: {
          author_id: string;
          body_md: string;
          course_id: string;
          created_at: string;
          id: string;
        };
        Insert: {
          author_id: string;
          body_md: string;
          course_id: string;
          created_at?: string;
          id?: string;
        };
        Update: {
          author_id?: string;
          body_md?: string;
          course_id?: string;
          created_at?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'course_announcements_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'course_announcements_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'course_announcements_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
        ];
      };
      course_items: {
        Row: {
          body_md: string | null;
          created_at: string;
          due_at: string | null;
          id: string;
          kind: Database['public']['Enums']['item_kind'];
          material_path: string | null;
          module_id: string;
          position: number;
          published: boolean;
          quest_id: string | null;
          quiz: Json | null;
          replay_id: string | null;
          starter_code: string | null;
          title: string;
          xp: number;
        };
        Insert: {
          body_md?: string | null;
          created_at?: string;
          due_at?: string | null;
          id?: string;
          kind: Database['public']['Enums']['item_kind'];
          material_path?: string | null;
          module_id: string;
          position: number;
          published?: boolean;
          quest_id?: string | null;
          quiz?: Json | null;
          replay_id?: string | null;
          starter_code?: string | null;
          title: string;
          xp?: number;
        };
        Update: {
          body_md?: string | null;
          created_at?: string;
          due_at?: string | null;
          id?: string;
          kind?: Database['public']['Enums']['item_kind'];
          material_path?: string | null;
          module_id?: string;
          position?: number;
          published?: boolean;
          quest_id?: string | null;
          quiz?: Json | null;
          replay_id?: string | null;
          starter_code?: string | null;
          title?: string;
          xp?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'course_items_module_id_fkey';
            columns: ['module_id'];
            isOneToOne: false;
            referencedRelation: 'course_modules';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'course_items_quest_id_fkey';
            columns: ['quest_id'];
            isOneToOne: false;
            referencedRelation: 'quests';
            referencedColumns: ['id'];
          },
        ];
      };
      course_modules: {
        Row: {
          course_id: string;
          description: string | null;
          id: string;
          position: number;
          release_at: string | null;
          title: string;
        };
        Insert: {
          course_id: string;
          description?: string | null;
          id?: string;
          position: number;
          release_at?: string | null;
          title: string;
        };
        Update: {
          course_id?: string;
          description?: string | null;
          id?: string;
          position?: number;
          release_at?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'course_modules_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
        ];
      };
      courses: {
        Row: {
          code_label: string | null;
          cover_color: string | null;
          created_at: string;
          description: string | null;
          id: string;
          join_code: string | null;
          join_code_enabled: boolean;
          leaderboard_hidden: boolean;
          owner_id: string;
          slug: string;
          status: Database['public']['Enums']['course_status'];
          term: string | null;
          title: string;
          updated_at: string;
          visibility: Database['public']['Enums']['course_visibility'];
        };
        Insert: {
          code_label?: string | null;
          cover_color?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          join_code?: string | null;
          join_code_enabled?: boolean;
          leaderboard_hidden?: boolean;
          owner_id: string;
          slug: string;
          status?: Database['public']['Enums']['course_status'];
          term?: string | null;
          title: string;
          updated_at?: string;
          visibility?: Database['public']['Enums']['course_visibility'];
        };
        Update: {
          code_label?: string | null;
          cover_color?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          join_code?: string | null;
          join_code_enabled?: boolean;
          leaderboard_hidden?: boolean;
          owner_id?: string;
          slug?: string;
          status?: Database['public']['Enums']['course_status'];
          term?: string | null;
          title?: string;
          updated_at?: string;
          visibility?: Database['public']['Enums']['course_visibility'];
        };
        Relationships: [
          {
            foreignKeyName: 'courses_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'courses_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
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
          {
            foreignKeyName: 'enrollments_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      item_progress: {
        Row: {
          attempts: number;
          completed_at: string | null;
          draft_code: string | null;
          hints_used: number;
          item_id: string;
          status: Database['public']['Enums']['progress_status'];
          user_id: string;
        };
        Insert: {
          attempts?: number;
          completed_at?: string | null;
          draft_code?: string | null;
          hints_used?: number;
          item_id: string;
          status?: Database['public']['Enums']['progress_status'];
          user_id: string;
        };
        Update: {
          attempts?: number;
          completed_at?: string | null;
          draft_code?: string | null;
          hints_used?: number;
          item_id?: string;
          status?: Database['public']['Enums']['progress_status'];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'item_progress_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'course_items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'item_progress_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'item_progress_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      live_sessions: {
        Row: {
          course_id: string;
          current_code: string | null;
          ended_at: string | null;
          host_id: string;
          id: string;
          started_at: string;
          status: string;
          title: string | null;
        };
        Insert: {
          course_id: string;
          current_code?: string | null;
          ended_at?: string | null;
          host_id: string;
          id?: string;
          started_at?: string;
          status?: string;
          title?: string | null;
        };
        Update: {
          course_id?: string;
          current_code?: string | null;
          ended_at?: string | null;
          host_id?: string;
          id?: string;
          started_at?: string;
          status?: string;
          title?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'live_sessions_course_id_fkey';
            columns: ['course_id'];
            isOneToOne: false;
            referencedRelation: 'courses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'live_sessions_host_id_fkey';
            columns: ['host_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'live_sessions_host_id_fkey';
            columns: ['host_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      live_snapshots: {
        Row: {
          code: string;
          created_at: string;
          id: number;
          label: string | null;
          session_id: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          id?: number;
          label?: string | null;
          session_id: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          id?: number;
          label?: string | null;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'live_snapshots_session_id_fkey';
            columns: ['session_id'];
            isOneToOne: false;
            referencedRelation: 'live_sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          created_at: string;
          id: number;
          kind: string;
          payload: NonNullable<Json>;
          read_at: string | null;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: number;
          kind: string;
          payload: NonNullable<Json>;
          read_at?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: number;
          kind?: string;
          payload?: NonNullable<Json>;
          read_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          account_type: Database['public']['Enums']['account_type'] | null;
          avatar_url: string | null;
          created_at: string;
          current_streak: number;
          display_name: string | null;
          id: string;
          institution: string | null;
          is_admin: boolean;
          last_active_date: string | null;
          longest_streak: number;
          onboarded_at: string | null;
          public_profile: boolean;
          timezone: string;
          total_xp: number;
          username: string | null;
          username_changed_at: string | null;
        };
        Insert: {
          account_type?: Database['public']['Enums']['account_type'] | null;
          avatar_url?: string | null;
          created_at?: string;
          current_streak?: number;
          display_name?: string | null;
          id: string;
          institution?: string | null;
          is_admin?: boolean;
          last_active_date?: string | null;
          longest_streak?: number;
          onboarded_at?: string | null;
          public_profile?: boolean;
          timezone?: string;
          total_xp?: number;
          username?: string | null;
          username_changed_at?: string | null;
        };
        Update: {
          account_type?: Database['public']['Enums']['account_type'] | null;
          avatar_url?: string | null;
          created_at?: string;
          current_streak?: number;
          display_name?: string | null;
          id?: string;
          institution?: string | null;
          is_admin?: boolean;
          last_active_date?: string | null;
          longest_streak?: number;
          onboarded_at?: string | null;
          public_profile?: boolean;
          timezone?: string;
          total_xp?: number;
          username?: string | null;
          username_changed_at?: string | null;
        };
        Relationships: [];
      };
      quest_secrets: {
        Row: {
          quest_id: string;
          solution_code: string | null;
          test_code: string;
        };
        Insert: {
          quest_id: string;
          solution_code?: string | null;
          test_code: string;
        };
        Update: {
          quest_id?: string;
          solution_code?: string | null;
          test_code?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'quest_secrets_quest_id_fkey';
            columns: ['quest_id'];
            isOneToOne: true;
            referencedRelation: 'quests';
            referencedColumns: ['id'];
          },
        ];
      };
      quests: {
        Row: {
          author_id: string;
          created_at: string;
          id: string;
          instructions_md: string;
          starter_code: string;
          track: string;
          validated_at: string | null;
          visible_checks: NonNullable<Json>;
        };
        Insert: {
          author_id: string;
          created_at?: string;
          id?: string;
          instructions_md: string;
          starter_code: string;
          track: string;
          validated_at?: string | null;
          visible_checks?: NonNullable<Json>;
        };
        Update: {
          author_id?: string;
          created_at?: string;
          id?: string;
          instructions_md?: string;
          starter_code?: string;
          track?: string;
          validated_at?: string | null;
          visible_checks?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: 'quests_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'quests_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      quiz_secrets: {
        Row: {
          answers: NonNullable<Json>;
          item_id: string;
        };
        Insert: {
          answers: NonNullable<Json>;
          item_id: string;
        };
        Update: {
          answers?: NonNullable<Json>;
          item_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'quiz_secrets_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: true;
            referencedRelation: 'course_items';
            referencedColumns: ['id'];
          },
        ];
      };
      snippets: {
        Row: {
          code: string;
          forked_from: string | null;
          id: string;
          is_public: boolean;
          owner_id: string;
          share_slug: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          code: string;
          forked_from?: string | null;
          id?: string;
          is_public?: boolean;
          owner_id: string;
          share_slug?: string | null;
          title?: string;
          updated_at?: string;
        };
        Update: {
          code?: string;
          forked_from?: string | null;
          id?: string;
          is_public?: boolean;
          owner_id?: string;
          share_slug?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'snippets_forked_from_fkey';
            columns: ['forked_from'];
            isOneToOne: false;
            referencedRelation: 'snippets';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'snippets_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'snippets_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      submissions: {
        Row: {
          code: string;
          created_at: string;
          duration_ms: number | null;
          error_key: string | null;
          id: string;
          item_id: string;
          passed: boolean;
          results: Json | null;
          user_id: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          duration_ms?: number | null;
          error_key?: string | null;
          id?: string;
          item_id: string;
          passed: boolean;
          results?: Json | null;
          user_id: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          duration_ms?: number | null;
          error_key?: string | null;
          id?: string;
          item_id?: string;
          passed?: boolean;
          results?: Json | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'submissions_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'course_items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'submissions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'submissions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      user_achievements: {
        Row: {
          achievement_id: string;
          earned_at: string;
          user_id: string;
        };
        Insert: {
          achievement_id: string;
          earned_at?: string;
          user_id: string;
        };
        Update: {
          achievement_id?: string;
          earned_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'user_achievements_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'user_achievements_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      xp_events: {
        Row: {
          amount: number;
          created_at: string;
          id: string;
          item_id: string | null;
          reason: string;
          user_id: string;
        };
        Insert: {
          amount: number;
          created_at?: string;
          id?: string;
          item_id?: string | null;
          reason: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: string;
          item_id?: string | null;
          reason?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'xp_events_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'course_items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'xp_events_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'xp_events_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      public_profiles: {
        Row: {
          avatar_url: string | null;
          current_streak: number | null;
          display_name: string | null;
          id: string | null;
          public_profile: boolean | null;
          total_xp: number | null;
          username: string | null;
        };
        Insert: {
          avatar_url?: string | null;
          current_streak?: number | null;
          display_name?: string | null;
          id?: string | null;
          public_profile?: boolean | null;
          total_xp?: number | null;
          username?: string | null;
        };
        Update: {
          avatar_url?: string | null;
          current_streak?: number | null;
          display_name?: string | null;
          id?: string | null;
          public_profile?: boolean | null;
          total_xp?: number | null;
          username?: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      award_xp: {
        Args: {
          p_amount: number;
          p_item_id: string;
          p_reason: string;
          p_user_id: string;
        };
        Returns: boolean;
      };
      check_rate_limit: {
        Args: { p_key: string; p_max: number; p_window_seconds: number };
        Returns: boolean;
      };
      compile_cache_get: {
        Args: { p_hash: string };
        Returns: {
          delta_dill: string;
          result: string;
        }[];
      };
      compile_cache_put: {
        Args: { p_delta_dill: string; p_hash: string; p_result: string };
        Returns: undefined;
      };
      complete_item: {
        Args: {
          p_item_id: string;
          p_reason: string;
          p_user_id: string;
          p_xp: number;
        };
        Returns: boolean;
      };
      course_item_counts: {
        Args: { p_course_ids: string[] };
        Returns: {
          course_id: string;
          item_count: number;
        }[];
      };
      course_outline: {
        Args: { p_course_id: string };
        Returns: {
          description: string;
          id: string;
          position: number;
          release_at: string;
          released: boolean;
          title: string;
        }[];
      };
      enroll_public: { Args: { p_course_id: string }; Returns: undefined };
      get_shared_snippet: {
        Args: { p_slug: string };
        Returns: {
          author: string;
          code: string;
          id: string;
          title: string;
          updated_at: string;
        }[];
      };
      join_course_by_code: {
        Args: { p_code: string };
        Returns: {
          id: string;
          slug: string;
          title: string;
        }[];
      };
      leaderboard: {
        Args: {
          p_course_id?: string;
          p_limit?: number;
          p_period?: string;
          p_scope?: string;
        };
        Returns: {
          avatar_url: string;
          current_streak: number;
          display_name: string;
          is_me: boolean;
          is_public: boolean;
          rank: number;
          user_id: string;
          username: string;
          xp: number;
        }[];
      };
      preview_course_by_code: {
        Args: { p_code: string };
        Returns: {
          code_label: string;
          teacher_name: string;
          title: string;
        }[];
      };
      profile_activity: {
        Args: { p_username: string };
        Returns: {
          day: string;
          xp: number;
        }[];
      };
      profile_badges: {
        Args: { p_username: string };
        Returns: {
          achievement_id: string;
          earned_at: string;
        }[];
      };
      public_snippets_of: {
        Args: { p_username: string };
        Returns: {
          share_slug: string;
          title: string;
          updated_at: string;
        }[];
      };
      resolve_username_email: { Args: { p_username: string }; Returns: string };
      rotate_join_code: { Args: { p_course_id: string }; Returns: string };
      share_snippet: {
        Args: { p_id: string };
        Returns: {
          id: string;
          is_public: boolean;
          share_slug: string;
          title: string;
          updated_at: string;
        }[];
      };
      unshare_snippet: {
        Args: { p_id: string };
        Returns: {
          id: string;
          is_public: boolean;
          share_slug: string;
          title: string;
          updated_at: string;
        }[];
      };
      usernames_taken: { Args: { p_names: string[] }; Returns: string[] };
    };
    Enums: {
      account_type: 'student' | 'teacher' | 'self_learner';
      course_status: 'draft' | 'published' | 'archived';
      course_visibility: 'public' | 'private';
      item_kind:
        'lesson' | 'material' | 'practice' | 'quest' | 'quiz' | 'replay';
      progress_status: 'not_started' | 'in_progress' | 'completed';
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
      account_type: ['student', 'teacher', 'self_learner'],
      course_status: ['draft', 'published', 'archived'],
      course_visibility: ['public', 'private'],
      item_kind: ['lesson', 'material', 'practice', 'quest', 'quiz', 'replay'],
      progress_status: ['not_started', 'in_progress', 'completed'],
    },
  },
} as const;
