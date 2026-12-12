import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Droplets, ExternalLink, Wallet } from 'lucide-react';
import { useKeplr } from '../keplr.jsx';
import { fetchWithFallback } from '../lib.js';

const FAUCET_API = import.meta.env.VITE_FAUCET_API || 'https://faucet.luxaecosystem.xyz/api/faucet/provider';
const FAUCET_PAYOUTS_API = `${FAUCET_API}/payouts`;

const FAUCET_POOL_BY_CHAIN = {
  provider: 'cosmos12xacdgeg0futlfywwv265e0mpx8e8mmagz8g42',
  'osmo-test-5': 'osmo12xacdgeg0futlfywwv265e0mpx8e8mmaqe5crc',
  'mocha-4': 'celestia12xacdgeg0futlfywwv265e0mpx8e8mmaegkc08',
  'injective-888': 'inj1x3h33mu3ky6mt7nytvew29j9pxxkxzfp6wmymh',
  'pion-1': 'neutron12xacdgeg0futlfywwv265e0mpx8e8mmavaw20d',
};

function formatTimeAgo(timestamp) {
  if (!timestamp) return '';
  const diffSec = Math.max(1, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return `${diffSec} s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} d ago`;
}

export default function FaucetPage({ chain }) {
  const { acct, setPicker } = useKeplr();
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [poolBalance, setPoolBalance] = useState(null);
  const [poolError, setPoolError] = useState('');
  const [payouts, setPayouts] = useState([]);

  const poolAddr = FAUCET_POOL_BY_CHAIN[chain?.chainId] || '';
  const isSupported = chain?.type === 'testnet' && Boolean(poolAddr);
  const claimLabel = `0.2 ${chain?.display || 'TOKEN'} (200,000 ${chain?.denom || ''})`;

  useEffect(() => {
    setAddress(acct?.address?.startsWith(`${chain.prefix}1`) ? acct.address : '');
  }, [acct?.address, chain.prefix]);

  useEffect(() => {
    if (!isSupported) return undefined;
    const controller = new AbortController();
    setPoolBalance(null);
    setPoolError('');

    fetchWithFallback(chain, 'lcd', `/cosmos/bank/v1beta1/balances/${poolAddr}`, {
      signal: controller.signal,
    })
      .then(async response => {
        if (!response.ok) throw new Error(`LCD request failed (HTTP ${response.status}).`);
        return response.json();
      })
      .then(data => {
        if (controller.signal.aborted) return;
        const balance = data?.balances?.find(item => item.denom === chain.denom);
        const amount = balance ? Number(balance.amount) / 10 ** chain.decimals : 0;
        if (!Number.isFinite(amount)) throw new Error('The faucet balance is invalid.');
        setPoolBalance(`${amount.toFixed(2)} ${chain.display}`);
      })
      .catch(fetchError => {
        if (fetchError.name !== 'AbortError' && !controller.signal.aborted) {
          setPoolError(`Unable to load faucet balance: ${fetchError.message || 'unknown error'}`);
        }
      });

    fetch(`${FAUCET_PAYOUTS_API}?chain_id=${encodeURIComponent(chain.chainId)}`, {
      signal: controller.signal,
    })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!controller.signal.aborted && Array.isArray(data?.payouts)) {
          setPayouts(data.payouts);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [chain, chain.id, chain.chainId, chain.decimals, chain.denom, chain.display, isSupported, poolAddr, result]);

  async function handleClaim(event) {
    event.preventDefault();
    setError('');
    setResult(null);

    const target = address.trim();
    if (!isSupported) {
      setError('The faucet is available only on supported Testnet networks.');
      return;
    }
    if (!target.startsWith(`${chain.prefix}1`)) {
      setError(`Enter a valid address with the ${chain.prefix}1... prefix.`);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(FAUCET_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: target, chain_id: chain.chainId }),
      });
      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error(`The faucet returned an invalid response (HTTP ${response.status}).`);
      }
      if (!response.ok) {
        const detail = typeof data?.detail === 'string' ? ` Dettaglio: ${data.detail}` : '';
        throw new Error(`Faucet request failed (HTTP ${response.status}).${detail}`);
      }

      let txHash = data?.txhash || '';
      if (!txHash && data?.tx) {
        try {
          const transaction = typeof data.tx === 'string' ? JSON.parse(data.tx) : data.tx;
          txHash = transaction?.txhash || '';
        } catch {
          txHash = '';
        }
      }

      const txHashValue = typeof txHash === 'string' && /^[\da-f]{64}$/i.test(txHash)
        ? txHash.toUpperCase()
        : '';
      setResult({
        address: typeof data?.address === 'string' ? data.address : target,
        amount: data?.display_amount || claimLabel,
        chainId: typeof data?.chain_id === 'string' ? data.chain_id : chain.chainId,
        txHash: txHashValue,
      });
      setAddress('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to contact the faucet server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="faucet-wrap">
      <div className="faucet-card">
        <div className="faucet-head">
          <span className="faucet-logo-mark" aria-label={`${chain.display} testnet`}>
            <img src={chain.logo || '/logos/cosmoshub.png'} alt={`${chain.display} logo`} />
            <span className="faucet-logo-status" title="Testnet" />
          </span>
          <div>
            <span className="faucet-tag">{chain.name} · {chain.chainId}</span>
            <h2>{chain.name} Faucet</h2>
            <p className="muted">
              Request <strong>{claimLabel}</strong> to test validators and IBC transfers in the LUXA ecosystem.
            </p>
          </div>
        </div>

        <div className="faucet-network-legend">
          <strong>Network status</strong>
          <p>
            <span className="faucet-legend-dot is-testnet" aria-hidden="true" />
            <span><b>Yellow circle (Testnet):</b> indicates the test network. Distributed tokens are for testing only and cannot be transferred to the live network.</span>
          </p>
          <p>
            <span className="faucet-legend-dot is-mainnet" aria-hidden="true" />
            <span><b>Green circle (Mainnet):</b> identifies the live LUXA network <code>luxa-1</code>.</span>
          </p>
        </div>

        {!isSupported ? (
          <div className="faucet-alert warn" role="status">
            <AlertCircle size={18} />
            <div>
              <strong>Testnet faucet only:</strong>{' '}
              <Link to="/cosmos-provider-testnet/faucet">Cosmos Provider Testnet (provider)</Link>.
            </div>
          </div>
        ) : (
          <>
            <div className="faucet-pool">
              <span>Faucet balance</span>
              <strong>{poolBalance || (poolError ? 'Unavailable' : 'Loading...')}</strong>
              {poolError && <p className="faucet-error" role="status">{poolError}</p>}
            </div>

            {!acct && (
              <button type="button" className="stake-btn ghost faucet-connect" onClick={() => setPicker(true)}>
                <Wallet size={16} /> Connect wallet
              </button>
            )}

            <form className="faucet-form" onSubmit={handleClaim}>
              <label htmlFor="faucet-address">Wallet address ({chain.prefix}1...)</label>
              <input
                id="faucet-address"
                value={address}
                onChange={event => setAddress(event.target.value)}
                placeholder={`${chain.prefix}1...`}
                autoComplete="off"
                spellCheck="false"
                disabled={loading}
                required
              />
              <button type="submit" disabled={loading || !address.trim()}>
                <Droplets size={16} /> {loading ? 'Sending request...' : `Request 0.2 ${chain.display} (Testnet)`}
              </button>
            </form>

            {error && <div className="faucet-alert error" role="alert"><AlertCircle size={18} /> {error}</div>}
            {result && (
              <div className="faucet-alert success" role="status">
                <CheckCircle2 size={18} />
                <div>
                  <strong>Tokens sent successfully!</strong>
                  <p>Address: <code>{result.address}</code></p>
                  <p>Amount: <code>{result.amount}</code> (chain: {result.chainId})</p>
                  {result.txHash && (
                    <>
                      <p className="faucet-tx-hash">Transaction hash: <code>{result.txHash}</code></p>
                      <Link to={`/${chain.id}/tx/${result.txHash}`}>
                        View transaction details <ExternalLink size={14} />
                      </Link>
                    </>
                  )}
                </div>
              </div>
            )}

            <div
              className="faucet-payouts"
              style={{
                marginTop: '1.5rem',
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                paddingTop: '1.25rem',
              }}
            >
              <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.05rem' }}>Recent payouts</h3>
              {payouts.length === 0 ? (
                <p className="muted" style={{ fontSize: '0.875rem' }}>No recent payouts yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {payouts.map((item, idx) => {
                    const cleanHash = typeof item.txhash === 'string' && /^[\da-f]{64}$/i.test(item.txhash)
                      ? item.txhash.toUpperCase()
                      : '';
                    return (
                      <div
                        key={`${cleanHash || item.address}-${idx}`}
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.6rem',
                          padding: '0.65rem 0',
                          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                          fontSize: '0.85rem',
                        }}
                      >
                        <span style={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                          {item.address}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginLeft: 'auto' }}>
                          <span
                            style={{
                              padding: '0.15rem 0.6rem',
                              borderRadius: '999px',
                              border: '1px solid rgba(255, 255, 255, 0.16)',
                              fontSize: '0.75rem',
                            }}
                          >
                            {item.source || 'Web'}
                          </span>
                          <strong>{item.amount || `0.2 ${chain.display}`}</strong>
                          <span className="muted" style={{ fontSize: '0.78rem' }}>
                            {formatTimeAgo(item.timestamp)}
                          </span>
                          {cleanHash && (
                            <Link to={`/${chain.id}/tx/${cleanHash}`} title="View transaction details">
                              <ExternalLink size={14} />
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}