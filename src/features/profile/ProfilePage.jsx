
// Main purpose: Logged-in user-এর profile, personal information, employee details, documents এবং account security manage করে।

import { CameraIcon, Trash2Icon } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DetailList } from '@/components/DetailList'
import { PageHeader } from '@/components/PageHeader'
import { ErrorState, LoadingBlock } from '@/components/QueryState'
import { EmploymentStatusBadge } from '@/components/StatusBadges'
import { UserAvatar } from '@/components/UserAvatar'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChangePasswordForm } from '@/features/auth/ChangePasswordForm'
import { useSession } from '@/features/auth/useSession'
import { DepartmentHeadBadge, DepartmentHeadName } from '@/features/departments/DepartmentHeadName'
import { EmployeeDocumentsCard } from '@/features/employees/EmployeeDocumentsCard'
import { normalizeError } from '@/lib/apiError'
import { EMPLOYMENT_TYPE_LABELS, GENDER_LABELS, RELIGION_LABELS, formatDate, formatDateTime, fullName, labelFor } from '@/lib/format'
import { ContactForm } from './ContactForm'
import { useGetProfileQuery, useRemovePhotoMutation, useUploadPhotoMutation } from './profileApi'

// Profile photo upload-এর জন্য allowed image types এবং maximum file size*********************।
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_PHOTO_BYTES = 2 * 1024 * 1024 // 2 MB

// এই component দিয়ে user নিজের profile photo upload বা change করতে পারে *********************।
function PhotoUploadButton({ hasPhoto }) {
  const [uploadPhoto, uploadState] = useUploadPhotoMutation()
  // Hidden file input-এর reference রাখা হয়, যাতে visible button দিয়ে file picker open করা যায়।
  const fileInputRef = useRef(null)

  // Selected photo-এর type এবং size validate করে backend-এ upload করে  ****************************।
  async function handleFileChosen(event) {
    const file = event.target.files[0]
    // একই file আবার select করলেও যেন onChange কাজ করে, তাই input reset করা হয়।
    event.target.value = ''
    if (!file) {
      return
    }
    // JPG, PNG অথবা WebP ছাড়া অন্য image type upload করতে দেয় না*******************।
    if (!PHOTO_TYPES.includes(file.type)) {
      toast.error('Photo not uploaded', { description: 'Please choose a JPG, PNG or WebP image.' })
      return
    }
    // Photo 2 MB-এর বেশি হলে upload বন্ধ করে এবং error message দেখায়**********************।
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error('Photo not uploaded', { description: 'The photo must be at most 2 MB.' })
      return
    }
    try {
      // Photo upload করে; আগে photo থাকলে নতুন photo দিয়ে replace করে******************।
      await uploadPhoto(file).unwrap()
      toast.success(hasPhoto ? 'Profile photo replaced' : 'Profile photo uploaded')
    } catch (error) {
      // Backend থেকে পাওয়া error message user-কে দেখায়।
      toast.error('Photo not uploaded', { description: normalizeError(error).message })
    }
  }

  // Upload চলাকালে button text পরিবর্তন হয়; photo থাকলে Change photo দেখায়*******************।
  let buttonText = 'Upload photo'
  if (uploadState.isLoading) {
    buttonText = 'Uploading…'
  } else if (hasPhoto) {
    buttonText = 'Change photo'
  }

  return (
    <>
      <input ref={fileInputRef} type="file" accept={PHOTO_TYPES.join(',')} className="hidden" onChange={handleFileChosen} />
      <Button variant="outline" size="sm" disabled={uploadState.isLoading} onClick={() => fileInputRef.current.click()}>
        <CameraIcon aria-hidden="true" />
        {buttonText}
      </Button>
    </>
  )
}

// Photo remove করার আগে user-এর কাছ থেকে confirmation নেয়******************।
function PhotoRemoveButton() {
  const [removePhoto, removeState] = useRemovePhotoMutation()
  const [isAsking, setIsAsking] = useState(false)

  // User confirm করলে photo remove করে, dialog close করে এবং result জানায়*******************।
  async function handleConfirm() {
    try {
      await removePhoto().unwrap()
      setIsAsking(false)
      toast.success('Profile photo removed')
    } catch (error) {
      toast.error('Photo not removed', { description: normalizeError(error).message })
    }
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setIsAsking(true)}>
        <Trash2Icon aria-hidden="true" />
        Remove photo
      </Button>
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setIsAsking}
        title="Remove profile photo?"
        description="Are you sure you want to remove your profile photo?"
        confirmText="Remove photo"
        destructive
        isWorking={removeState.isLoading}
        onConfirm={handleConfirm}
      />
    </>
  )
}

