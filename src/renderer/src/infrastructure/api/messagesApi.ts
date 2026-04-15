import { apiClient } from '@renderer/config/api'
import { JarvisResponse } from '@renderer/domain/message'

export interface SendMessagePayload {
  content: string
  session_id?: string
}

export async function sendMessage(payload: SendMessagePayload): Promise<JarvisResponse> {
  const { data } = await apiClient.post<JarvisResponse>('/v1/messages', payload)
  return data
}
