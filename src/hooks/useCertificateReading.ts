import { useCallback, useRef, useState } from 'react'
import { useI18n } from '../i18n/useI18n'
import { fromIsoDate } from '../lib/dayMonthYear'
import { dataSource } from '../services/client'
import { readCertificate } from '../services/insights'

export interface CertificateSuggestion {
  name: string
  issuer: string
  obtained: string
  expires: string
}

function suggestionOf(reading: Awaited<ReturnType<typeof readCertificate>>): CertificateSuggestion | null {
  const suggestion = {
    name: reading.name?.trim() ?? '',
    issuer: reading.issuer?.trim() ?? '',
    obtained: reading.obtained ? fromIsoDate(reading.obtained) : '',
    expires: reading.expires ? fromIsoDate(reading.expires) : '',
  }
  return Object.values(suggestion).some((value) => value !== '') ? suggestion : null
}

export function useCertificateReading() {
  const { lang } = useI18n()
  const [reading, setReading] = useState(false)
  const latest = useRef(0)

  const read = useCallback(
    async (file: File): Promise<CertificateSuggestion | null> => {
      if (dataSource() !== 'api') return null
      latest.current += 1
      const ticket = latest.current
      setReading(true)
      try {
        const suggestion = suggestionOf(await readCertificate(file, lang))
        return ticket === latest.current ? suggestion : null
      } catch {
        return null
      } finally {
        if (ticket === latest.current) setReading(false)
      }
    },
    [lang],
  )

  const cancel = useCallback(() => {
    latest.current += 1
    setReading(false)
  }, [])

  return { reading, read, cancel }
}
