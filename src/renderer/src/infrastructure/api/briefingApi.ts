import { apiClient } from '@renderer/config/api'

export interface BriefingResponse {
  speak: string
  display: string | null
  created_at: string
}

export async function getBriefing(): Promise<BriefingResponse> {
  const { data } = await apiClient.get<BriefingResponse>('/v1/briefing')
  return data
}
