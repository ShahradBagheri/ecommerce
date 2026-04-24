import { useState, type ChangeEvent, type ReactElement } from 'react'

type UserInfo = {
  name: string
  email: string
}

type Order = {
  id: number
  product: string
  total: string
  status: string
}

export default function ProfilePage(): ReactElement {
  const [userInfo, setUserInfo] = useState<UserInfo>({
    name: 'Jane Doe',
    email: 'jane@example.com'
  })
  const [orders] = useState<Order[]>([
    { id: 101, product: 'Blueberry Sneakers', total: '$120.00', status: 'Delivered' },
    { id: 102, product: 'Wireless Headphones', total: '$89.00', status: 'Shipped' },
    { id: 103, product: 'Smart Home Speaker', total: '$49.99', status: 'Processing' }
  ])

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setUserInfo((prev) => ({ ...prev, [name]: value }))
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="rounded-3xl bg-white dark:bg-gray-900 p-6 shadow-sm">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Your Profile</h1>
        <form className="grid gap-6 md:grid-cols-2 mt-6">
          <label className="block">
            <span className="text-sm text-gray-600 dark:text-gray-300">Name</span>
            <input
              name="name"
              value={userInfo.name}
              onChange={handleChange}
              className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </label>
          <label className="block">
            <span className="text-sm text-gray-600 dark:text-gray-300">Email</span>
            <input
              name="email"
              type="email"
              value={userInfo.email}
              onChange={handleChange}
              className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </label>
        </form>
      </div>

      <div className="rounded-3xl bg-white dark:bg-gray-900 p-6 shadow-sm">
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">Recent Orders</h2>
        <div className="mt-4 space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="rounded-3xl border border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-center justify-between gap-4">
                <p className="font-medium text-gray-900 dark:text-white">Order #{order.id}</p>
                <span className="text-sm text-gray-500 dark:text-gray-400">{order.status}</span>
              </div>
              <p className="text-gray-600 dark:text-gray-300 mt-2">{order.product}</p>
              <p className="text-blue-600 dark:text-blue-400 mt-1">{order.total}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
