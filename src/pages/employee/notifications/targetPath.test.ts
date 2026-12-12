import { describe, expect, it } from 'vitest'
import { targetPath } from './targetPath'

describe('targetPath', () => {
  it('sends a request notification to the screen of each role', () => {
    const target = { screen: 'RequestDetail', id: 'REQ-1' }
    expect(targetPath(target, 'Employee')).toBe('/employee/requests/REQ-1')
    expect(targetPath(target, 'Manager')).toBe('/manager/approvals/REQ-1')
    expect(targetPath(target, 'Training')).toBe('/training/approvals/REQ-1')
    expect(targetPath(target, 'Finance')).toBe('/finance/approvals/REQ-1')
  })

  it('falls back to the home of the role when the role has no such screen', () => {
    expect(targetPath({ screen: 'CertificationDetail', id: 'C1' }, 'Training')).toBe('/training/certifications/C1')
    expect(targetPath({ screen: 'CertificationDetail', id: 'C1' }, 'Finance')).toBe('/finance/approvals')
    expect(targetPath({ screen: 'CourseDetail', id: 'C1' }, 'Manager')).toBe('/manager/team')
    expect(targetPath({ screen: 'MyTraining', id: null }, 'Employee')).toBe('/employee/training')
    expect(targetPath({ screen: 'Unknown', id: null }, 'Employee')).toBe('/employee')
  })
})
