export interface KnowledgeNode {
  id: string
  content: string
  source: 'conversation' | 'web_search' | 'manual_note' | 'engineering_prompt'
  project_id: string | null
  created_at: string
}
