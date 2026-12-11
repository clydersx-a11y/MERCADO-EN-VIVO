const STORAGE_KEY = "mercado_en_vivo_lima_state_v1";

let appData = null;
let state = {
  activeTab: "view-segment-1",
  budget: 120,
  selectedDays: ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"],
  selectedTastes: [],
  selectedMarketId: "mkt-magdalena",
  selectedRecipeIds: ["rec-lomo", "rec-quinoa"],
  pantryItems: [],
  checkedShoppingItems: {},
  extraShoppingItems: [],
  parkingHours: 1.5,
  accessibleRestrictions: [],
  accessibleCustomNotes: []
};

// Inicialización
document.addEventListener("DOMContentLoaded", async () => {
  try {
    const response = await fetch("data.json");
    appData = await response.json();
  } catch (err) {
    console.error("Error cargando data.json:", err);
    return;
  }

  loadState();
  bindGlobalEvents();
  renderAll();
});

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      state = { ...state, ...parsed };
    } catch (e) {
      console.warn("No se pudo leer el estado guardado, usando valores por defecto.");
    }
  } else {
    state.budget = appData.userPreferences.defaultBudget;
    state.pantryItems = structuredClone(appData.userPreferences.availableIngredients);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function bindGlobalEvents() {
  // Navegación entre las 3 vistas (Segmentos 1, 2 y 3)
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.target;
      switchTab(targetId);
    });
  });

  // Presupuesto editable
  const budgetInput = document.getElementById("budget-input");
  budgetInput.addEventListener("input", (e) => {
    const val = parseFloat(e.target.value);
    state.budget = Number.isFinite(val) && val >= 0 ? val : 0;
    saveState();
    renderAll();
  });

  // Días de la semana
  document.querySelectorAll("#days-selector input[type='checkbox']").forEach((cb) => {
    cb.addEventListener("change", () => {
      const checkedDays = Array.from(
        document.querySelectorAll("#days-selector input[type='checkbox']:checked")
      ).map((el) => el.value);
      state.selectedDays = checkedDays;
      saveState();
      renderDaysCount();
    });
  });

  // Limpiar filtro de gustos
  document.getElementById("clear-tastes-btn").addEventListener("click", () => {
    state.selectedTastes = [];
    saveState();
    renderAll();
  });

  // Agregar ingrediente disponible en casa
  document.getElementById("add-pantry-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("new-pantry-input");
    const name = input.value.trim();
    if (!name) return;
    state.pantryItems.push({
      id: "ing-" + Date.now(),
      name,
      category: "Personal",
      checked: true
    });
    input.value = "";
    saveState();
    renderAll();
  });

  // Pantalla 2: Cambio de mercado y horas de estacionamiento
  document.getElementById("s2-market-select").addEventListener("change", (e) => {
    state.selectedMarketId = e.target.value;
    const market = getSelectedMarket();
    state.parkingHours = market.parking.estimatedHours;
    saveState();
    renderAll();
  });

  document.getElementById("parking-hours-input").addEventListener("input", (e) => {
    const hours = parseFloat(e.target.value);
    state.parkingHours = Number.isFinite(hours) && hours >= 0 ? hours : 0;
    saveState();
    renderAll();
  });

  // Pantalla 2: Agregar producto extra en tienda
  document.getElementById("s2-extra-item-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("s2-extra-name");
    const priceInput = document.getElementById("s2-extra-price");
    const name = nameInput.value.trim();
    const price = parseFloat(priceInput.value);
    if (!name || !Number.isFinite(price) || price <= 0) return;

    state.extraShoppingItems.push({
      id: "extra-" + Date.now(),
      name,
      price,
      aisle: "Pasillo Extra"
    });
    nameInput.value = "";
    priceInput.value = "";
    saveState();
    renderAll();
  });

  // Pantalla 3: Checkboxes grandes (Harinas, Azúcares, Salados)
  document.querySelectorAll(".restriction-checkbox").forEach((cb) => {
    cb.addEventListener("change", () => {
      state.accessibleRestrictions = Array.from(
        document.querySelectorAll(".restriction-checkbox:checked")
      ).map((el) => el.value);
      saveState();
      renderAll();
    });
  });

  // Pantalla 3: Botón + Agregar (ESCRIBE)
  document.getElementById("accessible-add-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("accessible-custom-input");
    const text = input.value.trim();
    if (!text) return;
    state.accessibleCustomNotes.push(text);
    input.value = "";
    saveState();
    renderAll();
  });

  // Pantalla 3: Voz y lectura en voz alta
  document.getElementById("btn-voice-search").addEventListener("click", handleVoiceSearch);
  document.getElementById("btn-read-aloud").addEventListener("click", handleReadAloud);

  // Pantalla 3: Prompts rápidos Asistente IA
  document.querySelectorAll(".btn-accessible-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      updateAssistantPrompt(btn.dataset.prompt);
    });
  });

  // Restaurar demo
  document.getElementById("reset-demo-btn").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  });
}

