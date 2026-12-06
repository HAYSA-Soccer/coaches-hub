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

    renderResults(data.results || []);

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
        ? "Open Request"
        : "Create Request";

    const statusText =
      game.request_exists
        ? `✅ Existing Request (${game.request_id})`
        : "➕ No Request Exists";

    card.innerHTML = `
      <div class="game-title">
        ${game.haysa_team}
      </div>

      <div class="game-details">

        <strong>Opponent:</strong>
        ${game.opponent_town}
        <br>

        <strong>Date:</strong>
        ${formatDate(game.date)}
        <br>

        <strong>Time:</strong>
        ${formatTime(game.start_time)}
        <br>

        <strong>Division:</strong>
        ${game.division}
        <br>

        <strong>Field:</strong>
        ${game.friendly_field_name}
        <br>

        <strong>Game ID:</strong>
        ${game.event_id}

      </div>

      <div class="request-status">
        ${statusText}
      </div>

      <br>

      <button class="btn ${buttonClass}">
        ${buttonText}
      </button>
    `;

    const button = card.querySelector("button");

    button.addEventListener("click", async () => {

      if (game.request_exists) {

        alert(
          `Request already exists.\n\nRequest ID: ${game.request_id}`
        );

        return;
      }

      button.disabled = true;
      button.textContent = "Creating...";

      try {

        const result =
          await createRequest(game.event_id);

        if (result.success) {

          alert(
            `Request Created\n\n${result.request_id}`
          );

          searchGames();

        } else {

          alert(
            result.message || "Unable to create request."
          );

          button.disabled = false;
          button.textContent = "Create Request";
        }

      } catch (err) {

        console.error(err);

        alert("Error creating request.");

        button.disabled = false;
        button.textContent = "Create Request";
      }

    });

    resultsDiv.appendChild(card);
  }
}
