import { useCallback, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import PickupPointSection from '@/components/layout/PickupPointSection'
import ChristmasBanner from '@/components/seasonal/ChristmasBanner'

export default function AppLayout() {
    const { pathname } = useLocation()
    const isHome = pathname === '/'
    const [bannerVisible, setBannerVisible] = useState(false)

    const handleBannerVisibility = useCallback((visible) => {
        setBannerVisible(visible)
    }, [])

    return (
        <div className="min-h-screen bg-white">
            {/* Seasonal Christmas banner — isolated; renders nothing when off/expired/dismissed */}
            <ChristmasBanner onVisibilityChange={handleBannerVisibility} />

            {/* Spacer keeps layout clear of the fixed banner */}
            {bannerVisible && (
                <div
                    className="w-full shrink-0"
                    style={{ height: 'var(--rideon-xmas-offset, 0px)' }}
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
