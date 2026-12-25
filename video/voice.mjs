// Makes one narration file per scene with Amazon Polly (an AI voice, Kajal, Indian English). Needs AWS sign-in.
// REHEARSE=1 uses the Mac's own voice instead, for timing only.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { SCENES, voiceFile } from './scenes.mjs'

for (const s of SCENES) {
  const file = voiceFile(s)
  if (existsSync(file)) continue
  if (process.env.REHEARSE) {
    execFileSync('say', ['-v', 'Rishi', '-r', '165', '-o', `${file}.aiff`, s.say])
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${file}.aiff`, file])
  } else {
    execFileSync('aws', ['polly', 'synthesize-speech', '--region', 'us-east-1', '--engine', 'generative', '--voice-id', 'Kajal', '--language-code', 'en-IN', '--output-format', 'mp3', '--text', s.say, file], { stdio: ['ignore', 'ignore', 'inherit'] })
  }
  console.log(s.id)
}
