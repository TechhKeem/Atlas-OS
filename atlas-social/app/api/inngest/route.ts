import { serve } from 'inngest/next'
import { inngest } from '@/lib/inngest/client'

// Functions are added here as they're built: publish-post, refresh-tokens, pull-metrics.
export const { GET, POST, PUT } = serve({ client: inngest, functions: [] })
