import type { ReactElement, ReactNode } from 'react'

export default function MiniShowcase({ children }: { children: ReactNode }): ReactElement {
  return <div className="pet-showcase-slot mini">{children}</div>
}
