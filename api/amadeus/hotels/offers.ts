import { createApiHandler, maxDuration } from '../../../server/vercelHandler.ts'

export { maxDuration }
export default createApiHandler('/api/amadeus/hotels/offers')
