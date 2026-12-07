'use client'

import { Button } from 'antd'
import { PrinterOutlined } from '@ant-design/icons'
import Image from 'next/image'
import useAboutHooks from '@/hooks/useAboutHooks'
import useContactHooks from '@/hooks/useContactHooks'
import useEducationHooks from '@/hooks/useEducationHooks'
import useExperienceHooks from '@/hooks/useExperienceHooks'
import useSkillsHooks from '@/hooks/useSkillsHooks'
import useAvatarHooks from '@/hooks/useAvatarHooks'
import styles from './styles.module.css'

const sectionTitleClass = 'text-[11px] font-semibold tracking-[0.2em] uppercase text-zinc-500 print:text-zinc-700'

const ResumeTemplate = () => {
  const { data: aboutItems } = useAboutHooks()
  const { data: workingItems } = useExperienceHooks()
  const { data: skillItems } = useSkillsHooks()
  const { data: educationItems } = useEducationHooks()
  const { data: contactInfo } = useContactHooks()
  const { avatarPreview } = useAvatarHooks()

  const publicMap = contactInfo?.publicMap
  const displayName = (publicMap?.displayName && contactInfo?.displayName) || ''
  const title = (publicMap?.title && contactInfo?.title) || ''
  const email = contactInfo?.email ?? ''
  const phone = contactInfo?.phone ?? ''
  const address = contactInfo?.address ?? ''
  const linkedinUrl = contactInfo?.socialLinks?.linkedin ?? ''
  const githubUrl = contactInfo?.socialLinks?.github ?? ''
  const showEmail = Boolean(publicMap?.email && contactInfo?.email)
  const showPhone = Boolean(publicMap?.phone && contactInfo?.phone)
  const showAddress = Boolean(publicMap?.address && contactInfo?.address)
  const showLinkedin = Boolean(publicMap?.linkedin && linkedinUrl)
  const showGithub = Boolean(publicMap?.github && githubUrl)

  const handlePrint = () => {
    if (window) {
      window?.print()
    }
  }

  return (
    <div className="mx-auto w-full max-w-[860px] relative px-4 sm:px-8 print:max-w-none print:px-0">
      <Button type="primary" className={styles.export_button} onClick={handlePrint}>
        <PrinterOutlined /> Print
      </Button>

      <main className={`${styles.resume_sheet} rounded-xl border border-zinc-200 bg-white p-7 shadow-sm sm:p-10 print:rounded-none print:border-0 print:shadow-none`}>
        <header className="flex flex-col gap-6 border-b border-zinc-200 pb-6 sm:flex-row sm:items-start sm:justify-between print:pb-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 print:text-2xl">{displayName}</h1>
            <p className="mt-1 text-base text-zinc-600 print:text-sm">{title}</p>

            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-zinc-700 print:text-[12px]">
              {showEmail && <a href={`mailto:${email}`}>{email}</a>}
              {showPhone && <a href={`tel:${phone.replace(/\s+/g, '')}`}>{phone}</a>}
              {showAddress && <span>{address}</span>}
            </div>

            <div className="mt-2 flex flex-wrap gap-4 text-sm print:text-[12px]">
              {showLinkedin && (
                <a className="text-zinc-700 underline underline-offset-3" href={linkedinUrl} target="_blank" rel="noreferrer">
                  LinkedIn
                </a>
              )}
              {showGithub && (
                <a className="text-zinc-700 underline underline-offset-3" href={githubUrl} target="_blank" rel="noreferrer">
                  GitHub
                </a>
              )}
            </div>
          </div>

          {avatarPreview && <Image src={avatarPreview} alt={`${displayName} avatar`} width={96} height={96} unoptimized className="h-24 w-24 rounded-full border border-zinc-200 object-cover print:h-20 print:w-20" />}
        </header>

        <section className="mt-7 print:mt-5">
          <h2 className={sectionTitleClass}>Profile</h2>
          <div className="mt-3 space-y-2 text-[15px] leading-relaxed text-zinc-700 print:text-[12px]">
            {aboutItems.map((item) => (
              <p key={item.id}>{item.paragraph}</p>
            ))}
          </div>
        </section>

        <section className="mt-7 print:mt-5">
          <h2 className={sectionTitleClass}>Core Skills</h2>
          <div className="mt-3 divide-y divide-zinc-200 border-y border-zinc-200">
            {skillItems.map((item) => (
              <div key={item.id} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr] print:py-2">
                <p className="text-sm font-medium text-zinc-900 print:text-[12px]">{item.summary}</p>
                <p className="text-sm text-zinc-700 print:text-[12px]">{item.details}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-7 print:mt-5">
          <h2 className={sectionTitleClass}>Working Experience</h2>
          <div className="mt-4 space-y-6 print:space-y-4">
            {workingItems.map((item) => (
              <article key={item.id} className="print:break-inside-avoid">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-zinc-900 print:text-[13px]">{item.jobTitle}</h3>
                    <p className="text-sm text-zinc-700 print:text-[12px]">
                      {item.company} · {item.location}
                    </p>
                  </div>
                  <p className="text-sm text-zinc-600 print:text-[11px]">
                    {item.startDate} - {item.endDate ?? 'Now'}
                  </p>
                </div>
                {item.keyResponsibilities.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-700 print:mt-1 print:space-y-0.5 print:text-[12px]">
                    {item.keyResponsibilities.map((responsibility) => (
                      <li key={responsibility.id}>
                        {responsibility.title ? <span className="font-medium text-zinc-800">{responsibility.title}: </span> : null}
                        {responsibility.responsibility}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="mt-7 print:mt-5">
          <h2 className={sectionTitleClass}>Education</h2>
          <div className="mt-3 space-y-3 text-sm text-zinc-700 print:space-y-2 print:text-[12px]">
            {educationItems.map((item) => (
              <article key={item.id} className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium text-zinc-900">{item.degree ? `${item.degree} in ${item.major}` : item.major}</p>
                <p className="text-zinc-600">
                  {item.startDate} - {item.endDate ?? 'Now'}
                </p>
                <p className="w-full text-zinc-700">
                  {item.institution} · {item.location}
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

export default ResumeTemplate
