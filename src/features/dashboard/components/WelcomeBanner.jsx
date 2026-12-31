// Main purpose: Shows the compact welcome header at the top of every dashboard.
// The compact welcome header at the top of the dashboard (all four roles).
//
//   Good morning, Sumaiya                        [quick actions]
//   Dec 16, 2026 · HR
//
// The dashboard's own header wrapper around the shared PageHeader. On phones
// the quick actions move under the greeting.
//   title          the greeting (the page's main heading)
//   documentTitle  the browser tab text, e.g. "Dashboard"
//   meta           text under the title: the date and the role/designation
//   actions        optional quick action buttons
import { PageHeader } from '@/components/PageHeader'

// Render the shared page header with the dashboard greeting details.
// greeting, meta ও quick actions PageHeader-তে পাস করা হয়।
export function WelcomeBanner({ title, documentTitle, meta, actions }) {
  // PageHeader-এই প্যাটার্ন ব্যবহার করে compact header বানায়।
  return <PageHeader title={title} documentTitle={documentTitle} description={meta} actions={actions} />
}