function switchTab(targetId) {
  state.activeTab = targetId;
  saveState();

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const isTarget = btn.dataset.target === targetId;
    btn.classList.toggle("active", isTarget);
    btn.setAttribute("aria-selected", String(isTarget));
  });

  document.querySelectorAll(".view-panel").forEach((panel) => {
    panel.hidden = panel.id !== targetId;
  });
}

// Cálculos centrales (costo recetas vs costo estacionamiento separado)
function getSelectedMarket() {
  return (
    appData.markets.find((m) => m.id === state.selectedMarketId) || appData.markets[0]
  );
}

function isIngredientAvailableInPantry(ingredientName) {
  const normalizedTarget = ingredientName.toLowerCase();
  return state.pantryItems.some((p) => {
    if (!p.checked) return false;
    const baseWord = p.name.toLowerCase().split(" ")[0];
    return baseWord.length >= 3 && normalizedTarget.includes(baseWord);
  });
}

function computeShoppingItems() {
  const market = getSelectedMarket();
  const multiplier = market.priceMultiplier;
  const items = [];

  state.selectedRecipeIds.forEach((recId) => {
    const recipe = appData.recipes.find((r) => r.id === recId);
    if (!recipe) return;

    recipe.ingredients.forEach((ing, idx) => {
      const alreadyHave = ing.inPantry || isIngredientAvailableInPantry(ing.name);
      if (!alreadyHave) {
        items.push({
          id: `${recipe.id}-${idx}`,
          name: ing.name,
          recipeName: recipe.name,
          aisle: ing.aisle,
          price: Number((ing.basePrice * multiplier).toFixed(2))
        });
      }
    });
  });

  state.extraShoppingItems.forEach((ext) => {
    items.push({
      id: ext.id,
      name: ext.name,
      recipeName: "Agregado en tienda",
      aisle: ext.aisle,
      price: Number(ext.price.toFixed(2))
    });
  });

  return items;
}

function computeCosts() {
  const market = getSelectedMarket();
  const shoppingItems = computeShoppingItems();
  const groceriesTotal = shoppingItems.reduce((sum, item) => sum + item.price, 0);

  // Estacionamiento calculado de forma separada
  let parkingTotal = 0;
  if (market.id === "mkt-plazavea" && groceriesTotal >= 40) {
    const billableHours = Math.max(0, state.parkingHours - 1);
    parkingTotal = billableHours * market.parking.hourlyRate;
  } else {
    parkingTotal = state.parkingHours * market.parking.hourlyRate;
  }

  return {
    groceriesTotal: Number(groceriesTotal.toFixed(2)),
    parkingTotal: Number(parkingTotal.toFixed(2)),
    grandTotal: Number((groceriesTotal + parkingTotal).toFixed(2)),
    shoppingItems
  };
}

