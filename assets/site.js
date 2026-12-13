(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  // Theme
  const root = document.documentElement;
  const themeBtn = $('[data-theme-toggle]');
  function paintTheme() {
    const dark = root.dataset.theme !== 'light';
    if (themeBtn) {
      themeBtn.textContent = dark ? '☀' : '☾';
      themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      themeBtn.title = themeBtn.getAttribute('aria-label');
    }
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.dataset.theme === 'light' ? 'dark' : 'light';
      root.dataset.theme = next;
      try { localStorage.setItem('bl-theme', next); } catch {}
      paintTheme();
    });
  }
  paintTheme();

  // Mobile nav
  const navToggle = $('#nav-toggle');
  const navLinks = $('#nav-links');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    navLinks.addEventListener('click', (e) => {
      if (e.target.closest('a')) {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Repository setup dialog
  const dialog = $('#setup-dialog');
  const repoInput = $('[data-repo-input]');
  const hint = $('[data-repo-hint]');
  const form = $('[data-repo-form]');

  function openSetup(repo) {
    if (!dialog) return;
    const base = 'https://github.com/' + repo;
    const set = (id, value, prop = 'textContent') => {
      const el = $(id);
      if (el) el[prop] = value;
    };
    set('#dlg-repo', repo);
    set('#dlg-secret', base + '/settings/secrets/actions/new', 'href');
    set('#dlg-create', base + '/new/HEAD?filename=.github/workflows/breachloop-review.yml', 'href');
    set('#dlg-run', base + '/actions/workflows/breachloop-review.yml', 'href');
    dialog.showModal();
  }

  const DEFAULT_HINT = 'Public or private repos · no token required on this page';
  const EXAMPLE_REPO = 'octocat/Hello-World';

  function parseRepo(raw) {
    let value = raw.trim();
    if (!value) return { error: 'Enter a GitHub repository.' };
    if (value.length > 300) return { error: 'That input is too long. Use a GitHub URL or owner/repository.' };
    value = value.replace(/[?#].*$/, '').replace(/\/+$/, '');
    value = value.replace(/^(?:https?|ssh):\/\//i, '').replace(/^www\./i, '');
    value = value.replace(/^git@github\.com[/:]/i, '');
    if (/^github\.com\//i.test(value)) {
      value = value.slice('github.com/'.length);
    } else if (/^[a-z0-9.-]+\.[a-z]{2,}\//i.test(value) || /^git@[^/]+[:/]/i.test(value)) {
      return { error: 'Only GitHub repositories are supported.' };
    }
    value = value.replace(/\.git$/i, '');
    const parts = value.split('/').filter(Boolean);
    if (parts.length < 2) {
      return { error: 'Include both the owner and the repository name.' };
    }
    if (parts.length > 2) {
      return { error: 'Use the repository root, not a branch or file.' };
    }
    const owner = parts[0];
    const name = parts[1];
    const validOwner = /^[a-z0-9](?:[a-z0-9-]{0,38})$/i.test(owner);
    const validName = /^[a-z0-9_.-]{1,100}$/i.test(name) && !/^\.{1,2}$/.test(name);
    if (!validOwner || !validName) {
      return { error: 'That owner or repository name looks invalid.' };
    }
    return { repo: owner + '/' + name };
  }

  function clearRepoError() {
    if (hint) {
      hint.classList.remove('error');
      hint.textContent = DEFAULT_HINT;
    }
    if (form) form.classList.remove('is-invalid');
    if (repoInput) repoInput.removeAttribute('aria-invalid');
  }

  function showRepoError(message) {
    if (hint) {
      hint.classList.add('error');
      hint.textContent = message;
    }
    if (form) form.classList.add('is-invalid');
    if (repoInput) {
      repoInput.setAttribute('aria-invalid', 'true');
      repoInput.focus();
    }
  }

  if (form && repoInput) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const result = parseRepo(repoInput.value);
      if (result.error) {
        showRepoError(result.error);
        return;
      }
      const repo = result.repo;
      try { localStorage.setItem('bl-last-repo', repo); } catch {}
      clearRepoError();
      openSetup(repo);
    });

    repoInput.addEventListener('input', () => {
      if (form.classList.contains('is-invalid')) clearRepoError();
    });

    const exampleBtn = $('[data-repo-example]');
    if (exampleBtn) {
      exampleBtn.addEventListener('click', () => {
        repoInput.value = 'github.com/' + EXAMPLE_REPO;
        repoInput.dispatchEvent(new Event('input', { bubbles: true }));
        form.requestSubmit();
      });
    }

    try {
      const last = localStorage.getItem('bl-last-repo');
      if (last && !repoInput.value) repoInput.value = last;
    } catch {}
  }

  const closeBtn = $('#dlg-close');
  if (closeBtn && dialog) closeBtn.addEventListener('click', () => dialog.close());
  if (dialog) {
    dialog.addEventListener('click', (e) => {
      const r = dialog.getBoundingClientRect();
      if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) {
        dialog.close();
      }
    });
  }

  const copyBtn = $('#dlg-copy');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const original = copyBtn.textContent;
      try {
        const res = await fetch('check.yml.txt');
        if (!res.ok) throw new Error('fetch failed');
        await navigator.clipboard.writeText(await res.text());
        copyBtn.textContent = 'Copied ✓';
      } catch {
        copyBtn.textContent = 'Use “view YAML” →';
      }
      setTimeout(() => { copyBtn.textContent = original; }, 2600);
    });
  }

  // Overview demo
  const demo = $('#demo');
  if (demo) {
    const buttons = $$('.demo-panel button', demo);
    const detail = $('#demo-detail', demo);
    const nodes = $('#demo-nodes', demo);
    const tips = [
      'Revoke the exposed key and replace it wherever it was used. Deleting the file leaves old commits intact.',
      'Upgrade the affected package to a patched release, then run your test suite before merging.',
      'Limit this role to the actions and resources the service actually needs. Start by removing wildcards.'
    ];
    const labels = ['Secrets', 'Dependencies', 'Config', 'Repository', 'Report'];
    const xs = [320, 320, 320, 85, 555];
    const ys = [58, 150, 242, 150, 150];
    function select(i) {
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
      if (detail) detail.textContent = tips[i];
      if (!nodes) return;
      nodes.innerHTML = labels.map((n, j) => {
        const w = j < 3 ? 150 : 120;
        const active = j === i ? ' class="active"' : '';
        return '<g' + active + ' transform="translate(' + xs[j] + ' ' + ys[j] + ')">'
          + '<rect x="' + (-w / 2) + '" y="-23" width="' + w + '" height="46" rx="6"/>'
          + '<text y="5">' + n + '</text></g>';
      }).join('');
    }
    buttons.forEach((b, i) => b.addEventListener('click', () => select(i)));
    if (buttons.length) select(0);
  }

  // Docs sidebar: scrollspy + mobile toggle
  const docsNav = $('#docs-nav');
  if (docsNav) {
    const toggle = $('#docs-toggle');
    if (toggle) {
      toggle.addEventListener('click', () => {
        const open = docsNav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
      });
    }
    const links = $$('a[href^="#"]', docsNav);
    const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const sections = $$('.docs-article section[id]');
    if ('IntersectionObserver' in window && sections.length) {
      const io = new IntersectionObserver((entries) => {
        const visible = entries.filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (!visible.length) return;
        const id = visible[0].target.id;
        links.forEach((a) => a.classList.remove('active'));
        const a = byId.get(id);
        if (a) a.classList.add('active');
      }, { rootMargin: '-90px 0px -65% 0px', threshold: 0 });
      sections.forEach((s) => io.observe(s));
    }
    links.forEach((a) => a.addEventListener('click', () => {
      docsNav.classList.remove('open');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    }));
  }

  // Cost calculator
  const calc = $('#calc');
  if (calc) {
    const runs = $('#calc-runs');
    const cap = $('#calc-cap');
    const summary = $('#calc-summary');
    const runsOut = $('#calc-runs-out');
    const capOut = $('#calc-cap-out');
    const f = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
    const fine = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 4, maximumFractionDigits: 4 });
    const perSummary = 0.00116;
    function update() {
      const n = Number(runs.value);
      const c = Number(cap.value);
      const withSummary = summary.checked;
      const summaryCost = withSummary ? n * perSummary : 0;
      const ceiling = n * c;
      const low = summaryCost;
      const high = summaryCost + ceiling;
      if (runsOut) runsOut.textContent = n + (n === 1 ? ' run' : ' runs');
      if (capOut) capOut.textContent = f.format(c) + ' / run';
      $('#calc-scanners').textContent = f.format(0);
      $('#calc-summary-cost').textContent = withSummary ? fine.format(summaryCost) : 'off';
      $('#calc-cap-cost').textContent = c > 0 ? f.format(ceiling) : 'off';
      const total = $('#calc-total');
      if (c > 0) {
        total.innerHTML = f.format(low) + ' – ' + f.format(high) + '<small>per month · AI summaries plus the agent ceiling</small>';
      } else {
        total.innerHTML = fine.format(low) + '<small>per month · scanners only</small>';
      }
    }
    [runs, cap, summary].forEach((el) => el && el.addEventListener('input', update));
    update();
  }
})();
