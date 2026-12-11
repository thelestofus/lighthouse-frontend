import { RouterProvider } from 'react-router/dom'
import { I18nProvider } from './i18n/I18nProvider'
import { SessionProvider } from './session/SessionProvider'
import { createAppRouter } from './app/routes'

const router = createAppRouter()

export default function App() {
  return (
    <I18nProvider>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
    </I18nProvider>
  )
}
