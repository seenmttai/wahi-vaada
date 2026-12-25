'use client'
export default function Problem({ reset }: { reset: () => void }) {
  return <div className="card center" role="alert"><h1>कुछ गड़बड़ हुई · Something went wrong</h1><button type="button" className="main" onClick={reset}>दोबारा कोशिश करें · Try again</button></div>
}
