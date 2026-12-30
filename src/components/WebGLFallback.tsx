import { REALMS } from '../data/realms';

function SuitSvg({ id }: { id: 'ace' | 'hearts' | 'spades' | 'diamonds' | 'clubs' }) {
  if (id === 'hearts') {
    return (
      <svg width="84" height="84" viewBox="0 0 100 100" fill="#871d27" stroke="#a88a63" strokeWidth="2">
        <path d="M50 86C18 62 12 34 29 24c10-6 18 1 21 9 3-8 11-15 21-9 17 10 11 38-21 62Z" />
      </svg>
    );
  }
  if (id === 'diamonds') {
    return (
      <svg width="84" height="84" viewBox="0 0 100 100" fill="#a88a63" stroke="#e8ddd0" strokeWidth="2">
        <path d="M50 10Q58 38 82 50Q58 62 50 90Q42 62 18 50Q42 38 50 10Z" />
      </svg>
    );
  }
  if (id === 'clubs') {
    return (
      <svg width="84" height="84" viewBox="0 0 100 100" fill="#3b1018" stroke="#b87980" strokeWidth="2">
        <circle cx="50" cy="31" r="16" />
        <circle cx="31" cy="54" r="16" />
        <circle cx="69" cy="54" r="16" />
        <path d="M44 58L38 86H62L56 58Z" />
      </svg>
    );
  }
  return (
    <svg width="84" height="84" viewBox="0 0 100 100" fill="#171315" stroke="#a88a63" strokeWidth="2.5">
      <path d="M50 12C66 36 88 48 81 68c-4 13-18 13-25 1 2 10 6 15 11 19H33c5-4 9-9 11-19-7 12-21 12-25-1-7-20 15-32 31-56Z" />
    </svg>
  );
}

export function WebGLFallback({ reason }: { reason?: string }) {
  return (
    <main className="ace-fallback">
      <header style={{ marginBottom: '3rem' }}>
        <h1 className="ace-hero-title" style={{ fontSize: 'clamp(3.4rem, 12vw, 7rem)' }}>
          ACE
        </h1>
        <p className="ace-hero-tagline" style={{ marginTop: '1rem' }}>
          BEYOND THE DECK.
        </p>
        <p className="ace-hero-sub">A DIGITAL EXPERIENCE IN FOUR DIMENSIONS.</p>
        {reason && (
          <p style={{ color: '#aaa5a5', maxWidth: '34rem', fontSize: '0.95rem', lineHeight: 1.6 }}>
            {reason}
          </p>
        )}
      </header>

      {REALMS.filter((r) => r.id !== 'ace').map((realm) => (
        <section key={realm.id} className="ace-fallback-section" id={realm.id}>
          <div>
            <h2 className="ace-suit-title">{realm.name}</h2>
            <p className="ace-suit-place">{realm.place}</p>
            <p className="ace-suit-line">{realm.line}</p>
          </div>
          <div className="ace-fallback-art">
            <div className="ace-fallback-card">
              <SuitSvg id={realm.id} />
            </div>
          </div>
        </section>
      ))}
    </main>
  );
}
