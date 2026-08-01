import type { ReactElement } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import ShoppingDrawer from '../components/ShoppingDrawer'

export default function Layout(): ReactElement {
  return (
    <>
      <Navbar />
      <ShoppingDrawer />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
