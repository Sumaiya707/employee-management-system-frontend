import { CameraIcon, Trash2Icon } from 'lucide-react'
import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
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
import { SegmentedTabs } from '@/components/ui/tabs'
import { ChangePasswordForm } from '@/features/auth/ChangePasswordForm'
import { useSession } from '@/features/auth/useSession'
import { DepartmentHeadBadge, DepartmentHeadName } from '@/features/departments/DepartmentHeadName'
import { EmployeeDocumentsCard } from '@/features/employees/EmployeeDocumentsCard'
import { normalizeError } from '@/lib/apiError'
import { EMPLOYMENT_TYPE_LABELS, GENDER_LABELS, RELIGION_LABELS, formatDate, formatDateTime, fullName, labelFor } from '@/lib/format'
import { ContactForm } from './ContactForm'
import { useGetProfileQuery, useRemovePhotoMutation, useUploadPhotoMutation } from './profileApi'

// The photo rules (the backend checks them again; these give a quick, clear message).
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_PHOTO_BYTES = 2 * 1024 * 1024 // 2 MB

// "Upload photo" / "Change photo": opens the file picker and uploads the chosen image
// as your own profile photo. hasPhoto = a photo exists already (it will be replaced).
function PhotoUploadButton({ hasPhoto }) {
  const [uploadPhoto, uploadState] = useUploadPhotoMutation()
  // The hidden file input; the visible button "clicks" it.
  const fileInputRef = useRef(null)

  async function handleFileChosen(event) {
    const file = event.target.files[0]
    // Empty the input, so choosing the same file again also works.
    event.target.value = ''
    if (!file) {
      return
    }
    if (!PHOTO_TYPES.includes(file.type)) {
      toast.error('Photo not uploaded', { description: 'Please choose a JPG, PNG or WebP image.' })
      return
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error('Photo not uploaded', { description: 'The photo must be at most 2 MB.' })
      return
    }
    try {
      await uploadPhoto(file).unwrap()
      toast.success(hasPhoto ? 'Profile photo replaced' : 'Profile photo uploaded')
    } catch (error) {
      toast.error('Photo not uploaded', { description: normalizeError(error).message })
    }
  }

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

// "Remove photo": asks first, then removes your own photo. Your initials are shown
// afterwards. Only shown when you have a photo.
function PhotoRemoveButton() {
  const [removePhoto, removeState] = useRemovePhotoMutation()
  const [isAsking, setIsAsking] = useState(false)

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

// The photo buttons under / next to your name: upload or change, and remove.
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

// The tabs of the page. The chosen one is in the address (?view=documents).
const TABS = [
  { value: 'details', label: 'My details' },
  { value: 'documents', label: 'Documents' },
  { value: 'account', label: 'Account & password' },
]

export default function ProfilePage() {
  const { can, scope } = useSession()
  const profile = useGetProfileQuery()
  const [searchParams, setSearchParams] = useSearchParams()

  // While loading, or if loading failed, show the page title and, below it,
  // the loading placeholder or the error message.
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

  const { account, employee } = profile.data
  const contact = employee ? employee.emergencyContact || {} : {}

  // Without an employee record there is only the account to show.
  let view = 'account'
  if (employee) {
    view = 'details'
    const viewInAddress = searchParams.get('view')
    if (viewInAddress === 'documents' || viewInAddress === 'account') {
      view = viewInAddress
    }
  }

  return (
    <>
      <PageHeader title="My Personnel Information" />

      {/* Who this is: your photo (or initials), name, email and role. */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <UserAvatar person={account} photoPath="/profile/photo" photoVersion={account.photoUpdatedAt} className="size-20 text-2xl" />
        <div className="min-w-0 flex-1">
          <p className="text-lg font-semibold">{fullName(account)}</p>
          <p className="truncate text-sm text-muted-foreground">{account.email}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant="accent">{account.role ? account.role.name : ''}</Badge>
            {/* currentStatus shows "On leave" automatically during approved leave. */}
            {employee ? <EmploymentStatusBadge status={employee.currentStatus} /> : null}
            {employee ? <DepartmentHeadBadge department={employee.department} employeeId={employee.id} /> : null}
          </div>
        </div>
        {can('profile:update') ? <PhotoActions hasPhoto={Boolean(account.photoUpdatedAt)} /> : null}
      </div>

      {employee ? (
        <SegmentedTabs
          label="Parts of my information"
          className="mb-6"
          options={TABS}
          value={view}
          onChange={(value) => setSearchParams(value === 'details' ? {} : { view: value }, { replace: true })}
        />
      ) : (
        <Alert variant="neutral" className="mb-6">
          Your account is not linked to an employee record, so there are no employment or contact details to show.
        </Alert>
      )}

      {/* Only hidden, not removed, so unsaved changes stay when you look at another tab. */}
      {employee ? (
        <div className={view === 'details' ? 'grid grid-cols-1 items-start gap-6 xl:grid-cols-3' : 'hidden'}>
          <Card className="xl:col-span-2">
            <CardHeader>
              <div>
                <CardTitle>Personal information</CardTitle>
                <CardDescription>{can('profile:update') ? 'Keep this up to date yourself. Only the phone number is required.' : 'Your personal information on file.'}</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {can('profile:update') ? (
                <ContactForm employee={employee} />
              ) : (
                <DetailList
                  items={[
                    { label: 'Phone', value: employee.phone },
                    { label: 'Present address', value: employee.address, wide: true },
                    { label: 'Permanent address', value: employee.permanentAddress, wide: true },
                    { label: 'Emergency contact', value: [contact.name, contact.relationship, contact.phone].filter(Boolean).join(' · ') },
                  ]}
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Employment details</CardTitle>
                <CardDescription>Managed by HR. Contact HR if something is wrong.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <DetailList
                className="xl:grid-cols-1"
                items={[
                  { label: 'Employee ID', value: '#' + employee.employeeCode },
                  { label: 'Department', value: employee.department ? employee.department.name : null },
                  ...(can('departments:view')
                    ? [{ label: 'Department Head', value: <DepartmentHeadName department={employee.department} employeeId={employee.id} /> }]
                    : []),
                  { label: 'Designation', value: employee.designation ? employee.designation.name : null },
                  { label: 'Employment type', value: labelFor(EMPLOYMENT_TYPE_LABELS, employee.employmentType) },
                  { label: 'Joining date', value: formatDate(employee.joiningDate) },
                  { label: 'Gender', value: labelFor(GENDER_LABELS, employee.gender) },
                  // Shown only: the employee cannot change it (HR or the Super Admin does).
                  { label: 'Religion', value: employee.religion ? RELIGION_LABELS[employee.religion] : 'Not set' },
                  { label: 'Date of birth', value: employee.dateOfBirth ? formatDate(employee.dateOfBirth) : null },
                ]}
              />
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Your documents (CV, certificates, employment documents): view and upload.
          Only HR and the Super Admin can delete documents. */}
      {view === 'documents' ? <EmployeeDocumentsCard employeeId={employee.id} canDelete={scope === 'all'} /> : null}

      {view === 'account' ? (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Account</CardTitle>
            </CardHeader>
            <CardContent>
              <DetailList
                items={[
                  { label: 'Login email', value: account.email },
                  { label: 'Role', value: account.role ? account.role.name : null },
                  { label: 'Last login', value: formatDateTime(account.lastLoginAt) },
                  { label: 'Account created', value: formatDate(account.createdAt) },
                ]}
              />
            </CardContent>
          </Card>
          {can('profile:update') ? (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Change password</CardTitle>
                  <CardDescription>Your other signed-in sessions will be logged out.</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <ChangePasswordForm />
              </CardContent>
            </Card>
          ) : null}
        </div>
      ) : null}
    </>
  )
}
