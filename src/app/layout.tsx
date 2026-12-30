import type { Metadata, Viewport } from 'next'
import { cookies } from 'next/headers'
import { LanguageProvider } from '@/components/Language'
import { LANG_COOKIE, toLang } from '@/lib/i18n'
import './globals.css'

export const metadata: Metadata = {
  title: 'Peti Cash',
  description: 'Simple bookkeeping for retail business with IDR cost and SGD sales tracking',
  icons: {
    icon: '/favicon.svg',
  },
}

export const viewport: Viewport = {
  themeColor: '#f5f5f7',
  viewportFit: 'cover',
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const lang = toLang((await cookies()).get(LANG_COOKIE)?.value)

  return (
    <html lang={lang}>
      <body>
        <LanguageProvider initial={lang}>{children}</LanguageProvider>
      </body>
    </html>
  )
}
