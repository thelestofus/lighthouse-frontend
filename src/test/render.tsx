import { render } from '@testing-library/react'
import type { RenderResult } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router'
import { loadDictionary } from '../i18n/dictionaries'
import { I18nProvider } from '../i18n/I18nProvider'
import type { Lang } from '../i18n/languages'
import { SessionProvider } from '../session/SessionProvider'
import type { Role } from '../services/session'

interface Options {
  lang?: Lang
  role?: Role
  route?: string
}

export async function renderWithProviders(ui: ReactElement, options: Options = {}): Promise<RenderResult> {
  const { lang = 'en', role, route = '/' } = options
  if (role) window.localStorage.setItem('lighthouse.session', role)
  else window.localStorage.removeItem('lighthouse.session')
  await loadDictionary(lang)
  return render(
    <I18nProvider initialLang={lang}>
      <SessionProvider>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </SessionProvider>
    </I18nProvider>,
  )
}
