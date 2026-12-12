import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getCertificationDetail } from './certification-detail'
import { downloadEvidence, getCertifications, registerCertification } from './certifications'

const certification = {
  id: 'CRT-1',
  person: 'Adriana Esteves',
  name: 'Cert one',
  issuer: 'Issuer',
  obtainedDate: '2026-01-10',
  expirationDate: '2026-12-01',
  roleRelevant: true,
  costEur: 0,
  state: 'PENDING_VALIDATION',
  evidenceReference: null,
  hasEvidenceFile: true,
  evidenceFileName: 'evidence.txt',
  renewsCertificationId: 'CRT-0',
  decidedAt: null,
  createdAt: '2026-12-02T10:00:00Z',
}

function json(body: unknown, status = 200): Response {
  const type = status === 200 ? 'application/json' : 'application/problem+json'
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': type } })
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-10T12:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('certifications in api mode', () => {
  it('maps the list with the days since expiry', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json({ items: [certification] }))))
    const data = await getCertifications()
    expect(data.owner).toBe('Adriana Esteves')
    expect(data.certificates[0]).toMatchObject({ id: 'CRT-1', state: 'Pending', validationLabel: 'Pending validation', daysSinceExpiry: 9, evidenceRef: 'evidence.txt', expiresOn: '2026-12-01' })
  })

  it('maps the detail with its history and renewal link', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json({ ...certification, state: 'VALIDATED', decidedAt: '2026-12-03T10:00:00Z' }))))
    const detail = await getCertificationDetail('CRT-1')
    expect(detail?.renews).toBe('CRT-0')
    expect(detail?.evidenceNote).toBe('Evidence file attached')
    expect(detail?.history.map((event) => event.what)).toEqual(['Certificate validated', 'Certificate registered'])
    expect(detail?.warningWindowStartsOn).toBe('2026-10-02')
  })

  it('returns null when the certificate is not found', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json({ status: 404 }, 404))))
    expect(await getCertificationDetail('CRT-X')).toBeNull()
  })

  it('posts the multipart form with the evidence and the key', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json({ id: 'CRT-2' }, 201)))
    vi.stubGlobal('fetch', fetchMock)
    const file = new File(['abc'], 'evidence.txt', { type: 'text/plain' })
    await registerCertification({ name: 'N', issuer: 'I', obtainedDate: '2026-01-01', expirationDate: '2027-01-01', roleRelevant: true, renewsCertificationId: null }, file, 'key-12345')
    const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const form = init.body as FormData
    expect(path).toBe('/api/learning/certifications')
    expect(init.headers).toMatchObject({ 'Idempotency-Key': 'key-12345' })
    expect(form.get('name')).toBe('N')
    expect(form.get('roleRelevant')).toBe('true')
    expect((form.get('evidence') as File).name).toBe('evidence.txt')
  })

  it('raises the 413 of a file above the limit', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json({ status: 413 }, 413))))
    const file = new File(['abc'], 'evidence.txt')
    await expect(registerCertification({ name: 'N', issuer: 'I', obtainedDate: '2026-01-01', expirationDate: '2027-01-01', roleRelevant: true, renewsCertificationId: null }, file, 'key-12345')).rejects.toMatchObject({ kind: 'tooLarge' })
  })

  it('downloads the evidence as a blob', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('abc'))))
    expect(await (await downloadEvidence('CRT-1'))?.text()).toBe('abc')
  })
})
