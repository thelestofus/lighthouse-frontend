const FILE_NAME = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i

export function fileNameFrom(contentDisposition: string | null, fallback: string): string {
  const found = contentDisposition ? FILE_NAME.exec(contentDisposition)?.[1] : undefined
  if (!found) return fallback
  try {
    return decodeURIComponent(found)
  } catch {
    return found
  }
}

export function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}
