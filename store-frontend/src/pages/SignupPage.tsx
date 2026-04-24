import { useState, type FormEvent, type ReactElement } from 'react'

export default function SignupPage(): ReactElement {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    console.log('Signup data', { username, email, password })
  }

  return (
    <section className="max-w-md mx-auto p-6 bg-white dark:bg-gray-900 rounded-3xl shadow-lg">
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">Create Account</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="text-sm text-gray-600 dark:text-gray-300">Username</span>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            placeholder="Your username"
          />
        </label>
        <label className="block">
          <span className="text-sm text-gray-600 dark:text-gray-300">Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            placeholder="you@example.com"
          />
        </label>
        <label className="block">
          <span className="text-sm text-gray-600 dark:text-gray-300">Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            placeholder="••••••••"
          />
        </label>
        <button
          type="submit"
          className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-white font-medium hover:bg-blue-700 transition"
        >
          Sign Up
        </button>
      </form>
    </section>
  )
}