// Renderizado general sincronizado entre las 3 vistas
function renderAll() {
  switchTab(state.activeTab);
  const market = getSelectedMarket();
  const costs = computeCosts();

  document.getElementById("global-market-pill").textContent =
    `Lugar: ${market.name} (${market.district})`;

  // Sincronizar inputs
  document.getElementById("budget-input").value = state.budget;
  document.querySelectorAll("#days-selector input[type='checkbox']").forEach((cb) => {
    cb.checked = state.selectedDays.includes(cb.value);
  });
  renderDaysCount();

  // Indicador visual verde/rojo de presupuesto en Pantalla 1
  renderBudgetIndicator(costs);

  // Pantalla 1
  renderTastes();
  renderPantry();
  renderMarketsS1();
  renderRecipesS1();

  // Pantalla 2
  renderSegment2(market, costs);

  // Pantalla 3
  renderSegment3(market, costs);
}

function renderDaysCount() {
  document.getElementById("selected-days-count").textContent =
    `${state.selectedDays.length} días activos`;
}

function renderBudgetIndicator(costs) {
  const indicator = document.getElementById("budget-indicator");
  const icon = document.getElementById("budget-status-icon");
  const title = document.getElementById("budget-status-title");
  const detail = document.getElementById("budget-status-detail");

  document.getElementById("s1-groceries-cost").textContent = `S/ ${costs.groceriesTotal.toFixed(2)}`;
  document.getElementById("s1-parking-cost").textContent = `S/ ${costs.parkingTotal.toFixed(2)}`;
  document.getElementById("s1-total-cost").textContent = `S/ ${costs.grandTotal.toFixed(2)}`;

  const diff = Number((state.budget - costs.grandTotal).toFixed(2));

  if (diff >= 0) {
    indicator.classList.remove("status-alert");
    indicator.classList.add("status-ok");
    icon.textContent = "✓";
    title.textContent = "No excede presupuesto";
    detail.textContent = `Saldo a favor: S/ ${diff.toFixed(2)} (incluye compras + cochera).`;
  } else {
    indicator.classList.remove("status-ok");
    indicator.classList.add("status-alert");
    icon.textContent = "!";
    title.textContent = "Alerta: Supera el presupuesto";
    detail.textContent = `Exceso de S/ ${Math.abs(diff).toFixed(2)}. Quita una receta o elige un mercado más económico.`;
  }
}

function renderTastes() {
  const container = document.getElementById("tastes-selector");
  container.innerHTML = "";
  appData.userPreferences.tastes.forEach((taste) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "taste-pill" + (state.selectedTastes.includes(taste) ? " active" : "");
    btn.textContent = taste;
    btn.addEventListener("click", () => {
      if (state.selectedTastes.includes(taste)) {
        state.selectedTastes = state.selectedTastes.filter((t) => t !== taste);
      } else {
        state.selectedTastes.push(taste);
      }
      saveState();
      renderAll();
    });
    container.appendChild(btn);
  });
}

function renderPantry() {
  const list = document.getElementById("pantry-list");
  list.innerHTML = "";
  state.pantryItems.forEach((item) => {
    const li = document.createElement("li");
    li.className = "pantry-item";
    li.innerHTML = `
      <label>
        <input type="checkbox" ${item.checked ? "checked" : ""} />
        <span>${item.name}</span>
      </label>
      <span class="badge-neutral">${item.checked ? "En casa" : "Comprar"}</span>
    `;
    li.querySelector("input").addEventListener("change", (e) => {
      item.checked = e.target.checked;
      saveState();
      renderAll();
    });
    list.appendChild(li);
  });
}

function renderMarketsS1() {
  const container = document.getElementById("s1-markets-list");
  container.innerHTML = "";

  appData.markets.forEach((mkt) => {
    const isSelected = mkt.id === state.selectedMarketId;
    const card = document.createElement("div");
    card.className = "market-card" + (isSelected ? " selected" : "");
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");

    card.innerHTML = `
      <div class="market-top">
        <div>
          <div class="market-title">${mkt.name}</div>
          <div class="market-district">${mkt.district} · ${mkt.distanceKm} km (${mkt.estimatedTimeMin} min)</div>
        </div>
        <span class="badge-info">${isSelected ? "Seleccionado" : mkt.type}</span>
      </div>
      <div class="market-route"><strong>Ruta:</strong> ${mkt.routeSummary}</div>
      <div class="market-parking-tag">
        🅿️ Estacionamiento: S/ ${mkt.parking.hourlyRate.toFixed(2)}/h · Est. S/ ${mkt.parking.totalCost.toFixed(2)}
      </div>
      <div class="market-discount">🏷️ ${mkt.discountTag}</div>
    `;

    const selectAction = () => {
      state.selectedMarketId = mkt.id;
      state.parkingHours = mkt.parking.estimatedHours;
      saveState();
      renderAll();
    };

    card.addEventListener("click", selectAction);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectAction();
      }
    });

    container.appendChild(card);
  });
}

