import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

function useAnimatedStat(rawVal, suffix = '') {
  const [display, setDisplay] = useState('—');

  useEffect(() => {
    if (!rawVal) {
      setDisplay('—');
      return;
    }
    const str = String(rawVal).trim();
    const numericMatch = str.match(/^[\d.,]+$/);
    if (!numericMatch) {
      setDisplay(str);
      return;
    }
    const hasCommaDec = str.includes(',');
    const decPart = hasCommaDec ? str.split(',')[1] : '';
    const intTarget = parseInt(str.split(',')[0].replace(/\./g, ''), 10);
    if (Number.isNaN(intTarget)) {
      setDisplay(str + suffix);
      return;
    }
    const duration = 560;
    const start = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const cur = Math.round(intTarget * eased);
      const formatted = fmtNumber(cur) + (hasCommaDec && p >= 1 ? ',' + decPart : '');
      setDisplay(formatted + suffix);
      if (p < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [rawVal, suffix]);

  return display;
}

const PROVINCE_LIST = Object.entries(provinceData).map(([id, info]) => ({
  id,
  ...info,
  searchKey: VV.norm(`${info.name} ${info.description || ''} ${id}`),
}));

function ImageSlot({ url }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);

  if (!url || failed) {
    return (
      <div className="dl-img-slot">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#c7b2b5" strokeWidth="1.5" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      </div>
    );
  }
  return (
    <div className="dl-img-slot">
      <img src={url} alt="" loading="lazy" onError={() => setFailed(true)} />
    </div>
  );
}

function CardThumb({ url, title }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) {
    return (
      <div className="card-thumb">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      </div>
    );
  }
  return (
    <div className="card-thumb">
      <img src={url} alt={title} loading="lazy" onError={() => setFailed(true)} />
    </div>
  );
}

