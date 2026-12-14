import { useEffect, useRef, useState } from 'react';

export default function Navbar({ network = 'mainnet', onNetworkChange }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const isTestnet = network === 'testnet';

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const choose = (target) => {
    setOpen(false);
    if (onNetworkChange) onNetworkChange(target);
  };

  return (
    <div ref={wrapRef} className={'nav-drop network-gear-drop' + (open ? ' open' : '')}>
      <button
        type="button"
        className="network-gear-btn"
        aria-label="Network settings"
        aria-expanded={open}
        aria-haspopup="menu"
        title={isTestnet ? 'Network: Testnet' : 'Network: Mainnet'}
        onClick={() => setOpen((v) => !v)}
      >
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <span className={'network-gear-dot ' + (isTestnet ? 'is-testnet' : 'is-mainnet')} aria-hidden="true" />
      </button>

      {open && (
        <div className="nav-drop-menu network-gear-menu" role="menu" aria-label="Select network">
          <button
            type="button"
            role="menuitemradio"
            aria-checked={!isTestnet}
            className={'nav-drop-item network-gear-item' + (!isTestnet ? ' active' : '')}
            onClick={() => choose('mainnet')}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke={!isTestnet ? '#00ffcc' : 'currentColor'} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M3.6 9h16.8M3.6 15h16.8" />
              <path d="M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
            </svg>
            <span>Mainnet</span>
            {!isTestnet && <span className="network-gear-check" aria-hidden="true">●</span>}
          </button>

          <button
            type="button"
            role="menuitemradio"
            aria-checked={isTestnet}
            className={'nav-drop-item network-gear-item' + (isTestnet ? ' active' : '')}
            onClick={() => choose('testnet')}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke={isTestnet ? '#f59e0b' : 'currentColor'} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 3h6" />
              <path d="M10 3v5.5L5.2 17.6A2 2 0 0 0 7 20.5h10a2 2 0 0 0 1.8-2.9L14 8.5V3" />
              <path d="M7.5 15h9" />
            </svg>
            <span>Testnet</span>
            {isTestnet && <span className="network-gear-check is-testnet" aria-hidden="true">●</span>}
          </button>
        </div>
      )}
    </div>
  );
}
