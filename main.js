// --- 1. БАЗА ПИГМЕНТОВ СО ССЫЛКАМИ НА МАГАЗИН ---
const PIGMENTS = [
  { id: 'titanium_white', name: 'Белила титановые', hex: '#FFFFFF', lab: { L: 100, a: 0, b: 0 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=белила+титановые' },
  { id: 'zinc_white', name: 'Белила цинковые', hex: '#FAFAF5', lab: { L: 98, a: 0, b: 2 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=белила+цинковые' },
  { id: 'ivory_black', name: 'Чёрная слоновая кость', hex: '#111111', lab: { L: 8, a: 0, b: 0 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=чёрная+слоновая+кость' },
  { id: 'cadmium_yellow', name: 'Кадмий жёлтый', hex: '#FFCC00', lab: { L: 85, a: -5, b: 80 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=кадмий+жёлтый' },
  { id: 'lemon_yellow', name: 'Лимонный жёлтый', hex: '#FFF44F', lab: { L: 90, a: -10, b: 70 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=лимонный+жёлтый' },
  { id: 'cadmium_red', name: 'Кадмий красный', hex: '#CC2200', lab: { L: 45, a: 60, b: 45 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=кадмий+красный' },
  { id: 'kraplak', name: 'Краплак', hex: '#A02040', lab: { L: 40, a: 55, b: 25 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=краплак' },
  { id: 'ultramarine', name: 'Ультрамарин', hex: '#2233AA', lab: { L: 30, a: 30, b: -55 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=ультрамарин' },
  { id: 'cobalt_blue', name: 'Кобальт синий', hex: '#3366CC', lab: { L: 40, a: 5, b: -50 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=кобальт+синий' },
  { id: 'phthalo_green', name: 'Фталоцианин зелёный', hex: '#007744', lab: { L: 45, a: -40, b: 20 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=фталоцианин+зелёный' },
  { id: 'emerald', name: 'Изумрудная зелень', hex: '#00AA66', lab: { L: 55, a: -35, b: 15 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=изумрудная+зелень' },
  { id: 'ochre', name: 'Охра жёлтая', hex: '#C8A040', lab: { L: 65, a: 10, b: 50 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=охра+жёлтая' },
  { id: 'burnt_sienna', name: 'Сиена жжёная', hex: '#993300', lab: { L: 40, a: 30, b: 40 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=сиена+жжёная' },
  { id: 'umber', name: 'Умбра', hex: '#5A4020', lab: { L: 30, a: 10, b: 20 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=умбра' },
  { id: 'violet', name: 'Фиолетовая', hex: '#663399', lab: { L: 35, a: 35, b: -40 }, shopUrl: 'https://www.peredvizhnik.ru/search/?q=фиолетовая+краска' }
];

// --- 2. АЛГОРИТМ ПОДБОРА ---
function predictMixLab(ids, proportions) {
  let L = 0, a = 0, b = 0;
  ids.forEach((id, i) => {
    const p = PIGMENTS.find(x => x.id === id);
    const w = proportions[i];
    L += p.lab.L * w; a += p.lab.a * w; b += p.lab.b * w;
  });
  return { L, a, b };
}

function findRecipe(targetLab) {
  const candidates = PIGMENTS.filter(p => {
    return Math.abs(p.lab.L - targetLab.L) < 65 && Math.abs(p.lab.a - targetLab.a) < 80 && Math.abs(p.lab.b - targetLab.b) < 80;
  });

  if (candidates.length < 2) return null;
  let best = null;

  for (let i = 0; i < candidates.length; i++) {
    for (let j = i + 1; j < candidates.length; j++) {
      for (let w = 5; w <= 95; w += 5) {
        const props = [w / 100, 1 - w / 100];
        const predicted = predictMixLab([candidates[i].id, candidates[j].id], props);
        const err = chroma.deltaE(
          chroma.lab(predicted.L, predicted.a, predicted.b),
          chroma.lab(targetLab.L, targetLab.a, targetLab.b)
        );
        if (!best || err < best.error) {
          best = { 
            names: [candidates[i].name, candidates[j].name], 
            urls: [candidates[i].shopUrl, candidates[j].shopUrl],
            proportions: props, 
            error: err 
          };
        }
      }
    }
  }
  return best;
}

// --- 3. ЛОГИКА ИНТЕРФЕЙСА ---
const state = { library: [], picked: null };

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.id.replace('tab-', 'screen-')).classList.add('active');
  });
});

document.getElementById('file-input').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    const canvas = document.getElementById('photo-canvas');
    const scale = Math.min(1, 800 / img.width);
    canvas.width = img.width * scale;
    canvas.height = img.height * scale;
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    document.getElementById('image-area').classList.remove('hidden');
    document.getElementById('result-area').classList.add('hidden');
  };
  img.src = URL.createObjectURL(file);
});

document.getElementById('photo-canvas').addEventListener('click', e => {
  const canvas = e.target;
  const rect = canvas.getBoundingClientRect();
  const x = Math.round((e.clientX - rect.left) * (canvas.width / rect.width));
  const y = Math.round((e.clientY - rect.top) * (canvas.height / rect.height));

  const r = 5;
  const data = canvas.getContext('2d').getImageData(x - r, y - r, r * 2, r * 2).data;
  let R = 0, G = 0, B = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) { R += data[i]; G += data[i + 1]; B += data[i + 2]; n++; }
  R = Math.round(R / n); G = Math.round(G / n); B = Math.round(B / n);

  const hex = '#' + [R, G, B].map(v => v.toString(16).padStart(2, '0')).join('');
  const lab = chroma(R, G, B).lab();
  state.picked = { hex, lab: { L: lab[0], a: lab[1], b: lab[2] } };

  document.getElementById('picked-swatch').style.background = hex;
  document.getElementById('picked-info').textContent = `HEX: ${hex} | Lab: L=${lab[0].toFixed(1)} a=${lab[1].toFixed(1)} b=${lab[2].toFixed(1)}`;

  const recipe = findRecipe(state.picked.lab);
  const recipeArea = document.getElementById('recipe-area');

  if (!recipe) {
    recipeArea.innerHTML = '<p>Не удалось подобрать смесь из базы.</p>';
  } else {
    const parts = recipe.proportions.map(p => Math.round(p * 100) + '%');
    const errColor = recipe.error < 3 ? '#2ecc71' : recipe.error < 8 ? '#f1c40f' : '#e67e22';
    
    // ВОТ ЗДЕСЬ ВЫВОДЯТСЯ ССЫЛКИ
    recipeArea.innerHTML = `
      <strong>Рекомендуемая смесь:</strong>
      <ul>
        ${recipe.names.map((name, i) => `
          <li>
            ${name} — ${parts[i]} 
            <a href="${recipe.urls[i]}" target="_blank" style="color:#4a90d9; font-size:13px; margin-left:8px; text-decoration:none;">🔗 Купить</a>
          </li>
        `).join('')}
      </ul>
      <p style="color:${errColor}">Ожидаемое отличие (ΔE): ${recipe.error.toFixed(1)}</p>
    `;
  }
  document.getElementById('result-area').classList.remove('hidden');
});

document.getElementById('btn-save').addEventListener('click', () => {
  if (!state.picked) return;
  const name = prompt('Название цвета:', 'Цвет ' + (state.library.length + 1));
  if (name === null) return;
  state.picked.name = name || 'Без названия';
  state.picked.date = new Date().toLocaleDateString('ru-RU');
  state.library.push(state.picked);
  localStorage.setItem('colorMemoryLibrary', JSON.stringify(state.library));
  renderLibrary();
  alert('Сохранено');
});

function renderLibrary() {
  const grid = document.getElementById('library-grid');
  grid.innerHTML = '';
  if (!state.library.length) {
    grid.innerHTML = '<p>Пока нет сохранённых цветов.</p>';
    return;
  }
  state.library.forEach(item => {
    const card = document.createElement('div');
    card.className = 'library-card';
    card.innerHTML = `
      <div class="swatch" style="background:${item.hex}"></div>
      <div>${item.name}</div>
      <div style="color:#888">${item.date}</div>
    `;
    grid.appendChild(card);
  });
}

window.addEventListener('DOMContentLoaded', () => {
  state.library = JSON.parse(localStorage.getItem('colorMemoryLibrary') || '[]');
  renderLibrary();
  renderGallery();
});
// ==========================================
// БЛОК ГАЛЕРЕИ (ДАННЫЕ + ЛОГИКА)
// ==========================================

const GALLERY_DATA = [
    {
        id: 'starry-night', title: 'Звёздная ночь (Ван Гог)',
        image: 'https://s13.stc.yc.kpcdn.net/share/i/12/15558220/wr-960.webp',
        colors: [
            { hex: '#1a1a40', name: 'Глубокий синий' }, 
            { hex: '#f4d03f', name: 'Яркий желтый' }, 
            { hex: '#5c5c8a', name: 'Сиреневый' }
        ]
    },
        {
        id: 'aivazovsky-wave',
        title: 'Девятый вал (Айвазовский)',
        // Ссылка на Викисклад
        image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Hovhannes_Aivazovsky_-_The_Ninth_Wave_-_Google_Art_Project.jpg/1280px-Hovhannes_Aivazovsky_-_The_Ninth_Wave_-_Google_Art_Project.jpg?utm_source=ru.wikipedia.org&utm_campaign=index&utm_content=thumbnail',
        colors: [
            { hex: '#f39c12', name: 'Солнечный свет' }, // Золотистый восход
            { hex: '#008080', name: 'Бирюзовая волна' }, // Морская вода
            { hex: '#2e4053', name: 'Тёмное небо' }    // Грозовые тучи
        ]
    },
    {
        id: 'sunset', title: 'Закат на море',
        image: 'https://prosto-poster.ru/img-wiki/wmc-vgh-40caa2de3/webp/1500/wmc-vgh-40caa2de3_1.webp',
        colors: [
            { hex: '#ff7b54', name: 'Оранжевый' }, 
            { hex: '#ffd56b', name: 'Солнечный' }, 
            { hex: '#3b528b', name: 'Тёмная вода' }
        ]
    }
];

function renderGallery() {
    const container = document.getElementById('gallery-container');
    if (!container) return;

    container.innerHTML = ''; // Очищаем

    GALLERY_DATA.forEach(item => {
        const card = document.createElement('div');
        card.className = 'gallery-card';
        
        const swatchesHTML = item.colors.map(c => 
            `<div class="gallery-swatch" style="background-color: ${c.hex};" title="${c.name}"></div>`
        ).join('');

        card.innerHTML = `
            <img src="${item.image}" alt="${item.title}" class="gallery-img">
            <div class="gallery-info">
                <h4>${item.title}</h4>
                <div class="gallery-swatches">${swatchesHTML}</div>
                <button class="btn-gallery-analyze" data-id="${item.id}">Разобрать цвета</button>
            </div>
        `;
        
        container.appendChild(card);
    });

    // Добавляем обработчики кликов на кнопки "Разобрать"
    document.querySelectorAll('.btn-gallery-analyze').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const itemId = e.target.getAttribute('data-id');
            const item = GALLERY_DATA.find(g => g.id === itemId);
            if (item) analyzeGalleryItem(item);
        });
    });
}

function analyzeGalleryItem(item) {
    // 1. Переключаем вкладку на "Подбор цвета" (экран анализа)
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    
    document.getElementById('tab-capture').classList.add('active');
    document.getElementById('screen-capture').classList.add('active');
    
    // 2. Показываем блок с результатами
    const resultContainer = document.getElementById('result-area');
    if (resultContainer) resultContainer.classList.remove('hidden');
    
    // 3. Формируем HTML
    const resultArea = document.getElementById('recipe-area');
    let html = `<h3 style="color: #fff; margin-top: 0;">Палитра: ${item.title}</h3>
                <p style="color: #aaa; font-size: 13px; margin-bottom: 20px;">Рецепты смешивания для каждого оттенка:</p>`;

    // Проходимся по каждому цвету и ищем для него рецепт
    item.colors.forEach(color => {
        const lab = chroma(color.hex).lab();
        
        // Ваша рабочая функция поиска рецепта
        const recipe = findRecipe({ L: lab[0], a: lab[1], b: lab[2] }); 
        
        if (recipe) {
            const parts = recipe.proportions.map(p => Math.round(p * 100) + '%');
            const errColor = recipe.error < 3 ? '#2ecc71' : recipe.error < 8 ? '#f1c40f' : '#e67e22';
            
            html += `
            <div class="gallery-result-item">
                <div class="swatch" style="background:${color.hex}"></div>
                <div class="gallery-result-text">
                    <strong>${color.name}</strong>
                    <ul>
                        ${recipe.names.map((name, i) => `
                            <li>${name} — ${parts[i]}</li>
                        `).join('')}
                    </ul>
                    <p style="color:${errColor}; font-size:12px; margin: 5px 0 0 0;">Погрешность ΔE: ${recipe.error.toFixed(1)}</p>
                </div>
            </div>`;
        }
    });

    if (resultArea) resultArea.innerHTML = html;
}
// --- ОТРИСОВКА ГАЛЕРЕИ ---
function renderGallery() {
    const container = document.getElementById('gallery-container');
    if (!container) return;

    container.innerHTML = ''; // Очищаем

    GALLERY_DATA.forEach(item => {
        const card = document.createElement('div');
        card.className = 'gallery-card';
        
        const swatchesHTML = item.colors.map(c => 
            `<div class="gallery-swatch" style="background-color: ${c.hex};" title="${c.name}"></div>`
        ).join('');

        card.innerHTML = `
            <img src="${item.image}" alt="${item.title}" class="gallery-img">
            <div class="gallery-info">
                <h4>${item.title}</h4>
                <div class="gallery-swatches">${swatchesHTML}</div>
                <button class="btn-gallery-analyze" data-id="${item.id}">Разобрать цвета</button>
            </div>
        `;
        
        container.appendChild(card);
    });

    // Обработчики кликов
    document.querySelectorAll('.btn-gallery-analyze').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const itemId = e.target.getAttribute('data-id');
            const item = GALLERY_DATA.find(g => g.id === itemId);
            if (item) analyzeGalleryItem(item);
        });
    });
}

// --- АНАЛИЗ КАРТИНЫ ИЗ ГАЛЕРЕИ ---
function analyzeGalleryItem(item) {
    // Переключаем вкладку на "Анализ"
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    
    // Ищем вкладку и экран по ID
    const tabCapture = document.getElementById('tab-capture');
    const screenCapture = document.getElementById('screen-capture');
    
    if (tabCapture) tabCapture.classList.add('active');
    if (screenCapture) screenCapture.classList.add('active');

    const resultArea = document.getElementById('recipe-area');
    const resultContainer = document.getElementById('result-area');
    
    if (resultContainer) resultContainer.classList.remove('hidden');
    
    // Формируем заголовок
    let html = `<h3 style="color: #fff; margin-top: 0;">Палитра: ${item.title}</h3>
                <p style="color: #aaa; font-size: 13px; margin-bottom: 20px;">Рецепты смешивания для каждого оттенка:</p>`;

    // Ищем рецепт для каждого цвета
    item.colors.forEach(color => {
        const lab = chroma(color.hex).lab();
        
        // ВАША ФУНКЦИЯ
        const recipe = findRecipe({ L: lab[0], a: lab[1], b: lab[2] }); 
        
        if (recipe) {
            const parts = recipe.proportions.map(p => Math.round(p * 100) + '%');
            const errColor = recipe.error < 3 ? '#2ecc71' : recipe.error < 8 ? '#f1c40f' : '#e67e22';
            
            html += `
            <div class="gallery-result-item">
                <div class="swatch" style="background:${color.hex}"></div>
                <div class="gallery-result-text">
                    <strong>${color.name}</strong>
                    <ul>
                        ${recipe.names.map((name, i) => `
                            <li>${name} — ${parts[i]}</li>
                        `).join('')}
                    </ul>
                    <p style="color:${errColor}; font-size:12px; margin: 5px 0 0 0;">Погрешность ΔE: ${recipe.error.toFixed(1)}</p>
                </div>
            </div>`;
        }
    });

    if (resultArea) resultArea.innerHTML = html;
}

function renderGallery() {
    const container = document.getElementById('gallery-container');
    if (!container) return;
    container.innerHTML = '';
    GALLERY_DATA.forEach(item => {
        const card = document.createElement('div');
        card.className = 'gallery-card';
        const swatchesHTML = item.colors.map(c => `<div class="gallery-swatch" style="background-color: ${c.hex};" title="${c.name}"></div>`).join('');
        card.innerHTML = `
            <img src="${item.image}" alt="${item.title}" class="gallery-img">
            <div class="gallery-info">
                <h4>${item.title}</h4>
                <div class="gallery-swatches">${swatchesHTML}</div>
                <button class="btn-gallery-analyze" data-id="${item.id}">Разобрать цвета</button>
            </div>`;
        container.appendChild(card);
    });
    document.querySelectorAll('.btn-gallery-analyze').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const itemId = e.target.getAttribute('data-id');
            const item = GALLERY_DATA.find(g => g.id === itemId);
            if (item) analyzeGalleryItem(item);
        });
    });
}

function analyzeGalleryItem(item) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById('tab-capture').classList.add('active');
    document.getElementById('screen-capture').classList.add('active');
    document.getElementById('result-area').classList.remove('hidden');
    
    let html = `<h3 style="color: #fff; margin-top: 0;">Палитра: ${item.title}</h3><p style="color: #aaa; font-size: 13px; margin-bottom: 20px;">Рецепты смешивания:</p>`;
    item.colors.forEach(color => {
        const lab = chroma(color.hex).lab();
        const recipe = findRecipe({ L: lab[0], a: lab[1], b: lab[2] }); 
        if (recipe) {
            const parts = recipe.proportions.map(p => Math.round(p * 100) + '%');
            const errColor = recipe.error < 3 ? '#2ecc71' : recipe.error < 8 ? '#f1c40f' : '#e67e22';
            html += `
            <div class="gallery-result-item">
                <div class="swatch" style="background:${color.hex}"></div>
                <div class="gallery-result-text">
                    <strong>${color.name}</strong>
                    <ul>${recipe.names.map((name, i) => `<li>${name} — ${parts[i]}</li>`).join('')}</ul>
                    <p style="color:${errColor}; font-size:12px; margin: 5px 0 0 0;">Погрешность ΔE: ${recipe.error.toFixed(1)}</p>
                </div>
            </div>`;
        }
    });
    document.getElementById('recipe-area').innerHTML = html;
}