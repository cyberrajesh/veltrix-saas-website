(() => {
  // --- Hero Live Preview Presets ---
  const HERO_PRESETS = {
    'ai-web': {
      url: 'app.veltrix.ai/studio/ai-website',
      tag: 'AI WEBSITE ENGINE',
      title: 'PulseFlow AI — Smart Support Landing',
      desc: 'Auto-generated hero, pricing matrix, and embedded 24/7 AI concierge trained on your docs.',
      score: '99',
      stats: [
        { label: 'Visitors / mo', val: '148.2K' },
        { label: 'Lead Conversion', val: '+41.8%' },
        { label: 'Edge Latency', val: '24ms' }
      ],
      cmd: 'veltrix deploy --mode ai-website --edge global',
      out: '✓ Trained AI assistant on 34 pages • ✓ Provisioned SSL • Live at https://pulseflow.ai'
    },
    'customer-hub': {
      url: 'app.veltrix.ai/portal/customer-hub',
      tag: 'CUSTOMER WORKSPACE',
      title: 'ClientBridge — Self-Serve Customer Portal',
      desc: 'Branded onboarding flows, live ticket tracking, billing invoices, and instant AI helpdesk.',
      score: '98',
      stats: [
        { label: 'Active Customers', val: '12,480' },
        { label: 'AI Auto-Resolve', val: '78.4%' },
        { label: 'CSAT Score', val: '4.9 / 5' }
      ],
      cmd: 'veltrix portal init --sso saml --ai-concierge enabled',
      out: '✓ White-label portal active • ✓ Synced CRM & Stripe billing • 0 tickets waiting'
    },
    'saas-app': {
      url: 'app.veltrix.ai/core/saas-software',
      tag: 'SAAS SOFTWARE ENGINE',
      title: 'MetricCore — Multi-Tenant B2B App',
      desc: 'Production REST & GraphQL APIs, role-based access control, usage metering, and webhooks.',
      score: '100',
      stats: [
        { label: 'API Requests / d', val: '4.6M' },
        { label: 'Uptime SLA', val: '99.99%' },
        { label: 'P95 Response', val: '31ms' }
      ],
      cmd: 'veltrix api push --multi-tenant --webhooks strict',
      out: '✓ Deployed 18 endpoints • ✓ RBAC policies verified • Staging & Prod healthy'
    }
  };

  // --- Studio Module Tabs ---
  const STUDIO_MODULES = {
    builder: {
      badge: 'AI WEBSITE BUILDER',
      title: 'Generate & customize high-converting AI websites',
      desc: 'Describe your business, choose your palette, and Veltrix generates clean semantic layouts, adaptive mobile views, and an embedded AI assistant trained on your offerings.',
      kpis: [
        { val: '3.4 min', label: 'Avg. time to launch' },
        { val: '99 / 100', label: 'Core Web Vitals' }
      ],
      cta: 'Launch Your Site',
      plan: 'Growth',
      modal: 'trial',
      cardTitle: 'Layout Blueprint',
      cardStatus: 'Ready to Publish',
      blocks: [
        { name: 'Hero + AI Prompt Demo', state: 'Active' },
        { name: 'Dynamic Pricing Matrix', state: 'Synced' },
        { name: 'Customer Onboarding Portal', state: 'Connected' },
        { name: 'AI Lead Qualification Widget', state: 'Online' }
      ]
    },
    customers: {
      badge: 'CUSTOMER WORKSPACE',
      title: 'Delight customers with branded self-serve portals',
      desc: 'Give every client a dedicated workspace to track projects, view invoices, manage team seats, and chat with an AI concierge grounded in your knowledge base.',
      kpis: [
        { val: '78%', label: 'Tickets auto-resolved' },
        { val: '4.9 / 5', label: 'Customer satisfaction' }
      ],
      cta: 'Create Customer Portal',
      plan: 'Growth',
      modal: 'trial',
      cardTitle: 'Portal Modules',
      cardStatus: 'SSO Enabled',
      blocks: [
        { name: 'Client Onboarding Checklist', state: '94% Complete' },
        { name: 'AI Knowledge Concierge', state: '24/7 Active' },
        { name: 'Invoices & Plan Upgrades', state: 'Stripe Synced' },
        { name: 'Role-Based Seat Manager', state: '18 Members' }
      ]
    },
    apis: {
      badge: 'SOFTWARE & APIS',
      title: 'Ship full-stack SaaS software without boilerplate',
      desc: 'Skip months of infrastructure setup. Veltrix provides multi-tenant auth, metered billing hooks, type-safe SDKs, and instant preview environments on every push.',
      kpis: [
        { val: '31ms', label: 'Global P95 API latency' },
        { val: '99.99%', label: 'Verified uptime SLA' }
      ],
      cta: 'Explore Software Stack',
      plan: 'Growth',
      modal: 'trial',
      cardTitle: 'API & Webhook Health',
      cardStatus: 'All Systems Operational',
      blocks: [
        { name: 'POST /v2/ai/websites/generate', state: '200 OK (28ms)' },
        { name: 'GET /v2/customers/tenants', state: '200 OK (14ms)' },
        { name: 'Webhook: subscription.upgraded', state: 'Delivered' },
        { name: 'Auth: SAML 2.0 & OAuth2', state: 'Verified' }
      ]
    },
    analytics: {
      badge: 'GROWTH ANALYTICS',
      title: 'Track customer journeys and AI conversion lift',
      desc: 'Measure which AI website headlines, onboarding flows, and assistant prompts convert visitors into paying SaaS customers in real time.',
      kpis: [
        { val: '+42%', label: 'Trial-to-paid lift' },
        { val: 'Real-Time', label: 'Event attribution' }
      ],
      cta: 'Book Analytics Walkthrough',
      plan: 'Enterprise',
      modal: 'demo',
      cardTitle: 'Conversion Funnel (30d)',
      cardStatus: 'Live Stream',
      blocks: [
        { name: 'AI Website Visitors', state: '148,200' },
        { name: 'AI Concierge Engaged', state: '39,410 (26.6%)' },
        { name: 'Customer Portals Created', state: '8,920' },
        { name: 'Paid SaaS Conversions', state: '2,145 (+42%)' }
      ]
    }
  };

  // --- Helpers ---
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  let toastTimer = null;
  function showToast(message, isError = false) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.toggle('toast-error', Boolean(isError));
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3800);
  }

  async function postJson(url, payload) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) {
      throw new Error(data.error || `Request failed (${response.status})`);
    }
    return data;
  }

  function applyHeroPreset(key, customName) {
    const data = HERO_PRESETS[key] || HERO_PRESETS['ai-web'];
    const slug = customName
      ? customName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 26) || 'custom-ai'
      : null;

    $('#previewUrl').textContent = slug ? `app.veltrix.ai/studio/${slug}` : data.url;
    $('#previewTag').textContent = data.tag;
    $('#previewTitle').textContent = customName ? `${customName} — AI Platform` : data.title;
    $('#previewDesc').textContent = customName
      ? `Custom AI website, customer portal, and software API scaffold generated for "${customName}".`
      : data.desc;
    $('#previewScore').textContent = data.score;

    $('#stat1Label').textContent = data.stats[0].label;
    $('#stat1Val').textContent = data.stats[0].val;
    $('#stat2Label').textContent = data.stats[1].label;
    $('#stat2Val').textContent = data.stats[1].val;
    $('#stat3Label').textContent = data.stats[2].label;
    $('#stat3Val').textContent = data.stats[2].val;

    $('#previewCommand').textContent = slug
      ? `veltrix generate "${customName}" --deploy edge`
      : data.cmd;
    $('#previewOutput').textContent = slug
      ? `✓ Built landing + customer portal for ${customName} • Live at https://${slug}.veltrix.app`
      : data.out;
  }

  // Hero Preset Tabs
  $$('.preset-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      $$('.preset-tab').forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      applyHeroPreset(tab.dataset.preset);
    });
  });

  // Hero Prompt Generator Form
  const heroPromptForm = $('#heroPromptForm');
  if (heroPromptForm) {
    heroPromptForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#heroPromptInput');
      const value = input.value.trim();
      if (!value) {
        showToast('Enter a product or business idea to preview.');
        input.focus();
        return;
      }
      const activePreset = $('.preset-tab.active')?.dataset.preset || 'ai-web';
      applyHeroPreset(activePreset, value);
      showToast(`Generated live preview for "${value}"`);
    });
  }

  // Studio Tabs
  function renderStudioModule(key) {
    const mod = STUDIO_MODULES[key];
    const panel = $('#studioPanel');
    if (!mod || !panel) return;

    panel.innerHTML = '';

    const grid = document.createElement('div');
    grid.className = 'studio-panel-grid';

    const info = document.createElement('div');
    info.className = 'studio-panel-info';

    const badge = document.createElement('span');
    badge.className = 'badge-soft';
    badge.textContent = mod.badge;

    const h3 = document.createElement('h3');
    h3.textContent = mod.title;

    const p = document.createElement('p');
    p.textContent = mod.desc;

    const kpis = document.createElement('div');
    kpis.className = 'studio-kpis';
    mod.kpis.forEach((k) => {
      const box = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = k.val;
      const span = document.createElement('span');
      span.textContent = k.label;
      box.append(strong, span);
      kpis.appendChild(box);
    });

    const ctaBtn = document.createElement('button');
    ctaBtn.className = 'btn btn-primary';
    ctaBtn.textContent = mod.cta;
    ctaBtn.addEventListener('click', () => openModal(mod.modal, mod.plan));

    info.append(badge, h3, p, kpis, ctaBtn);

    const visual = document.createElement('div');
    visual.className = 'studio-panel-visual';

    const card = document.createElement('div');
    card.className = 'mock-card';

    const header = document.createElement('div');
    header.className = 'mock-header';
    const titleSpan = document.createElement('span');
    titleSpan.textContent = mod.cardTitle;
    const statusPill = document.createElement('span');
    statusPill.className = 'status-pill';
    statusPill.textContent = mod.cardStatus;
    header.append(titleSpan, statusPill);

    const blocks = document.createElement('div');
    blocks.className = 'mock-blocks';
    mod.blocks.forEach((b) => {
      const block = document.createElement('div');
      block.className = 'mock-block';
      const label = document.createElement('span');
      label.textContent = b.name;
      const em = document.createElement('em');
      em.textContent = b.state;
      block.append(label, em);
      blocks.appendChild(block);
    });

    card.append(header, blocks);
    visual.appendChild(card);

    grid.append(info, visual);
    panel.appendChild(grid);
  }

  $$('.studio-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      $$('.studio-tab').forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      renderStudioModule(tab.dataset.studio);
    });
  });

  // Pricing Billing Toggle
  $$('.billing-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const interval = btn.dataset.billing;
      $$('.billing-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      $$('.price-val').forEach((el) => {
        el.textContent = el.dataset[interval] || el.dataset.monthly;
      });
    });
  });

  // FAQ Accordion
  $$('.faq-question').forEach((btn) => {
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      const answer = btn.nextElementSibling;
      btn.setAttribute('aria-expanded', String(!expanded));
      if (answer) {
        answer.hidden = expanded;
      }
    });
  });

  // Mobile Menu Drawer
  const mobileMenuBtn = $('#mobileMenuBtn');
  const mobileDrawer = $('#mobileDrawer');
  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = !mobileDrawer.hidden;
      mobileDrawer.hidden = isOpen;
      mobileMenuBtn.setAttribute('aria-expanded', String(!isOpen));
    });

    $$('.mobile-link', mobileDrawer).forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.hidden = true;
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Modal Controller
  const modal = $('#appModal');
  const modalForm = $('#modalForm');
  const modalCloseBtn = $('#modalCloseBtn');
  let activeModalMode = 'trial';

  function openModal(mode = 'trial', plan = 'Growth') {
    if (!modal) return;
    activeModalMode = mode;

    const eyebrow = $('#modalEyebrow');
    const title = $('#modalTitle');
    const sub = $('#modalSubtitle');
    const nameGroup = $('#nameGroup');
    const nameInput = $('#leadName');
    const useCaseGroup = $('#useCaseGroup');
    const planGroup = $('#planGroup');
    const planSelect = $('#leadPlan');
    const submitBtn = $('#modalSubmitBtn');

    if (mode === 'signin') {
      eyebrow.textContent = 'WELCOME BACK';
      title.textContent = 'Sign in to Veltrix AI';
      sub.textContent = 'Access your AI websites, customer portals, and software APIs.';
      nameGroup.hidden = true;
      nameInput.required = false;
      useCaseGroup.hidden = true;
      planGroup.hidden = true;
      submitBtn.textContent = 'Send Magic Sign-In Link';
    } else if (mode === 'demo') {
      eyebrow.textContent = 'LIVE WALKTHROUGH';
      title.textContent = 'Book a personalized demo';
      sub.textContent = 'See how Veltrix powers your customer portals, software, and AI websites.';
      nameGroup.hidden = false;
      nameInput.required = true;
      useCaseGroup.hidden = false;
      planGroup.hidden = false;
      if (plan) planSelect.value = plan;
      submitBtn.textContent = 'Request Live Demo';
    } else {
      eyebrow.textContent = 'GET STARTED';
      title.textContent = 'Start your 14-day free trial';
      sub.textContent = 'Create your workspace to build AI websites, software apps, and customer portals.';
      nameGroup.hidden = false;
      nameInput.required = true;
      useCaseGroup.hidden = false;
      planGroup.hidden = false;
      if (plan) planSelect.value = plan;
      submitBtn.textContent = 'Create Workspace';
    }

    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    if (mobileDrawer) mobileDrawer.hidden = true;
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');
  }

  $$('[data-open-modal]').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(trigger.dataset.openModal, trigger.dataset.plan || 'Growth');
    });
  });

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) closeModal();
  });

  if (modalForm) {
    modalForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('#leadName').value.trim();
      const email = $('#leadEmail').value.trim();
      const plan = $('#leadPlan').value;
      const useCase = $('#leadUseCase').value;
      const submitBtn = $('#modalSubmitBtn');
      const originalLabel = submitBtn.textContent;

      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting...';

      try {
        const result =
          activeModalMode === 'signin'
            ? await postJson('/api/auth/magic-link', { email })
            : await postJson('/api/leads', {
                type: activeModalMode === 'demo' ? 'demo' : 'trial',
                name,
                email,
                useCase,
                plan
              });

        showToast(result.message);
        modalForm.reset();
        closeModal();
      } catch (err) {
        showToast(err.message || 'Could not submit request. Please try again.', true);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
    });
  }

  // Newsletter Form
  const newsletterForm = $('#newsletterForm');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const emailInput = newsletterForm.querySelector('input[type="email"]');
      const submitBtn = newsletterForm.querySelector('button[type="submit"]');
      const email = emailInput ? emailInput.value.trim() : '';
      if (!email) return;

      if (submitBtn) submitBtn.disabled = true;
      try {
        const result = await postJson('/api/newsletter', { email });
        showToast(result.message);
        newsletterForm.reset();
      } catch (err) {
        showToast(err.message || 'Could not subscribe. Please try again.', true);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }
})();
