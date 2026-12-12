import type { Proposal } from '../components/Assistant/AskTurn'
import { ReminderProposal } from '../pages/manager/ReminderProposal'
import type { Role } from '../services/session'

export const ASSISTANT_PROPOSALS: Partial<Record<Role, Proposal>> = {
  Manager: (reply) => reply.reminder && <ReminderProposal key={reply.reminder.message} draft={reply.reminder} />,
}
