import type { ReactElement } from 'react'
import { Outlet, useMatch } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import ShoppingDrawer from '../components/ShoppingDrawer'

export default function Layout(): ReactElement {
  const isHome = useMatch('/')

  return (
    <>
      {!isHome && <Navbar />}
      <ShoppingDrawer />
      <main>
        <Outlet />
      </main>
      {!isHome && <Footer />}
    </>
  )
}
