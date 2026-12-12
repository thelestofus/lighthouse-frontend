import { useState } from 'react'
import type { FormEvent } from 'react'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { StaticTable } from '../../components/DataTable/StaticTable'
import { Drawer } from '../../components/Drawer/Drawer'
import { TextField } from '../../components/Form/TextField'
import { Icon } from '../../components/Icon/Icon'
import { Stack, VisuallyHidden } from '../../components/Layout/Blocks'
import { TableSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { Tag } from '../../components/Tag/Tag'
import { OkMessage } from '../../components/Toast/OkMessage'
import { useResource } from '../../hooks/useResource'
import { useI18n } from '../../i18n/useI18n'
import { temporaryPassword } from '../../lib/temporaryPassword'
import { accounts, adminError, changeAccount, createAccount } from '../../services/administration'
import type { Account } from '../../services/administration'
import { roleOf, RoleChoice, Switch } from './AdminParts'
import { AdminView } from './AdminView'
import styles from './Admin.module.css'

const PAGE_SIZE = 20

type Target = Account | 'new' | null

function initials(username: string): string {
  return username.split(/[._\s-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
}

function AccountCell({ account }: { account: Account }) {
  const { t } = useI18n()
  return (
    <div className={styles.person}>
      <span aria-hidden="true" className={styles.avatar}>{initials(account.username)}</span>
      <div>
        <div className={styles.personName}>{account.username}{account.self && <Tag>{t('You')}</Tag>}</div>
        <div className={styles.muted}>{account.email}</div>
      </div>
    </div>
  )
}

function NewAccountFields() {
  const { t } = useI18n()
  const [password, setPassword] = useState(() => temporaryPassword())
  return (
    <>
      <div className={styles.fieldGrid}>
        <TextField name="firstName" label={t('First name')} required maxLength={100} autoComplete="off" />
        <TextField name="lastName" label={t('Last name')} required maxLength={100} autoComplete="off" />
        <TextField name="username" label={t('Username')} required maxLength={100} autoComplete="off" spellCheck={false} />
        <TextField name="email" label={t('Email')} type="email" required maxLength={254} autoComplete="off" />
      </div>
      <div className={styles.passwordRow}>
        <TextField name="temporaryPassword" label={t('Temporary password')} value={password} onChange={(event) => setPassword(event.target.value)}
          minLength={12} maxLength={256} required autoComplete="new-password" spellCheck={false}
          note={t('At least 12 characters. The person changes it at the first sign-in.')} />
        <Button kind="out" onClick={() => setPassword(temporaryPassword())}>{t('Generate')}</Button>
      </div>
    </>
  )
}

function AccountForm({ account, onCancel, onSaved }: { account?: Account; onCancel: () => void; onSaved: (message: string) => void }) {
  const { t } = useI18n()
  const [role, setRole] = useState(account?.roles[0] ?? 'employee')
  const [enabled, setEnabled] = useState(account?.enabled ?? true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    form.set('role', role)
    setBusy(true)
    setError('')
    try {
      if (account) await changeAccount(account.id, role, enabled)
      else await createAccount(form)
      onSaved(account ? t('Changes saved for {0}.', account.username) : t('Account created.'))
    } catch (failure) {
      setError(adminError(failure))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className={styles.form} onSubmit={submit}>
      {account ? <p className={styles.muted}>{account.email}</p> : <p className={styles.muted}>{t('The account is created in Keycloak and starts active.')}</p>}
      {!account && <NewAccountFields />}
      <RoleChoice value={role} onChange={setRole} />
      {account && (
        <div className={styles.boxedRow}>
          <div>
            <div id="account-active" className={styles.strong}>{t('Active account')}</div>
            <div className={styles.muted}>{t('An inactive account cannot sign in. Its records stay.')}</div>
          </div>
          <Switch checked={enabled} onChange={setEnabled} labelledBy="account-active" />
        </div>
      )}
      {error && <p role="alert" className={styles.alert}>{t(error)}</p>}
      <div className={styles.formFooter}>
        <Button kind="out" onClick={onCancel} disabled={busy}>{t('Cancel')}</Button>
        <Button type="submit" busy={busy}>{t(account ? 'Save' : 'Create account')}</Button>
      </div>
    </form>
  )
}

function AccountDrawer({ target, onClose, onSaved }: { target: Target; onClose: () => void; onSaved: (message: string) => void }) {
  const { t } = useI18n()
  const account = target === 'new' || target === null ? undefined : target
  const title = target === 'new' ? t('Create account') : account?.username ?? ''
  return (
    <Drawer open={target !== null} onClose={onClose} title={title}>
      {target !== null && <AccountForm key={account?.id ?? 'new'} account={account} onCancel={onClose} onSaved={onSaved} />}
    </Drawer>
  )
}

function AccountRows({ users, onEdit }: { users: readonly Account[]; onEdit: (account: Account) => void }) {
  const { t } = useI18n()
  const columns = [
    { label: t('User') },
    { label: t('Role') },
    { label: t('Status') },
    { label: <VisuallyHidden>{t('Actions')}</VisuallyHidden>, align: 'right' as const },
  ]
  const rows = users.map((account) => {
    const role = roleOf(account.roles[0] ?? '')
    return [
      <AccountCell key="user" account={account} />,
      <Tag key="role">{role ? t(role) : account.roles.join(', ')}</Tag>,
      <StateBadge key="status" state={account.enabled ? 'Active' : 'Inactive'} />,
      <div key="actions" className={styles.end}>
        {account.self
          ? <span className={styles.muted}>{t('Your account')}</span>
          : <Button kind="out" size="sm" aria-label={t('Edit {0}', account.username)} onClick={() => onEdit(account)}>{t('Edit')}</Button>}
      </div>,
    ]
  })
  return <StaticTable columns={columns} rows={rows} minWidth={720} variant="plain" />
}

function Directory({ target, setTarget }: { target: Target; setTarget: (target: Target) => void }) {
  const { t } = useI18n()
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [offset, setOffset] = useState(0)
  const [saved, setSaved] = useState('')
  const resource = useResource(() => accounts(query, offset), JSON.stringify([query, offset]))
  function done(message: string) {
    setTarget(null)
    setSaved(message)
    resource.reload()
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setQuery(search.trim())
    setOffset(0)
  }
  const users = resource.data?.users
  return (
    <Stack gap={24}>
      {saved && <OkMessage>{saved} {t('Recorded in the audit log.')}</OkMessage>}
      <form role="search" className={styles.toolbar} onSubmit={submit}>
        <div className={styles.toolbarField}>
          <TextField type="search" label={t('Search users')} hiddenLabel placeholder={t('Search by username or email')}
            value={search} maxLength={100} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <Button type="submit" kind="out"><Icon name="search" />{t('Search')}</Button>
      </form>
      {resource.phase === 'error' && <ErrorState onRetry={resource.reload} />}
      {!resource.data && resource.phase !== 'error' && <Skeleton><TableSkeleton /></Skeleton>}
      {users && users.length > 0 && <AccountRows users={users} onEdit={(account) => { setSaved(''); setTarget(account) }} />}
      {users?.length === 0 && <p className={styles.muted}>{t('No users found.')}</p>}
      {users && (
        <div className={styles.pager}>
          <span>{t('Page {0} · {1} per page', offset / PAGE_SIZE + 1, PAGE_SIZE)}</span>
          <div className={styles.pagerButtons}>
            <Button kind="out" size="sm" disabled={offset === 0} onClick={() => setOffset(offset - PAGE_SIZE)}>{t('Previous')}</Button>
            <Button kind="out" size="sm" disabled={!resource.data?.hasNext} onClick={() => setOffset(offset + PAGE_SIZE)}>{t('Next')}</Button>
          </div>
        </div>
      )}
      <AccountDrawer target={target} onClose={() => setTarget(null)} onSaved={done} />
    </Stack>
  )
}

export default function Users() {
  const { t } = useI18n()
  const [target, setTarget] = useState<Target>(null)
  const create = <Button onClick={() => setTarget('new')}><Icon name="plus" />{t('Create account')}</Button>
  return (
    <AdminView title="Users" subtitle="Accounts that sign in to Lighthouse and the role of each one." actions={create}>
      <Directory target={target} setTarget={setTarget} />
    </AdminView>
  )
}
