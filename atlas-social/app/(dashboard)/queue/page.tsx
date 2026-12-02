import { ComingSoon } from '@/components/ComingSoon'

export default function QueuePage() {
  return (
    <ComingSoon title="Queue" phase={4}>
      Upcoming and recent posts with per-platform status, errors, and a retry button for any platform that failed.
    </ComingSoon>
  )
}
