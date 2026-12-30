// Main purpose: Renders the login page and handles sign-in validation and requests.

import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlertIcon, InfoIcon, Loader2Icon, WifiOffIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useDispatch } from 'react-redux'
import { z } from 'zod'
import { fetchHealth } from '@/api/health'
import workplaceImage from '@/assets/login-workplace-new.jpg'
import { BrandMark } from '@/components/BrandMark'
import { FormField } from '@/components/FormField'
import { PasswordInput } from '@/components/PasswordInput'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { BRAND, pageTitle } from '@/config/brand'
import { useLoginMutation } from '@/features/auth/authApi'
import { clearNotice } from '@/features/auth/authSlice'
import { useSession } from '@/features/auth/useSession'
import { applyFieldErrors, normalizeError } from '@/lib/apiError'
import { fieldA11y } from '@/lib/form'

// Defines the validation rules for the login form.
// These rules are similar to the backend's loginSchema.
const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').max(254, 'Email is too long').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(128, 'Password is too long'),
})

// Checks whether the backend server is reachable.
function useBackendReachable() {                   //Custom HOOK to check backend reachability.
  const [reachable, setReachable] = useState(true) //stores backend reachability status. true means reachable. false means unreachable.

  useEffect(() => {                               // Checks if the server is working when the login page opens.
    const controller = new AbortController()      // Creates a controller to stop the request.

    // Sends a request to the health API to check the backend connection.
    fetchHealth(controller.signal)               // Asks the server if it is working.
      .then(() => setReachable(true))            // If the server replies, sets true.
      .catch((error) => {
        if (error.name !== 'AbortError') setReachable(false) // If the server does not reply, sets false
      })

    return () => controller.abort() // Stops the request when the page is closed.
  }, [])

  return reachable
}

