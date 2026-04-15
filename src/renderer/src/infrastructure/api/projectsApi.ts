import { apiClient } from '@renderer/config/api'
import { JournalEntry, Project } from '@renderer/domain/project'

export async function listProjects(): Promise<Project[]> {
  const { data } = await apiClient.get<Project[]>('/v1/projects')
  return data
}

export async function getProjectJournal(
  projectId: string,
  limit = 10
): Promise<JournalEntry[]> {
  const { data } = await apiClient.get<JournalEntry[]>(
    `/v1/projects/${projectId}/journal`,
    { params: { limit } }
  )
  return data
}