export default function ExplorePage() {
  const location = useLocation();
  const svgWrapRef = useRef(null);
  const searchBoxRef = useRef(null);
  const transformRef = useRef({ scale: 1, x: 0, y: 0, dragging: false, sx: 0, sy: 0, touchDist: 0 });

  const [tooltip, setTooltip] = useState(null);
  const [status, setStatus] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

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

  const filteredProvinces = useMemo(() => {
    const q = VV.norm(searchQuery);
    if (!q) return PROVINCE_LIST.slice(0, 8);
    return PROVINCE_LIST.filter((p) => p.searchKey.includes(q)).slice(0, 10);
  }, [searchQuery]);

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
        if (snap.exists()) return snap.data();
        showStatus('Chưa có dữ liệu chi tiết cho: ' + (provinceData[id]?.name || id), true);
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
      setSearchFocused(false);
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
    const data = provDoc || (await fetchProvince(currentProvId));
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

  const resetView = () => {
    transformRef.current.scale = 1;
    transformRef.current.x = 0;
    transformRef.current.y = 0;
    applyTransform();
  };

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (detailItem) setDetailItem(null);
        else if (cardsOpen) setCardsOpen(false);
        else if (panelOpen) setPanelOpen(false);
        setSearchFocused(false);
      }
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [detailItem, cardsOpen, panelOpen]);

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
                body: `${fmtNumber(info.area)} km²  •  ${fmtNumber(info.population)} người`,
                desc: info.description && info.description !== 'Giữ nguyên' ? info.description : '',
                x: e.clientX + 16,
                y: e.clientY + 12,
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
  const histCount = provDoc?.history?.length || 0;
  const cultCount = provDoc?.culture?.length || 0;
  const animatedArea = useAnimatedStat(panelOpen ? info?.area : null, ' km²');
  const animatedPop = useAnimatedStat(panelOpen ? info?.population : null, '');

  // Highlight selected province path directly on the SVG map
  useEffect(() => {
    const svg = svgWrapRef.current?.querySelector('svg');
    if (!svg) return;
    svg.querySelectorAll('path.province-selected').forEach((p) => p.classList.remove('province-selected'));
    if (panelOpen && currentProvId) {
      const target = svg.querySelector(`[id="${CSS.escape(currentProvId)}"]`);
      if (target) target.classList.add('province-selected');
    }
  }, [panelOpen, currentProvId]);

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
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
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
          {/* Quick Province Search */}
          <div className="map-search-box" ref={searchBoxRef}>
            <div className="map-search-input-wrap">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                placeholder="Tìm nhanh tỉnh, thành phố..."
                aria-label="Tìm nhanh tỉnh, thành phố"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="map-search-clear"
                  aria-label="Xóa tìm kiếm"
                  onClick={() => setSearchQuery('')}
                >
                  ✕
                </button>
              )}
            </div>

            {searchFocused && (
              <div className="map-search-dropdown" role="listbox">
                {filteredProvinces.length === 0 ? (
                  <div className="map-search-empty">Không tìm thấy địa danh phù hợp.</div>
                ) : (
                  filteredProvinces.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="map-search-item"
                      onClick={() => {
                        setSearchQuery(p.name);
                        openPanel(p.id);
                      }}
                    >
                      <span className="map-search-dot" style={{ background: p.color }} />
                      <div>
                        <div className="map-search-name">{p.name}</div>
                        {p.description && p.description !== 'Giữ nguyên' && (
                          <div className="map-search-sub">{p.description}</div>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="vietnam-svg-wrapper" ref={svgWrapRef} />

          {/* Engraved Dong Son Compass Rose */}
          <div className="atlas-compass" aria-hidden="true">
            <svg viewBox="0 0 200 200" fill="none" stroke="#8e191b">
              <circle cx="100" cy="100" r="92" strokeWidth="1.2" />
              <circle cx="100" cy="100" r="80" strokeWidth="0.8" strokeDasharray="3 4" />
              <circle cx="100" cy="100" r="34" strokeWidth="1.2" />
              {Array.from({ length: 12 }).map((_, i) => {
                const rad = (i * 30 * Math.PI) / 180;
                const rL = ((i * 30 - 9) * Math.PI) / 180;
                const rR = ((i * 30 + 9) * Math.PI) / 180;
                return (
                  <polygon
                    key={i}
                    strokeWidth="1"
                    points={`${(100 + Math.cos(rL) * 34).toFixed(1)},${(100 + Math.sin(rL) * 34).toFixed(1)} ${(100 + Math.cos(rad) * 76).toFixed(1)},${(100 + Math.sin(rad) * 76).toFixed(1)} ${(100 + Math.cos(rR) * 34).toFixed(1)},${(100 + Math.sin(rR) * 34).toFixed(1)}`}
                  />
                );
              })}
              <circle cx="100" cy="100" r="9" strokeWidth="1.2" />
            </svg>
          </div>

          {/* Zoom + Reset Controls */}
          <div className="zoom-controls" aria-label="Điều khiển thu phóng bản đồ">
            <button type="button" title="Phóng to" aria-label="Phóng to bản đồ" onClick={() => zoom(1.22)}>
              +
            </button>
            <button type="button" title="Thu nhỏ" aria-label="Thu nhỏ bản đồ" onClick={() => zoom(1 / 1.22)}>
              −
            </button>
            <button type="button" title="Đặt lại góc nhìn" aria-label="Đặt lại góc nhìn bản đồ" onClick={resetView}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                <polyline points="1 4 1 10 7 10" />
                <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
              </svg>
            </button>
          </div>

          {/* Onboarding Hint */}
          <div className={`map-hint-pill ${panelOpen ? 'hidden' : ''}`}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--vv-red)" strokeWidth="2.2" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <span>Chạm vào tỉnh để khám phá • Cuộn để thu phóng • Kéo để di chuyển</span>
          </div>
        </div>

        {/* SIDE PANEL */}
        <aside className={`side-panel ${panelOpen ? 'open' : ''}`} aria-label="Thông tin tỉnh thành">
          <div className="sp-header">
            <button
              className="sp-close"
              type="button"
              title="Đóng"
              aria-label="Đóng bảng thông tin"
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
            {info?.description && info.description !== 'Giữ nguyên' && (
              <div className="sp-province-sub">{info.description}</div>
            )}
          </div>

          <div className="sp-stats-row sp-stagger-1" key={`stats-${currentProvId}`}>
            <div className="sp-stat-tile">
              <div className="sp-stat-label">Diện tích</div>
              <div className="sp-stat-val">{animatedArea}</div>
            </div>
            <div className="sp-stat-tile">
              <div className="sp-stat-label">Dân số</div>
              <div className="sp-stat-val">{animatedPop}</div>
            </div>
          </div>

          <div className="sp-cat-buttons sp-stagger-2" key={`cats-${currentProvId}`}>
            <button className="cat-btn" type="button" onClick={() => openCardsPanel('history')}>
              {provDoc?.historyBg && <img className="cat-bg" src={provDoc.historyBg} alt="" />}
              <div className="cat-overlay" />
              <span className="cat-label">LỊCH SỬ</span>
              {!loadingProv && <span className="cat-count">{histCount} chủ đề</span>}
            </button>
            <button className="cat-btn" type="button" onClick={() => openCardsPanel('culture')}>
              {provDoc?.cultureBg && <img className="cat-bg" src={provDoc.cultureBg} alt="" />}
              <div className="cat-overlay" />
              <span className="cat-label">VĂN HÓA</span>
              {!loadingProv && <span className="cat-count">{cultCount} chủ đề</span>}
            </button>
          </div>

          <div className="sp-info">
            <div className="sp-features-card">
              <div className="sp-features-title">Đặc điểm nổi bật</div>
              {loadingProv ? (
                <div className="sp-loading">
                  <div className="sp-skel" style={{ width: '92%' }} />
                  <div className="sp-skel" style={{ width: '78%' }} />
                  <div className="sp-skel" style={{ width: '85%' }} />
                </div>
              ) : (
                <ul className="sublist">
                  {(provDoc?.features || []).length > 0 ? (
                    provDoc.features.map((f, idx) => <li key={idx}>{f}</li>)
                  ) : (
                    <li>Chưa có dữ liệu nổi bật cho tỉnh này.</li>
                  )}
                </ul>
              )}
            </div>
          </div>

          {/* CARDS PANEL */}
          <div className={`cards-panel ${cardsOpen ? 'open' : ''}`}>
            <div className="cp-header">
              <button className="cp-back" type="button" aria-label="Quay lại" onClick={() => setCardsOpen(false)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <div className="cp-title">{catType === 'history' ? 'LỊCH SỬ' : 'VĂN HÓA'}</div>
            </div>
            <div className="cp-grid">
              {loadingCards ? (
                <>
                  <div className="sp-skel" style={{ height: 150, borderRadius: 16 }} />
                  <div className="sp-skel" style={{ height: 150, borderRadius: 16 }} />
                </>
              ) : catItems.length === 0 ? (
                <div className="empty-state">
                  <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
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
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setDetailItem(item);
                      setMobileDetailRightOpen(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setDetailItem(item);
                        setMobileDetailRightOpen(false);
                      }
                    }}
                  >
                    <CardThumb url={item.thumbUrl} title={item.title || '—'} />
                    <div className="card-label">{item.title || '—'}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* DETAIL PAGE */}
      <div className={`detail-page ${detailItem ? 'open' : ''}`}>
        <Navbar position="relative" activePath="/explore" />
        <div className="detail-body">
          <button
            className="dr-toggle-btn"
            type="button"
            title="Xem thêm"
            aria-label="Mở bảng video và liên kết"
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
              <button className="dl-back" type="button" aria-label="Quay lại danh sách" onClick={() => setDetailItem(null)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <div className="dl-title-wrap">
                <div className="dl-breadcrumb">
                  {info?.name || currentProvId} • {catType === 'history' ? 'Lịch sử' : 'Văn hóa'}
                </div>
                <div className="dl-title">{detailItem?.title || '—'}</div>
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
              aria-label="Đóng bảng phụ"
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
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
                  </svg>
                  Sách / Tài liệu
                </a>
              ) : (
                <Link className="dr-btn" to={`/${detailItem.bookUrl.replace(/^\//, '').replace(/\.html/, '')}`}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
                  </svg>
                  Sách / Tài liệu
                </Link>
              )
            ) : (
              <span className="dr-btn disabled">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
                </svg>
                Sách / Tài liệu
              </span>
            )}

            {detailItem &&
              (detailItem.minigameUrl && detailItem.minigameUrl.startsWith('http') ? (
                <a className="dr-btn" href={detailItem.minigameUrl} target="_blank" rel="noopener noreferrer">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="7" width="20" height="15" rx="2" />
                    <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
                    <line x1="12" y1="12" x2="12" y2="16" />
                    <line x1="10" y1="14" x2="14" y2="14" />
                  </svg>
                  Chơi Minigame liên quan
                </a>
              ) : (
                <Link className="dr-btn" to={getMinigameHref(detailItem)}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="7" width="20" height="15" rx="2" />
                    <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
                    <line x1="12" y1="12" x2="12" y2="16" />
                    <line x1="10" y1="14" x2="14" y2="14" />
                  </svg>
                  Chơi Minigame liên quan
                </Link>
              ))}
          </div>
        </div>
      </div>

      {tooltip && (
        <div className="map-tooltip" style={{ left: tooltip.x, top: tooltip.y }}>
          <div className="tt-head">{tooltip.name}</div>
          <div className="tt-body">
            <div>{tooltip.body}</div>
            {tooltip.desc && <div className="tt-desc">{tooltip.desc}</div>}
          </div>
        </div>
      )}

      {status && <div className={`fs-status ${status.isError ? 'error' : ''}`}>{status.msg}</div>}
    </div>
  );
}
