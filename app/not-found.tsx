import Link from 'next/link'

export default function NotFound() {
  return <div className="card center"><h1>यह पेज नहीं मिला · Page not found</h1><Link className="main" href="/">होम · Home</Link></div>
}
