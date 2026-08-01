import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactElement } from 'react'
import { useNavigate } from 'react-router-dom'
import apiService from '../services/apiService'

type UserInfo = {
  username: string
  email: string
  phoneNumber: string
  address: string
}

type Order = {
  id: number
  orderNumber: string
  totalPrice: number | string | null
  status: string
  orderDate: string
}

export default function ProfilePage(): ReactElement {
  const navigate = useNavigate()
  const [userInfo, setUserInfo] = useState<UserInfo>({
    username: '',
    email: '',
    phoneNumber: '',
    address: ''
  })
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    const loadProfile = async () => {
      if (!apiService.isAuthenticated()) {
        navigate('/login', { replace: true })
        return
      }

      try {
        const [profile, myOrders] = await Promise.all([
          apiService.getMyProfile(),
          apiService.getMyOrders()
        ])

        setUserInfo({
          username: profile.username ?? '',
          email: profile.email ?? '',
          phoneNumber: profile.phoneNumber ?? '',
          address: profile.address ?? ''
        })

        setOrders(
          (myOrders ?? []).map((order) => ({
            id: order.id,
            orderNumber: order.orderNumber,
            totalPrice: order.totalPrice ?? 0,
            status: order.status ?? 'PENDING',
            orderDate: order.orderDate ?? ''
          }))
        )
      } catch (error) {
        console.error('Failed to load profile', error)
        setMessage('We could not load your profile right now. Please try again later.')
      } finally {
        setLoading(false)
      }
    }

    void loadProfile()
  }, [navigate])

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target
    setUserInfo((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setMessage(null)

    try {
      const updatedProfile = await apiService.updateMyProfile({
        username: userInfo.username,
        email: userInfo.email || null,
        phoneNumber: userInfo.phoneNumber,
        address: userInfo.address || null
      })

      setUserInfo({
        username: updatedProfile.username ?? '',
        email: updatedProfile.email ?? '',
        phoneNumber: updatedProfile.phoneNumber ?? '',
        address: updatedProfile.address ?? ''
      })
      setMessage('Your profile was updated successfully.')
    } catch (error) {
      console.error('Failed to update profile', error)
      setMessage('Your profile could not be updated. Please check your details and try again.')
    } finally {
      setSaving(false)
    }
  }

  const formatCurrency = (value: number | string | null) => {
    if (value === null || value === undefined || value === '') return '—'
    const numericValue = typeof value === 'number' ? value : Number(value)
    if (Number.isNaN(numericValue)) return '—'
    return `$${numericValue.toFixed(2)}`
  }

  const formatDate = (value: string) => {
    if (!value) return '—'
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString()
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="rounded-3xl bg-white p-6 shadow-sm dark:bg-gray-900">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Your Profile</h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              Update your contact details and keep track of your orders.
            </p>
          </div>
          <div className="rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
            {orders.length} order{orders.length === 1 ? '' : 's'}
          </div>
        </div>

        {message ? (
          <div className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${message.includes('success') ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300' : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300'}`}>
            {message}
          </div>
        ) : null}

        <form className="mt-6 grid gap-6 md:grid-cols-2" onSubmit={handleSubmit}>
          <label className="block">
            <span className="text-sm text-gray-600 dark:text-gray-300">Username</span>
            <input
              name="username"
              value={userInfo.username}
              onChange={handleChange}
              className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              disabled={loading}
            />
          </label>
          <label className="block">
            <span className="text-sm text-gray-600 dark:text-gray-300">Email</span>
            <input
              name="email"
              type="email"
              value={userInfo.email}
              onChange={handleChange}
              className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              disabled={loading}
            />
          </label>
          <label className="block">
            <span className="text-sm text-gray-600 dark:text-gray-300">Phone Number</span>
            <input
              name="phoneNumber"
              value={userInfo.phoneNumber}
              onChange={handleChange}
              className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              disabled={loading}
            />
          </label>
          <label className="block md:col-span-2">
            <span className="text-sm text-gray-600 dark:text-gray-300">Address</span>
            <textarea
              name="address"
              value={userInfo.address}
              onChange={handleChange}
              rows={3}
              className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              disabled={loading}
            />
          </label>

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              className="rounded-2xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
              disabled={loading || saving}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      <div className="rounded-3xl bg-white p-6 shadow-sm dark:bg-gray-900">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">My Orders</h2>
          <span className="text-sm text-gray-500 dark:text-gray-400">Latest orders first</span>
        </div>

        {loading ? (
          <div className="mt-4 rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
            Loading your orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-300">
            You have not placed any orders yet.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="rounded-3xl border border-gray-200 p-4 dark:border-gray-700">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{order.orderNumber}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Placed on {formatDate(order.orderDate)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {order.status}
                    </span>
                    <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                      {formatCurrency(order.totalPrice)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
