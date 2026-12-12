import { useId, useState } from 'react'
import { MIN_PERSON_QUERY, usePersonSearch } from '../../../hooks/usePersonSearch'
import { useI18n } from '../../../i18n/useI18n'
import type { UnitPerson } from '../../../services/types/people'
import styles from './Dashboard.module.css'

interface PersonFilterProps {
  onPick: (person: UnitPerson) => void
}

function personLabel(person: UnitPerson): string {
  return [person.name ?? person.id, person.jobTitle, person.businessUnit].filter(Boolean).join(' · ')
}

export function PersonFilter({ onPick }: PersonFilterProps) {
  const { t } = useI18n()
  const id = useId()
  const [query, setQuery] = useState('')
  const results = usePersonSearch(query)
  const searching = query.trim().length >= MIN_PERSON_QUERY
  const pick = (person: UnitPerson) => {
    setQuery('')
    onPick(person)
  }
  return (
    <div className={styles.personFilter}>
      <label htmlFor={id} className={styles.hidden}>
        {t('Person')}
      </label>
      <input id={id} type="search" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('Search a person by name')} className={styles.personInput} />
      {searching && results.phase === 'ready' && (
        <ul className={styles.personResults}>
          {results.data?.map((person) => (
            <li key={person.id}>
              <button type="button" className={styles.personOption} onClick={() => pick(person)}>
                {personLabel(person)}
              </button>
            </li>
          ))}
          {results.data?.length === 0 && <li className={styles.status}>{t('No person matches your search.')}</li>}
        </ul>
      )}
      {searching && results.phase === 'error' && <div role="alert" className={styles.status}>{t('The people search is not available.')}</div>}
    </div>
  )
}
