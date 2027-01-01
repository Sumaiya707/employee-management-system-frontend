// Main purpose: প্রতিটি page-এর heading দেখায় এবং Chrome tab-এর title সেট করে।

import { useEffect } from 'react'
import { pageTitle } from '@/config/brand'

// ********** PAGE HEADER: Page-এর heading, description, badges ও actions দেখায় *******************

export function PageHeader({ title, documentTitle, description, actions, avatar, badges, children }) {
  // Browser tab-এ কী title দেখাবে তা নির্ধারণ করে******************************************।
  // আলাদা documentTitle না দিলে page-এর title ব্যবহার করে।
  const tabTitle = documentTitle || title

  // ********** BROWSER TAB TITLE: Chrome tab-এর title update করে *******************

  useEffect(() => {
    // Brand name-এর সঙ্গে current page title যোগ করে browser tab-এ দেখায়।
    document.title = pageTitle(tabTitle)
  }, [tabTitle])

  // ********** HEADING CONTENT: Page-এর heading, description ও badges তৈরি করে *****************

  const heading = (
    <>
      {/* Page-এর মূল heading দেখায়। */}
      <h1 className="page-title">{title}</h1>

      {/* Description দেওয়া থাকলে heading-এর নিচে দেখায়। */}
      {description ? <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">{description}</p> : null}

      {/* Badges দেওয়া থাকলে description-এর নিচে দেখায়। */}
      {badges ? <div className="mt-3 flex flex-wrap items-center gap-2">{badges}</div> : null}
    </>
  )

  // ********** PAGE HEADER UI: Heading, avatar এবং actions page-এ দেখায় **********

  return (
    <div className="mb-5">
      {/* Heading-এর উপরে extra content থাকলে দেখায়। */}
      {children ? <div>{children}</div> : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {avatar ? (
            // Avatar-এর পাশে page heading দেখায়।
            <div className="flex items-center gap-4">
              {avatar}
              <div className="min-w-0">{heading}</div>
            </div>
          ) : (
            // Avatar না থাকলে শুধু heading দেখায়।
            heading
          )}
        </div>

        {/* Page-এর action buttons থাকলে heading-এর পাশে দেখায়। */}
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">{actions}</div> : null}
      </div>
    </div>
  )
}
