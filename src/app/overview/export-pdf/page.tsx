'use client'

import { Spin } from 'antd'
import SectionTitle from '@/components/sectionTitle'
import { useSessionProbe } from '@/hooks/useSessionProbe'

export default function ExportPdfPage() {
  const { sessionSettled } = useSessionProbe()
  const previewUrl = window?.location?.origin + '/resume'

  return (
    <section>
      <div className="flex justify-between items-center mb-4">
        <SectionTitle>Resume Preview</SectionTitle>
      </div>

      {!sessionSettled ? (
        <div className="flex items-center justify-center">
          <Spin size="large" />
        </div>
      ) : (
        <iframe title="Resume PDF Preview" src={previewUrl} className="w-full min-h-[800px]" />
      )}
    </section>
  )
}
