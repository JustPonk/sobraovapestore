'use client'

import Navbar from '@/app/components/navbar/navbar'
import HeroBG from './heroBG'
import HeroContent from './heroContent'
import type { HeroSlide } from './heroData'

export default function Hero({ design }: { design: { desktopCount: number; mobileCount: number; slides: HeroSlide[] } }) {
  return (
    <>
      {/* Animacion levadiza anterior, por si se quiere reactivar:
          <motion.div
            initial={false}
            animate={showNavbar ? 'open' : 'closed'}
            variants={{
              open: { y: 0, opacity: 1, pointerEvents: 'auto' },
              closed: { y: '-100%', opacity: 0, pointerEvents: 'none' },
            }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 top-0 z-[60]"
          >
            <Navbar />
          </motion.div>
      */}
      <div className="fixed inset-x-0 top-0 z-[60]">
        <Navbar />
      </div>

      <section id="about" className="w-full overflow-hidden bg-[#120f2b]">
        <div className="relative min-h-[640px] w-full lg:min-h-[820px]">
		  <HeroBG design={design} />
          <HeroContent />
        </div>
      </section>
    </>
  )
}
