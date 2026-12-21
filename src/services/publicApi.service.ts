import axios from 'axios'
import api from './api'
import { formatResponseJson } from '@/utils/responseJson'

const messageFromBody = (body: unknown): string | undefined => {
  if (typeof body !== 'object' || body === null) return undefined
  const message = (body as { message?: unknown }).message
  return typeof message === 'string' && message ? message : undefined
}

/** GET a public URL and return pretty-printed JSON. Does not render the payload. */
export async function executePublicGet(url: string): Promise<string> {
  try {
    // Overview Execute must send the displayed URL unchanged. Do not add the admin UI `?lang=`.
    const body = await api.get(url, { skipUiLanguage: true })
    return formatResponseJson(body)
  } catch (error) {
    if (axios.isAxiosError(error) && error.response && error.response.data !== undefined && error.response.data !== '') {
      try {
        return formatResponseJson(error.response.data)
      } catch (parseError) {
        const message = messageFromBody(error.response.data)
        if (message) throw new Error(message)
        throw parseError
      }
    }

    throw error
  }
}
