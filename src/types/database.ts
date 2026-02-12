export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string | null
          avatar_url: string | null
          api_keys: Json | null
          settings: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          display_name?: string | null
          avatar_url?: string | null
          api_keys?: Json | null
          settings?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          display_name?: string | null
          avatar_url?: string | null
          api_keys?: Json | null
          settings?: Json | null
          created_at?: string
          updated_at?: string
        }
      }
      agents: {
        Row: {
          id: string
          user_id: string
          name: string
          description: string | null
          system_prompt: string
          model_config: Json
          tools: Json[]
          reflection_config: Json | null
          optimization_config: Json | null
          is_public: boolean
          version: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          description?: string | null
          system_prompt: string
          model_config: Json
          tools?: Json[]
          reflection_config?: Json | null
          optimization_config?: Json | null
          is_public?: boolean
          version?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          description?: string | null
          system_prompt?: string
          model_config?: Json
          tools?: Json[]
          reflection_config?: Json | null
          optimization_config?: Json | null
          is_public?: boolean
          version?: number
          created_at?: string
          updated_at?: string
        }
      }
      prompt_templates: {
        Row: {
          id: string
          user_id: string
          agent_id: string | null
          name: string
          content: string
          variables: Json[]
          version: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          agent_id?: string | null
          name: string
          content: string
          variables?: Json[]
          version?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          agent_id?: string | null
          name?: string
          content?: string
          variables?: Json[]
          version?: number
          created_at?: string
          updated_at?: string
        }
      }
      executions: {
        Row: {
          id: string
          agent_id: string
          user_id: string
          input: string
          output: string | null
          status: 'pending' | 'running' | 'completed' | 'failed'
          steps: Json[]
          reflection_log: Json | null
          metrics: Json | null
          feedback: number | null
          created_at: string
          completed_at: string | null
        }
        Insert: {
          id?: string
          agent_id: string
          user_id: string
          input: string
          output?: string | null
          status?: 'pending' | 'running' | 'completed' | 'failed'
          steps?: Json[]
          reflection_log?: Json | null
          metrics?: Json | null
          feedback?: number | null
          created_at?: string
          completed_at?: string | null
        }
        Update: {
          id?: string
          agent_id?: string
          user_id?: string
          input?: string
          output?: string | null
          status?: 'pending' | 'running' | 'completed' | 'failed'
          steps?: Json[]
          reflection_log?: Json | null
          metrics?: Json | null
          feedback?: number | null
          created_at?: string
          completed_at?: string | null
        }
      }
      tools: {
        Row: {
          id: string
          user_id: string | null
          name: string
          description: string
          type: 'builtin' | 'plugin' | 'mcp'
          config: Json
          endpoint: string | null
          is_public: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          name: string
          description: string
          type: 'builtin' | 'plugin' | 'mcp'
          config: Json
          endpoint?: string | null
          is_public?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          name?: string
          description?: string
          type?: 'builtin' | 'plugin' | 'mcp'
          config?: Json
          endpoint?: string | null
          is_public?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      usage_stats_daily: {
        Row: {
          id: string
          user_id: string
          agent_id: string | null
          date: string
          metrics: Json
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          agent_id?: string | null
          date: string
          metrics: Json
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          agent_id?: string | null
          date?: string
          metrics?: Json
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      execution_status: 'pending' | 'running' | 'completed' | 'failed'
      tool_type: 'builtin' | 'plugin' | 'mcp'
    }
  }
}

// Helper types
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type InsertTables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert']
export type UpdateTables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update']

// Specific types
export type Profile = Tables<'profiles'>
export type Agent = Tables<'agents'>
export type PromptTemplate = Tables<'prompt_templates'>
export type Execution = Tables<'executions'>
export type Tool = Tables<'tools'>
export type UsageStats = Tables<'usage_stats_daily'>

// Model config type
export interface ModelConfig {
  provider: string
  model: string
  temperature?: number
  maxTokens?: number
  topP?: number
  frequencyPenalty?: number
  presencePenalty?: number
}

// Reflection config type
export interface ReflectionConfig {
  enabled: boolean
  mode: 'auto' | 'on_failure' | 'always'
  maxIterations: number
  qualityThreshold: number
  checkAspects: string[]
  recordTrace: boolean
}

// Execution metrics type
export interface ExecutionMetrics {
  promptTokens: number
  completionTokens: number
  totalTokens: number
  latencyMs: number
  costUsd: number
  qualityScore?: number
}
