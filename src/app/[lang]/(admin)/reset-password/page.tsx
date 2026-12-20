import { Suspense } from 'react'
import AuthShell from '@/components/authShell'
import LoadingState from '@/components/loadingState'
import ResetPasswordContent from '@/components/resetPassword/ResetPasswordContent'

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <div className="w-full max-w-120 p-4">
        <Suspense fallback={<LoadingState />}>
          <ResetPasswordContent />
        </Suspense>
      </div>
    </AuthShell>
  )
}
