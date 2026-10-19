import { useLayoutEffect } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Paystack lands here (HTTPS), then we bounce to the app scheme immediately.
 * openAuthSessionAsync only dismisses reliably on the custom-scheme redirect.
 */
export function PaymentReturnPage() {
  const [params] = useSearchParams()

  useLayoutEffect(() => {
    const q = params.toString()
    window.location.replace(`naall://payment-return${q ? `?${q}` : ''}`)
  }, [params])

  return <div style={{ minHeight: '100vh', background: '#fff' }} />
}
