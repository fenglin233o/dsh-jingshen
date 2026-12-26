import { spiritPath } from './web-client.ts'
import { useId } from 'react'
import type { CSSProperties } from 'react'
import type { ExpressionKind } from './expression-protocol.ts'

type Action = Exclude<ExpressionKind, 'neutral'>
type Pose = { frame: number; open?: true; face: [number, number]; mouth: [number, number] }
// Positions are in the original 512 px cells, not the size of the viewport.
const front: Pose = { frame: 0, open: true, face: [274, 195], mouth: [277, 225] }
const raised: Pose = { frame: 2, face: [239, 186], mouth: [241, 218] }
const clasped: Pose = { frame: 3, face: [277, 205], mouth: [280, 228] }
const cheer: Pose = { frame: 4, face: [255, 184], mouth: [255, 213] }
const chest: Pose = { frame: 5, face: [235, 200], mouth: [234, 226] }
const poses: Record<Action, Pose> = {
  wave: { ...raised, open: true }, smile: raised, nod: front, shake: front,
  thoughtful: { ...chest, open: true }, sad: clasped, wink: { ...raised, open: true }, laugh: raised,
  excited: { ...cheer, open: true }, surprised: cheer, bow: chest, shy: chest, heart: { ...chest, open: true },
}

/** Keep the character's original painted features. Articulate the wrist, head, eyelids and mouth
 * in local coordinates so they stay attached in the portrait crop as well as the full call view. */
export function SocialGesture({ kind, speaking }: { kind: Action; speaking: boolean }) {
  const uid = useId().replaceAll(':', '')
  const ref = (name: string) => `url(#${uid}-${name})`
  const pose = poses[kind]
  const [x, y] = pose.face
  const centered = { '--fish-x': x / 5.12 + '%', '--fish-y': y / 5.12 + '%',
    '--fish-center': (250 - x) / 5.12 + '% 0%' } as CSSProperties
  // Crop before applying transforms. The silhouette can jump outside its cell without revealing a neighbour.
  const art = (open = !!pose.open) => <svg width="512" height="512" overflow="hidden">
    <image width="1536" height="1024" x={-512 * (pose.frame % 3)} y={-512 * Math.floor(pose.frame / 3)}
      href={spiritPath(`/personal-spirit/assets/fish/${open ? 'social' : 'social-rest'}.png`)} />
  </svg>
  const head = kind === 'nod' || kind === 'shake'
  const eyelids = head || kind === 'wink' || kind === 'wave' || kind === 'thoughtful' || kind === 'heart'
  const sparkle = ['smile', 'wink', 'excited', 'laugh'].includes(kind)
  const mouth = pose.frame !== 0 && (speaking || kind === 'laugh')
    ? <g clipPath={ref('mouth')} className={speaking ? 'spirit-fish-social-speech' : undefined}>{art(!pose.open)}</g> : null
  const eyes = eyelids ? <g className="spirit-fish-lids" clipPath={ref('eyes')}>{art(false)}</g> : null
  return <span className="spirit-fish-social">
    <span className="spirit-fish-framing" style={centered}>
      <svg className="spirit-fish-motion" viewBox="0 0 512 512" fill="none" focusable="false">
        <defs>
          <clipPath id={uid + '-mouth'}><ellipse cx={pose.mouth[0]} cy={pose.mouth[1]} rx="24" ry="14" /></clipPath>
          {eyelids && <clipPath id={uid + '-eyes'}>
            {kind === 'wink' ? <ellipse cx="203" cy="196" rx="29" ry="23" />
              : <ellipse cx={x} cy={y} rx="67" ry={kind === 'wave' ? 22 : 24} />}
          </clipPath>}
          {head && <>
            <clipPath id={uid + '-head'}><path d="M72 0H454V222H368Q356 246 324 230Q280 259 222 232Q202 244 179 222H72Z" /></clipPath>
            <clipPath id={uid + '-body'}><path d="M72 217H179Q202 238 223 227Q280 254 323 225Q356 240 368 217H500V512H72Z" /></clipPath>
          </>}
          {kind === 'wave' && <>
            <clipPath id={uid + '-palm'}>
              <path d="M153 261L143 252Q127 245 132 240L139 240Q128 230 139 231Q132 216 145 226Q149 211 161 232L168 225Q178 222 173 245L172 253Q164 265 153 261Z" />
            </clipPath>
            <linearGradient id={uid + '-lock'} x1=".1" x2="1" y1="1" y2="0">
              <stop stopColor="#4666a6" /><stop offset=".45" stopColor="#2d3f77" /><stop offset=".84" stopColor="#213560" />
            </linearGradient>
          </>}
        </defs>
        <g className="spirit-fish-pose">
          {head ? <>
            <g clipPath={ref('body')}>{art()}</g>
            <g className="spirit-fish-head">
              <g clipPath={ref('head')}>{art()}</g>
              {eyes}
            </g>
          </> : <>{art()}{eyes}{mouth}</>}
          {kind === 'wave' && <>
            {/* The moving palm reveals a small lock behind it. Keep the white cuff attached to the sleeve. */}
            <path fill={ref('lock')} d="M123 249Q132 238 136 223Q149 224 152 215Q160 224 171 225Q179 245 171 252Q163 261 151 261Q147 256 142 251Q131 256 123 259Q130 252 132 247Z" />
            <path d="M125 248Q145 237 151 224M129 255Q155 243 160 229M147 255Q169 245 170 231" stroke="#5e80b9" strokeWidth="1.6" opacity=".38" />
            <g className="spirit-fish-palm"><g clipPath={ref('palm')}>{art()}</g></g>
            <g className="spirit-fish-swish" stroke="#6289c4" strokeWidth="5" strokeLinecap="round">
              <path d="M112 238Q103 222 108 206M98 226Q94 219 96 211" />
            </g>
          </>}
          {kind === 'shy' && <g className="spirit-fish-blush" stroke="#de7980" strokeWidth="3" strokeLinecap="round">
            <path d="M178 224l5-7m2 9 5-7m69-6 5-7m2 9 5-7" />
          </g>}
          {kind === 'sad' && <path className="spirit-fish-tear" fill="#98c9ee" stroke="#4f82b6" strokeWidth="1.5"
            d="M231 214C227 224 221 229 226 233Q231 237 236 232C240 227 234 221 231 214Z" />}
        </g>
        {kind === 'heart' && <g className="spirit-fish-heart">
          <path fill="#fb899f" stroke="#9e476c" strokeWidth="3" d="M214 242C198 225 170 208 178 189C184 173 206 177 214 192C221 177 242 171 250 188C260 208 230 228 214 242Z" />
          <path stroke="#fff1ef" strokeLinecap="round" strokeWidth="5" d="M186 196q1-8 8-9" />
        </g>}
        {sparkle && <g fill="#ffde8d" stroke="#90604c" strokeWidth="2">
          <path className="spirit-fish-star" d="M112 124Q115 145 131 147Q116 150 112 171Q109 151 93 147Q108 144 112 124Z" />
          <path className="spirit-fish-star" d="M408 218Q411 234 423 236Q411 239 408 254Q406 239 393 236Q406 233 408 218Z" />
        </g>}
        {kind === 'surprised' && <path className="spirit-fish-swish" stroke="#7274a9" strokeWidth="7" strokeLinecap="round"
          d="M124 143l-22-21m42-1-9-25m-23 68-25-7" />}
      </svg>
    </span>
  </span>
}
