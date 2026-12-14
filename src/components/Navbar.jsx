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

export function HelpMenu() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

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

  return (
    <div ref={wrapRef} className={'nav-drop network-gear-drop' + (open ? ' open' : '')}>
      <button
        type="button"
        className="network-gear-btn"
        aria-label="Help & Feedback"
        aria-expanded={open}
        aria-haspopup="menu"
        title="Help & Feedback"
        onClick={() => setOpen((v) => !v)}
      >
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.5a2.6 2.6 0 0 1 5 .8c0 1.8-2.5 2.2-2.5 3.7" />
          <circle cx="12" cy="17.2" r="0.7" fill="currentColor" stroke="none" />
        </svg>
      </button>

      {open && (
        <div className="nav-drop-menu network-gear-menu" role="menu" aria-label="Help & Community">
          <a
            href="https://luxaecosystem.xyz"
            target="_blank"
            rel="noopener noreferrer"
            className="nav-drop-item"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
            <span>How LUXA works</span>
          </a>

          <a
            href="https://luxaecosystem.xyz/chat"
            target="_blank"
            rel="noopener noreferrer"
            className="nav-drop-item"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            </svg>
            <span>Provide feedback</span>
          </a>

          <a
            href="https://x.com/luxaecosystem"
            target="_blank"
            rel="noopener noreferrer"
            className="nav-drop-item"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            <span>@luxaecosystem</span>
          </a>

          <a
            href="https://linkedin.com/company/luxa-ecosystem"
            target="_blank"
            rel="noopener noreferrer"
            className="nav-drop-item"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
              <rect x="2" y="9" width="4" height="12" />
              <circle cx="4" cy="4" r="2" />
            </svg>
            <span>LinkedIn</span>
          </a>

          <a
            href="mailto:contact@luxaecosystem.xyz"
            className="nav-drop-item"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
            <span>contact@luxaecosystem.xyz</span>
          </a>
        </div>
      )}
    </div>
  );
}
