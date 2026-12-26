export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type RegistrationStatusEnum = 'closed' | 'open' | 'scheduled';
export type TeamStatusEnum = 'pending' | 'confirmed' | 'rejected' | 'disabled';
export type CompetitionRoleEnum = 'admin' | 'judge' | 'leader';
export type AnnouncementPriorityEnum = 'normal' | 'urgent';
export type SubmissionFieldTypeEnum = 'url' | 'text' | 'textarea' | 'file';
export type ReviewModeEnum = 'quota_consensus' | 'exclusive_claim' | 'open_review';
export type EvaluationAssignmentStatusEnum = 'claimed' | 'completed' | 'released';
export type RegistrationAttemptStatusEnum =
  | 'initiated'
  | 'auth_created'
  | 'provisioned'
  | 'failed'
  | 'compensated'
  | 'compensation_failed';

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      competitions: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          slug: string;
          description: string | null;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          slug: string;
          description?: string | null;
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          status?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'competitions_org_id_fkey';
            columns: ['org_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      competition_settings: {
        Row: {
          competition_id: string;
          max_teams: number;
          max_members_per_team: number;
          registration_status: RegistrationStatusEnum;
          registration_deadline: string | null;
          registration_timezone: string;
          submission_deadline: string | null;
          submission_timezone: string;
          leaderboard_enabled: boolean;
          winner_count: number;
          show_scores: boolean;
          show_ranking: boolean;
          show_team_members: boolean;
          public_teams_enabled: boolean;
          rules_enabled: boolean;
          announcements_enabled: boolean;
          maintenance_mode: boolean;
          brand_colors: Json;
          logos: Json;
          captcha_enabled: boolean;
          captcha_site_key: string | null;
          review_mode: ReviewModeEnum;
          required_reviews_per_team: number;
          claim_lock_minutes: number;
          blind_reviewing: boolean;
          allow_judge_claiming: boolean;
        };
        Insert: {
          competition_id: string;
          max_teams?: number;
          max_members_per_team?: number;
          registration_status?: RegistrationStatusEnum;
          registration_deadline?: string | null;
          registration_timezone?: string;
          submission_deadline?: string | null;
          submission_timezone?: string;
          leaderboard_enabled?: boolean;
          winner_count?: number;
          show_scores?: boolean;
          show_ranking?: boolean;
          show_team_members?: boolean;
          public_teams_enabled?: boolean;
          rules_enabled?: boolean;
          announcements_enabled?: boolean;
          maintenance_mode?: boolean;
          brand_colors?: Json;
          logos?: Json;
          captcha_enabled?: boolean;
          captcha_site_key?: string | null;
          review_mode?: ReviewModeEnum;
          required_reviews_per_team?: number;
          claim_lock_minutes?: number;
          blind_reviewing?: boolean;
          allow_judge_claiming?: boolean;
        };
        Update: {
          competition_id?: string;
          max_teams?: number;
          max_members_per_team?: number;
          registration_status?: RegistrationStatusEnum;
          registration_deadline?: string | null;
          registration_timezone?: string;
          submission_deadline?: string | null;
          submission_timezone?: string;
          leaderboard_enabled?: boolean;
          winner_count?: number;
          show_scores?: boolean;
          show_ranking?: boolean;
          show_team_members?: boolean;
          public_teams_enabled?: boolean;
          rules_enabled?: boolean;
          announcements_enabled?: boolean;
          maintenance_mode?: boolean;
          brand_colors?: Json;
          logos?: Json;
          captcha_enabled?: boolean;
          captcha_site_key?: string | null;
          review_mode?: ReviewModeEnum;
          required_reviews_per_team?: number;
          claim_lock_minutes?: number;
          blind_reviewing?: boolean;
          allow_judge_claiming?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'competition_settings_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: true;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          avatar_url: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          email: string;
          avatar_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
          avatar_url?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      competition_roles: {
        Row: {
          id: string;
          competition_id: string;
          user_id: string;
          role: CompetitionRoleEnum;
          created_at: string;
        };
        Insert: {
          id?: string;
          competition_id: string;
          user_id: string;
          role: CompetitionRoleEnum;
          created_at?: string;
        };
        Update: {
          id?: string;
          competition_id?: string;
          user_id?: string;
          role?: CompetitionRoleEnum;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'competition_roles_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'competition_roles_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      teams: {
        Row: {
          id: string;
          competition_id: string;
          name: string;
          leader_id: string;
          status: TeamStatusEnum;
          created_at: string;
        };
        Insert: {
          id?: string;
          competition_id: string;
          name: string;
          leader_id: string;
          status?: TeamStatusEnum;
          created_at?: string;
        };
        Update: {
          id?: string;
          competition_id?: string;
          name?: string;
          leader_id?: string;
          status?: TeamStatusEnum;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'teams_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'teams_leader_id_fkey';
            columns: ['leader_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      team_members: {
        Row: {
          id: string;
          team_id: string;
          full_name: string;
          email: string | null;
          role_title: string | null;
          is_leader: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          team_id: string;
          full_name: string;
          email?: string | null;
          role_title?: string | null;
          is_leader?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string;
          full_name?: string;
          email?: string | null;
          role_title?: string | null;
          is_leader?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'team_members_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      registration_attempts: {
        Row: {
          id: string;
          competition_id: string;
          email: string;
          user_id: string | null;
          team_name: string;
          status: RegistrationAttemptStatusEnum;
          error_message: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          competition_id: string;
          email: string;
          user_id?: string | null;
          team_name: string;
          status: RegistrationAttemptStatusEnum;
          error_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          competition_id?: string;
          email?: string;
          user_id?: string | null;
          team_name?: string;
          status?: RegistrationAttemptStatusEnum;
          error_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'registration_attempts_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
        ];
      };
      submission_fields: {
        Row: {
          id: string;
          competition_id: string;
          name: string;
          label: string;
          field_type: SubmissionFieldTypeEnum;
          required: boolean;
          display_order: number;
        };
        Insert: {
          id?: string;
          competition_id: string;
          name: string;
          label: string;
          field_type: SubmissionFieldTypeEnum;
          required?: boolean;
          display_order?: number;
        };
        Update: {
          id?: string;
          competition_id?: string;
          name?: string;
          label?: string;
          field_type?: SubmissionFieldTypeEnum;
          required?: boolean;
          display_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'submission_fields_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
        ];
      };
      submissions: {
        Row: {
          id: string;
          team_id: string;
          competition_id: string;
          github_url: string;
          documentation_path: string;
          custom_fields: Json;
          submitted_at: string;
        };
        Insert: {
          id?: string;
          team_id: string;
          competition_id: string;
          github_url: string;
          documentation_path: string;
          custom_fields?: Json;
          submitted_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string;
          competition_id?: string;
          github_url?: string;
          documentation_path?: string;
          custom_fields?: Json;
          submitted_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'submissions_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'submissions_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: true;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      score_criteria: {
        Row: {
          id: string;
          competition_id: string;
          name: string;
          description: string | null;
          weight: number;
          max_score: number;
          display_order: number;
        };
        Insert: {
          id?: string;
          competition_id: string;
          name: string;
          description?: string | null;
          weight?: number;
          max_score?: number;
          display_order?: number;
        };
        Update: {
          id?: string;
          competition_id?: string;
          name?: string;
          description?: string | null;
          weight?: number;
          max_score?: number;
          display_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'score_criteria_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
        ];
      };
      scores: {
        Row: {
          id: string;
          team_id: string;
          criteria_id: string;
          judge_id: string;
          score: number;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          team_id: string;
          criteria_id: string;
          judge_id: string;
          score: number;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string;
          criteria_id?: string;
          judge_id?: string;
          score?: number;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'scores_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'scores_criteria_id_fkey';
            columns: ['criteria_id'];
            isOneToOne: false;
            referencedRelation: 'score_criteria';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'scores_judge_id_fkey';
            columns: ['judge_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      evaluation_assignments: {
        Row: {
          id: string;
          competition_id: string;
          team_id: string;
          judge_id: string;
          status: EvaluationAssignmentStatusEnum;
          claimed_at: string;
          completed_at: string | null;
          expires_at: string | null;
          feedback: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          competition_id: string;
          team_id: string;
          judge_id: string;
          status: EvaluationAssignmentStatusEnum;
          claimed_at?: string;
          completed_at?: string | null;
          expires_at?: string | null;
          feedback?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          competition_id?: string;
          team_id?: string;
          judge_id?: string;
          status?: EvaluationAssignmentStatusEnum;
          claimed_at?: string;
          completed_at?: string | null;
          expires_at?: string | null;
          feedback?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'evaluation_assignments_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'evaluation_assignments_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'evaluation_assignments_judge_id_fkey';
            columns: ['judge_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      rules: {
        Row: {
          id: string;
          competition_id: string;
          title: string;
          content: string;
          display_order: number;
          published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          competition_id: string;
          title: string;
          content: string;
          display_order?: number;
          published?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          competition_id?: string;
          title?: string;
          content?: string;
          display_order?: number;
          published?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'rules_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
        ];
      };
      announcements: {
        Row: {
          id: string;
          competition_id: string;
          title: string;
          content: string;
          priority: AnnouncementPriorityEnum;
          published: boolean;
          publish_date: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          competition_id: string;
          title: string;
          content: string;
          priority?: AnnouncementPriorityEnum;
          published?: boolean;
          publish_date?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          competition_id?: string;
          title?: string;
          content?: string;
          priority?: AnnouncementPriorityEnum;
          published?: boolean;
          publish_date?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'announcements_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
        ];
      };
      cms_pages: {
        Row: {
          id: string;
          competition_id: string;
          page_key: string;
          content: Json;
          updated_at: string;
        };
        Insert: {
          id?: string;
          competition_id: string;
          page_key: string;
          content?: Json;
          updated_at?: string;
        };
        Update: {
          id?: string;
          competition_id?: string;
          page_key?: string;
          content?: Json;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'cms_pages_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
        ];
      };
      competition_organizers: {
        Row: {
          id: string;
          competition_id: string;
          first_name: string;
          last_name: string;
          role_title: string;
          email: string | null;
          photo_url: string | null;
          bio_markdown: string | null;
          display_order: number;
          published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          competition_id: string;
          first_name: string;
          last_name: string;
          role_title: string;
          email?: string | null;
          photo_url?: string | null;
          bio_markdown?: string | null;
          display_order?: number;
          published?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          competition_id?: string;
          first_name?: string;
          last_name?: string;
          role_title?: string;
          email?: string | null;
          photo_url?: string | null;
          bio_markdown?: string | null;
          display_order?: number;
          published?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'competition_organizers_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
        ];
      };
      feature_flags: {
        Row: {
          id: string;
          competition_id: string;
          key: string;
          enabled: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          competition_id: string;
          key: string;
          enabled?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          competition_id?: string;
          key?: string;
          enabled?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'feature_flags_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_logs: {
        Row: {
          id: string;
          competition_id: string;
          actor_id: string | null;
          action: string;
          entity: string;
          entity_id: string;
          old_value: Json | null;
          new_value: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          competition_id: string;
          actor_id?: string | null;
          action: string;
          entity: string;
          entity_id: string;
          old_value?: Json | null;
          new_value?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          competition_id?: string;
          actor_id?: string | null;
          action?: string;
          entity?: string;
          entity_id?: string;
          old_value?: Json | null;
          new_value?: Json | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_logs_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'audit_logs_actor_id_fkey';
            columns: ['actor_id'];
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
      fn_move_team_member: {
        Args: {
          p_member_id: string;
          p_source_team_id: string;
          p_dest_team_id: string;
        };
        Returns: void;
      };
      fn_add_team_member: {
        Args: {
          p_team_id: string;
          p_full_name: string;
          p_email: string | null;
          p_role_title: string | null;
        };
        Returns: string;
      };
      fn_remove_team_member: {
        Args: {
          p_team_id: string;
          p_member_id: string;
        };
        Returns: void;
      };
      fn_register_team_leader: {
        Args: {
          p_user_id: string;
          p_competition_id: string;
          p_full_name: string;
          p_team_name: string;
        };
        Returns: string;
      };
      fn_claim_submission: {
        Args: {
          p_team_id: string;
        };
        Returns: Json;
      };
      fn_release_submission: {
        Args: {
          p_team_id: string;
        };
        Returns: Json;
      };
    };
    Enums: {
      registration_status: RegistrationStatusEnum;
      team_status: TeamStatusEnum;
      competition_role: CompetitionRoleEnum;
      announcement_priority: AnnouncementPriorityEnum;
      submission_field_type: SubmissionFieldTypeEnum;
      registration_attempt_status: RegistrationAttemptStatusEnum;
      review_mode: ReviewModeEnum;
      evaluation_assignment_status: EvaluationAssignmentStatusEnum;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
