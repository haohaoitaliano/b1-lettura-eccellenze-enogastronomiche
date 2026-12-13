(() => {
  'use strict';

  const STORAGE_KEY = 'haohao-eccellenze-enogastronomiche-v1';
  const words = ['valore', 'prodotti', 'esportati', 'consumatori', 'crescita', 'marchi di qualità'];
  const readingAnswers = ['valore', 'crescita', 'prodotti', 'marchi di qualità', 'consumatori', 'esportati'];
  const readingHints = [
    '这里需要表示“价值”的名词，与 “di più di 50 miliardi di euro” 搭配。',
    '“in …” 表示在许多其他国家有所增长，这里需要一个表示“增长”的名词。',
    '“patrimonio di … agroalimentari” 需要表示“产品”的复数名词。',
    'DOC、DOP 和 IGP 都是用于保障产品品质与产地的质量标志。',
    '这里指更加关注健康食品选择的“消费者”。',
    '这里需要过去分词，表示这些产品被出口到世界各地。'
  ];
  const groups = {
    one: [
      ['genuinità', 'Qualità di ciò che è naturale e autentico.'],
      ['benessere', 'Condizione in cui si sta bene, sia fisicamente sia mentalmente.'],
      ['esportazione', 'Vendita di prodotti in altri Paesi.'],
      ['comportare', 'Avere come conseguenza.'],
      ['valorizzare', 'Dare più valore e importanza a qualcosa.']
    ],
    two: [
      ['marchio di qualità', 'Simbolo che garantisce la qualità di un prodotto.'],
      ['originario di', 'Che proviene da.'],
      ['subire una crisi', 'Vivere un periodo di difficoltà.'],
      ['svolta salutista', 'Cambiamento verso uno stile di vita più sano.'],
      ['vale a dire', 'Cioè.']
    ]
  };
  const pairColors = ['#285943', '#527b67', '#a16b3f', '#5f6fa5', '#8a5f83'];
  const pageLabels = [
    'Parte 1 · Leggi e completa',
    'Parte 2 · Lessico · Gruppo 1',
    'Parte 2 · Lessico · Gruppo 2',
    'Curiosità · DOC, DOCG, DOP e IGP',
    'Risultato'
  ];

  const freshState = () => ({
    page: 1,
    maxPage: 1,
    reading: Array(6).fill(null),
    readingScore: null,
    matches: { one: {}, two: {} },
    scores: { one: null, two: null },
    orders: {}
  });

  let state = loadState();
  let activeGap = null;
  const selectedWords = { one: null, two: null };

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved || !Array.isArray(saved.reading) || !saved.matches) return freshState();
      return { ...freshState(), ...saved };
    } catch {
      return freshState();
    }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* The activity also works without storage. */ }
  }

  function shuffledIndexes(length) {
    const values = Array.from({ length }, (_, index) => index);
    for (let index = values.length - 1; index > 0; index--) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [values[index], values[randomIndex]] = [values[randomIndex], values[index]];
    }
    if (values.every((value, index) => value === index)) values.push(values.shift());
    return values;
  }

  function ensureOrder(key) {
    if (!Array.isArray(state.orders[key]) || state.orders[key].length !== 5) {
      state.orders[key] = shuffledIndexes(5);
      saveState();
    }
  }

  function renderWordOptions() {
    const container = document.getElementById('word-options');
    container.innerHTML = '';
    words.forEach(word => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'word-option';
      button.textContent = word;
      const owner = state.reading.indexOf(word);
      const belongsToActive = activeGap !== null && state.reading[activeGap] === word;
      button.classList.toggle('used', owner !== -1 && !belongsToActive);
      button.classList.toggle('active', belongsToActive);
      button.addEventListener('click', () => assignWord(word));
      container.append(button);
    });
  }

  function selectGap(index) {
    activeGap = activeGap === index ? null : index;
    document.querySelectorAll('.gap').forEach(button => button.classList.toggle('selected', Number(button.dataset.gap) === activeGap));
    renderWordOptions();
  }

  function assignWord(word) {
    if (activeGap === null) {
      const feedback = document.getElementById('reading-feedback');
      feedback.className = 'feedback notice';
      feedback.textContent = '请先点击文章中的一个空格，再选择单词。';
      return;
    }
    const previousWord = state.reading[activeGap];
    const previousOwner = state.reading.indexOf(word);
    if (previousOwner !== -1 && previousOwner !== activeGap) {
      state.reading[previousOwner] = previousWord;
    }
    state.reading[activeGap] = word;
    document.querySelectorAll('.gap').forEach(gap => gap.classList.remove('correct', 'incorrect'));
    activeGap = null;
    document.getElementById('reading-feedback').className = 'feedback';
    document.getElementById('reading-feedback').textContent = '';
    saveState();
    updateReadingUI();
  }

  function updateReadingUI() {
    document.querySelectorAll('.gap').forEach(button => {
      const index = Number(button.dataset.gap);
      const value = state.reading[index];
      button.querySelector('.gap-value').textContent = value || 'scegli';
      button.setAttribute('aria-label', `Spazio ${index + 1}: ${value || 'scegli una parola'}`);
      button.classList.toggle('selected', index === activeGap);
    });
    const completed = state.reading.filter(Boolean).length;
    document.getElementById('reading-count').textContent = `${completed}/6`;
    document.getElementById('check-reading').disabled = completed !== 6;
    renderWordOptions();
  }

  function checkReading() {
    if (state.reading.some(value => !value)) return;
    let score = 0;
    const mistakes = [];
    document.querySelectorAll('.gap').forEach(button => {
      const index = Number(button.dataset.gap);
      const correct = state.reading[index] === readingAnswers[index];
      button.classList.toggle('correct', correct);
      button.classList.toggle('incorrect', !correct);
      if (correct) score += 1;
      else mistakes.push(index);
    });
    state.readingScore = score;
    saveState();
    const feedback = document.getElementById('reading-feedback');
    if (score === 6) {
      feedback.className = 'feedback success';
      feedback.innerHTML = '<p>6/6 · Ottimo lavoro! Tutto corretto! <span>全部正确！</span></p>';
      document.getElementById('continue-reading').hidden = false;
      document.getElementById('check-reading').hidden = true;
      state.maxPage = Math.max(state.maxPage, 2);
      saveState();
    } else {
      feedback.className = 'feedback error';
      feedback.innerHTML = `<p>${score}/6 · 请根据提示修改红色空格后，再次检查。</p><ul class="error-review">${mistakes.map(index => `<li><strong>第 ${index + 1} 空：</strong>${readingHints[index]}</li>`).join('')}</ul>`;
      document.getElementById('continue-reading').hidden = true;
    }
  }

  function renderMatching(card) {
    const key = card.dataset.group;
    ensureOrder(key);
    const wordList = card.querySelector('.word-list');
    const meaningList = card.querySelector('.meaning-list');
    wordList.innerHTML = '';
    meaningList.innerHTML = '';

    groups[key].forEach(([word], index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'match-item word';
      button.dataset.index = index;
      button.textContent = word;
      button.addEventListener('click', () => selectMatchWord(card, index));
      wordList.append(button);
    });

    state.orders[key].forEach(index => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'match-item meaning';
      button.dataset.index = index;
      button.textContent = groups[key][index][1];
      button.addEventListener('click', () => selectMeaning(card, index));
      meaningList.append(button);
    });
    updateMatchingUI(card);
    if (state.scores[key] !== null) showCheckedMatching(card, state.scores[key]);
  }

  function selectMatchWord(card, index) {
    if (card.classList.contains('checked')) return;
    const key = card.dataset.group;
    selectedWords[key] = selectedWords[key] === index ? null : index;
    updateMatchingUI(card);
  }

  function selectMeaning(card, meaningIndex) {
    if (card.classList.contains('checked')) return;
    const key = card.dataset.group;
    const wordIndex = selectedWords[key];
    if (wordIndex === null) {
      card.querySelector('.match-status').innerHTML = 'Seleziona prima una parola a sinistra. <span>请先选择左侧词汇。</span>';
      return;
    }
    Object.keys(state.matches[key]).forEach(existingWord => {
      if (state.matches[key][existingWord] === meaningIndex) delete state.matches[key][existingWord];
    });
    state.matches[key][wordIndex] = meaningIndex;
    selectedWords[key] = null;
    saveState();
    updateMatchingUI(card);
  }

  function updateMatchingUI(card) {
    const key = card.dataset.group;
    const matches = state.matches[key];
    card.querySelectorAll('.word').forEach(button => {
      const index = Number(button.dataset.index);
      button.classList.toggle('selected', selectedWords[key] === index);
      const matched = Object.prototype.hasOwnProperty.call(matches, index);
      button.classList.toggle('matched', matched);
      if (matched) button.style.setProperty('--pair-color', pairColors[index]);
      else button.style.removeProperty('--pair-color');
    });
    card.querySelectorAll('.meaning').forEach(button => {
      const meaningIndex = Number(button.dataset.index);
      const wordIndex = Object.keys(matches).find(index => matches[index] === meaningIndex);
      const matched = wordIndex !== undefined;
      button.classList.toggle('matched', matched);
      if (matched) button.style.setProperty('--pair-color', pairColors[Number(wordIndex)]);
      else button.style.removeProperty('--pair-color');
    });
    const count = Object.keys(matches).length;
    card.querySelector('.match-status').innerHTML = count === 5
      ? 'Tutti gli abbinamenti sono completi. Ora controlla! <span>配对已完成，现在请检查答案。</span>'
      : `${count}/5 abbinamenti completati. <span>已完成 ${count}/5 组配对。</span>`;
    card.querySelector('.check-match').disabled = count !== 5;
    requestAnimationFrame(() => drawConnections(card));
  }

  function drawConnections(card) {
    const key = card.dataset.group;
    const board = card.querySelector('.matching-board');
    if (!board.offsetParent) return;
    const svg = card.querySelector('.connection-layer');
    const boardRect = board.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${boardRect.width} ${boardRect.height}`);
    svg.innerHTML = '';
    Object.entries(state.matches[key]).forEach(([wordIndexText, meaningIndex]) => {
      const wordIndex = Number(wordIndexText);
      const wordButton = card.querySelector(`.word[data-index="${wordIndex}"]`);
      const meaningButton = card.querySelector(`.meaning[data-index="${meaningIndex}"]`);
      if (!wordButton || !meaningButton) return;
      const left = wordButton.getBoundingClientRect();
      const right = meaningButton.getBoundingClientRect();
      const startX = left.right - boardRect.left;
      const startY = left.top + left.height / 2 - boardRect.top;
      const endX = right.left - boardRect.left;
      const endY = right.top + right.height / 2 - boardRect.top;
      const curve = Math.max(12, (endX - startX) * .5);
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M ${startX} ${startY} C ${startX + curve} ${startY}, ${endX - curve} ${endY}, ${endX} ${endY}`);
      path.style.stroke = pairColors[wordIndex];
      if (card.classList.contains('checked')) path.classList.add(wordIndex === meaningIndex ? 'correct' : 'incorrect');
      svg.append(path);
    });
  }

  function checkMatching(card) {
    const key = card.dataset.group;
    if (Object.keys(state.matches[key]).length !== 5) return;
    let score = 0;
    Object.entries(state.matches[key]).forEach(([wordIndex, meaningIndex]) => {
      if (Number(wordIndex) === meaningIndex) score += 1;
    });
    state.scores[key] = score;
    saveState();
    showCheckedMatching(card, score);
  }

  function showCheckedMatching(card, score) {
    const key = card.dataset.group;
    card.classList.add('checked');
    card.querySelectorAll('.word').forEach(button => {
      const index = Number(button.dataset.index);
      button.classList.add(state.matches[key][index] === index ? 'correct' : 'incorrect');
    });
    card.querySelectorAll('.meaning').forEach(button => {
      const meaningIndex = Number(button.dataset.index);
      const wordIndex = Number(Object.keys(state.matches[key]).find(index => state.matches[key][index] === meaningIndex));
      button.classList.add(wordIndex === meaningIndex ? 'correct' : 'incorrect');
    });
    const feedback = card.querySelector('.match-feedback');
    feedback.className = `feedback match-feedback ${score === 5 ? 'success' : 'error'}`;
    feedback.innerHTML = score === 5
      ? '<p>5/5 · Ottimo lavoro! Tutto corretto! <span>全部正确！</span></p>'
      : `<p>${score}/5 · 绿色连线正确，红色连线需要修改。请修改后再次检查。</p>`;
    card.querySelector('.check-match').hidden = true;
    card.querySelector('.retry-match').hidden = score === 5;
    card.querySelector('.continue-match').hidden = score !== 5;
    if (score === 5) {
      state.maxPage = Math.max(state.maxPage, key === 'one' ? 3 : 4);
      saveState();
    }
    requestAnimationFrame(() => drawConnections(card));
  }

  function retryMatching(card) {
    const key = card.dataset.group;
    card.classList.remove('checked');
    card.querySelectorAll('.match-item').forEach(button => button.classList.remove('correct', 'incorrect'));
    card.querySelector('.match-feedback').className = 'feedback match-feedback';
    card.querySelector('.match-feedback').textContent = '';
    card.querySelector('.check-match').hidden = false;
    card.querySelector('.retry-match').hidden = true;
    state.scores[key] = null;
    saveState();
    updateMatchingUI(card);
  }

  function showPage(page) {
    page = Math.max(1, Math.min(5, Number(page) || 1));
    if (page > state.maxPage) page = state.maxPage;
    document.querySelectorAll('.page').forEach(section => {
      const active = Number(section.dataset.page) === page;
      section.hidden = !active;
      section.classList.toggle('active', active);
    });
    state.page = page;
    saveState();
    const percent = page * 20;
    document.getElementById('progress-label').textContent = pageLabels[page - 1];
    document.getElementById('progress-percent').textContent = `${percent}%`;
    document.getElementById('progress-fill').style.width = `${percent}%`;
    document.querySelectorAll('.steps span').forEach((step, index) => {
      step.classList.toggle('active', index + 1 === page);
      step.classList.toggle('done', index + 1 < page);
    });
    if (page === 2 || page === 3) requestAnimationFrame(() => drawConnections(document.querySelector(`.page[data-page="${page}"] .matching-card`)));
    if (page === 5) updateFinalScores();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateFinalScores() {
    const reading = state.readingScore ?? 0;
    const vocabulary = (state.scores.one ?? 0) + (state.scores.two ?? 0);
    document.getElementById('score-reading').textContent = `${reading}/6`;
    document.getElementById('score-vocabulary').textContent = `${vocabulary}/10`;
    document.getElementById('score-total').textContent = `${reading + vocabulary}/16`;
  }

  function restart() {
    localStorage.removeItem(STORAGE_KEY);
    state = freshState();
    activeGap = null;
    selectedWords.one = null;
    selectedWords.two = null;
    document.querySelectorAll('.gap').forEach(button => button.classList.remove('selected', 'correct', 'incorrect'));
    document.getElementById('reading-feedback').className = 'feedback';
    document.getElementById('reading-feedback').textContent = '';
    document.getElementById('check-reading').hidden = false;
    document.getElementById('continue-reading').hidden = true;
    document.querySelectorAll('.matching-card').forEach(card => {
      card.classList.remove('checked');
      card.querySelector('.match-feedback').className = 'feedback match-feedback';
      card.querySelector('.match-feedback').textContent = '';
      card.querySelector('.check-match').hidden = false;
      card.querySelector('.retry-match').hidden = true;
      card.querySelector('.continue-match').hidden = true;
      renderMatching(card);
    });
    updateReadingUI();
    showPage(1);
  }

  document.querySelectorAll('.gap').forEach(button => button.addEventListener('click', () => selectGap(Number(button.dataset.gap))));
  document.getElementById('check-reading').addEventListener('click', checkReading);
  document.getElementById('continue-reading').addEventListener('click', () => showPage(2));
  document.querySelectorAll('.matching-card').forEach(card => {
    renderMatching(card);
    card.querySelector('.check-match').addEventListener('click', () => checkMatching(card));
    card.querySelector('.retry-match').addEventListener('click', () => retryMatching(card));
  });
  document.querySelectorAll('[data-target]').forEach(button => button.addEventListener('click', () => showPage(button.dataset.target)));
  document.getElementById('restart').addEventListener('click', restart);
  const infographicDialog = document.getElementById('infographic-dialog');
  const dialogInfographic = document.getElementById('dialog-infographic');
  document.querySelectorAll('.open-infographic').forEach(button => button.addEventListener('click', () => {
    const imagePath = button.dataset.image;
    if (typeof infographicDialog.showModal === 'function') {
      dialogInfographic.src = imagePath;
      dialogInfographic.alt = `${button.dataset.title} 文化科普图放大版。`;
      document.getElementById('dialog-title').textContent = button.dataset.title;
      infographicDialog.showModal();
    } else window.open(imagePath, '_blank', 'noopener');
  }));
  document.getElementById('close-infographic').addEventListener('click', () => infographicDialog.close());
  infographicDialog.addEventListener('click', event => {
    if (event.target === infographicDialog) infographicDialog.close();
  });
  document.getElementById('continue-culture').addEventListener('click', () => {
    state.maxPage = Math.max(state.maxPage, 5);
    saveState();
    showPage(5);
  });
  window.addEventListener('resize', () => document.querySelectorAll('.matching-card').forEach(drawConnections));

  updateReadingUI();
  showPage(state.page <= state.maxPage ? state.page : state.maxPage);
})();