function renderRecipesS1() {
  const container = document.getElementById("s1-recipes-list");
  container.innerHTML = "";
  const market = getSelectedMarket();

  const filtered = appData.recipes.filter((rec) => {
    const matchTaste =
      state.selectedTastes.length === 0 || state.selectedTastes.includes(rec.tag);
    const blockedByRestriction = rec.restrictions.some((r) =>
      state.accessibleRestrictions.includes(r)
    );
    return matchTaste && !blockedByRestriction;
  });

  document.getElementById("selected-recipes-count").textContent =
    `${state.selectedRecipeIds.length} seleccionadas`;

  if (filtered.length === 0) {
    container.innerHTML = `<p class="helper-text">No hay recetas que coincidan con tus filtros actuales. Prueba quitar algún filtro.</p>`;
    return;
  }

  filtered.forEach((rec) => {
    const isSelected = state.selectedRecipeIds.includes(rec.id);
    const estCost = rec.ingredients.reduce((acc, ing) => {
      if (ing.inPantry || isIngredientAvailableInPantry(ing.name)) return acc;
      return acc + ing.basePrice * market.priceMultiplier;
    }, 0);

    const card = document.createElement("div");
    card.className = "recipe-card" + (isSelected ? " selected" : "");
    card.innerHTML = `
      <div>
        <div class="recipe-meta">
          <span class="badge-neutral">${rec.tag}</span>
          <span>⏱️ ${rec.prepTime} · ${rec.servings} porc.</span>
        </div>
        <h4 style="margin: 0.4rem 0;">${rec.name}</h4>
        <ul class="recipe-ingredients-preview">
          ${rec.ingredients.slice(0, 3).map((i) => `<li>${i.name}</li>`).join("")}
        </ul>
      </div>
      <div class="recipe-footer">
        <strong>Falta comprar: S/ ${estCost.toFixed(2)}</strong>
        <button type="button" class="${isSelected ? "btn-secondary" : "btn-primary"}">
          ${isSelected ? "Quitar" : "+ Planificar"}
        </button>
      </div>
    `;

    card.querySelector("button").addEventListener("click", () => {
      if (isSelected) {
        state.selectedRecipeIds = state.selectedRecipeIds.filter((id) => id !== rec.id);
      } else {
        state.selectedRecipeIds.push(rec.id);
      }
      saveState();
      renderAll();
    });

    container.appendChild(card);
  });
}

