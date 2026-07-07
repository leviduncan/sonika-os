/**
 * Database types for Sonika OS (PLAN.md §4).
 * Hand-written to match supabase/migrations. Shaped like the Supabase CLI's
 * generated output (Row / Insert / Update) so the typed client just works.
 * If you adopt the Supabase CLI later, regenerate with:
 *   npx supabase gen types typescript --linked > src/lib/database.types.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type MetricStatus = "on" | "watch" | "off";
export type GoalHorizon = "week" | "month" | "quarter";
export type Persona = "bryce" | "michelle" | "stacy";
export type Priority = "high" | "medium" | "low";
export type RecommendationStatus = "new" | "tracked" | "dismissed";
export type RecommendationSource = "weekly_brief" | "ask" | "pushed_from_chat";
export type DecisionPriority = "off" | "watch" | "on";
export type DecisionStatus = "open" | "solved";
export type IntelCategory = "competitors" | "x_signals" | "top_comments" | "trends";
export type MessageRole = "user" | "assistant";

export interface Database {
  public: {
    Tables: {
      metrics: {
        Row: {
          id: string;
          created_at: string;
          key: string;
          label: string;
          value: number;
          target: number;
          unit: string;
          status: MetricStatus;
          hero: boolean;
          sort_order: number;
        };
        Insert: {
          id?: string;
          created_at?: string;
          key: string;
          label: string;
          value?: number;
          target?: number;
          unit?: string;
          status?: MetricStatus;
          hero?: boolean;
          sort_order?: number;
        };
        Update: Partial<Database["public"]["Tables"]["metrics"]["Insert"]>;
        Relationships: [];
      };
      goals: {
        Row: {
          id: string;
          created_at: string;
          horizon: GoalHorizon;
          text: string;
          done: boolean;
          sort_order: number;
        };
        Insert: {
          id?: string;
          created_at?: string;
          horizon: GoalHorizon;
          text: string;
          done?: boolean;
          sort_order?: number;
        };
        Update: Partial<Database["public"]["Tables"]["goals"]["Insert"]>;
        Relationships: [];
      };
      recommendations: {
        Row: {
          id: string;
          created_at: string;
          persona: Persona;
          body: string;
          priority: Priority | null;
          rationale: string | null;
          suggested_action: string | null;
          status: RecommendationStatus;
          source: RecommendationSource | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          persona: Persona;
          body: string;
          priority?: Priority | null;
          rationale?: string | null;
          suggested_action?: string | null;
          status?: RecommendationStatus;
          source?: RecommendationSource | null;
        };
        Update: Partial<Database["public"]["Tables"]["recommendations"]["Insert"]>;
        Relationships: [];
      };
      decisions: {
        Row: {
          id: string;
          created_at: string;
          title: string;
          note: string | null;
          priority: DecisionPriority;
          status: DecisionStatus;
          sort_order: number;
        };
        Insert: {
          id?: string;
          created_at?: string;
          title: string;
          note?: string | null;
          priority?: DecisionPriority;
          status?: DecisionStatus;
          sort_order?: number;
        };
        Update: Partial<Database["public"]["Tables"]["decisions"]["Insert"]>;
        Relationships: [];
      };
      intel: {
        Row: {
          id: string;
          created_at: string;
          category: IntelCategory;
          source: string | null;
          body: string;
          tag: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          category: IntelCategory;
          source?: string | null;
          body: string;
          tag?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["intel"]["Insert"]>;
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          created_at: string;
          persona: Persona;
          role: MessageRole;
          content: string;
          thread_id: string;
        };
        Insert: {
          id?: string;
          created_at?: string;
          persona: Persona;
          role: MessageRole;
          content: string;
          thread_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["messages"]["Insert"]>;
        Relationships: [];
      };
      settings: {
        Row: {
          id: string;
          created_at: string;
          key: string;
          value: string;
        };
        Insert: {
          id?: string;
          created_at?: string;
          key: string;
          value?: string;
        };
        Update: Partial<Database["public"]["Tables"]["settings"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
}

/* Convenience row aliases for app code. */
export type Metric = Database["public"]["Tables"]["metrics"]["Row"];
export type Goal = Database["public"]["Tables"]["goals"]["Row"];
export type Recommendation = Database["public"]["Tables"]["recommendations"]["Row"];
export type Decision = Database["public"]["Tables"]["decisions"]["Row"];
export type Intel = Database["public"]["Tables"]["intel"]["Row"];
export type Message = Database["public"]["Tables"]["messages"]["Row"];
export type Setting = Database["public"]["Tables"]["settings"]["Row"];
