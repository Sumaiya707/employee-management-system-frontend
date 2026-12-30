// Main purpose: Wraps the shared page header for task pages.
// The task pages use the shared PageHeader so their title, spacing and actions
// follow the same page-heading standard as every other main page.
import { PageHeader } from '@/components/PageHeader'

// Passes the task page heading details to the shared PageHeader.
export function TaskPageHeader({ title, description, actions }) {
  return <PageHeader title={title} description={description} actions={actions} />
}
