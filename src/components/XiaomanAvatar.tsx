import type { CSSProperties } from 'react';

export type AvatarMood = 'idle' | 'speaking' | 'listening' | 'thinking' | 'happy';

interface XiaomanAvatarProps {
  mood?: AvatarMood;
  /** `stage` shows the tea room; `portrait` crops to a head-and-shoulders portrait. */
  variant?: 'stage' | 'portrait';
  className?: string;
  label?: string;
}

const VIEW_BOX: Record<'stage' | 'portrait', string> = {
  stage: '0 0 480 360',
  portrait: '112 58 256 256',
};

/**
 * Xiaoman 小满 — an illustrated tutor drawn in the app's cobalt, porcelain,
 * ink, and cinnabar palette. Her mouth and posture respond to call state.
 */
export function XiaomanAvatar({
  mood = 'idle',
  variant = 'stage',
  className = '',
  label = 'Xiaoman, an illustrated Mandarin tutor',
}: XiaomanAvatarProps) {
  const style = { transformOrigin: '240px 270px' } as CSSProperties;

  return (
    <svg
      className={`avatar ${className}`.trim()}
      data-mood={mood}
      data-variant={variant}
      viewBox={VIEW_BOX[variant]}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
    >
      <rect width="480" height="360" fill="#173c6e" />
      <circle cx="240" cy="156" r="134" fill="#1d4a84" />
      <circle cx="240" cy="156" r="134" fill="none" stroke="#f7f1e6" strokeOpacity="0.13" strokeWidth="1.6" />
      <circle cx="420" cy="58" r="70" fill="none" stroke="#f7f1e6" strokeOpacity="0.09" strokeWidth="1.5" />
      <circle cx="420" cy="58" r="44" fill="none" stroke="#f7f1e6" strokeOpacity="0.07" strokeWidth="1.5" />

      {/* Tea room details */}
      <g className="avatar__backdrop" aria-hidden="true">
        <path d="M0 330H480" stroke="#0f2d55" strokeWidth="18" strokeOpacity="0.6" />
        <ellipse cx="414" cy="326" rx="38" ry="7" fill="#0f2d55" />
        <path d="M392 297 Q394 323 414 323 Q434 323 436 297 Z" fill="#f3ecdf" />
        <ellipse cx="414" cy="297" rx="22" ry="5" fill="#fffaf1" />
        <path d="M436 303 C451 300 453 317 437 317" fill="none" stroke="#f3ecdf" strokeWidth="4.2" strokeLinecap="round" />
        <g className="avatar__steam" fill="none" stroke="#f7f1e6" strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.38">
          <path d="M404 286 C398 278 409 273 404 264" />
          <path d="M416 284 C410 275 421 269 416 259" />
          <path d="M428 286 C422 278 433 273 428 264" />
        </g>
        <path d="M46 316 C60 296 80 288 104 286" fill="none" stroke="#f7f1e6" strokeOpacity="0.12" strokeWidth="2" strokeLinecap="round" />
        <path d="M58 330 C70 314 86 306 108 304" fill="none" stroke="#f7f1e6" strokeOpacity="0.09" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* Listening halo */}
      <circle className="avatar__halo" cx="240" cy="156" r="142" fill="none" stroke="#f7f1e6" strokeWidth="2" strokeOpacity="0.35" />

      <g className="avatar__figure" style={style}>
        {/* Hair bun */}
        <circle cx="326" cy="118" r="33" fill="#182a41" />
        <path d="M310 134 C314 144 326 148 337 142" fill="none" stroke="#bf3b2f" strokeWidth="5" strokeLinecap="round" />

        {/* Neck */}
        <path d="M218 238 L218 280 Q240 296 262 280 L262 238 Z" fill="#e7bea4" />

        {/* Torso: porcelain jacket over a cobalt blouse */}
        <path d="M206 266 L240 322 L274 266 L286 360 L194 360 Z" fill="#1d4f91" />
        <path
          d="M94 360 C100 314 148 286 196 268 C212 287 226 300 240 307 C254 300 268 287 284 268 C332 286 380 314 386 360 Z"
          fill="#f3ecdf"
          stroke="#d8cbb8"
          strokeWidth="2"
        />
        <path d="M196 268 C210 286 225 298 240 307 C255 298 270 286 284 268" fill="none" stroke="#c9baa4" strokeWidth="2.2" />
        <path d="M318 316 C336 326 352 340 362 356" fill="none" stroke="#d8cbb8" strokeWidth="2.2" strokeLinecap="round" />

        {/* Cinnabar neckerchief */}
        <path d="M236 309 C224 311 214 322 209 334 C222 334 235 326 240 314 Z" fill="#bf3b2f" />
        <path d="M244 309 C256 311 266 322 271 334 C258 334 245 326 240 314 Z" fill="#bf3b2f" />
        <circle cx="240" cy="308" r="5.4" fill="#a22f24" />

        {/* Ears + earrings */}
        <ellipse cx="168" cy="188" rx="13" ry="20" fill="#f2d3bb" />
        <ellipse cx="312" cy="188" rx="13" ry="20" fill="#f2d3bb" />
        <path d="M165 183 Q172 189 167 198" fill="none" stroke="#d5a288" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M315 183 Q308 189 313 198" fill="none" stroke="#d5a288" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="167" cy="210" r="3.6" fill="#fff8ec" stroke="#d6b79f" strokeWidth="1" />
        <circle cx="313" cy="210" r="3.6" fill="#fff8ec" stroke="#d6b79f" strokeWidth="1" />

        {/* Face */}
        <path
          d="M240 98 C289 98 313 132 311 177 C309 222 280 256 240 259 C200 256 171 222 169 177 C167 132 191 98 240 98 Z"
          fill="#f2d3bb"
        />

        {/* Hair */}
        <path
          d="M166 178 C158 114 194 76 242 76 C296 76 326 114 316 180 C304 154 288 140 262 131 C236 152 200 168 166 178 Z"
          fill="#182a41"
        />
        <path d="M166 178 C166 204 172 226 181 242 L197 234 C188 216 184 194 187 170 Z" fill="#182a41" />
        <path d="M316 180 C318 206 311 227 301 242 L287 233 C296 214 298 192 295 170 Z" fill="#182a41" />
        <path d="M190 128 C202 105 228 94 254 97" fill="none" stroke="#3b5578" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.7" />

        {/* Cheeks */}
        <ellipse cx="202" cy="210" rx="15" ry="7.5" fill="#e68f7e" fillOpacity="0.26" />
        <ellipse cx="278" cy="210" rx="15" ry="7.5" fill="#e68f7e" fillOpacity="0.26" />

        {/* Brows */}
        <path d="M202 158 Q216 151 230 156" fill="none" stroke="#1c2c40" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M250 156 Q264 151 278 158" fill="none" stroke="#1c2c40" strokeWidth="4.2" strokeLinecap="round" />

        {/* Eyes */}
        <g className="avatar__eyes">
          <ellipse cx="216" cy="180" rx="7.6" ry="8.8" fill="#182a41" />
          <ellipse cx="264" cy="180" rx="7.6" ry="8.8" fill="#182a41" />
          <circle cx="213.4" cy="177" r="2.3" fill="#fffaf4" />
          <circle cx="261.4" cy="177" r="2.3" fill="#fffaf4" />
        </g>

        {/* Nose */}
        <path d="M242 188 Q235 205 242 209 Q246 211 250 207" fill="none" stroke="#c58f78" strokeWidth="2.6" strokeLinecap="round" />

        {/* Mouth shapes */}
        <g className="avatar__mouth avatar__mouth--rest">
          <path d="M225 228 Q240 235 256 228" fill="none" stroke="#a24f47" strokeWidth="4" strokeLinecap="round" />
        </g>
        <g className="avatar__mouth avatar__mouth--smile">
          <path d="M221 225 Q240 243 260 225" fill="none" stroke="#a24f47" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M232 238 Q240 241 248 238" fill="none" stroke="#d98a80" strokeWidth="2.4" strokeLinecap="round" />
        </g>
        <g className="avatar__mouth avatar__mouth--talk">
          <ellipse cx="240" cy="231" rx="10.5" ry="7.6" fill="#843832" />
          <path d="M232 227 Q240 224.5 248 227" fill="none" stroke="#fff5ed" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M234 237 Q240 239.5 246 237" fill="none" stroke="#cf776c" strokeWidth="2" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}
