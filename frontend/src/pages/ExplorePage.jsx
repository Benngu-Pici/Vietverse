import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from '../config/firebase';
import { provinceData } from '../utils/provinces';
import VV from '../utils/vvLearn';
import Navbar from '../components/Navbar';
import './ExplorePage.css';

function fmtNumber(n) {
  return n ? n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '—';
}

function ImageSlot({ url }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);

  if (!url || failed) {
    return (
      <div className="dl-img-slot">
        <svg viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="1.5">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      </div>
    );
  }
  return (
    <div className="dl-img-slot">
      <img src={url} alt="" onError={() => setFailed(true)} />
    </div>
  );
}

function CardThumb({ url, title }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) {
    return (
      <div className="card-thumb">
        <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      </div>
    );
  }
  return (
    <div className="card-thumb">
      <img src={url} alt={title} onError={() => setFailed(true)} />
    </div>
  );
}

export default function ExplorePage() {
  const location = useLocation();
  const svgWrapRef = useRef(null);
  const transformRef = useRef({ scale: 1, x: 0, y: 0, dragging: false, sx: 0, sy: 0, touchDist: 0 });

  const [tooltip, setTooltip] = useState(null);
  const [status, setStatus] = useState(null);

  const [panelOpen, setPanelOpen] = useState(false);
  const [currentProvId, setCurrentProvId] = useState(null);
  const [provDoc, setProvDoc] = useState(null);
  const [loadingProv, setLoadingProv] = useState(false);

  const [cardsOpen, setCardsOpen] = useState(false);
  const [catType, setCatType] = useState('culture');
  const [catItems, setCatItems] = useState([]);
  const [loadingCards, setLoadingCards] = useState(false);

  const [detailItem, setDetailItem] = useState(null);
  const [mobileDetailRightOpen, setMobileDetailRightOpen] = useState(false);

  const showStatus = useCallback((msg, isError = false) => {
    setStatus({ msg, isError });
    setTimeout(() => {
      setStatus((prev) => (prev && prev.msg === msg ? null : prev));
    }, 3000);
  }, []);

  const fetchProvince = useCallback(
    async (id) => {
      try {
        const snap = await getDoc(doc(db, 'provinces', id));
        if (snap.exists()) {
          return snap.data();
        }
        showStatus('⚠ Không tìm thấy dữ liệu cho: ' + id, true);
      } catch (e) {
        console.error('[Firestore]', e);
        showStatus('Lỗi kết nối Firestore: ' + e.message, true);
      }
      return null;
    },
    [showStatus]
  );

  const openPanel = useCallback(
    async (provinceId) => {
      setCurrentProvId(provinceId);
      setCardsOpen(false);
      setPanelOpen(true);
      setLoadingProv(true);
      setProvDoc(null);

      const data = await fetchProvince(provinceId);
      setProvDoc(data);
      setLoadingProv(false);
    },
    [fetchProvince]
  );

  const openCardsPanel = async (type) => {
    setCatType(type);
    setCardsOpen(true);
    setLoadingCards(true);
    const data = await fetchProvince(currentProvId);
    setProvDoc(data);
    setCatItems(data && data[type] ? data[type] : []);
    setLoadingCards(false);
  };

  const applyTransform = useCallback(() => {
    const svg = svgWrapRef.current?.querySelector('svg');
    if (svg) {
      const { x, y, scale } = transformRef.current;
      svg.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
    }
  }, []);

  useEffect(() => {
    document.title = 'Vietverse | Khám Phá';
    let cancelled = false;

    const wrap = svgWrapRef.current;
    if (!wrap) return;

    fetch('/assets/svg/vietnam.svg')
      .then((r) => {
        if (!r.ok) throw new Error('no svg');
        return r.text();
      })
      .then(async (svgText) => {
        if (cancelled || !svgWrapRef.current) return;
        svgWrapRef.current.innerHTML = svgText;
        const svgEl = svgWrapRef.current.querySelector('svg');
        if (!svgEl) return;

        svgEl.querySelectorAll('path').forEach((path) => {
          const id = path.getAttribute('id');
          const info = provinceData[id];
          path.setAttribute('fill', info?.color || '#e8e8e8');
          path.setAttribute('stroke', '#fff');
          path.setAttribute('stroke-width', '0.5');

          if (info) {
            path.addEventListener('mousemove', (e) => {
              setTooltip({
                name: info.name,
                body: `${fmtNumber(info.area)} km²  |  ${fmtNumber(info.population)} người`,
                x: e.clientX + 14,
                y: e.clientY + 10,
              });
            });
            path.addEventListener('mouseleave', () => setTooltip(null));
            path.addEventListener('click', (e) => {
              e.stopPropagation();
              setTooltip(null);
              openPanel(id);
            });
          }
        });

        svgEl.addEventListener('mousedown', (e) => {
          const t = transformRef.current;
          t.dragging = true;
          t.sx = e.clientX - t.x;
          t.sy = e.clientY - t.y;
          svgEl.style.cursor = 'grabbing';
        });

        // Deep-link ?province=...
        const q = VV.readQuery(location.search);
        if (q.provinces.length) {
          const provIndex = [];
          try {
            const snap = await getDocs(collection(db, 'provinces'));
            snap.forEach((d) => {
              const x = d.data() || {};
              const jsName = provinceData[d.id]?.name;
              provIndex.push({ id: d.id, names: [d.id, x.name, x.title, jsName].filter(Boolean) });
            });
          } catch (err) {
            console.warn('[provinces]', err.message);
          }
          Object.keys(provinceData).forEach((id) => {
            if (!provIndex.some((p) => p.id === id)) {
              provIndex.push({ id, names: [id, provinceData[id].name].filter(Boolean) });
            }
          });
          let found = false;
          for (const want of q.provinces) {
            const k = VV.key(want);
            const hit = provIndex.find((p) => p.names.some((n) => VV.key(n) === k));
            if (hit) {
              openPanel(hit.id);
              found = true;
              break;
            }
          }
          if (!found) showStatus('Chưa có dữ liệu cho: ' + q.provinces[0], true);
        }
      })
      .catch(() => {
        if (!cancelled) showStatus('Không tải được bản đồ vietnam.svg', true);
      });

    const onMouseMove = (e) => {
      const t = transformRef.current;
      if (!t.dragging) return;
      t.x = e.clientX - t.sx;
      t.y = e.clientY - t.sy;
      applyTransform();
    };
    const onMouseUp = () => {
      transformRef.current.dragging = false;
      const svg = svgWrapRef.current?.querySelector('svg');
      if (svg) svg.style.cursor = 'grab';
    };
    const onWheel = (e) => {
      e.preventDefault();
      const t = transformRef.current;
      t.scale = Math.min(Math.max(t.scale * (e.deltaY < 0 ? 1.1 : 0.9), 0.35), 14);
      applyTransform();
    };
    const onTouchStart = (e) => {
      const t = transformRef.current;
      if (e.touches.length === 1) {
        t.dragging = true;
        t.sx = e.touches[0].clientX - t.x;
        t.sy = e.touches[0].clientY - t.y;
      } else if (e.touches.length === 2) {
        t.touchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    };
    const onTouchMove = (e) => {
      const t = transformRef.current;
      if (e.touches.length === 1 && t.dragging) {
        t.x = e.touches[0].clientX - t.sx;
        t.y = e.touches[0].clientY - t.sy;
        applyTransform();
      } else if (e.touches.length === 2 && t.touchDist > 0) {
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        t.scale = Math.min(Math.max(t.scale * (d / t.touchDist), 0.35), 14);
        t.touchDist = d;
        applyTransform();
      }
    };
    const onTouchEnd = () => {
      transformRef.current.dragging = false;
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    wrap.addEventListener('wheel', onWheel, { passive: false });
    wrap.addEventListener('touchstart', onTouchStart, { passive: true });
    wrap.addEventListener('touchmove', onTouchMove, { passive: true });
    wrap.addEventListener('touchend', onTouchEnd);

    return () => {
      cancelled = true;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      wrap.removeEventListener('wheel', onWheel);
      wrap.removeEventListener('touchstart', onTouchStart);
      wrap.removeEventListener('touchmove', onTouchMove);
      wrap.removeEventListener('touchend', onTouchEnd);
    };
  }, [applyTransform, location.search, openPanel, showStatus]);

  const zoom = (factor) => {
    const t = transformRef.current;
    t.scale = Math.min(Math.max(t.scale * factor, 0.35), 14);
    applyTransform();
  };

  const info = currentProvId ? provinceData[currentProvId] : null;
  const provNameDisplay = info ? info.name.toUpperCase() : currentProvId || '—';

  const getMinigameHref = (item) => {
    if (item?.minigameUrl) return item.minigameUrl;
    const mgProv = provDoc?.name || provDoc?.title || info?.name || currentProvId || '';
    let u = '/minigame?province=' + encodeURIComponent(mgProv);
    const mt = VV.toArr(item?.minigameTags);
    if (mt.length) u += '&tags=' + encodeURIComponent(mt.join(','));
    return u;
  };

  const renderVideo = (videoUrl) => {
    if (!videoUrl) {
      return (
        <div className="dr-video-placeholder">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <polygon points="23 7 16 12 23 17 23 7" />
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
          </svg>
          <span>Chưa có video</span>
        </div>
      );
    }
    const ytMatch = videoUrl.match(/(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (ytMatch || videoUrl.includes('youtube.com/embed')) {
      const embedUrl = ytMatch ? `https://www.youtube.com/embed/${ytMatch[1]}?rel=0` : videoUrl;
      return (
        <iframe
          src={embedUrl}
          title="Video"
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        />
      );
    }
    return <video src={videoUrl} controls preload="metadata" />;
  };

  return (
    <div className="explore-page">
      <Navbar position="relative" activePath="/explore" />

      <div className="explore-main">
        <div className={`map-container ${panelOpen ? 'panel-open' : ''}`}>
          <div className="vietnam-svg-wrapper" ref={svgWrapRef} />
          <div className="zoom-controls">
            <button type="button" title="Phóng to" onClick={() => zoom(1.2)}>
              +
            </button>
            <button type="button" title="Thu nhỏ" onClick={() => zoom(1 / 1.2)}>
              −
            </button>
          </div>
        </div>

        <div className={`side-panel ${panelOpen ? 'open' : ''}`}>
          <div className="sp-header">
            <button
              className="sp-close"
              type="button"
              title="Đóng"
              onClick={() => {
                setPanelOpen(false);
                setCardsOpen(false);
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
            <div className="sp-province-name">{provNameDisplay}</div>
          </div>

          <div className="sp-cat-buttons">
            <button className="cat-btn" type="button" onClick={() => openCardsPanel('history')}>
              {provDoc?.historyBg && <img className="cat-bg" src={provDoc.historyBg} alt="" />}
              <div className="cat-overlay" />
              <span className="cat-label">LỊCH SỬ</span>
            </button>
            <button className="cat-btn" type="button" onClick={() => openCardsPanel('culture')}>
              {provDoc?.cultureBg && <img className="cat-bg" src={provDoc.cultureBg} alt="" />}
              <div className="cat-overlay" />
              <span className="cat-label">VĂN HÓA</span>
            </button>
          </div>

          <div className="sp-info">
            {loadingProv ? (
              <div className="sp-loading">
                <div className="spinner" />
                <span>Đang tải...</span>
              </div>
            ) : (
              <ul>
                <li>
                  <span className="info-label">Diện tích:</span> {info ? `${fmtNumber(info.area)} km²` : '—'}
                </li>
                <li>
                  <span className="info-label">Dân số:</span> {info ? `${fmtNumber(info.population)} người` : '—'}
                </li>
                <li>
                  <span className="info-label">Đặc điểm nổi bật:</span>
                  <ul className="sublist">
                    {(provDoc?.features || []).length > 0 ? (
                      provDoc.features.map((f, idx) => <li key={idx}>{f}</li>)
                    ) : (
                      <li>Chưa có dữ liệu</li>
                    )}
                  </ul>
                </li>
              </ul>
            )}
          </div>

          <div className={`cards-panel ${cardsOpen ? 'open' : ''}`}>
            <div className="cp-header">
              <button className="cp-back" type="button" onClick={() => setCardsOpen(false)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <div className="cp-title">{catType === 'history' ? 'LỊCH SỬ' : 'VĂN HÓA'}</div>
            </div>
            <div className="cp-grid">
              {loadingCards ? (
                <div className="sp-loading" style={{ gridColumn: 'span 2' }}>
                  <div className="spinner" />
                  <span>Đang tải...</span>
                </div>
              ) : catItems.length === 0 ? (
                <div className="empty-state">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 8v4M12 16h.01" />
                  </svg>
                  <p>
                    Chưa có dữ liệu {catType === 'history' ? 'lịch sử' : 'văn hóa'}
                    <br />
                    cho tỉnh này.
                  </p>
                </div>
              ) : (
                catItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="card-item"
                    onClick={() => {
                      setDetailItem(item);
                      setMobileDetailRightOpen(false);
                    }}
                  >
                    <CardThumb url={item.thumbUrl} title={item.title || '—'} />
                    <div className="card-label">{item.title || '—'}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <div className={`detail-page ${detailItem ? 'open' : ''}`}>
        <Navbar position="relative" activePath="/explore" />
        <div className="detail-body">
          <button
            className="dr-toggle-btn"
            type="button"
            title="Xem thêm"
            onClick={() => setMobileDetailRightOpen((v) => !v)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="1" />
              <circle cx="19" cy="12" r="1" />
              <circle cx="5" cy="12" r="1" />
            </svg>
          </button>

          <div className={`detail-left ${mobileDetailRightOpen ? 'blurred' : ''}`}>
            <div className="dl-header">
              <button className="dl-back" type="button" onClick={() => setDetailItem(null)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <div className="dl-title">
                {catType === 'history' ? 'LỊCH SỬ' : 'VĂN HÓA'}: {detailItem?.title || '—'}
              </div>
            </div>
            <div className="dl-content">
              <p className="dl-text">{detailItem?.text || ''}</p>
              <div className="dl-images">
                <ImageSlot url={detailItem?.img1} />
                <ImageSlot url={detailItem?.img2} />
              </div>
            </div>
          </div>

          <div className={`detail-right ${mobileDetailRightOpen ? 'mobile-open' : ''}`}>
            <button
              className="dr-close-btn"
              type="button"
              title="Đóng"
              onClick={() => setMobileDetailRightOpen(false)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>

            <div className="dr-video-wrap">{renderVideo(detailItem?.videoUrl)}</div>

            {detailItem?.bookUrl ? (
              detailItem.bookUrl.startsWith('http') ? (
                <a className="dr-btn" href={detailItem.bookUrl} target="_blank" rel="noopener noreferrer">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
                  </svg>
                  Sách / thông tin
                </a>
              ) : (
                <Link className="dr-btn" to={`/${detailItem.bookUrl.replace(/^\//, '').replace(/\.html/, '')}`}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
                  </svg>
                  Sách / thông tin
                </Link>
              )
            ) : (
              <span className="dr-btn disabled">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
                </svg>
                Sách / thông tin
              </span>
            )}

            {detailItem && (
              detailItem.minigameUrl && detailItem.minigameUrl.startsWith('http') ? (
                <a className="dr-btn" href={detailItem.minigameUrl} target="_blank" rel="noopener noreferrer">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="7" width="20" height="15" rx="2" />
                    <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
                    <line x1="12" y1="12" x2="12" y2="16" />
                    <line x1="10" y1="14" x2="14" y2="14" />
                  </svg>
                  Minigame
                </a>
              ) : (
                <Link className="dr-btn" to={getMinigameHref(detailItem)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="7" width="20" height="15" rx="2" />
                    <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
                    <line x1="12" y1="12" x2="12" y2="16" />
                    <line x1="10" y1="14" x2="14" y2="14" />
                  </svg>
                  Minigame
                </Link>
              )
            )}
          </div>
        </div>
      </div>

      {tooltip && (
        <div className="map-tooltip" style={{ left: tooltip.x, top: tooltip.y }}>
          <div className="tt-head">{tooltip.name}</div>
          <div className="tt-body">{tooltip.body}</div>
        </div>
      )}

      {status && <div className={`fs-status ${status.isError ? 'error' : ''}`}>{status.msg}</div>}
    </div>
  );
}
