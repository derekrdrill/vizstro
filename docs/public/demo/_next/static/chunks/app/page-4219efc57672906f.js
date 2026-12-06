(self.webpackChunk_N_E = self.webpackChunk_N_E || []).push([
  [974],
  {
    6279: (e, a, t) => {
      Promise.resolve().then(t.bind(t, 9440));
    },
    9440: (e, a, t) => {
      'use strict';
      (t.r(a), t.d(a, { default: () => A }));
      var r = t(912),
        l = t(4012);
      t(8010);
      var s = t(9025);
      function n(e) {
        let { label: a, message: t } = e,
          [s, n] = (0, l.useState)(!1),
          c = async () => {
            try {
              (await navigator.clipboard.writeText(t), n(!0), setTimeout(() => n(!1), 2e3));
            } catch (e) {}
          };
        return (0, r.jsxs)('div', {
          className: 'diff-error',
          role: 'alert',
          children: [
            (0, r.jsxs)('div', {
              className: 'diff-error-head',
              children: [
                (0, r.jsxs)('span', {
                  className: 'diff-error-title',
                  children: ['Could not compare ', a],
                }),
                (0, r.jsx)('button', {
                  'aria-label': 'Copy full error for '.concat(a),
                  className: 'diff-error-copy',
                  onClick: c,
                  type: 'button',
                  children: s ? 'Copied' : 'Copy error',
                }),
              ],
            }),
            (0, r.jsx)('pre', { className: 'diff-error-body', children: t }),
          ],
        });
      }
      var c = t(7343);
      function i(e) {
        let { onExpand: a } = e;
        return (0, r.jsxs)('button', {
          'aria-label': 'Open current view in lightbox',
          className: (0, c.A)(
            'absolute top-2 right-2 z-20 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5',
            'text-xs font-semibold cursor-pointer transition-colors outline-none',
            'text-[var(--text-primary)] border border-[var(--border-subtle)] backdrop-blur-[4px]',
            'bg-[rgba(11,17,32,0.78)] hover:bg-[rgba(22,33,58,0.92)]',
            'focus-visible:shadow-[0_0_0_2px_var(--accent-strong)]',
          ),
          onClick: a,
          title: 'Open in lightbox',
          type: 'button',
          children: [
            (0, r.jsx)('span', {
              'aria-hidden': 'true',
              className: 'text-sm leading-none',
              children: '⛶',
            }),
            'Expand',
          ],
        });
      }
      function d(e) {
        let { alt: a, src: t } = e;
        return (0, r.jsx)('img', { alt: a, src: t });
      }
      var o = t(1070);
      let u = {
          ACTUAL: 'actual',
          DIFF: 'diff',
          EXPECTED: 'expected',
          SIDE_BY_SIDE: 'side',
          SLIDER: 'slider',
        },
        m = [
          { key: u.SIDE_BY_SIDE, label: 'Side-by-side' },
          { key: u.DIFF, label: 'Diff' },
          { key: u.EXPECTED, label: 'Expected' },
          { key: u.ACTUAL, label: 'Actual' },
          { key: u.SLIDER, label: 'Slider' },
        ],
        x = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
      function p(e) {
        let { diff: a } = e,
          [t, c] = (0, l.useState)(u.SIDE_BY_SIDE),
          [p, f] = (0, l.useState)(null),
          h = (0, l.useRef)([]),
          b = (0, l.useId)(),
          { open: v } = (0, s.A)(),
          g = a.actual || a.expected || a.diff || null;
        (0, l.useEffect)(() => {
          if (!g) return;
          let e = new Image(),
            a = () => {
              let { naturalHeight: a, naturalWidth: t } = e;
              t > 0 && a > 0 && f(Math.min(2.5, Math.max(0.5, t / a)));
            };
          return (
            e.addEventListener('load', a),
            (e.src = '/'.concat(g)),
            () => e.removeEventListener('load', a)
          );
        }, [g]);
        let y = a.isError
            ? { className: 'diff-badge-errored', text: 'Errored' }
            : 'new' === a.type
              ? { className: 'diff-badge-new', text: 'Added' }
              : 'removed' === a.type
                ? { className: 'diff-badge-removed', text: 'Removed' }
                : { className: 'diff-badge-updated', text: 'Changed' },
          j = 'removed' === a.type,
          N = 'new' === a.type || j,
          w = N ? [m[0]] : m,
          C = !!(a.expected || a.actual || a.diff),
          E = !!a.isError && !C,
          k = N ? u.SIDE_BY_SIDE : t,
          A = Math.max(
            0,
            w.findIndex(e => e.key === k),
          ),
          S = k === u.SIDE_BY_SIDE,
          _ = k === u.DIFF,
          D = k === u.EXPECTED,
          I = k === u.ACTUAL,
          T = k === u.SLIDER,
          F = j ? a.expected : a.actual,
          L = S && N && !!F,
          R = S && !N,
          B = !!a.expected,
          M =
            'changed' === a.type && 'number' == typeof a.pixelsChanged
              ? ''.concat(a.pixelsChanged.toLocaleString(), ' px changed')
              : null,
          U = ''.concat(b, '-panel'),
          O = e => ''.concat(b, '-tab-').concat(e);
        return (0, r.jsxs)('div', {
          className: 'diff-block',
          children: [
            (0, r.jsxs)('div', {
              className: 'diff-label-row',
              children: [
                (0, r.jsx)('span', {
                  className: 'diff-badge '.concat(y.className),
                  children: y.text,
                }),
                (0, r.jsx)('div', { className: 'diff-label', title: a.label, children: a.label }),
                M && (0, r.jsx)('span', { className: 'diff-metric', children: M }),
              ],
            }),
            E
              ? (0, r.jsx)(n, {
                  label: a.label,
                  message: a.error || 'This story failed but produced no comparable images.',
                })
              : (0, r.jsxs)(r.Fragment, {
                  children: [
                    !N &&
                      (0, r.jsxs)('div', {
                        'aria-label': 'Comparison view',
                        className: 'segmented',
                        onKeyDown: e => {
                          var a;
                          if (!x.includes(e.key)) return;
                          e.preventDefault();
                          let t = w.length,
                            r = A;
                          ('ArrowRight' === e.key || 'ArrowDown' === e.key
                            ? (r = (A + 1) % t)
                            : 'ArrowLeft' === e.key || 'ArrowUp' === e.key
                              ? (r = (A - 1 + t) % t)
                              : 'Home' === e.key
                                ? (r = 0)
                                : 'End' === e.key && (r = t - 1),
                            c(w[r].key),
                            null == (a = h.current[r]) || a.focus());
                        },
                        role: 'tablist',
                        style: { '--segment-count': w.length },
                        children: [
                          (0, r.jsx)('span', {
                            'aria-hidden': 'true',
                            className: 'segmented-indicator',
                            style: { transform: 'translateX('.concat(100 * A, '%)') },
                          }),
                          w.map((e, a) =>
                            (0, r.jsx)(
                              'button',
                              {
                                'aria-controls': U,
                                'aria-selected': k === e.key,
                                className: 'segmented-btn '.concat(
                                  k === e.key ? 'segmented-btn-active' : '',
                                ),
                                id: O(e.key),
                                onClick: () => c(e.key),
                                ref: e => {
                                  h.current[a] = e;
                                },
                                role: 'tab',
                                tabIndex: k === e.key ? 0 : -1,
                                type: 'button',
                                children: e.label,
                              },
                              e.key,
                            ),
                          ),
                        ],
                      }),
                    (0, r.jsx)('div', {
                      'aria-labelledby': O(k),
                      className: 'tab-content',
                      id: U,
                      role: 'tabpanel',
                      children: (0, r.jsxs)('div', {
                        className: 'diff-stage',
                        style: { '--stage-aspect': null != p ? p : void 0 },
                        children: [
                          (0, r.jsx)(i, {
                            onExpand: () =>
                              L && F
                                ? void v({
                                    alt: j ? 'Baseline (removed)' : 'Actual',
                                    kind: 'image',
                                    src: '/'.concat(F),
                                  })
                                : T && a.actual && a.expected
                                  ? void v({
                                      actual: '/'.concat(a.actual),
                                      expected: '/'.concat(a.expected),
                                      kind: 'slider',
                                      label: ''.concat(a.label, ' \xb7 Slider'),
                                    })
                                  : _ && a.diff
                                    ? void v({
                                        alt: 'Diff',
                                        kind: 'image',
                                        src: '/'.concat(a.diff),
                                      })
                                    : D && a.expected
                                      ? void v({
                                          alt: 'Expected',
                                          kind: 'image',
                                          src: '/'.concat(a.expected),
                                        })
                                      : I && a.actual
                                        ? void v({
                                            alt: 'Actual',
                                            kind: 'image',
                                            src: '/'.concat(a.actual),
                                          })
                                        : void (
                                            R &&
                                            a.actual &&
                                            a.expected &&
                                            v({
                                              actual: '/'.concat(a.actual),
                                              expected: '/'.concat(a.expected),
                                              kind: 'side',
                                              label: ''.concat(a.label, ' \xb7 Side-by-side'),
                                            })
                                          ),
                          }),
                          L &&
                            F &&
                            (0, r.jsxs)('div', {
                              className: 'single-image-block',
                              children: [
                                (0, r.jsx)('div', {
                                  className: 'side-label',
                                  children: j ? 'Baseline (removed)' : 'Actual',
                                }),
                                (0, r.jsx)(d, {
                                  alt: j ? 'Baseline (removed)' : 'Actual',
                                  src: '/'.concat(F),
                                }),
                              ],
                            }),
                          R &&
                            (0, r.jsxs)('div', {
                              className: 'side-by-side',
                              children: [
                                (0, r.jsxs)('div', {
                                  className: 'side-cell',
                                  children: [
                                    (0, r.jsx)('div', {
                                      className: 'side-label',
                                      children: 'Expected',
                                    }),
                                    B &&
                                      (0, r.jsx)(d, {
                                        alt: 'Expected',
                                        src: '/'.concat(a.expected),
                                      }),
                                  ],
                                }),
                                (0, r.jsxs)('div', {
                                  className: 'side-cell',
                                  children: [
                                    (0, r.jsx)('div', {
                                      className: 'side-label',
                                      children: 'Actual',
                                    }),
                                    (0, r.jsx)(d, { alt: 'Actual', src: '/'.concat(a.actual) }),
                                  ],
                                }),
                              ],
                            }),
                          !N &&
                            (0, r.jsxs)(r.Fragment, {
                              children: [
                                _ &&
                                  a.diff &&
                                  (0, r.jsx)('div', {
                                    className: 'diff-stage-inner',
                                    children: (0, r.jsx)(d, {
                                      alt: 'Diff',
                                      src: '/'.concat(a.diff),
                                    }),
                                  }),
                                D &&
                                  a.expected &&
                                  (0, r.jsx)('div', {
                                    className: 'diff-stage-inner',
                                    children: (0, r.jsx)(d, {
                                      alt: 'Expected',
                                      src: '/'.concat(a.expected),
                                    }),
                                  }),
                                I &&
                                  a.actual &&
                                  (0, r.jsx)('div', {
                                    className: 'diff-stage-inner',
                                    children: (0, r.jsx)(d, {
                                      alt: 'Actual',
                                      src: '/'.concat(a.actual),
                                    }),
                                  }),
                                T &&
                                  a.actual &&
                                  a.expected &&
                                  (0, r.jsx)(o.A, {
                                    actual: '/'.concat(a.actual),
                                    expected: '/'.concat(a.expected),
                                  }),
                              ],
                            }),
                        ],
                      }),
                    }),
                  ],
                }),
          ],
        });
      }
      function f(e) {
        let { children: a, transitionKey: t } = e,
          [s, n] = (0, l.useState)(a),
          [i, d] = (0, l.useState)(t),
          [o, u] = (0, l.useState)(!0),
          m = (0, l.useRef)(a);
        return (
          (m.current = a),
          (0, l.useEffect)(() => {
            if (t === i) return void n(a);
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
              (n(m.current), d(t), u(!0));
              return;
            }
            u(!1);
            let e = window.setTimeout(() => {
              (n(m.current), d(t), requestAnimationFrame(() => u(!0)));
            }, 70);
            return () => window.clearTimeout(e);
          }, [a, i, t]),
          (0, r.jsx)('div', {
            className: (0, c.A)('gallery-fade', { 'gallery-fade-dimmed': !o }),
            style: { '--gallery-fade-ms': ''.concat(70, 'ms') },
            children: s,
          })
        );
      }
      function h(e) {
        let { bulk: a, defaultCollapsed: t, group: s } = e,
          [n, i] = (0, l.useState)(!t);
        (0, l.useEffect)(() => {
          a && i(a.open);
        }, [a]);
        let { items: d, segments: o } = s,
          u = o[o.length - 1],
          m = o.slice(0, -1);
        return (0, r.jsxs)('section', {
          className: 'my-2',
          children: [
            (0, r.jsxs)('button', {
              'aria-expanded': n,
              className: (0, c.A)(
                'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left cursor-pointer',
                'transition-colors outline-none text-[var(--text-primary)]',
                'bg-[var(--surface-inset)] border border-[var(--border-subtle)]',
                'hover:bg-[var(--surface-overlay)] focus-visible:shadow-[0_0_0_2px_var(--accent-strong)]',
              ),
              onClick: () => i(e => !e),
              type: 'button',
              children: [
                (0, r.jsx)('span', {
                  'aria-hidden': 'true',
                  className: (0, c.A)(
                    'inline-block text-[10px] transition-transform shrink-0 text-[var(--text-faint)]',
                    { 'rotate-90': n },
                  ),
                  children: '▸',
                }),
                (0, r.jsxs)('span', {
                  className: 'flex flex-1 flex-wrap items-center gap-x-1 text-sm min-w-0',
                  children: [
                    m.map((e, a) =>
                      (0, r.jsxs)(
                        'span',
                        {
                          className:
                            'inline-flex items-center gap-x-1 font-medium text-[var(--text-faint)]',
                          children: [
                            e,
                            (0, r.jsx)('span', {
                              'aria-hidden': 'true',
                              className: 'text-xs text-[var(--border-strong)]',
                              children: '›',
                            }),
                          ],
                        },
                        ''.concat(e, '-').concat(a),
                      ),
                    ),
                    (0, r.jsx)('span', {
                      className: 'font-semibold text-[var(--text-primary)]',
                      children: u,
                    }),
                  ],
                }),
                (0, r.jsx)('span', {
                  className: (0, c.A)(
                    'rounded-full px-2 py-0.5 text-xs shrink-0 tabular-nums',
                    'text-[var(--text-muted)] bg-[var(--surface-base)] border border-[var(--border-subtle)]',
                  ),
                  children: d.length,
                }),
              ],
            }),
            n &&
              (0, r.jsx)('div', {
                className: 'mt-1',
                children: d.map(e => (0, r.jsx)(p, { diff: e }, e.label)),
              }),
          ],
        });
      }
      function b(e) {
        let { onCollapseAll: a, onExpandAll: t } = e,
          l = (0, c.A)(
            'rounded-md px-2 py-1 text-xs font-semibold cursor-pointer transition-colors',
            'outline-none bg-transparent border-0 text-[var(--text-muted)]',
            'hover:text-[var(--text-primary)] focus-visible:shadow-[0_0_0_2px_var(--accent-strong)]',
          );
        return (0, r.jsxs)('div', {
          'aria-label': 'Folder visibility',
          className: 'flex items-center gap-1',
          role: 'group',
          children: [
            (0, r.jsx)('button', {
              className: l,
              onClick: t,
              type: 'button',
              children: 'Expand all',
            }),
            (0, r.jsx)('span', {
              'aria-hidden': 'true',
              className: 'text-[var(--text-faint)]',
              children: '\xb7',
            }),
            (0, r.jsx)('button', {
              className: l,
              onClick: a,
              type: 'button',
              children: 'Collapse all',
            }),
          ],
        });
      }
      function v(e) {
        var a;
        let { changeCount: t, errorCount: l, meta: s } = e,
          n = (function (e) {
            let { iso: a } = e;
            if (!a) return null;
            let t = new Date(a);
            return Number.isNaN(t.getTime())
              ? null
              : t.toLocaleString(void 0, {
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  month: 'short',
                });
          })({ iso: null != (a = null == s ? void 0 : s.generatedAt) ? a : null }),
          c = !!(null == s ? void 0 : s.branch),
          i = !!s,
          { className: d, label: o } = (function (e) {
            let { changeCount: a, errorCount: t } = e,
              r = a > 0,
              l = t > 0;
            return l && r
              ? {
                  className: 'status-pill-fail',
                  label: ''
                    .concat(a, ' changed \xb7 ')
                    .concat(t, ' error')
                    .concat(1 === t ? '' : 's'),
                }
              : l
                ? {
                    className: 'status-pill-fail',
                    label: ''.concat(t, ' error').concat(1 === t ? '' : 's'),
                  }
                : r
                  ? { className: 'status-pill-warn', label: ''.concat(a, ' changed') }
                  : { className: 'status-pill-pass', label: 'All clear' };
          })({ changeCount: t, errorCount: l });
        return (0, r.jsx)('header', {
          className: 'report-header',
          children: (0, r.jsxs)('div', {
            className: 'report-header-inner',
            children: [
              (0, r.jsxs)('div', {
                className: 'report-brand',
                children: [
                  (0, r.jsx)('span', {
                    'aria-hidden': 'true',
                    className: 'report-brand-mark',
                    children: '\uD83C\uDF7D️',
                  }),
                  (0, r.jsxs)('div', {
                    className: 'report-brand-text',
                    children: [
                      (0, r.jsx)('span', {
                        className: 'report-eyebrow',
                        children: 'Vizstro \xb7 Diffany the Expo',
                      }),
                      (0, r.jsx)('h1', { className: 'report-title', children: 'Visual Report' }),
                    ],
                  }),
                ],
              }),
              (0, r.jsxs)('div', {
                className: 'report-header-right',
                children: [
                  i &&
                    (0, r.jsxs)('dl', {
                      className: 'report-meta',
                      children: [
                        c &&
                          (0, r.jsxs)('div', {
                            className: 'report-meta-item',
                            children: [
                              (0, r.jsx)('dt', {
                                className: 'report-meta-key',
                                children: 'Branch',
                              }),
                              (0, r.jsx)('dd', {
                                className: 'report-meta-value',
                                children: null == s ? void 0 : s.branch,
                              }),
                            ],
                          }),
                        !!n &&
                          (0, r.jsxs)('div', {
                            className: 'report-meta-item',
                            children: [
                              (0, r.jsx)('dt', { className: 'report-meta-key', children: 'Run' }),
                              (0, r.jsx)('dd', { className: 'report-meta-value', children: n }),
                            ],
                          }),
                      ],
                    }),
                  (0, r.jsx)('span', { className: 'status-pill '.concat(d), children: o }),
                ],
              }),
            ],
          }),
        });
      }
      function g(e) {
        let { accentClassName: a = '', count: t, label: l } = e;
        return (0, r.jsxs)('div', {
          className: 'stat-card '.concat(a),
          children: [
            (0, r.jsx)('span', { 'aria-hidden': 'true', className: 'stat-card-accent' }),
            (0, r.jsx)('span', { className: 'stat-card-count', children: t }),
            (0, r.jsx)('span', { className: 'stat-card-label', children: l }),
          ],
        });
      }
      (t(7182), t(4065));
      let y = [
        { badgeClassName: 'diff-badge-updated', category: 'changed', label: 'Changed' },
        { badgeClassName: 'diff-badge-new', category: 'new', label: 'Added' },
        { badgeClassName: 'diff-badge-removed', category: 'removed', label: 'Removed' },
        { badgeClassName: 'diff-badge-errored', category: 'errored', label: 'Errored' },
      ];
      function j(e) {
        let {
            active: a,
            counts: t,
            isFiltering: l,
            matchCount: s,
            onClear: n,
            onCollapseAll: i,
            onExpandAll: d,
            onQueryChange: o,
            onToggle: u,
            query: m,
          } = e,
          x = !!(d && i);
        return (0, r.jsxs)('div', {
          className: (0, c.A)(
            'flex flex-wrap items-center gap-3 mt-4 mb-2 rounded-xl p-3 box-border',
            'bg-[var(--surface-raised)] border border-[var(--border-subtle)]',
          ),
          children: [
            (0, r.jsxs)('div', {
              className: 'relative flex items-center flex-1 min-w-[200px]',
              children: [
                (0, r.jsx)('span', {
                  'aria-hidden': 'true',
                  className:
                    'absolute left-3 text-base pointer-events-none text-[var(--text-faint)]',
                  children: '⌕',
                }),
                (0, r.jsx)('input', {
                  'aria-label': 'Search components',
                  className: (0, c.A)(
                    'w-full rounded-lg py-2 pl-9 pr-[7.5rem] text-sm outline-none box-border',
                    'text-[var(--text-primary)] bg-[var(--surface-inset)] border border-[var(--border-subtle)]',
                    'placeholder:text-[var(--text-faint)]',
                    'focus-visible:shadow-[0_0_0_2px_var(--accent-strong)] focus-visible:border-transparent',
                  ),
                  onChange: e => o(e.target.value),
                  placeholder: 'Search components…',
                  type: 'search',
                  value: m,
                }),
                (0, r.jsxs)('div', {
                  'aria-hidden': !l,
                  className: (0, c.A)(
                    'absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-2',
                    { invisible: !l },
                  ),
                  children: [
                    (0, r.jsxs)('span', {
                      className: 'text-[10px] tabular-nums text-[var(--text-faint)]',
                      role: 'status',
                      children: [s, ' match', 1 === s ? '' : 'es'],
                    }),
                    (0, r.jsx)('button', {
                      className: (0, c.A)(
                        'rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors outline-none',
                        'text-[var(--text-primary)] bg-[var(--surface-raised)] border border-[var(--border-subtle)]',
                        'hover:bg-[var(--surface-overlay)]',
                        'focus-visible:shadow-[0_0_0_2px_var(--accent-strong)]',
                      ),
                      disabled: !l,
                      onClick: n,
                      tabIndex: l ? 0 : -1,
                      type: 'button',
                      children: 'Clear',
                    }),
                  ],
                }),
              ],
            }),
            (0, r.jsx)('div', {
              'aria-label': 'Filter by type',
              className: 'flex flex-wrap items-center gap-2',
              role: 'group',
              children: y.map(e => {
                let l = t[e.category],
                  s = a.has(e.category);
                return (0, r.jsxs)(
                  'button',
                  {
                    'aria-pressed': s,
                    className: (0, c.A)(
                      'diff-badge diff-badge-filter',
                      s ? e.badgeClassName : 'diff-badge-filter-idle',
                    ),
                    disabled: 0 === l,
                    onClick: () => u({ category: e.category }),
                    type: 'button',
                    children: [
                      e.label,
                      (0, r.jsx)('span', { className: 'diff-badge-count', children: l }),
                    ],
                  },
                  e.category,
                );
              }),
            }),
            x &&
              (0, r.jsx)('div', {
                className: 'flex items-center ml-auto',
                children: d && i && (0, r.jsx)(b, { onCollapseAll: i, onExpandAll: d }),
              }),
          ],
        });
      }
      let N = { defaultCollapsed: !1, groupByHierarchy: !0 },
        w = e => {
          let a = { changed: 1, new: 0, removed: 2 };
          return [...e].sort((e, t) => {
            var r, l;
            let s = null != (r = a[e.type]) ? r : 3,
              n = null != (l = a[t.type]) ? l : 3;
            return s !== n ? s - n : (e.label || '').localeCompare(t.label || '');
          });
        },
        C = e => {
          let { entry: a } = e;
          return ('boolean' == typeof a.isError ? !a.isError : a.actual || a.diff || a.expected)
            ? a.type
            : 'errored';
        },
        E = 'Ungrouped',
        k = e => {
          var a;
          let { entry: t } = e,
            r = (null != (a = t.storyTitle) ? a : '').trim();
          if (!r) return [E];
          let l = r
            .split('/')
            .map(e => e.trim())
            .filter(Boolean);
          return l.length > 0 ? l : [E];
        };
      function A() {
        var e, a, t, s, n;
        let {
            diffs: c,
            error: i,
            loading: d,
            meta: o,
            reportConfig: u,
          } = (function () {
            let [e, a] = (0, l.useState)([]),
              [t, r] = (0, l.useState)(null),
              [s, n] = (0, l.useState)(N),
              [c, i] = (0, l.useState)(!0),
              [d, o] = (0, l.useState)(null);
            return (
              (0, l.useEffect)(() => {
                let e = (() => {
                  let e = window.__VIZSTRO__;
                  return e && Array.isArray(e.diffs) ? e : null;
                })();
                if (e) {
                  var t, l;
                  (a(w(null != (t = e.diffs) ? t : [])),
                    r(null != (l = e.meta) ? l : null),
                    n({ ...N, ...e.reportConfig }),
                    i(!1));
                  return;
                }
                (async () => {
                  try {
                    let e = await fetch('./diffs.json');
                    if (!e.ok) throw Error('Failed to load diffs.json');
                    a(w(await e.json()));
                    try {
                      let e = await fetch('./report-meta.json');
                      e.ok && r(await e.json());
                    } catch (e) {}
                    try {
                      let e = await fetch('./report-config.json');
                      e.ok && n({ ...N, ...(await e.json()) });
                    } catch (e) {}
                  } catch (e) {
                    o(e instanceof Error ? e.message : 'Failed to load diffs');
                  } finally {
                    i(!1);
                  }
                })();
              }, []),
              { diffs: e, error: d, loading: c, meta: t, reportConfig: s }
            );
          })(),
          {
            active: m,
            clearFilters: x,
            counts: b,
            filtered: y,
            isFiltering: E,
            query: A,
            setQuery: S,
            toggleCategory: _,
          } = (function (e) {
            let { diffs: a } = e,
              [t, r] = (0, l.useState)(''),
              [s, n] = (0, l.useState)(new Set()),
              c = (0, l.useMemo)(() => {
                let e = { changed: 0, errored: 0, new: 0, removed: 0 };
                for (let t of a) e[C({ entry: t })] += 1;
                return e;
              }, [a]),
              i = (0, l.useMemo)(() => {
                let e = t.trim().toLowerCase();
                return [
                  ...a.filter(a => {
                    let t = 0 === s.size || s.has(C({ entry: a })),
                      r =
                        '' === e ||
                        (e => {
                          var a, t;
                          let { entry: r } = e;
                          return ''
                            .concat(r.label, ' ')
                            .concat(null != (a = r.storyTitle) ? a : '', ' ')
                            .concat(null != (t = r.storyName) ? t : '')
                            .toLowerCase();
                        })({ entry: a }).includes(e);
                    return t && r;
                  }),
                ].sort((e, a) => (e.label || '').localeCompare(a.label || ''));
              }, [s, a, t]),
              d = '' !== t.trim() || s.size > 0;
            return {
              active: s,
              clearFilters: () => {
                (0, l.startTransition)(() => {
                  (n(new Set()), r(''));
                });
              },
              counts: c,
              filtered: i,
              isFiltering: d,
              query: t,
              setQuery: r,
              toggleCategory: e => {
                let { category: a } = e;
                (0, l.startTransition)(() => {
                  n(e => {
                    let t = new Set(e);
                    return (t.has(a) ? t.delete(a) : t.add(a), t);
                  });
                });
              },
            };
          })({ diffs: c }),
          D = c.length > 0,
          I = null != (e = null == o ? void 0 : o.changed) ? e : b.changed,
          T = null != (a = null == o ? void 0 : o.added) ? a : b.new,
          F = null != (t = null == o ? void 0 : o.removed) ? t : b.removed,
          L = null != (s = null == o ? void 0 : o.errored) ? s : b.errored,
          R = null != (n = null == o ? void 0 : o.total) ? n : c.length,
          B = !d && !!i,
          M = !d && !i && !D,
          U = !d && !i && D,
          O = !d && !i,
          Y = L > 0,
          [z, H] = (0, l.useState)(null),
          P = y.length > 0,
          X = u.groupByHierarchy,
          V = X
            ? (function (e) {
                let { entries: a } = e,
                  t = new Map();
                for (let e of a) {
                  let a = k({ entry: e }),
                    r = a.join('/'),
                    l = t.get(r);
                  l ? l.items.push(e) : t.set(r, { items: [e], path: r, segments: a });
                }
                return [...t.values()].sort((e, a) => e.path.localeCompare(a.path));
              })({ entries: y })
            : null,
          q = !!(X && P),
          K = [...m].sort().join('|');
        return (0, r.jsxs)('div', {
          className: 'app',
          children: [
            (0, r.jsx)(v, { changeCount: T + I + F, errorCount: L, meta: o }),
            (0, r.jsxs)('main', {
              className: 'report-main',
              children: [
                O &&
                  (0, r.jsxs)('div', {
                    className: 'stat-grid',
                    children: [
                      (0, r.jsx)(g, {
                        accentClassName: 'stat-card-total',
                        count: R,
                        label: 'Stories',
                      }),
                      (0, r.jsx)(g, {
                        accentClassName: 'stat-card-changed',
                        count: I,
                        label: 'Changed',
                      }),
                      (0, r.jsx)(g, {
                        accentClassName: 'stat-card-added',
                        count: T,
                        label: 'Added',
                      }),
                      (0, r.jsx)(g, {
                        accentClassName: 'stat-card-removed',
                        count: F,
                        label: 'Removed',
                      }),
                      Y &&
                        (0, r.jsx)(g, {
                          accentClassName: 'stat-card-errored',
                          count: L,
                          label: 'Errored',
                        }),
                    ],
                  }),
                U &&
                  (0, r.jsx)(j, {
                    active: m,
                    counts: b,
                    isFiltering: E,
                    matchCount: y.length,
                    onClear: x,
                    onCollapseAll: q
                      ? () =>
                          H(e => {
                            var a;
                            return {
                              open: !1,
                              version: (null != (a = null == e ? void 0 : e.version) ? a : 0) + 1,
                            };
                          })
                      : void 0,
                    onExpandAll: q
                      ? () =>
                          H(e => {
                            var a;
                            return {
                              open: !0,
                              version: (null != (a = null == e ? void 0 : e.version) ? a : 0) + 1,
                            };
                          })
                      : void 0,
                    onQueryChange: S,
                    onToggle: _,
                    query: A,
                  }),
                (0, r.jsxs)('div', {
                  'aria-busy': d,
                  className: 'gallery',
                  children: [
                    d &&
                      (0, r.jsx)('p', { className: 'centered muted', children: 'Loading diffs…' }),
                    B &&
                      (0, r.jsxs)('p', {
                        className: 'centered error',
                        role: 'alert',
                        children: ['Error: ', i],
                      }),
                    M &&
                      (0, r.jsxs)('div', {
                        className: 'empty-state',
                        children: [
                          (0, r.jsx)('span', {
                            'aria-hidden': 'true',
                            className: 'empty-state-icon',
                            children: '✓',
                          }),
                          (0, r.jsx)('h2', {
                            className: 'empty-state-title',
                            children: 'All clear',
                          }),
                          (0, r.jsx)('p', {
                            className: 'empty-state-subtitle muted',
                            children: 'No visual differences detected in this run.',
                          }),
                        ],
                      }),
                    U &&
                      (0, r.jsx)(f, {
                        transitionKey: K,
                        children: P
                          ? X && V
                            ? V.map(e =>
                                (0, r.jsx)(
                                  h,
                                  { bulk: z, defaultCollapsed: u.defaultCollapsed, group: e },
                                  e.path,
                                ),
                              )
                            : y.map(e => (0, r.jsx)(p, { diff: e }, e.label))
                          : (0, r.jsxs)('div', {
                              className: 'empty-state',
                              children: [
                                (0, r.jsx)('h2', {
                                  className: 'empty-state-title',
                                  children: 'No matches',
                                }),
                                (0, r.jsx)('p', {
                                  className: 'empty-state-subtitle muted',
                                  children: 'No components match your search or filters.',
                                }),
                                (0, r.jsx)('button', {
                                  className: 'report-clear',
                                  onClick: x,
                                  type: 'button',
                                  children: 'Clear filters',
                                }),
                              ],
                            }),
                      }),
                  ],
                }),
              ],
            }),
          ],
        });
      }
    },
  },
  e => {
    (e.O(0, [10, 808, 4, 358], () => e((e.s = 6279))), (_N_E = e.O()));
  },
]);
