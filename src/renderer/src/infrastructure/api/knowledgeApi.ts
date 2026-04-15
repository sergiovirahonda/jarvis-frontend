import { apiClient } from '@renderer/config/api'
import { KnowledgeNode } from '@renderer/domain/knowledge'

export interface KnowledgeSearchPayload {
  query: string
  project_name?: string
  limit?: number
}

export async function listKnowledge(params?: {
  project_id?: string
  limit?: number
}): Promise<KnowledgeNode[]> {
  const { data } = await apiClient.get<KnowledgeNode[]>('/v1/knowledge', {
    params
  })
  return data
}

export async function searchKnowledge(
  payload: KnowledgeSearchPayload
): Promise<KnowledgeNode[]> {
  const { data } = await apiClient.post<KnowledgeNode[]>(
    '/v1/knowledge/search',
    payload
  )
  return data
}

export async function deleteKnowledgeNode(id: string): Promise<void> {
  await apiClient.delete(`/v1/knowledge/${id}`)
}

export interface GraphNode {
  id: string
  content: string
  source: string
  project_id: string | null
  project_name: string | null
  created_at: string
}

export interface GraphEdge {
  source: string
  target: string
  similarity: number
}

export interface KnowledgeGraphData {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export async function getKnowledgeGraph(params?: {
  limit?: number
  similarity_threshold?: number
  edges_per_node?: number
}): Promise<KnowledgeGraphData> {
  const { data } = await apiClient.get<KnowledgeGraphData>(
    '/v1/knowledge/graph',
    { params }
  )
  return data
}