export default function LoginPage() {              //Displays the login pages and handles the login form submission.
  // Gets Redux dispatch to send actions to the Redux store.
  const dispatch = useDispatch() //allows sending actions to REDUX store. useDispatch() হলো React-Redux-এর একটি built-in Hook.Redux-এ Action পাঠানোর function আনে।

  // Gets any notification message from the current session.
  const { notice } = useSession()

  // Gets the login function and checks if login is still running.
  const [login, { isLoading }] = useLoginMutation()  //useLoginMutation হলো Login Request পাঠানোর Hook

  // Stores and updates the login error message.
  const [formError, setFormError] = useState(null)
  const reachable = useBackendReachable()

  // Connects React Hook Form with the Zod validation rules.
  const {
    register,  //inputs for registering form fields. 
    handleSubmit,
    setError,    //sets error messages for form fields.
    formState: { errors },  //contain validation errors for form fields
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } }) 

  // Sets the browser tab title to 'Log in'.
  useEffect(() => {
    document.title = pageTitle('Log in')
  }, []) 

  // Handles the login form submission.
  async function onSubmit(values) {              // Runs after the form passes validation.
    // Clears previous errors and notification messages.
    setFormError(null)
    dispatch(clearNotice())

    try {
      // Sends the normalized email and password to the login API.
      // On success, the backend sets the HttpOnly cookie and returns user information.
      //login() Request পাঠায় //unwrap() তার Success বা Error সামলায়, Login সফল হয়েছে নাকি ব্যর্থ হয়েছে।

      await login({ email: values.email.trim().toLowerCase(), password: values.password }).unwrap()// Sends the employee's email and password to the backend.
    } catch (error) {
      //If login fails, it catches the error and prepares to show a proper message.
      const problem = normalizeError(error)

      // Displays validation errors under the related Email or PASSWORD field.
      const shown = applyFieldErrors(problem.fieldErrors, setError, ['email', 'password'])

      // Displays a general error if there is no field-specific error.
      if (!shown) setFormError(problem.message)
    }
  }

  // Displays the login page layout.
  return (
    <div className="grid min-h-svh bg-card lg:grid-cols-2">
      {/* Left section: workplace photograph and company branding. */}
      <section className="relative hidden overflow-hidden bg-[#050505] lg:block dark:bg-[#0b1713]" aria-label={BRAND.name}>
        <img src={workplaceImage} alt="" className="absolute inset-0 size-full object-cover object-[center_45%]" />  {/*display workplace image as background */}
        <div aria-hidden="true" className="absolute inset-0 bg-[#050505]/60 dark:bg-[#07120f]/60" />  {/*add a dark overlay to image*/}
        <div className="relative flex h-full items-center justify-center px-12 xl:px-20">  
          <div className="w-full max-w-md"> 
            <BrandMark inverted showDescription />
            <h1 className="mt-10 text-[32px] leading-[1.15] font-semibold tracking-tight text-balance text-[#F4F4F1] xl:text-[37px] dark:text-[#f4f1e8]">{BRAND.loginHeadline}</h1>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-[#F4F4F1]/80 dark:text-[#f4f1e8]/80">{BRAND.loginText}</p>
            <div className="mt-10 h-px w-16 bg-[#F4F4F1]/40 dark:bg-[#f4f1e8]/40" aria-hidden="true" />
          </div>
        </div>
      </section>

      {/* Right section: login form and account information. */}
      <section className="flex min-h-svh flex-col">     
        <div className="flex items-center justify-between px-6 py-5 sm:px-10">
          <div className="lg:invisible">
            <BrandMark />
          </div>
          <ThemeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center px-6 pb-10 sm:px-10"> {/*keep the login form centered*/}
          <div className="w-full max-w-sm">
            <h2 className="text-2xl font-semibold tracking-tight">Welcome back</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">Log in with your work email and password.</p>

            {/* Displays session notices, backend warnings and login errors. */}
            <div className="mt-6 flex flex-col gap-3" aria-live="polite"> 
              {notice && !formError ? (        
                <Alert variant="info">
                  <InfoIcon aria-hidden="true" />
                  <span>{notice}</span>
                </Alert>
              ) : null}
              {!reachable && !formError ? (
                <Alert variant="warning">
                  <WifiOffIcon aria-hidden="true" />
                  <span>The server cannot be reached right now. Logging in will not work until it is back.</span>
                </Alert>
              ) : null}
              {formError ? (
                <Alert variant="danger">
                  <CircleAlertIcon aria-hidden="true" />
                  <span>{formError}</span>
                </Alert>
              ) : null}
            </div>

            {/* Validates the form and calls onSubmit when the user submits it. */}
            {/* Employee enters email and password and submits the form. */}
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 flex flex-col gap-4">
               {/* Email field: shows the email label and error message. */}
              <FormField id="email" label="Email" error={errors.email && errors.email.message}>
                 {/* Employee types their email here. */}
                <Input
                  type="email"
                  autoComplete="username"
                  inputMode="email"
                  placeholder="name@company.com"
                  className="h-10"
                  autoFocus
                  {...fieldA11y('email', errors.email)}
                  {...register('email')}
                />
              </FormField>
              {/* Shows the password label and its error message. */}
              <FormField id="password" label="Password" error={errors.password && errors.password.message}>
                {/* Employee enters their password here. */}
                <PasswordInput
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="h-10"
                  {...fieldA11y('password', errors.password)}
                  {...register('password')}
                />
              </FormField>

              {/* Disables the button and shows a loading icon while login is processing. */}
              <Button type="submit" size="lg" className="mt-2 w-full" disabled={isLoading}>
                {isLoading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
                {isLoading ? 'Logging in…' : 'Log in'}
              </Button>
            </form>

            {/* Displays the company support information. */}
            <p className="mt-8 border-t pt-5 text-center text-[13px] text-muted-foreground">{BRAND.supportText}</p>
          </div>
        </div>

        {/* Displays the company name and description at the bottom of the page. */}
        <p className="px-6 pb-6 text-center text-xs text-muted-foreground sm:px-10">
          {BRAND.name} · {BRAND.description}
        </p>
      </section>
    </div>
  )
}
