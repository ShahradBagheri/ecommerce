import { useState, type ChangeEvent, type FormEvent, type ReactElement } from 'react'

type CheckoutFormState = {
  name: string
  email: string
  address: string
  city: string
  zip: string
}

export default function CheckoutPage(): ReactElement {
  const [formData, setFormData] = useState<CheckoutFormState>({
    name: '',
    email: '',
    address: '',
    city: '',
    zip: ''
  })

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    console.log('Checkout submitted', formData)
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="rounded-3xl bg-white dark:bg-gray-900 shadow-sm p-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Checkout</h1>
        <form onSubmit={handleSubmit} className="grid gap-6 md:grid-cols-2">
          <label className="block">
            <span className="text-sm text-gray-600 dark:text-gray-300">Name</span>
            <input
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </label>
          <label className="block">
            <span className="text-sm text-gray-600 dark:text-gray-300">Email</span>
            <input
              name="email"
              type="email"
              value={formData.email}
              onChange={handleInputChange}
              className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </label>
          <label className="block md:col-span-2">
            <span className="text-sm text-gray-600 dark:text-gray-300">Address</span>
            <input
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </label>
          <label className="block">
            <span className="text-sm text-gray-600 dark:text-gray-300">City</span>
            <input
              name="city"
              value={formData.city}
              onChange={handleInputChange}
              className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </label>
          <label className="block">
            <span className="text-sm text-gray-600 dark:text-gray-300">ZIP</span>
            <input
              name="zip"
              value={formData.zip}
              onChange={handleInputChange}
              className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </label>
          <button
            type="submit"
            className="md:col-span-2 rounded-2xl bg-blue-600 px-6 py-3 text-white font-medium hover:bg-blue-700 transition"
          >
            Complete order
          </button>
        </form>
      </div>
    </div>
  )
}
