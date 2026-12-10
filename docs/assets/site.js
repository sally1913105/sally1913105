(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const storage = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch {} }
  };

  const search = $('#note-search');
  if (search) {
    const rows = $$('[data-note]');
    let selectedTopic = 'all';
    const update = () => {
      const query = search.value.trim().toLowerCase();
      let count = 0;
      rows.forEach(row => {
        const matches = (!query || row.textContent.toLowerCase().includes(query)) &&
          (selectedTopic === 'all' || row.dataset.topic === selectedTopic);
        row.hidden = !matches;
        if (matches) count++;
      });
      const empty = $('#search-empty');
      empty.hidden = count !== 0;
      empty.textContent = selectedTopic === 'llm-agents' && !query
        ? 'Notes on LLMs and agents are still being prepared. The topic page describes the questions I plan to explore.'
        : 'No notes match this search. Try a broader phrase or choose another topic.';
      $('#result-count').textContent = `${count} ${count === 1 ? 'article' : 'articles'}`;
    };
    search.addEventListener('input', update);
    $$('[data-filter]').forEach(button => button.addEventListener('click', () => {
      selectedTopic = button.dataset.filter;
      $$('[data-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      update();
    }));
    update();
  }

  const sourceData = {
    robot: {
      title: 'Target-robot teleoperation',
      summary: 'A person controls the same kind of robot that will later run the policy. The recording connects what the robot saw with the commands it received.',
      signals: [['Images', 'Recorded', 'measured'], ['Robot state', 'Measured', 'measured'], ['Action commands', 'Recorded', 'measured'], ['Contact force', 'Rig-dependent', 'inferred']],
      useful: 'Learning how this robot should move, including timing, coordination and task-specific behaviour.',
      missing: 'The demonstrations may cover only a narrow range of scenes. Commanded motion does not by itself reveal contact forces or what caused a failure.',
      papers: [['DROID', 'https://droid-dataset.github.io/'], ['BridgeData V2', 'https://rail-berkeley.github.io/bridgedata/']]
    },
    pooled: {
      title: 'Data pooled from other robots',
      summary: 'The actions are real robot commands, but the body, camera placement and control conventions may differ from the robot being trained.',
      signals: [['Images', 'Recorded', 'measured'], ['Robot state', 'Varies by dataset', 'inferred'], ['Action commands', 'Need alignment', 'inferred'], ['Contact force', 'Usually absent', 'absent']],
      useful: 'Broadening the tasks and environments available for pretraining, especially when target-robot data is scarce.',
      missing: 'A common file format does not make two action spaces equivalent. Models still need to account for embodiment and control differences.',
      papers: [['Open X-Embodiment', 'https://robotics-transformer-x.github.io/']]
    },
    handheld: {
      title: 'UMI-style hand-held grippers',
      summary: 'A person moves a camera-equipped gripper. In UMI, visual-inertial tracking estimates its trajectory, giving a closer match to robot actions than ordinary human video.',
      signals: [['Images', 'Recorded', 'measured'], ['Gripper pose', 'Estimated by tracking', 'inferred'], ['Robot actions', 'Mapped from pose', 'inferred'], ['Contact force', 'Rig-dependent', 'inferred']],
      useful: 'Collecting manipulation demonstrations outside a robot workspace, with a gripper geometry that can transfer to a robot.',
      missing: 'Tracking, timing and the robot’s reachable motions still matter. A human arm can demonstrate trajectories that a particular robot cannot execute.',
      papers: [['UMI', 'https://umi-gripper.github.io/']]
    },
    video: {
      title: 'Human video',
      summary: 'Video records what the task looks like. Instrumented capture or pose estimation can add motion labels, but plain video contains no robot motor commands.',
      signals: [['Images', 'Recorded', 'measured'], ['Human pose', 'Tracked or inferred', 'inferred'], ['Robot actions', 'Not recorded', 'absent'], ['Contact force', 'Not recorded', 'absent']],
      useful: 'Learning visual representations, task structure and human motion priors that can be connected to robot experience.',
      missing: 'The mapping from human motion to robot action must come from somewhere else. Occlusion and unobserved forces make that mapping ambiguous.',
      papers: [['R3M', 'https://arxiv.org/abs/2203.12601'], ['Human-to-robot transfer', 'https://www.pi.website/research/human_to_robot']]
    },
    simulation: {
      title: 'Simulation and generated data',
      summary: 'A simulator can record states and actions while varying the scene. Generated video offers another kind of variation, with different guarantees about physics and control.',
      signals: [['Images', 'Rendered', 'inferred'], ['World state', 'Known in simulation', 'measured'], ['Actions', 'Simulated / inferred', 'inferred'], ['Contact force', 'Modelled', 'inferred']],
      useful: 'Varying object arrangements, practising rare situations and expanding a small set of demonstrations.',
      missing: 'Simulator state is exact within the simulator, not necessarily accurate in the real world. A plausible generated video need not describe an executable trajectory.',
      papers: [['MimicGen', 'https://mimicgen.github.io/'], ['RoboCasa', 'https://arxiv.org/abs/2406.02523']]
    },
    experience: {
      title: 'The robot’s own experience',
      summary: 'The policy collects the states it actually visits. Outcomes and human corrections can turn successes, stalls and failures into useful training signals.',
      signals: [['Images', 'Recorded', 'measured'], ['Robot state', 'Measured', 'measured'], ['Policy actions', 'Recorded', 'measured'], ['Outcome / correction', 'Needs a label', 'inferred']],
      useful: 'Improving recovery and reliability on the state distribution created by the policy itself.',
      missing: 'A failed rollout does not tell an imitation learner what it should have done. Learning needs an outcome, a correction or another suitable objective.',
      papers: [['DAgger', 'https://proceedings.mlr.press/v15/ross11a.html'], ['CEL', 'https://cel-robot-learning.github.io/']]
    }
  };
  const tabs = $$('.source-tab');
  if (tabs.length) {
    const panel = $('#source-panel');
    const setSource = tab => {
      tabs.forEach(item => {
        const active = item === tab;
        item.setAttribute('aria-selected', String(active));
        item.tabIndex = active ? 0 : -1;
      });
      const data = sourceData[tab.dataset.source];
      panel.setAttribute('aria-labelledby', tab.id);
      $('#source-title').textContent = data.title;
      $('#source-summary').textContent = data.summary;
      const signals = $('#source-signals');
      signals.replaceChildren(...data.signals.map(([label, value, state]) => {
        const item = document.createElement('div');
        item.className = `signal ${state}`;
        const name = document.createElement('span');
        name.className = 'signal-label'; name.textContent = label;
        const detail = document.createElement('span');
        detail.className = 'signal-value'; detail.textContent = value;
        item.append(name, detail);
        return item;
      }));
      $('#source-useful').textContent = data.useful;
      $('#source-missing').textContent = data.missing;
      const papers = $('#source-papers');
      papers.replaceChildren(document.createTextNode('Read the work: '));
      data.papers.forEach(([name, url]) => {
        const link = document.createElement('a'); link.textContent = name; link.href = url;
        papers.append(link);
      });
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => setSource(tab));
      tab.addEventListener('keydown', event => {
        let next;
        if (['ArrowRight', 'ArrowDown'].includes(event.key)) next = (index + 1) % tabs.length;
        if (['ArrowLeft', 'ArrowUp'].includes(event.key)) next = (index + tabs.length - 1) % tabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = tabs.length - 1;
        if (next !== undefined) { event.preventDefault(); setSource(tabs[next]); tabs[next].focus(); }
      });
    });
    setSource(tabs[0]);
  }

  const article = $('.article-body');
  if (!article) return;
  const sizeButtons = $$('[data-text-size]');
  const applySize = size => {
    if (size === 'large') document.documentElement.style.setProperty('--article-size', '21px');
    else document.documentElement.style.removeProperty('--article-size');
    sizeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.textSize === size)));
  };
  applySize(storage.get('research-text-size') === 'large' ? 'large' : 'standard');
  sizeButtons.forEach(button => button.addEventListener('click', () => {
    applySize(button.dataset.textSize); storage.set('research-text-size', button.dataset.textSize);
  }));
  $$('[data-print]').forEach(button => button.addEventListener('click', () => window.print()));
  $('#copy-article')?.addEventListener('click', async () => {
    const status = $('#action-status');
    try {
      await navigator.clipboard.writeText(location.href.split('#')[0]);
      status.textContent = 'Link copied';
    } catch { status.textContent = 'Copy the URL from your address bar'; }
    setTimeout(() => { status.textContent = ''; }, 4500);
  });
  $$('.article-section h2').forEach(heading => {
    const link = document.createElement('a');
    link.className = 'heading-link'; link.href = `#${heading.parentElement.id}`;
    link.setAttribute('aria-label', `Link to ${heading.textContent}`); link.textContent = '#';
    heading.append(link);
  });
  $$('.mobile-contents a').forEach(link => link.addEventListener('click', () => {
    $('.mobile-contents').open = false;
  }));

  const sections = $$('.article-section, .source-explorer');
  const tocLinks = $$('.article-toc a[data-section]');
  const progress = $('.reading-progress');
  const backTop = $('.back-top');
  const readingKey = 'reading-robot-data';
  let activeId = '';
  let ticking = false;
  const resume = $('#resume-note');
  const lastId = storage.get(readingKey);
  const lastSection = lastId && sections.find(section => section.id === lastId);
  if (lastSection && lastId !== sections[0]?.id && !location.hash) {
    resume.hidden = false;
    $('#resume-section').textContent = lastSection.querySelector('h2')?.firstChild.textContent || 'your last section';
    $('#resume-reading').addEventListener('click', () => {
      resume.hidden = true; location.hash = lastId;
    });
    $('#dismiss-resume').addEventListener('click', () => { resume.hidden = true; });
  }
  const updateReading = () => {
    const top = article.getBoundingClientRect().top + window.scrollY;
    const end = top + article.offsetHeight - window.innerHeight + 110;
    const fraction = Math.max(0, Math.min(1, (window.scrollY - top + 110) / Math.max(1, end - top)));
    if (progress) progress.style.transform = `scaleX(${fraction})`;
    backTop?.classList.toggle('visible', window.scrollY > 700);
    let current = sections[0];
    sections.forEach(section => { if (section.getBoundingClientRect().top <= 160) current = section; });
    if (current && current.id !== activeId) {
      activeId = current.id;
      tocLinks.forEach(link => {
        if (link.dataset.section === activeId) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
      if (window.scrollY > 600) storage.set(readingKey, activeId);
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(updateReading); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', updateReading);
  backTop?.addEventListener('click', () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  });
  updateReading();
})();
