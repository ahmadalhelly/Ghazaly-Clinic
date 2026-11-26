import config from '@payload-config'
import '@payloadcms/next/css'
import { handleServerFunctions, RootLayout } from '@payloadcms/next/layouts'
import { Alexandria, Bodoni_Moda } from 'next/font/google'
import type { ServerFunctionClient } from 'payload'
import type { ReactNode } from 'react'

import { importMap } from './admin/importMap'
import './custom.css'

const alexandria = Alexandria({ subsets: ['arabic', 'latin'], weight: ['200', '300', '400', '500'], variable: '--font-alexandria', display: 'swap' })
const bodoni = Bodoni_Moda({ subsets: ['latin'], weight: '400', style: 'italic', variable: '--font-bodoni', display: 'swap' })

const serverFunction: ServerFunctionClient = async (args) => {
  'use server'
  return handleServerFunctions({ ...args, config, importMap })
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <RootLayout
      config={config}
      importMap={importMap}
      serverFunction={serverFunction}
      htmlProps={{ className: `${alexandria.variable} ${bodoni.variable}` }}
    >
      {children}
    </RootLayout>
  )
}