// Renderizado Pantalla 2 (Segmento 2 - Trabajadores)
function renderSegment2(market, costs) {
  document.getElementById("s2-groceries-kpi").textContent = `S/ ${costs.groceriesTotal.toFixed(2)}`;
  document.getElementById("s2-parking-kpi").textContent = `S/ ${costs.parkingTotal.toFixed(2)}`;
  document.getElementById("s2-total-kpi").textContent = `S/ ${costs.grandTotal.toFixed(2)}`;

  const select = document.getElementById("s2-market-select");
  select.innerHTML = appData.markets
    .map(
      (m) =>
        `<option value="${m.id}" ${m.id === market.id ? "selected" : ""}>${m.name} (${m.district})</option>`
    )
    .join("");

  document.getElementById("s2-route-details").innerHTML = `
    <div><strong>Destino:</strong> ${market.name} — ${market.district}</div>
    <div><strong>Ruta sugerida:</strong> ${market.routeSummary}</div>
    <div><strong>Distancia y tiempo:</strong> ${market.distanceKm} km · Aprox. ${market.estimatedTimeMin} min en auto</div>
  `;

  document.getElementById("parking-hours-input").value = state.parkingHours;
  document.getElementById("s2-parking-breakdown").innerHTML = `
    <div><strong>Ubicación cochera:</strong> ${market.parking.location}</div>
    <div><strong>Tarifa por hora:</strong> S/ ${market.parking.hourlyRate.toFixed(2)} (${market.parking.spotsFree} espacios libres)</div>
    <div><strong>Subtotal Estacionamiento (${state.parkingHours} h):</strong> S/ ${costs.parkingTotal.toFixed(2)}</div>
  `;

  document.getElementById("s2-discount-box").textContent = `🏷️ ${market.discountTag}`;

  // Lista ordenada por pasillo
  const sortedItems = [...costs.shoppingItems].sort((a, b) =>
    a.aisle.localeCompare(b.aisle)
  );
  const listEl = document.getElementById("s2-shopping-list");
  listEl.innerHTML = "";

  let checkedCount = 0;
  sortedItems.forEach((item) => {
    const isChecked = !!state.checkedShoppingItems[item.id];
    if (isChecked) checkedCount++;

    const li = document.createElement("li");
    li.className = "shopping-item" + (isChecked ? " checked" : "");
    li.innerHTML = `
      <div class="shopping-item-left">
        <input type="checkbox" ${isChecked ? "checked" : ""} aria-label="Marcar ${item.name}" />
        <div>
          <strong>${item.name}</strong>
          <div><span class="aisle-tag">${item.aisle}</span> <small>(${item.recipeName})</small></div>
        </div>
      </div>
      <strong>S/ ${item.price.toFixed(2)}</strong>
    `;

    li.querySelector("input").addEventListener("change", (e) => {
      state.checkedShoppingItems[item.id] = e.target.checked;
      saveState();
      renderAll();
    });

    listEl.appendChild(li);
  });

  const totalItems = sortedItems.length;
  const pct = totalItems === 0 ? 0 : Math.round((checkedCount / totalItems) * 100);
  document.getElementById("s2-progress-badge").textContent = `${checkedCount} / ${totalItems} listos`;
  document.getElementById("s2-progress-bar").style.width = `${pct}%`;
}

// Renderizado Pantalla 3 (Segmento 3 - Modo Accesible)
function renderSegment3(market, costs) {
  document.querySelectorAll(".restriction-checkbox").forEach((cb) => {
    cb.checked = state.accessibleRestrictions.includes(cb.value);
  });

  // Renderizar notas personalizadas agregadas con "+ Agregar (ESCRIBE)"
  const tagsList = document.getElementById("accessible-custom-tags");
  tagsList.innerHTML = "";
  state.accessibleCustomNotes.forEach((note, idx) => {
    const li = document.createElement("li");
    li.className = "accessible-tag";
    li.innerHTML = `
      <span>Evitar: ${note}</span>
      <button type="button" aria-label="Eliminar ${note}" style="border:none;background:none;font-weight:800;cursor:pointer;">✕</button>
    `;
    li.querySelector("button").addEventListener("click", () => {
      state.accessibleCustomNotes.splice(idx, 1);
      saveState();
      renderAll();
    });
    tagsList.appendChild(li);
  });

  // Ubicación y ruta clara
  document.getElementById("s3-location-summary").innerHTML = `
    <p><strong>Mercado elegido:</strong> ${market.name} (${market.district})</p>
    <p><strong>Cómo llegar:</strong> ${market.routeSummary}</p>
    <p><strong>Tiempo de viaje:</strong> ${market.estimatedTimeMin} minutos aprox.</p>
    <p><strong>Costo estimado compras:</strong> S/ ${costs.groceriesTotal.toFixed(2)} (Cochera aparte: S/ ${costs.parkingTotal.toFixed(2)})</p>
  `;

  updateAssistantPrompt("receta");
}

