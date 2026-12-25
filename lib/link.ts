/**
 * A folder has two keys. The owner's key can add a contract and delete the folder.
 * The family key is made from it one way, so it can open the folder and nothing else.
 * Both travel after the # of a link, which browsers never send to a server.
 */
export function newSecret(): string {
  const b = crypto.getRandomValues(new Uint8Array(24))
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_')
}

export async function hex256(data: string | ArrayBuffer): Promise<string> {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
  const d = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join('')
}

export const familyKey = (secret: string) => hex256(`wahi-vaada family ${secret}`)
