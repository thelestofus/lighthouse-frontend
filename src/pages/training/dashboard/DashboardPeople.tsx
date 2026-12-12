import { Button } from '../../../components/Button/Button'
import { useI18n } from '../../../i18n/useI18n'
import { PeopleSection } from '../people/PeopleSection'
import type { DashboardPeople as DashboardPeopleModel } from './useDashboardPeople'

export function DashboardPeople({ people }: { people: DashboardPeopleModel }) {
  const { t } = useI18n()
  if (!people.open) return null
  return (
    <PeopleSection
      anchorRef={people.anchorRef}
      people={people.people}
      model={people.model}
      minWidth={860}
      caption={t('People')}
      note={t('Active people in the selected scope. Select a person for their mandatory trainings and where each deadline comes from.')}
      emptyText={t('No active people in the selected scope.')}
      actions={
        <Button kind="out" size="sm" onClick={people.close}>
          {t('Close')}
        </Button>
      }
    />
  )
}
