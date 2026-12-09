import type { Metadata } from 'next'
import './globals.css'
import { Providers } from '@/components/providers'
import './site.css'
export const metadata: Metadata={title:'Kathir Taxi Pollachi | Your ride, thoughtfully done',description:'Book comfortable local, airport and outstation rides with Kathir Travels.',icons:{icon:'/kathir-taxi-logo.png'}}
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><Providers>{children}</Providers></body></html>}
