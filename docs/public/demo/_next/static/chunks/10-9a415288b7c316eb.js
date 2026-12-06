'use strict';
(self.webpackChunk_N_E = self.webpackChunk_N_E || []).push([
  [10],
  {
    1070: (e, t, r) => {
      r.d(t, { A: () => s });
      var n = r(912),
        a = r(4012),
        l = r(7343);
      function s(e) {
        let {
            actual: t,
            expected: r,
            handleOnly: s = !1,
            showLegend: o = !0,
            surfaceCursor: i,
          } = e,
          [c, u] = (0, a.useState)(50),
          [d, x] = (0, a.useState)(!1),
          m = (0, a.useRef)(null),
          b = (0, a.useCallback)(e => {
            let { clientX: t } = e,
              r = m.current;
            if (!r) return;
            let n = r.getBoundingClientRect();
            u(Math.min(100, Math.max(0, 100 * ((t - n.left) / n.width))));
          }, []),
          p = e => {
            let { clientX: t, currentTarget: r, pointerId: n } = e;
            (x(!0), r.setPointerCapture(n), b({ clientX: t }));
          },
          f = e => {
            let { clientX: t } = e;
            d && b({ clientX: t });
          },
          g = e => {
            let { currentTarget: t, pointerId: r } = e;
            (x(!1), t.hasPointerCapture(r) && t.releasePointerCapture(r));
          },
          h = null != i ? i : s ? 'default' : 'ew-resize';
        return (0, n.jsxs)('div', {
          className: 'w-full h-full box-border',
          children: [
            (0, n.jsxs)('div', {
              'aria-label': 'Compare expected and actual',
              'aria-valuemax': 100,
              'aria-valuemin': 0,
              'aria-valuenow': Math.round(c),
              className: (0, l.A)(
                'relative w-full h-full overflow-hidden select-none border-0 rounded-none outline-none',
                'touch-none focus-visible:shadow-[0_0_0_2px_var(--accent-strong)]',
                {
                  'cursor-default': 'default' === h,
                  'cursor-ew-resize': 'ew-resize' === h,
                  'cursor-grab': 'grab' === h,
                  'cursor-grabbing': 'grabbing' === h,
                  'cursor-zoom-in': 'zoom-in' === h,
                },
              ),
              onKeyDown: e => {
                let { key: t } = e;
                ('ArrowLeft' === t && u(e => Math.max(0, e - 2)),
                  'ArrowRight' === t && u(e => Math.min(100, e + 2)),
                  'Home' === t && u(0),
                  'End' === t && u(100));
              },
              onPointerCancel: g,
              onPointerDown: e => {
                let { clientX: t, currentTarget: r, pointerId: n } = e;
                s || p({ clientX: t, currentTarget: r, pointerId: n });
              },
              onPointerMove: f,
              onPointerUp: g,
              ref: m,
              role: 'slider',
              tabIndex: 0,
              children: [
                (0, n.jsx)('img', {
                  alt: 'Expected',
                  className: (0, l.A)(
                    'absolute left-0 top-0 w-full !h-full object-contain box-border',
                    'min-h-0 max-w-none border-0 rounded-none',
                  ),
                  draggable: !1,
                  src: r,
                }),
                (0, n.jsx)('img', {
                  alt: 'Actual',
                  className: (0, l.A)(
                    'absolute left-0 top-0 w-full !h-full object-contain box-border',
                    'min-h-0 max-w-none border-0 rounded-none',
                  ),
                  draggable: !1,
                  src: t,
                  style: { clipPath: 'inset(0 '.concat(100 - c, '% 0 0)') },
                }),
                !(c <= 0.5) &&
                  !(c >= 99.5) &&
                  (0, n.jsxs)('div', {
                    'aria-hidden': 'true',
                    className:
                      'absolute top-0 bottom-0 z-10 w-0 -translate-x-px cursor-ew-resize touch-none',
                    'data-lightbox-no-pan': '',
                    onPointerCancel: g,
                    onPointerDown: e => {
                      (e.stopPropagation(),
                        p({
                          clientX: e.clientX,
                          currentTarget: e.currentTarget,
                          pointerId: e.pointerId,
                        }));
                    },
                    onPointerMove: f,
                    onPointerUp: g,
                    style: {
                      borderLeft: '2px solid rgba(248, 250, 252, 0.9)',
                      boxShadow: '0 0 0 1px rgba(2, 6, 23, 0.35)',
                      left: ''.concat(c, '%'),
                    },
                    children: [
                      (0, n.jsx)('span', {
                        className: 'absolute top-0 bottom-0 -left-3.5 w-7 cursor-ew-resize',
                      }),
                      (0, n.jsxs)('span', {
                        className: (0, l.A)(
                          'absolute top-1/2 left-0 flex items-center justify-center rounded-full',
                          'w-7 h-7 -translate-x-1/2 -translate-y-1/2 pointer-events-none',
                          'bg-[rgba(248,250,252,0.55)] text-[rgba(11,17,32,0.85)]',
                          'shadow-[0_2px_8px_rgba(2,6,23,0.3)] backdrop-blur-[2px]',
                        ),
                        children: [
                          (0, n.jsx)('span', {
                            className: 'text-sm font-bold leading-none -mx-px',
                            children: '‹',
                          }),
                          (0, n.jsx)('span', {
                            className: 'text-sm font-bold leading-none -mx-px',
                            children: '›',
                          }),
                        ],
                      }),
                    ],
                  }),
              ],
            }),
            o &&
              (0, n.jsxs)('div', {
                className:
                  'flex items-center justify-between mt-2 px-1 text-xs font-medium text-[var(--text-muted)]',
                children: [
                  (0, n.jsx)('span', { className: 'uppercase tracking-wide', children: 'Actual' }),
                  (0, n.jsx)('span', {
                    className: 'uppercase tracking-wide',
                    children: 'Expected',
                  }),
                ],
              }),
          ],
        });
      }
    },
    4030: (e, t, r) => {
      r.d(t, { Ay: () => o, sH: () => l, sI: () => a });
      var n = r(4012);
      let a = 1,
        l = 12,
        s = e => {
          let { scale: t } = e;
          return Math.min(l, Math.max(a, t));
        };
      function o() {
        let [e, t] = (0, n.useState)(a),
          [r, o] = (0, n.useState)({ x: 0, y: 0 }),
          [i, c] = (0, n.useState)(!1),
          [u, d] = (0, n.useState)(!1),
          x = (0, n.useRef)(null),
          m = (0, n.useRef)(e),
          b = (0, n.useRef)(r),
          p = (0, n.useRef)(!1),
          f = (0, n.useRef)(!1);
        ((m.current = e),
          (b.current = r),
          (0, n.useEffect)(() => {
            let e = e => {
                'Space' === e.code &&
                  !e.repeat &&
                  ((e => {
                    let { target: t } = e;
                    if (!(t instanceof HTMLElement)) return !1;
                    let r = t.tagName;
                    return 'INPUT' === r || 'TEXTAREA' === r || t.isContentEditable;
                  })({ target: e.target }) ||
                    (e.preventDefault(), (p.current = !0), c(!0)));
              },
              t = e => {
                'Space' === e.code &&
                  ((p.current = !1), c(!1), (x.current = null), (f.current = !1), d(!1));
              },
              r = () => {
                ((p.current = !1), c(!1), (x.current = null), (f.current = !1), d(!1));
              };
            return (
              window.addEventListener('keydown', e),
              window.addEventListener('keyup', t),
              window.addEventListener('blur', r),
              () => {
                (window.removeEventListener('keydown', e),
                  window.removeEventListener('keyup', t),
                  window.removeEventListener('blur', r));
              }
            );
          }, []));
        let g = (0, n.useCallback)(() => {
            (t(a), o({ x: 0, y: 0 }));
          }, []),
          h = (0, n.useCallback)(e => {
            let { clientX: r, clientY: n, nextScale: l, stage: i } = e,
              c = s({ scale: l });
            (o(
              (e => {
                let { clientX: t, clientY: r, nextScale: n, offset: l, scale: s, stage: o } = e;
                if (n <= a) return { x: 0, y: 0 };
                let i = { x: t - (o.left + o.width / 2), y: r - (o.top + o.height / 2) },
                  c = n / s;
                return { x: i.x - (i.x - l.x) * c, y: i.y - (i.y - l.y) * c };
              })({
                clientX: r,
                clientY: n,
                nextScale: c,
                offset: b.current,
                scale: m.current,
                stage: i,
              }),
            ),
              t(c));
          }, []),
          v = (0, n.useCallback)(
            e => {
              let { clientX: t, clientY: r, factor: n, stage: a } = e;
              h({ clientX: t, clientY: r, nextScale: m.current * n, stage: a });
            },
            [h],
          ),
          w = (0, n.useCallback)(() => {
            t(e => s({ scale: 1.25 * e }));
          }, []),
          y = (0, n.useCallback)(() => {
            t(e => {
              let t = s({ scale: e / 1.25 });
              return (t <= a && o({ x: 0, y: 0 }), t);
            });
          }, []),
          j = (0, n.useCallback)(e => {
            let { percent: r } = e;
            if (!Number.isFinite(r)) return;
            let n = s({ scale: r / 100 });
            (t(n), n <= a && o({ x: 0, y: 0 }));
          }, []),
          k = (0, n.useCallback)(
            e => {
              let { clientX: t, clientY: r, deltaY: n, stage: a } = e;
              v({ clientX: t, clientY: r, factor: Math.exp(-(0.0022 * n)), stage: a });
            },
            [v],
          ),
          N = (0, n.useCallback)(e => {
            if (!e.target.closest('[data-lightbox-no-pan]')) {
              if ((e.currentTarget.setPointerCapture(e.pointerId), p.current && m.current > a)) {
                ((x.current = {
                  originX: b.current.x,
                  originY: b.current.y,
                  startX: e.clientX,
                  startY: e.clientY,
                }),
                  (f.current = !0),
                  d(!0));
                return;
              }
              ((f.current = !1),
                (x.current = {
                  originX: b.current.x,
                  originY: b.current.y,
                  startX: e.clientX,
                  startY: e.clientY,
                }));
            }
          }, []),
          C = (0, n.useCallback)(e => {
            let t = x.current;
            t &&
              f.current &&
              o({ x: t.originX + (e.clientX - t.startX), y: t.originY + (e.clientY - t.startY) });
          }, []),
          A = (0, n.useCallback)(
            e => {
              let t = x.current,
                r = f.current;
              if (
                ((x.current = null),
                (f.current = !1),
                d(!1),
                e.currentTarget.hasPointerCapture(e.pointerId) &&
                  e.currentTarget.releasePointerCapture(e.pointerId),
                !t || r || p.current)
              )
                return;
              let n = e.currentTarget.getBoundingClientRect(),
                a = e.altKey ? 0.8 : 1.25;
              v({ clientX: e.clientX, clientY: e.clientY, factor: a, stage: n });
            },
            [v],
          ),
          E = e > a + 0.001,
          P = e < l - 0.001;
        return {
          canZoomIn: P,
          canZoomOut: E,
          isPanning: u,
          isSpaceHeld: i,
          isTransformed: e !== a || 0 !== r.x || 0 !== r.y,
          isZoomed: e > a + 0.001,
          offset: r,
          onPointerDown: N,
          onPointerMove: C,
          onPointerUp: A,
          onWheel: k,
          reset: g,
          scale: e,
          setScalePercent: j,
          zoomIn: w,
          zoomOut: y,
        };
      }
    },
    4065: (e, t, r) => {
      r.d(t, { A: () => o });
      var n = r(912),
        a = r(4012),
        l = r(4030),
        s = r(7343);
      function o(e) {
        let { onCommit: t, scale: r } = e,
          [o, i] = (0, a.useState)(String(Math.round(100 * r)));
        return (
          (0, a.useEffect)(() => {
            i(String(Math.round(100 * r)));
          }, [r]),
          (0, n.jsxs)('label', {
            className: (0, s.A)(
              'inline-flex items-center gap-0.5 rounded-md px-2 py-1',
              'bg-[var(--surface-raised)] border border-[var(--border-subtle)]',
              'focus-within:shadow-[0_0_0_2px_var(--accent-strong)]',
            ),
            children: [
              (0, n.jsx)('span', { className: 'sr-only', children: 'Zoom percent' }),
              (0, n.jsx)('input', {
                'aria-label': 'Zoom percent',
                className: (0, s.A)(
                  'w-12 bg-transparent border-0 outline-none text-sm text-center tabular-nums',
                  'text-[var(--text-primary)] focus-visible:shadow-none',
                ),
                inputMode: 'numeric',
                onBlur: () => {
                  let e = Number.parseFloat(o.replace(/%/g, '').trim());
                  if (!Number.isFinite(e)) return void i(String(Math.round(100 * r)));
                  let n = Math.min(100 * l.sH, Math.max(100 * l.sI, e));
                  (i(String(Math.round(n))), t({ percent: n }));
                },
                onChange: e => i(e.target.value),
                onKeyDown: e => {
                  'Enter' === e.key && e.currentTarget.blur();
                },
                value: o,
              }),
              (0, n.jsx)('span', {
                'aria-hidden': 'true',
                className: 'text-sm text-[var(--text-muted)]',
                children: '%',
              }),
            ],
          })
        );
      }
    },
    7182: (e, t, r) => {
      r.d(t, { A: () => c });
      var n = r(912),
        a = r(4012),
        l = r(4030),
        s = r(7343),
        o = r(4065),
        i = r(1070);
      function c(e) {
        let { onClose: t, payload: r } = e,
          c = (0, a.useRef)(null),
          u = (0, a.useRef)(null),
          {
            canZoomIn: d,
            canZoomOut: x,
            isPanning: m,
            isSpaceHeld: b,
            isTransformed: p,
            isZoomed: f,
            offset: g,
            onPointerDown: h,
            onPointerMove: v,
            onPointerUp: w,
            onWheel: y,
            reset: j,
            scale: k,
            setScalePercent: N,
            zoomIn: C,
            zoomOut: A,
          } = (0, l.Ay)(),
          E = (e => {
            let { payload: t } = e;
            return 'image' === t.kind ? t.alt : t.label;
          })({ payload: r }),
          P = 'slider' === r.kind,
          _ = (e => {
            let { canZoomIn: t, isPanning: r, isSpaceHeld: n, isZoomed: a } = e;
            return r ? 'grabbing' : n && a ? 'grab' : t && !n ? 'zoom-in' : 'default';
          })({ canZoomIn: d, isPanning: m, isSpaceHeld: b, isZoomed: f });
        ((0, a.useEffect)(() => {
          var e;
          null == (e = c.current) || e.focus();
          let r = e => {
            'Escape' === e.key
              ? t()
              : '+' === e.key || '=' === e.key
                ? C()
                : '-' === e.key || '_' === e.key
                  ? A()
                  : '0' === e.key && j();
          };
          document.addEventListener('keydown', r);
          let n = document.body.style.overflow;
          return (
            (document.body.style.overflow = 'hidden'),
            () => {
              (document.removeEventListener('keydown', r), (document.body.style.overflow = n));
            }
          );
        }, [t, j, C, A]),
          (0, a.useEffect)(() => {
            let e = u.current;
            if (!e) return;
            let t = t => {
              (t.preventDefault(),
                y({
                  clientX: t.clientX,
                  clientY: t.clientY,
                  deltaY: t.deltaY,
                  stage: e.getBoundingClientRect(),
                }));
            };
            return (
              e.addEventListener('wheel', t, { passive: !1 }),
              () => e.removeEventListener('wheel', t)
            );
          }, [y]));
        let M = (0, s.A)(
          'inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm font-semibold',
          'min-w-9 cursor-pointer transition-colors outline-none',
          'text-[var(--text-primary)] bg-[var(--surface-raised)] border border-[var(--border-subtle)]',
          'hover:enabled:bg-[var(--surface-inset)] disabled:opacity-40 disabled:cursor-not-allowed',
          'focus-visible:shadow-[0_0_0_2px_var(--accent-strong)]',
        );
        return (0, n.jsxs)('div', {
          'aria-label': ''.concat(E, ' — zoomable preview'),
          'aria-modal': 'true',
          className: 'fixed inset-0 z-50 flex flex-col bg-[rgba(2,6,23,0.86)] backdrop-blur-[6px]',
          onClick: e => {
            e.target === e.currentTarget && t();
          },
          role: 'dialog',
          children: [
            (0, n.jsxs)('div', {
              className: (0, s.A)(
                'flex items-center justify-between gap-4 px-5 py-3',
                'bg-[rgba(11,17,32,0.6)] border-b border-[var(--border-subtle)]',
              ),
              children: [
                (0, n.jsx)('span', {
                  className: 'text-sm font-medium truncate text-[var(--text-muted)]',
                  title: E,
                  children: E,
                }),
                (0, n.jsxs)('div', {
                  className: 'flex items-center gap-2',
                  children: [
                    (0, n.jsx)('button', {
                      'aria-label': 'Zoom out',
                      className: M,
                      disabled: !x,
                      onClick: A,
                      type: 'button',
                      children: '−',
                    }),
                    (0, n.jsx)(o.A, { onCommit: N, scale: k }),
                    (0, n.jsx)('button', {
                      'aria-label': 'Zoom in',
                      className: M,
                      disabled: !d,
                      onClick: C,
                      type: 'button',
                      children: '+',
                    }),
                    (0, n.jsx)('button', {
                      'aria-label': 'Reset zoom',
                      className: M,
                      disabled: !p,
                      onClick: j,
                      type: 'button',
                      children: 'Reset',
                    }),
                    (0, n.jsx)('button', {
                      'aria-label': 'Close preview',
                      className: (0, s.A)(M, 'text-[var(--text-muted)]'),
                      onClick: t,
                      ref: c,
                      type: 'button',
                      children: '✕',
                    }),
                  ],
                }),
              ],
            }),
            (0, n.jsx)('p', {
              className:
                'px-5 py-1.5 text-xs m-0 text-[var(--text-muted)] border-b border-[var(--border-subtle)]',
              children: P
                ? 'Drag the handle to compare \xb7 click anywhere else to zoom in \xb7 Space + drag to pan'
                : 'Click a spot to zoom in \xb7 ⌥-click to zoom out \xb7 hold Space + drag to pan \xb7 or type a %',
            }),
            (0, n.jsx)('div', {
              className: (0, s.A)(
                'relative flex-1 flex items-center justify-center overflow-hidden touch-none',
                {
                  'cursor-default': 'default' === _,
                  'cursor-grab': 'grab' === _,
                  'cursor-grabbing': 'grabbing' === _,
                  'cursor-zoom-in': 'zoom-in' === _,
                },
              ),
              onPointerCancel: w,
              onPointerDown: h,
              onPointerMove: v,
              onPointerUp: w,
              ref: u,
              children: (0, n.jsxs)('div', {
                className:
                  'flex items-center justify-center max-h-full max-w-full origin-center will-change-transform',
                style: {
                  transform: 'translate('
                    .concat(g.x, 'px, ')
                    .concat(g.y, 'px) scale(')
                    .concat(k, ')'),
                },
                children: [
                  'image' === r.kind &&
                    (0, n.jsx)('img', {
                      alt: r.alt,
                      className: 'max-h-[80vh] max-w-[90vw] object-contain select-none',
                      draggable: !1,
                      src: r.src,
                    }),
                  'side' === r.kind &&
                    (0, n.jsxs)('div', {
                      className: 'grid grid-cols-2 gap-3 max-h-[80vh] max-w-[92vw]',
                      children: [
                        (0, n.jsxs)('div', {
                          className:
                            'relative flex flex-col items-center gap-2 overflow-hidden min-w-0',
                          children: [
                            (0, n.jsx)('div', {
                              className:
                                'text-xs font-semibold uppercase tracking-wide shrink-0 text-[var(--text-muted)]',
                              children: 'Expected',
                            }),
                            (0, n.jsx)('img', {
                              alt: 'Expected',
                              className:
                                'max-h-[calc(80vh-1.75rem)] max-w-full object-contain select-none',
                              draggable: !1,
                              src: r.expected,
                            }),
                          ],
                        }),
                        (0, n.jsxs)('div', {
                          className:
                            'relative flex flex-col items-center gap-2 overflow-hidden min-w-0',
                          children: [
                            (0, n.jsx)('div', {
                              className:
                                'text-xs font-semibold uppercase tracking-wide shrink-0 text-[var(--text-muted)]',
                              children: 'Actual',
                            }),
                            (0, n.jsx)('img', {
                              alt: 'Actual',
                              className:
                                'max-h-[calc(80vh-1.75rem)] max-w-full object-contain select-none',
                              draggable: !1,
                              src: r.actual,
                            }),
                          ],
                        }),
                      ],
                    }),
                  'slider' === r.kind &&
                    (0, n.jsx)('div', {
                      className: 'w-[min(92vw,1100px)] h-[min(80vh,720px)]',
                      children: (0, n.jsx)(i.A, {
                        actual: r.actual,
                        expected: r.expected,
                        handleOnly: !0,
                        showLegend: !0,
                        surfaceCursor: _,
                      }),
                    }),
                ],
              }),
            }),
          ],
        });
      }
    },
    7343: (e, t, r) => {
      r.d(t, { A: () => n });
      function n() {
        for (var e = arguments.length, t = Array(e), r = 0; r < e; r++) t[r] = arguments[r];
        let n = [];
        for (let e of t)
          if (e) {
            if ('string' == typeof e) {
              n.push(e);
              continue;
            }
            for (let [t, r] of Object.entries(e)) r && n.push(t);
          }
        return n.join(' ');
      }
    },
    8010: (e, t, r) => {
      r.d(t, { default: () => o });
      var n = r(912),
        a = r(4012),
        l = r(9025),
        s = r(7182);
      function o(e) {
        let { children: t } = e,
          [r, o] = (0, a.useState)(null),
          i = (0, a.useCallback)(e => o(e), []),
          c = (0, a.useCallback)(() => o(null), []);
        return (0, n.jsxs)(l.T.Provider, {
          value: { open: i },
          children: [t, r && (0, n.jsx)(s.A, { onClose: c, payload: r })],
        });
      }
    },
    9025: (e, t, r) => {
      r.d(t, { A: () => l, T: () => a });
      var n = r(4012);
      let a = (0, n.createContext)({ open: () => {} });
      function l() {
        return (0, n.useContext)(a);
      }
    },
  },
]);
