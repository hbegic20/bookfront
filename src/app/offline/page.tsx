/**
 * Shown by the service worker when there is no connection and the page is not cached.
 * Static and brand-neutral (it is cached once for all tenants), bilingual, no external assets.
 */
export const dynamic = 'force-static';

export const metadata = { title: 'Nema interneta · Offline', robots: { index: false } };

export default function OfflinePage() {
  return (
    <main
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        fontFamily: 'system-ui, sans-serif',
        background: 'var(--brand-bg, #f6f6f4)',
        color: 'var(--brand-fg, #16181d)',
      }}
    >
      <div style={{ maxWidth: 360, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 8.5a15 15 0 0 1 20 0" />
          <path d="M5 12a10 10 0 0 1 14 0" />
          <path d="M8.5 15.5a5 5 0 0 1 7 0" />
          <path d="M3 3l18 18" />
        </svg>
        <h1 style={{ margin: 0, fontSize: 26, lineHeight: 1.2 }}>Nema internet konekcije</h1>
        <p style={{ margin: 0, opacity: 0.8 }}>
          Rezervacija treba internet da bismo provjerili slobodne termine. Provjerite konekciju i pokušajte ponovo.
        </p>
        <p lang="en" style={{ margin: 0, opacity: 0.65, fontSize: 14 }}>
          You are offline. Booking needs a connection to check free times.
        </p>
        <a
          href=""
          style={{
            alignSelf: 'flex-start',
            marginTop: 8,
            padding: '12px 20px',
            minHeight: 44,
            boxSizing: 'border-box',
            borderRadius: 'var(--brand-radius, 8px)',
            background: 'var(--brand-primary, #16181d)',
            color: 'var(--brand-primary-fg, #ffffff)',
            textDecoration: 'none',
            fontWeight: 600,
          }}
        >
          Pokušaj ponovo
        </a>
      </div>
    </main>
  );
}
