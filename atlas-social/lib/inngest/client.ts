import { Inngest } from 'inngest'

// Background jobs: scheduled publishing, token refresh, metrics pulls (Phases 2, 4 and 6).
export const inngest = new Inngest({ id: 'atlas-social' })
