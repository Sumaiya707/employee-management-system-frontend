// The task pages use the shared PageHeader so their title, spacing and actions
// follow the same page-heading standard as every other main page.
import { PageHeader } from '@/components/PageHeader'

export function TaskPageHeader({ title, description, actions }) {
  return <PageHeader title={title} description={description} actions={actions} />
}
