const API_URL =
  "https://script.google.com/macros/s/AKfycbw8I1iEPXe6wcjmxZgJhi4o8FcmT-RArORAiFYeRtWeUwRx34wvNw-tj3-tP2ts0ugl/exec";

const searchBtn = document.getElementById("searchBtn");
const searchInput = document.getElementById("searchInput");
const resultsDiv = document.getElementById("results");

searchBtn.addEventListener("click", searchGames);

searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    searchGames();
  }
});

async function searchGames() {

  const query = searchInput.value.trim();

  if (!query) {
    alert("Enter a search value.");
    return;
  }

  resultsDiv.innerHTML =
    '<div class="loading">Searching...</div>';

  try {

    const response = await fetch(
      `${API_URL}?mode=reschedule_search&q=${encodeURIComponent(query)}`
    );

    const data = await response.json();

    renderResults(data.results || []);

  } catch (err) {

    console.error(err);

    resultsDiv.innerHTML =
      '<div class="error">Search failed.</div>';
  }
}

async function checkRequest(eventId) {

  const response = await fetch(
    `${API_URL}?mode=reschedule_find&event_id=${eventId}`
  );

  return response.json();
}

async function createRequest(eventId) {

  const response = await fetch(
    `${API_URL}?mode=reschedule_create&event_id=${eventId}`
  );

  return response.json();
}

async function renderResults(games) {

  resultsDiv.innerHTML = "";

  if (!games.length) {

    resultsDiv.innerHTML =
      "<p>No matching games found.</p>";

    return;
  }

  for (const game of games) {

    const requestInfo =
      await checkRequest(game.event_id);

    const card = document.createElement("div");
    card.className = "game-card";

    card.innerHTML = `
      <div class="game-title">
        ${game.haysa_team}
      </div>

      <div class="game-details">
        Opponent: ${game.opponent_town}<br>
        Division: ${game.division}<br>
        Event ID: ${game.event_id}
      </div>

      <div class="request-status">
        ${
          requestInfo.exists
          ? "✅ Existing Request Found"
          : "➕ No Request Exists"
        }
      </div>

      <br>

      <button
        class="btn ${
          requestInfo.exists
          ? "btn-primary"
          : "btn-success"
        }"
      >
        ${
          requestInfo.exists
          ? "Open Request"
          : "Create Request"
        }
      </button>
    `;

    const button = card.querySelector("button");

    button.addEventListener("click", async () => {

      if (requestInfo.exists) {

        alert(
          `Request already exists.\n\nRequest ID: ${requestInfo.request.request_id}`
        );

        return;
      }

      const result =
        await createRequest(game.event_id);

      if (result.success) {

        alert(
          `Request Created\n\n${result.request_id}`
        );

        searchGames();

      } else {

        alert(
          result.message || "Failed."
        );
      }
    });

    resultsDiv.appendChild(card);
  }
}
