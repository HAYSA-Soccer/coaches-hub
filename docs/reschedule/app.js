const API_URL =
  "https://script.google.com/macros/s/AKfycbw8I1iEPXe6wcjmxZgJhi4o8FcmT-RArORAiFYeRtWeUwRx34wvNw-tj3-tP2ts0ugl/exec";

const searchBtn = document.getElementById("searchBtn");
const searchInput = document.getElementById("searchInput");
const resultsDiv = document.getElementById("results");

const filterBar =
  document.getElementById("filterBar");

let allGames = [];

let activeTeamFilter = "ALL";

let showDrafts = true;

let showReady = true;



searchBtn.addEventListener("click", searchGames);

searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    searchGames();
  }
});

async function searchGames() {

  const query = searchInput.value.trim();

  if (!query) {
    alert("Enter a search term.");
    return;
  }

  resultsDiv.innerHTML =
    '<div class="loading">Searching...</div>';

  try {

    const response = await fetch(
      `${API_URL}?mode=reschedule_search&q=${encodeURIComponent(query)}`
    );

    const data = await response.json();

    console.log(data);

    allGames = data.results || [];

    allGames.sort((a, b) => {
    
      if (a.request_exists && !b.request_exists)
        return -1;
    
      if (!a.request_exists && b.request_exists)
        return 1;
    
      return 0;
    
    });
    
    buildFilters(allGames);
    
    renderResults(allGames);

  } catch (err) {

    console.error(err);

    resultsDiv.innerHTML =
      '<div class="error">Search failed.</div>';
  }
}

async function createRequest(eventId) {

  const response = await fetch(
    `${API_URL}?mode=reschedule_create&event_id=${eventId}`
  );

  return response.json();
}

function formatDate(value) {

  if (!value) return "";

  const d = new Date(value);

  if (isNaN(d.getTime())) return value;

  return d.toLocaleDateString();
}

function formatTime(value) {

  if (!value) return "";

  const d = new Date(value);

  if (isNaN(d.getTime())) return value;

  return d.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit"
  });
}

async function renderResults(games) {

  resultsDiv.innerHTML = "";

  if (!games.length) {

    resultsDiv.innerHTML =
      "<p>No matching games found.</p>";

    return;
  }

  for (const game of games) {

    const card = document.createElement("div");
    card.className = "game-card";

    const buttonClass =
      game.request_exists
        ? "btn-primary"
        : "btn-success";
    
    const buttonText =
      game.request_exists
        ? "Continue Request"
        : "Start Reschedule";

    const statusText =
      game.request_exists
        ? `✅ Draft Request (${game.request_id})`
        : "Ready To Start";
    const homeAwayBadge =
      game.hola_is_home
        ? `<span class="home-badge">🏠 HOME</span>`
        : `<span class="away-badge">🚌 AWAY</span>`;
    
    
        
    card.innerHTML = `
      <div class="game-header">

        ${homeAwayBadge}
      
        <div class="game-title">
          ${game.haysa_team}
        </div>
      
      </div>
    
      <div class="game-matchup">
        vs ${game.opponent_town}
      </div>
    
      <div class="game-details">

        📅 ${formatDate(game.date)}
      
        <br>
      
        🕒 ${formatTime(game.start_time)}
      
        <br>
      
        📍 ${game.friendly_field_name}
      
        <br>
      
        ⚽ ${game.division}
      
      </div>
    
      <div class="request-status">
        ${
          game.request_exists
            ? "🟡 Draft In Progress"
            : "🟢 Ready To Start"
        }
      </div>
    
      <button class="btn ${buttonClass}">
        ${buttonText}
      </button>
    `;

    const button = card.querySelector("button");

    button.addEventListener("click", async () => {
    
      if (game.request_exists) {
    
        window.location =
          `request.html?event_id=${game.event_id}&request_id=${game.request_id}`;
    
        return;
      }
    
      try {
    
        const response = await fetch(
          `${API_URL}?mode=reschedule_create&event_id=${game.event_id}`
        );
    
        const result = await response.json();
    
        if (!result.success) {
    
          alert(result.message || "Unable to create draft.");
    
          return;
        }
    
        window.location =
          `request.html?event_id=${game.event_id}&request_id=${result.request_id}`;
    
      } catch (err) {
    
        console.error(err);
    
        alert("Unable to create request.");
    
      }
    
    });


    resultsDiv.appendChild(card);
  }
}

function buildFilters(games) {

  if (!filterBar) return;

  const teams =
    [...new Set(
      games.map(g => g.haysa_team)
    )];

  const draftCount =
    games.filter(
      g => g.request_exists
    ).length;

  const readyCount =
    games.filter(
      g => !g.request_exists
    ).length;

  filterBar.innerHTML = "";

  filterBar.style.display = "flex";

  const allChip =
    createFilterChip(
      `All (${games.length})`,
      "ALL"
    );

  allChip.classList.add("active");

  filterBar.appendChild(allChip);

  teams.forEach(team => {

    const count =
      games.filter(
        g => g.haysa_team === team
      ).length;

    filterBar.appendChild(
      createFilterChip(
        `${team} (${count})`,
        team
      )
    );

  });

  filterBar.appendChild(
    createStatusChip(
      `Drafts (${draftCount})`,
      "draft"
    )
  );

  filterBar.appendChild(
    createStatusChip(
      `Ready (${readyCount})`,
      "ready"
    )
  );

}


function createFilterChip(
  label,
  value
) {

  const btn =
    document.createElement("button");

  btn.className =
    "filter-chip";

  btn.textContent =
    label;

  btn.addEventListener(
    "click",
    () => {

      activeTeamFilter =
        value;

      document
        .querySelectorAll(".filter-chip")
        .forEach(chip =>
          chip.classList.remove("active")
        );

      btn.classList.add("active");

      applyFilters();

    }
  );

  return btn;

}

function createStatusChip(
  label,
  status
) {

  const btn =
    document.createElement("button");

  btn.className =
    "filter-chip active";

  btn.textContent =
    label;

  btn.addEventListener(
    "click",
    () => {

      btn.classList.toggle("active");

      if (status === "draft") {

        showDrafts =
          btn.classList.contains(
            "active"
          );

      }

      if (status === "ready") {

        showReady =
          btn.classList.contains(
            "active"
          );

      }

      applyFilters();

    }
  );

  return btn;

}




function applyFilters() {

  let filtered =
    [...allGames];

  if (
    activeTeamFilter !== "ALL"
  ) {

    filtered =
      filtered.filter(
        g =>
          g.haysa_team ===
          activeTeamFilter
      );

  }

  filtered = filtered.filter(game => {

    if (
      game.request_exists &&
      !showDrafts
    ) {
      return false;
    }

    if (
      !game.request_exists &&
      !showReady
    ) {
      return false;
    }

    return true;

  });

  renderResults(filtered);

}
