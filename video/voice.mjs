// Makes one narration file per scene with an ElevenLabs AI voice. The key comes from ELEVENLABS_API_KEY, or
// from the Mac Keychain item elevenlabs-tivrin-key. REHEARSE=1 uses the Mac's own voice, for timing only.
import { execFileSync } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import { SCENES, VOICE, voiceFile } from './scenes.mjs'

const key = () => process.env.ELEVENLABS_API_KEY ?? execFileSync('security', ['find-generic-password', '-s', 'elevenlabs-tivrin-key', '-w'], { encoding: 'utf8' }).trim()

for (const s of SCENES) {
  const file = voiceFile(s)
  if (existsSync(file)) continue
  if (process.env.REHEARSE) {
    execFileSync('say', ['-v', 'Rishi', '-r', '165', '-o', `${file}.aiff`, s.say])
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${file}.aiff`, file])
  } else {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
      method: 'POST', headers: { 'xi-api-key': key(), 'content-type': 'application/json' },
      body: JSON.stringify({ text: s.say, model_id: 'eleven_multilingual_v2', voice_settings: { stability: 0.5, similarity_boost: 0.8 } }),
    })
    if (!res.ok) throw new Error(`${s.id}: ${res.status} ${(await res.text()).slice(0, 200)}`)
    writeFileSync(file, Buffer.from(await res.arrayBuffer()))
  }
  console.log(s.id)
}
