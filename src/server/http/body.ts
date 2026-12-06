export async function readBody(request: Request, maxBodyBytes: number) {
  if (!request.body) return ''
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let size = 0
  let text = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return text + decoder.decode()
      size += value.byteLength
      if (size > maxBodyBytes) return null
      text += decoder.decode(value, { stream: true })
    }
  } finally {
    // Cancel oversized or invalid streams without waiting for the remaining upload.
    void reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
