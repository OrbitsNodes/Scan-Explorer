import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Search, ArrowUpDown, RefreshCw } from 'lucide-react';
import { C, api, fmt, fmtCompact, short } from '../lib.js';
import { Card, Copy, Load } from '../ui.jsx';

function VaultSafeIcon({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 8.5v-1M12 16.5v-1M8.5 12h-1M16.5 12h-1" />
      <path d="M7 20v1.5M17 20v1.5" />
    </svg>
  );
}

function sumDenom(list, denom) {
  let total = 0n;
  for (const item of list || []) {
    if (item?.denom === denom && /^\d+$/.test(String(item.amount || ''))) {
      total += BigInt(item.amount);
    }
  }
  return total;
}

function extractAddress(acc) {
  return acc?.address || acc?.base_account?.address || acc?.base_vesting_account?.base_account?.address || '';
}

function extractAccountType(acc) {
  const raw = String(acc?.['@type'] || '');
  return raw ? raw.split('.').pop() : 'Account';
}

async function fetchAccountSnapshot(address, denom) {
  const [balRes, delRes, unbRes, rewRes] = await Promise.all([
    api(`/cosmos/bank/v1beta1/balances/${address}`).catch(() => null),
    api(`/cosmos/staking/v1beta1/delegations/${address}`).catch(() => null),
    api(`/cosmos/staking/v1beta1/unbonding_delegations/${address}`).catch(() => null),
    api(`/cosmos/distribution/v1beta1/delegators/${address}/rewards`).catch(() => null),
  ]);

  const available = sumDenom(balRes?.balances, denom);

  let delegated = 0n;
  for (const d of delRes?.delegation_responses || []) {
    const amt = d?.balance?.denom === denom ? d.balance.amount : '0';
    if (/^\d+$/.test(String(amt))) delegated += BigInt(amt);
  }

  let unbonding = 0n;
  for (const u of unbRes?.unbonding_responses || []) {
    for (const e of u?.entries || []) {
      if (/^\d+$/.test(String(e?.balance || ''))) unbonding += BigInt(e.balance);
    }
  }

  let rewards = 0n;
  for (const r of rewRes?.total || []) {
    if (r?.denom === denom && r?.amount) {
      const whole = String(r.amount).split('.')[0];
      if (/^\d+$/.test(whole)) rewards += BigInt(whole);
    }
  }

  const total = available + delegated + unbonding + rewards;
  return { address, available, delegated, unbonding, rewards, total };
}

