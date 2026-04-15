export interface Project {
  id: string
  name: string
  description: string | null
  path: string | null
  tech_stack: string | null
  status: string
  created_at: string
}

export interface JournalEntry {
  id: string
  project_id: string | null
  summary: string
  status: string
  next_steps: string | null
  created_at: string
}