function updateAssistantPrompt(topic) {
  const market = getSelectedMarket();
  const costs = computeCosts();
  const box = document.getElementById("s3-ai-response");

  const safeRecipes = appData.recipes.filter(
    (r) => !r.restrictions.some((res) => state.accessibleRestrictions.includes(res))
  );

  const restrictionsText =
    state.accessibleRestrictions.length > 0
      ? `evitando ${state.accessibleRestrictions.join(", ")}`
      : "sin restricciones activas";

  if (topic === "receta") {
    const names = safeRecipes.slice(0, 3).map((r) => r.name).join(", ");
    box.innerHTML = `
      <strong>Sugerencia de hoy (${restrictionsText}):</strong><br/>
      Te recomiendo preparar: <strong>${names || "Guiso de Lentejas con Ensalada"}</strong>.
      Son platos suaves, nutritivos y fáciles de cocinar.
    `;
  } else if (topic === "costo") {
    box.innerHTML = `
      <strong>Resumen de dinero en Soles:</strong><br/>
      En alimentos gastarás <strong>S/ ${costs.groceriesTotal.toFixed(2)}</strong>.
      Si vas en auto, el estacionamiento cuesta <strong>S/ ${costs.parkingTotal.toFixed(2)}</strong> por separado.
    `;
  } else if (topic === "ruta") {
    box.innerHTML = `
      <strong>Indicaciones hacia ${market.name}:</strong><br/>
      Sigue la ruta: <strong>${market.routeSummary}</strong>. El viaje dura unos ${market.estimatedTimeMin} minutos.
    `;
  }
}

// Web Speech API: Búsqueda por voz y Lectura en voz alta
function handleVoiceSearch() {
  const banner = document.getElementById("voice-feedback-banner");
  const btn = document.getElementById("btn-voice-search");
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    banner.innerHTML =
      "Tu navegador no soporta micrófono directo. Usa el cuadro <strong>+ Agregar (ESCRIBE)</strong> debajo.";
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "es-PE";
  recognition.interimResults = false;

  btn.classList.add("listening");
  banner.textContent = "Escuchando... Di por ejemplo: 'Evitar harinas' o 'Agregar avena'.";

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript.toLowerCase();
    banner.innerHTML = `Escuché: <strong>"${transcript}"</strong>`;

    if (transcript.includes("harina")) {
      if (!state.accessibleRestrictions.includes("Harinas")) state.accessibleRestrictions.push("Harinas");
    }
    if (transcript.includes("azucar") || transcript.includes("azúcar")) {
      if (!state.accessibleRestrictions.includes("Azúcares")) state.accessibleRestrictions.push("Azúcares");
    }
    if (transcript.includes("sal")) {
      if (!state.accessibleRestrictions.includes("Salados")) state.accessibleRestrictions.push("Salados");
    }
    if (!transcript.includes("harina") && !transcript.includes("azucar") && !transcript.includes("azúcar") && !transcript.includes("sal")) {
      state.accessibleCustomNotes.push(transcript);
    }

    saveState();
    renderAll();
  };

  recognition.onerror = () => {
    banner.textContent = "No se pudo captar audio. Intenta nuevamente o escribe en el cuadro.";
  };

  recognition.onend = () => {
    btn.classList.remove("listening");
  };

  recognition.start();
}

function handleReadAloud() {
  const banner = document.getElementById("voice-feedback-banner");
  if (!("speechSynthesis" in window)) {
    banner.textContent = "La lectura en voz alta no está disponible en este navegador.";
    return;
  }

  window.speechSynthesis.cancel();
  const market = getSelectedMarket();
  const costs = computeCosts();
  const restrictions =
    state.accessibleRestrictions.length > 0
      ? `Tienes marcado evitar: ${state.accessibleRestrictions.join(", ")}.`
      : "No tienes restricciones marcadas.";

  const text = `Hola. Estás en el modo accesible de Mercado en Vivo. ${restrictions} Tu mercado seleccionado es ${market.name} en ${market.district}. El costo de compras es ${costs.groceriesTotal} soles, y el estacionamiento es ${costs.parkingTotal} soles por separado.`;

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "es-PE";
  utterance.rate = 0.92;
  window.speechSynthesis.speak(utterance);

  banner.textContent = "🔊 Leyendo resumen en voz alta...";
}
