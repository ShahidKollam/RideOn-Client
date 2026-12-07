import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import PickupPointSection from '@/components/layout/PickupPointSection'
import ChristmasBanner from '@/components/seasonal/ChristmasBanner'
import ClientPullToRefresh from '@/components/layout/ClientPullToRefresh'

export default function AppLayout() {
    const { pathname } = useLocation()
    const isHome = pathname === '/'
    const [offset, setOffset] = useState(0)

    useEffect(() => {
        const read = () => {
            const raw = getComputedStyle(document.documentElement)
                .getPropertyValue('--rideon-xmas-offset')
                .trim()
            const n = parseInt(raw, 10)
            setOffset(Number.isFinite(n) ? n : 0)
        }
        read()
        const id = setInterval(read, 200)
        return () => clearInterval(id)
    }, [])

    return (
        <div className="min-h-screen bg-white">
            <ClientPullToRefresh />
            {/* Seasonal Christmas banner — isolated; renders nothing when off/expired/dismissed */}
            <ChristmasBanner />

            {/* Spacer keeps page content clear of the fixed banner */}
            {offset > 0 && (
                <div
                    className="w-full shrink-0"
                    style={{ height: offset }}
                    aria-hidden="true"
                />
            )}

            <Navbar />

            <main>
                <Outlet />
            </main>

            {/* On home, Pickup is rendered inside Home (order: FAQ → Pickup → CTA) */}
            {/* {!isHome && <PickupPointSection />} */}
            <Footer />
        </div>
    )
}
