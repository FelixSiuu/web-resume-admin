import { Suspense } from 'react'
import AuthShell from '@/components/authShell'
import LoadingState from '@/components/loadingState'
import VerifyEmailContent from '@/components/verifyEmail/VerifyEmailContent'

export default function VerifyEmailPage() {
  return (
    <AuthShell>
      <div className="w-full p-6">
        <Suspense fallback={<LoadingState />}>
          <VerifyEmailContent />
        </Suspense>
      </div>
    </AuthShell>
  )
}