// Profile photo upload, change এবং remove করার buttons এক জায়গায় রাখে।*********************
function PhotoActions({ hasPhoto }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex flex-wrap gap-2">
        <PhotoUploadButton hasPhoto={hasPhoto} />
        {hasPhoto ? <PhotoRemoveButton /> : null}
      </div>
      <p className="text-xs text-muted-foreground">JPG, PNG or WebP, at most 2 MB.</p>
    </div>
  )
}

// সব profile section-এর জন্য একই Card layout ব্যবহার করে, যাতে design consistent থাকে************************।
function ProfileSection({ title, description, children }) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

// Main profile card-এর ভেতরে ছোট subsection-এর heading এবং description দেখায়।
function SubsectionHeading({ title, description }) {
  return (
    <div>
      <h3 className="font-display text-[15px] font-semibold tracking-[-0.01em] text-foreground">{title}</h3>
      {description ? <p className="mt-1.5 text-small leading-relaxed text-muted-foreground">{description}</p> : null}
    </div>
  )
}

// সব role-এর জন্য একই Profile page ব্যবহার হয়।
// Linked Employee record না থাকলে employee-specific information দেখানো হয় না।
export default function ProfilePage() {
  const { can, scope } = useSession()
  const profile = useGetProfileQuery()

  // API data load হওয়ার সময় LoadingBlock দেখায়; request fail করলে ErrorState দেখায়*****************।
  if (profile.isLoading || profile.isError) {
    let stateContent
    if (profile.isLoading) {
      stateContent = <LoadingBlock />
    } else {
      stateContent = <ErrorState error={profile.error} onRetry={profile.refetch} />
    }

    return (
      <>
        <PageHeader title="My Personnel Information" />
        {stateContent}
      </>
    )
  }

  // API response থেকে login account এবং linked Employee record-এর data নেওয়া হয়*******************।
  const { account, employee } = profile.data
  // Employee record থাকলে emergency contact ও family data নেওয়া হয়; না থাকলে empty object ব্যবহার হয়।
  const contact = employee ? employee.emergencyContact || {} : {}
  const family = employee ? employee.family || {} : {}
  // Number of children দেওয়া আছে কি না, সেটা check করে।
  const knowsChildren = family.numberOfChildren !== null && family.numberOfChildren !== undefined
  // Family information-এর মধ্যে শুধু available values রাখা হয়*************।
  const familyItems = [
    { label: "Father's name", value: family.fatherName },
    { label: "Mother's name", value: family.motherName },
    { label: "Spouse's name", value: family.spouseName },
    { label: 'Number of children', value: knowsChildren ? String(family.numberOfChildren) : null },
  ].filter((item) => item.value !== null && item.value !== undefined && item.value !== '')

  return (
    <>
      <PageHeader title="My Personnel Information" />

      <div className="flex flex-col gap-5">
        {/* Section 1: User-এর identity, profile photo, contact এবং family information***********। */}
        <ProfileSection title="Profile & Personal Information" description="Your identity, contact details and family information.">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <UserAvatar person={account} photoPath="/profile/photo" photoVersion={account.photoUpdatedAt} className="size-20 text-2xl" />
              <div className="min-w-0 flex-1">
                <p className="text-lg font-semibold">{fullName(account)}</p>
                <p className="truncate text-sm text-muted-foreground">{account.email}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge variant="accent">{account.role ? account.role.name : ''}</Badge>
                  {/* Approved leave থাকলে currentStatus automatically "On leave" দেখায়*************************। */}
                  {employee ? <EmploymentStatusBadge status={employee.currentStatus} /> : null}
                  {employee ? <DepartmentHeadBadge department={employee.department} employeeId={employee.id} /> : null}
                </div>
              </div>
              {/* profile:update permission থাকলেই photo manage করার option দেখায়। */}
              {can('profile:update') ? <PhotoActions hasPhoto={Boolean(account.photoUpdatedAt)} /> : null}
            </div>

            {/* Account-এর সঙ্গে Employee record linked না থাকলে এই message দেখায়*********************। */}
            {!employee ? (
              <Alert variant="neutral">
                Your account is not linked to an employee record, so there are no employment or contact details to show.
              </Alert>
            ) : null}

            {/* Employee record থাকলে permission অনুযায়ী contact edit form অথবা read-only details দেখায়*****************। */}
            {employee ? (
              <div className="border-t border-border/80 pt-5">
                {can('profile:update') ? (
                  <ContactForm employee={employee} />
                ) : (
                  <DetailList
                    items={[
                      { label: 'Phone', value: employee.phone },
                      { label: 'Present address', value: employee.address, wide: true },
                      { label: 'Permanent address', value: employee.permanentAddress, wide: true },
                      { label: 'Emergency contact', value: [contact.name, contact.relationship, contact.phone].filter(Boolean).join(' · '), wide: true },
                      ...familyItems,
                    ]}
                  />
                )}
              </div>
            ) : null}
          </div>
        </ProfileSection>

        {/* Section 2: Employee-এর job details এবং uploaded documents দেখায়**********************। */}
        {employee ? (
          <ProfileSection title="Employment & Documents" description="Managed by HR. Contact HR if something is wrong.">
            <div className="flex flex-col gap-5">
              <DetailList
                className="sm:grid-cols-2 xl:grid-cols-3"
                items={[
                  { label: 'Employee ID', value: '#' + employee.employeeCode },
                  { label: 'Department', value: employee.department ? employee.department.name : null },
                  // departments:view permission থাকলে Department Head-এর নামও দেখায়।
                  ...(can('departments:view')
                    ? [{ label: 'Department Head', value: <DepartmentHeadName department={employee.department} employeeId={employee.id} /> }]
                    : []),
                  { label: 'Designation', value: employee.designation ? employee.designation.name : null },
                  { label: 'Employment type', value: labelFor(EMPLOYMENT_TYPE_LABELS, employee.employmentType) },
                  { label: 'Joining date', value: formatDate(employee.joiningDate) },
                  { label: 'Gender', value: labelFor(GENDER_LABELS, employee.gender) },
                  // Religion employee নিজে change করতে পারে না; HR অথবা Super Admin manage করে।
                  { label: 'Religion', value: employee.religion ? RELIGION_LABELS[employee.religion] : 'Not set' },
                  { label: 'Date of birth', value: employee.dateOfBirth ? formatDate(employee.dateOfBirth) : null },
                ]}
              />

              <div className="flex flex-col gap-4 border-t border-border/80 pt-5">
                <SubsectionHeading
                  title="Documents"
                  description="CV, certificates and employment documents. PDF, JPG or PNG, at most 10 MB each. Identity documents are not collected."
                />
                {/* Employee-এর uploaded documents দেখায়; scope all হলে delete করার permission থাকে। */}
                <EmployeeDocumentsCard employeeId={employee.id} canDelete={scope === 'all'} embedded />
              </div>
            </div>
          </ProfileSection>
        ) : null}

        {/* Section 3: Login account information এবং password change option****************। */}
        <ProfileSection title="Account & Security" description="Your sign-in account and password.">
          <div className="flex flex-col gap-5">
            <DetailList
              items={[
                { label: 'Login email', value: account.email },
                { label: 'Role', value: account.role ? account.role.name : null },
                { label: 'Last login', value: formatDateTime(account.lastLoginAt) },
                { label: 'Account created', value: formatDate(account.createdAt) },
              ]}
            />

            {can('profile:update') ? (
              <div className="flex flex-col gap-4 border-t border-border/80 pt-5">
                {/* Password change করলে অন্য signed-in sessions logout হয়ে যায়***************************। */}
                <SubsectionHeading title="Change Password" description="Your other signed-in sessions will be logged out." />
                <ChangePasswordForm />
              </div>
            ) : null}
          </div>
        </ProfileSection>
      </div>
    </>
  )
}
