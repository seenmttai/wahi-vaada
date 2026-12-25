import type { Metadata } from 'next'
import { Folder } from '@/components/folder'

export const metadata: Metadata = { title: 'Your folder · Wahi Vaada', robots: { index: false } }
export default function Page() { return <Folder /> }
