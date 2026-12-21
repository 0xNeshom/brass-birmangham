import styles from './map.module.css';

/** Original engraved corner tooling and survey compass. Kept outside the 3D scene. */
export function Frame({rail}:{rail:boolean}) {
  return <div className={styles.frame} aria-hidden="true">
    {[0, 1, 2, 3].map(corner => <svg key={corner} className={styles.corner} data-corner={corner} viewBox="0 0 150 150" fill="none">
      <path d="M3 146V3h143l-12 9H26L12 26v108Z" fill="#242b28" stroke="#9a7944"/>
      <path d="M8 139V8h131M17 125V17h108" stroke="#d9b778" strokeOpacity=".62"/>
      <path d="M22 104V35L35 22h69l-21 8H43L30 43v40Z" fill="#79603a" stroke="#ddc58a" strokeWidth=".6"/>
      <path d="M28 100c22-8 15-29 28-35 13-7 34 1 36-17 2-13-15-20-23-10-7 8 6 15 10 7M32 75c23-5 15-28 30-30M48 32c-7 21-22 18-24 36" stroke="#c8a86a" strokeWidth="1.5"/>
      <path d="M39 100c-1-21 30-9 23-31-6-18 9-28 23-24M48 86c20 2 25-11 17-18M85 34c22 16 19 39-3 41-12 1-18-11-10-16 6-5 14 3 7 7" stroke="#a6854c"/>
      <path d="m36 35 7 7-7 7-7-7Z" fill="#e2c98c" stroke="#56442c"/>
      <path d="m14 111 6 9-6 9-6-9Zm97-97 9 6 9-6-9-6Z" fill="#8b7348" stroke="#d0b67d"/>
      <circle cx="12" cy="12" r="5" fill="#3c3b2d" stroke="#d0b078"/>
      <path d="m10 10 4 4m-4 0 4-4" stroke="#171d19"/>
    </svg>)}
    <div className={styles.frameRule}/>
    <div className={styles.compass}>
      <svg viewBox="0 0 120 140" fill="none">
        <circle cx="60" cy="75" r="39" stroke="#c2a66c" strokeWidth=".7"/>
        <circle cx="60" cy="75" r="34" stroke="#c2a66c" strokeWidth=".5" strokeDasharray="1 4"/>
        <path d="m60 28 8 39 39 8-39 8-8 39-8-39-39-8 39-8Z" fill="#25322b" stroke="#d2b679" strokeWidth=".8"/>
        <path d="m60 28 0 47 8-8Zm47 47H60l8 8Zm-47 47V75l-8 8ZM13 75h47l-8-8Z" fill="#c2a66c"/>
        <path d="m33 48 27 20 27-20-20 27 20 27-27-20-27 20 20-27Z" stroke="#c2a66c" strokeWidth=".6"/>
        <circle cx="60" cy="75" r="5" fill="#a38550" stroke="#e4d0a4"/>
        <text x="60" y="18" fill="#decca4" textAnchor="middle" fontFamily="Georgia,serif" fontSize="14">N</text>
        <text x="60" y="136" fill="#b7a780" textAnchor="middle" fontFamily="Georgia,serif" fontSize="7" letterSpacing="2">MIDLANDS</text>
      </svg>
    </div>
    <div className={styles.plate}><span>STAFFORDSHIRE</span><b>THE BLACK COUNTRY</b><span>WARWICKSHIRE</span></div>
    <div className={styles.edition}>{rail?'THE RAIL AGE':'THE CANAL AGE'} <span>·</span> {rail?'MDCCCXXX':'MDCCLXX'}</div>
  </div>;
}