export function AccountsDirectoryPage() {
  const [rows, setRows] = useState([]);
  const [supply, setSupply] = useState(0n);
  const [totalAccounts, setTotalAccounts] = useState(0);
  const [nextKey, setNextKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [err, setErr] = useState('');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('total');
  const [sortAsc, setSortAsc] = useState(false);

  const loadPage = async (pageKey = '', append = false) => {
    try {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setErr('');

      const qs = pageKey
        ? `pagination.limit=20&pagination.key=${encodeURIComponent(pageKey)}`
        : 'pagination.limit=20&pagination.count_total=true';

      const [accRes, supRes] = await Promise.all([
        api(`/cosmos/auth/v1beta1/accounts?${qs}`),
        append ? Promise.resolve(null) : api(`/cosmos/bank/v1beta1/supply/by_denom?denom=${encodeURIComponent(C.denom)}`).catch(() => null),
      ]);

      if (!append && supRes?.amount?.amount && /^\d+$/.test(String(supRes.amount.amount))) {
        setSupply(BigInt(supRes.amount.amount));
      }
      if (!append && accRes?.pagination?.total) {
        setTotalAccounts(Number(accRes.pagination.total) || 0);
      }
      setNextKey(accRes?.pagination?.next_key || '');

      const addresses = (accRes?.accounts || []).map(extractAddress).filter(Boolean);
      const enriched = await Promise.all(addresses.map(addr => fetchAccountSnapshot(addr, C.denom)));
      setRows(prev => (append ? [...prev, ...enriched] : enriched));
    } catch (e) {
      setErr(e?.message || 'Failed to load on-chain accounts');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    setRows([]);
    loadPage('', false);
  }, [C.id]);

  const sorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? rows.filter(r => r.address.toLowerCase().includes(q)) : [...rows];
    list.sort((a, b) => {
      const av = a[sortBy] ?? 0n;
      const bv = b[sortBy] ?? 0n;
      if (av === bv) return 0;
      return sortAsc ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
    });
    return list;
  }, [rows, query, sortBy, sortAsc]);

  const toggleSort = key => {
    if (sortBy === key) setSortAsc(v => !v);
    else { setSortBy(key); setSortAsc(false); }
  };

  const sharePct = total => {
    if (!supply || supply === 0n) return '—';
    const bps = Number((total * 10000n) / supply);
    return (bps / 100).toFixed(2) + '%';
  };

  return (
    <div className="acc-page">
      <div className="acc-hero-banner">
        <div className="acc-hero-title">
          <VaultSafeIcon size={22} />
          <h2>Known Accounts List — {C.name}</h2>
        </div>
        <p>
          Live on-chain balances, delegated stake, unbonding, and staking rewards queried directly from {C.chainId}.
          {totalAccounts > 0 ? ` Total indexed accounts: ${totalAccounts.toLocaleString()}.` : ''}
        </p>
      </div>

      <div className="acc-toolbar">
        <div className="acc-search-box">
          <Search size={15} />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={`Filter loaded addresses (${C.prefix}1…)`}
            aria-label="Filter accounts"
          />
        </div>
        <button type="button" className="btn" onClick={() => loadPage('', false)} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {err && <Card><p className="err">{err}</p></Card>}
      {loading ? <Load /> : (
        <Card>
          <div className="acc-table-wrap">
            <table className="acc-table">
              <thead>
                <tr>
                  <th>Address</th>
                  <th><button type="button" className="acc-sort-btn" onClick={() => toggleSort('available')}>Available <ArrowUpDown size={12} /></button></th>
                  <th><button type="button" className="acc-sort-btn" onClick={() => toggleSort('delegated')}>Delegated <ArrowUpDown size={12} /></button></th>
                  <th><button type="button" className="acc-sort-btn" onClick={() => toggleSort('unbonding')}>Unbonding <ArrowUpDown size={12} /></button></th>
                  <th><button type="button" className="acc-sort-btn" onClick={() => toggleSort('rewards')}>Rewards <ArrowUpDown size={12} /></button></th>
                  <th><button type="button" className="acc-sort-btn" onClick={() => toggleSort('total')}>Total <ArrowUpDown size={12} /></button></th>
                  <th>Share of Total</th>
                </tr>
              </thead>
              <tbody>
                {sorted.length === 0 ? (
                  <tr><td colSpan={7} className="muted" style={{ textAlign: 'center', padding: 20 }}>No matching accounts in current batch.</td></tr>
                ) : sorted.map(r => (
                  <tr key={r.address}>
                    <td>
                      <div className="acc-addr-cell">
                        <Link to={`/${C.id}/account/${r.address}`}>{short(r.address, 12, 8)}</Link>
                        <Copy text={r.address} />
                      </div>
                    </td>
                    <td>{fmtCompact(r.available)} {C.display}</td>
                    <td>{fmtCompact(r.delegated)} {C.display}</td>
                    <td>{fmtCompact(r.unbonding)} {C.display}</td>
                    <td>{fmtCompact(r.rewards)} {C.display}</td>
                    <td><b>{fmtCompact(r.total)} {C.display}</b></td>
                    <td>{sharePct(r.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {nextKey && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 14 }}>
              <button type="button" className="btn" onClick={() => loadPage(nextKey, true)} disabled={loadingMore}>
                {loadingMore ? 'Loading…' : 'Load More Accounts'}
              </button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

export function AccountStatisticsPage() {
  const [totalAccounts, setTotalAccounts] = useState(0);
  const [typesMap, setTypesMap] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    setLoading(true);
    api('/cosmos/auth/v1beta1/accounts?pagination.limit=100&pagination.count_total=true')
      .then(res => {
        if (!live) return;
        setTotalAccounts(Number(res?.pagination?.total || (res?.accounts || []).length));
        const counts = new Map();
        for (const a of res?.accounts || []) {
          const t = extractAccountType(a);
          counts.set(t, (counts.get(t) || 0) + 1);
        }
        setTypesMap(Array.from(counts.entries()).sort((a, b) => b[1] - a[1]));
      })
      .catch(() => {})
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [C.id]);

  const exportCsv = () => {
    const lines = ['AccountType,SampleCount', ...typesMap.map(([k, v]) => `${k},${v}`)];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${C.id}-account-statistics.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxCount = Math.max(1, ...typesMap.map(([, v]) => v));

  return (
    <div className="acc-page">
      <div className="acc-stat-head">
        <div>
          <h2 style={{ margin: 0 }}>Account Statistics — {C.name}</h2>
          <p className="muted" style={{ margin: '4px 0 0' }}>
            Total Accounts on {C.chainId}: <b>{totalAccounts.toLocaleString()}</b>
          </p>
        </div>
        <button type="button" className="btn" onClick={exportCsv} disabled={!typesMap.length}>
          <Download size={14} /> Export As CSV
        </button>
      </div>

      {loading ? <Load /> : (
        <Card>
          <h3 style={{ marginTop: 0 }}>Account Type Distribution (Sampled 100)</h3>
          <div className="acc-bars">
            {typesMap.map(([label, count]) => (
              <div key={label} className="acc-bar-row">
                <div className="acc-bar-meta">
                  <span>{label}</span>
                  <b>{count}</b>
                </div>
                <div className="acc-bar-track">
                  <div className="acc-bar-fill" style={{ width: `${Math.round((count / maxCount) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export function ChainStatisticsPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    setLoading(true);
    Promise.all([
      api(`/cosmos/bank/v1beta1/supply/by_denom?denom=${encodeURIComponent(C.denom)}`).catch(() => null),
      api('/cosmos/staking/v1beta1/pool').catch(() => null),
      api('/cosmos/mint/v1beta1/inflation').catch(() => null),
      api('/cosmos/distribution/v1beta1/community_pool').catch(() => null),
    ])
      .then(([sup, pool, inf, comm]) => {
        if (!live) return;
        const supply = BigInt(sup?.amount?.amount || '0');
        const bonded = BigInt(pool?.pool?.bonded_tokens || '0');
        const unbonding = BigInt(pool?.pool?.not_bonded_tokens || '0');
        const inflation = inf?.inflation ? (Number(inf.inflation) * 100).toFixed(2) + '%' : '—';
        const commCoin = (comm?.pool || []).find(x => x.denom === C.denom);
        const commAmt = commCoin?.amount ? BigInt(String(commCoin.amount).split('.')[0] || '0') : 0n;
        setStats({ supply, bonded, unbonding, inflation, commAmt });
      })
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [C.id]);

  const bondedPct = stats && stats.supply > 0n
    ? Number((stats.bonded * 10000n) / stats.supply) / 100
    : 0;
  const liquid = stats && stats.supply > stats.bonded
    ? stats.supply - stats.bonded
    : 0n;

  return (
    <div className="acc-page">
      <div style={{ marginBottom: 14 }}>
        <h2 style={{ margin: 0 }}>Chain Statistics — {C.name}</h2>
        <p className="muted" style={{ margin: '4px 0 0' }}>
          Live Supply vs Staked telemetry on {C.chainId}
        </p>
      </div>

      {loading || !stats ? <Load /> : (
        <>
          <div className="acc-kpi-grid">
            <Card>
              <div className="muted">Total Supply</div>
              <div className="acc-kpi-val">{fmtCompact(stats.supply)} {C.display}</div>
            </Card>
            <Card>
              <div className="muted">Staked (Bonded)</div>
              <div className="acc-kpi-val" style={{ color: '#2ea8e6' }}>{fmtCompact(stats.bonded)} {C.display}</div>
            </Card>
            <Card>
              <div className="muted">Bonded Ratio</div>
              <div className="acc-kpi-val" style={{ color: '#34d399' }}>{bondedPct.toFixed(2)}%</div>
            </Card>
            <Card>
              <div className="muted">Inflation</div>
              <div className="acc-kpi-val">{stats.inflation}</div>
            </Card>
          </div>

          <Card>
            <h3 style={{ marginTop: 0 }}>Supply vs Staked</h3>
            <div className="acc-supply-visual">
              <div className="acc-supply-bar">
                <div className="acc-supply-bonded" style={{ width: `${Math.min(100, bondedPct)}%` }} />
              </div>
              <div className="acc-supply-legend">
                <span><i className="dot-bonded" /> Staked: {fmt(stats.bonded)} {C.display} ({bondedPct.toFixed(2)}%)</span>
                <span><i className="dot-liquid" /> Liquid / Unbonding: {fmt(liquid)} {C.display}</span>
                <span>Community Pool: {fmtCompact(stats.commAmt)} {C.display}</span>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
