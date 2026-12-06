const API_URL =
  "https://script.google.com/macros/s/AKfycbw8I1iEPXe6wcjmxZgJhi4o8FcmT-RArORAiFYeRtWeUwRx34wvNw-tj3-tP2ts0ugl/exec";

const params =
  new URLSearchParams(window.location.search);

const eventId =
  params.get("event_id");

let currentGame = null;

document.addEventListener("DOMContentLoaded", () => {

  loadGame();

  document.addEventListener("input", () => {
    updatePreview();
  });

});

async function loadGame() {

  try {

    const response = await fetch(
      `${API_URL}?mode=get_game&event_id=${eventId}`
    );

    currentGame = await response.json();

    renderGame();

  } catch (err) {

    console.error(err);

    document.getElementById("gameInfo").innerHTML =
      "<strong>Unable to load game.</strong>";

  }

}

function renderGame() {

  if (!currentGame) return;

  const isHome = currentGame.hola_is_home === true ||
                 currentGame.hola_is_home === "TRUE";

  document.getElementById("gameInfo").innerHTML = `

    <h2>${currentGame.haysa_team}</h2>

    <p>
      <strong>Opponent:</strong>
      ${currentGame.opponent_town}
    </p>

    <p>
      <strong>Current Field:</strong>
      ${currentGame.friendly_field_name}
    </p>

    <p>
      <strong>Division:</strong>
      ${currentGame.division}
    </p>

    <p>
      <strong>${isHome ? "HOME GAME" : "AWAY GAME"}</strong>
    </p>

  `;

  document.getElementById("guidance").innerHTML =

    isHome

      ?

      `
      <div class="guidance-box">

        <h3>Home Game Guidance</h3>

        <p>
          HAYSA currently controls the location.
        </p>

        <p>
          Try to keep the game as a HOME game whenever possible.
        </p>

        <p>
          Review HAYSA field availability,
          identify options,
          and coordinate with the opposing coach.
        </p>

        <button
          class="btn btn-primary"
          onclick="window.open('../scheduler/', '_blank')">
          Open HAYSA Availability Calendar
        </button>

      </div>
      `

      :

      `
      <div class="guidance-box">

        <h3>Away Game Guidance</h3>

        <p>
          The opposing organization controls the location.
        </p>

        <p>
          Contact the opposing coach and determine
          available dates, times and fields.
        </p>

      </div>
      `;

  updatePreview();

}

function updatePreview() {

  if (!currentGame) return;

  const newDate =
    document.getElementById("newDate")?.value || "";

  const newTime =
    document.getElementById("newTime")?.value || "";

  const newField =
    document.getElementById("newField")?.value || "";

  const reason =
    document.getElementById("reason")?.value || "";

  const proposedHomeAway =
    document.querySelector(
      'input[name="homeAway"]:checked'
    )?.value || "home";

  const originalHomeAway =
    currentGame.hola_is_home
      ? "HOME"
      : "AWAY";

  const output = `

    <div class="comparison-grid">

      <div>

        <h3>CURRENT GAME</h3>

        <p>
          <strong>${originalHomeAway}</strong>
        </p>

        <p>
          ${currentGame.opponent_town}
        </p>

        <p>
          ${currentGame.friendly_field_name}
        </p>

      </div>

      <div>

        <h3>PROPOSED GAME</h3>

        <p>
          <strong>${proposedHomeAway.toUpperCase()}</strong>
        </p>

        <p>
          ${newDate || "(No Date Selected)"}
        </p>

        <p>
          ${newTime || "(No Time Selected)"}
        </p>

        <p>
          ${newField || "(No Field Selected)"}
        </p>

      </div>

    </div>

    <hr>

    <p>
      <strong>Reason:</strong>
      ${reason}
    </p>

  `;

  document.getElementById("preview").innerHTML =
    output;

}
