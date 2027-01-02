console.log("REQUEST.JS VERSION TEST 1");


const workflowStages = [

  "eligibility",

  "coach_contact",

  "agreement",

  "form",

  "submit"

];

let currentStage =
  "eligibility";

const API_URL =
  "https://script.google.com/macros/s/AKfycbw8I1iEPXe6wcjmxZgJhi4o8FcmT-RArORAiFYeRtWeUwRx34wvNw-tj3-tP2ts0ugl/exec";

const params = new URLSearchParams(window.location.search);

const eventId = params.get("event_id");

let requestId = params.get("request_id");

let currentGame = null;
let currentRequest = null;

document.addEventListener("DOMContentLoaded", async () => {

  await ensureDraftExists();

  await loadGame();
  await loadRequest();
  renderWorkflow();

  document
    .getElementById(
      "continueEligibility"
    )
    ?.addEventListener(
      "click",
      advanceToCoachContact
    );

  document
    .getElementById("changeDate")
    ?.addEventListener(
      "change",
      () => {
  
        updateProposalFields();
        updatePreview();
        renderGame();
  
      }
    );
  
  document
    .getElementById("changeTime")
    ?.addEventListener(
      "change",
      () => {
  
        updateProposalFields();
        updatePreview();
        renderGame();
  
      }
    );
  
  document
    .getElementById("changeField")
    ?.addEventListener(
      "change",
      () => {
  
        updateProposalFields();
        updatePreview();
        renderGame();
  
      }
    );

  document
    .getElementById(
      "continueForm"
    )
    ?.addEventListener(
      "click",
      advanceToSubmit
    );
  
  document
    .getElementById("generateForm")
    ?.addEventListener(
      "click",
      generateSSSLForm
    );


  document
    .getElementById("printSSSLForm")
    ?.addEventListener(
      "click",
      () => {
  
        window.print();
  
      }
    );

    
    
  document
    .getElementById(
      "continueCoachContact"
    )
    ?.addEventListener(
      "click",
      advanceToAgreement
    );

  
  document
    .getElementById(
      "saveCoachContact"
    )
    ?.addEventListener(
      "click",
      saveCoachContact
    );


  // document
  //   .getElementById(
  //     "generateForm"
  //   )
  //   ?.addEventListener(
  //     "click",
  //     () => generateSSSLForm()
  //   );

  
  document
    .getElementById(
      "saveAgreement"
    )
    ?.addEventListener(
      "click",
      saveAgreement
    );

  document
    .getElementById(
      "continueAgreement"
    )
    ?.addEventListener(
      "click",
      advanceToForm
    );
  
  document
    .getElementById(
      "backToCoachContact"
    )
    ?.addEventListener(
      "click",
      backToCoachContact
    );

  document
    .getElementById("backToEligibility")
    ?.addEventListener(
      "click",
      () => {
  
        showWorkflowStage("eligibility");
  
      }
    );
  
    

  document.addEventListener(
    "input",
    () => {
  
      updatePreview();
      renderGame();
  
    }
  );


  const saveBtn = document.getElementById("saveBtn");

  if (saveBtn) {
    saveBtn.addEventListener("click", saveDraft);
  }

});

async function ensureDraftExists() {

  if (requestId) {

    console.log(
      "Existing draft found:",
      requestId
    );

    return;
  }

  try {

    console.log(
      "Creating draft for event:",
      eventId
    );

    const response = await fetch(
      `${API_URL}?mode=reschedule_create&event_id=${eventId}`
    );

    const result = await response.json();

    console.log(
      "Draft creation result:",
      result
    );

    if (!result.success) {

      alert(
        result.message ||
        "Unable to create draft request."
      );

      return;
    }

    requestId = result.request_id;

    console.log(
      "Draft successfully created:",
      requestId
    );

  } catch (err) {

    console.error(err);

    alert(
      "Unable to initialize draft request."
    );

  }

}




function renderWorkflowSummary() {

  if (!currentRequest) return;

  const eligibility =
    document.getElementById(
      "eligibilitySummary"
    );

  const coach =
    document.getElementById(
      "coachContactSummary"
    );

  const agreement =
    document.getElementById(
      "agreementSummary"
    );

  if (eligibility) {

    eligibility.textContent =

      currentRequest.reason ||

      "Pending";

  }

  if (coach) {
  
    if (
      currentRequest.coach_contact_status
    ) {
  
      coach.textContent =
        currentRequest.coach_contact_status;
  
    }
    else if (
      currentStage ===
      "coach_contact"
    ) {
  
      coach.textContent =
        "In Progress";
  
    }
    else {
  
      coach.textContent =
        "Not Started";
  
    }
  
  }

  if (agreement) {

  agreement.textContent =
    "Review Proposal";

}

}



/****************************************************
 * ADVANCE TO FINAL STEP
 *
 * Saves Step 5 before displaying it.
 ****************************************************/

async function advanceToSubmit() {

  // Save Step 5 as the current workflow position.

  const saved =
    await saveWorkflowStage("submit");

  if (!saved) {

    alert(
      "Unable to save your progress. " +
      "Please try again."
    );

    return;

  }

  // Display Step 5.

  showWorkflowStage("submit");

}





/****************************************************
 * WORKFLOW NAVIGATION
 *
 * Controls which workflow section is visible.
 ****************************************************/

function showWorkflowStage(stage) {

  const sections = {

    eligibility: "sectionEligibility",
    coach_contact: "sectionCoachContact",
    agreement: "sectionAgreement",
    form: "sectionForm",
    submit: "sectionSubmit"

  };

  // Make sure this is a real workflow stage.

  if (!sections[stage]) {

    console.error(
      "Invalid workflow stage:",
      stage
    );

    return;

  }

  // Remember which stage we're viewing.

  currentStage = stage;

  // Hide all five sections.

  Object.values(sections).forEach(sectionId => {

    const section =
      document.getElementById(sectionId);

    if (section) {

      section.style.display = "none";

    }

  });

  // Show the section we want.

  const activeSection =
    document.getElementById(
      sections[stage]
    );

  if (activeSection) {

    activeSection.style.display = "block";

  }

  // Update the progress indicators.

  renderWorkflow();

  // Refresh the game preview.

  updatePreview();

}




/****************************************************
 * SAVE WORKFLOW POSITION
 *
 * Records the current workflow step in Google Sheets.
 ****************************************************/

async function saveWorkflowStage(stage) {

  const stageNames = {

    eligibility: "Eligibility",
    coach_contact: "Coach Contact",
    agreement: "Agreement",
    form: "Form",
    submit: "Submit"

  };

  // Make sure the requested stage exists.

  if (!stageNames[stage]) {

    console.error(
      "Invalid workflow stage:",
      stage
    );

    return false;

  }

  try {

    const url =
      `${API_URL}?mode=save_draft` +
      `&event_id=${encodeURIComponent(eventId)}` +
      `&workflow_step=${encodeURIComponent(
        stageNames[stage]
      )}`;

    const response = await fetch(url);

    if (!response.ok) {

      throw new Error(
        `HTTP error: ${response.status}`
      );

    }

    const result = await response.json();

    if (!result.success) {

      console.error(
        "Unable to save workflow stage:",
        result
      );

      return false;

    }

    console.log(
      "Workflow stage saved:",
      stageNames[stage]
    );

    return true;

  } catch (error) {

    console.error(
      "Workflow save error:",
      error
    );

    return false;

  }

}











function renderWorkflow() {

  document
    .querySelectorAll(".workflow-step")
    .forEach(step =>
      step.classList.remove(
        "complete",
        "current"
      )
    );

  const stageMap = {

    eligibility:
      "stepEligibility",

    coach_contact:
      "stepCoachContact",

    agreement:
      "stepAgreement",

    form:
      "stepForm",

    submit:
      "stepSubmit"

  };

  const currentIndex =
    workflowStages.indexOf(
      currentStage
    );

  workflowStages.forEach(
    (stage, index) => {

      const element =
        document.getElementById(
          stageMap[stage]
        );

      if (!element) return;

      if (index < currentIndex) {

        element.classList.add(
          "complete"
        );

      }
      else if (
        index === currentIndex
      ) {

        element.classList.add(
          "current"
        );

      }

    }
  );

  const status =
    document.getElementById(
      "workflowStatus"
    );

  if (status) {

    status.textContent =
      `Step ${currentIndex + 1}
       of ${workflowStages.length}`;

  }

}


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


/****************************************************
 * FORMAT DATES CONSISTENTLY
 * MM/DD/YYYY
 ****************************************************/

function formatGameDate(value) {

  if (!value) return "";

  const text = String(value);

  // Handle yyyy-mm-dd values without timezone shifts.

  const match =
    text.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (match) {

    return `${match[2]}/${match[3]}/${match[1]}`;

  }

  // Handle date objects and other date strings.

  const date = new Date(value);

  if (isNaN(date.getTime())) {

    return text;

  }

  return new Intl.DateTimeFormat(
    "en-US",
    {
      timeZone: "America/New_York",
      month: "2-digit",
      day: "2-digit",
      year: "numeric"
    }
  ).format(date);

}


function renderGame() {

  if (!currentGame) return;

  const isHome =
    currentGame.hola_is_home === true ||
    currentGame.hola_is_home === "TRUE";


  const currentDate =
    formatGameDate(currentGame.date);

  
  const currentTime =
    currentGame.start_time
      ? new Date(
          currentGame.start_time
        ).toLocaleTimeString(
            [],
            {
              hour: "numeric",
              minute: "2-digit"
            }
          )
      : "";
  
    

  document.getElementById("gameInfo").innerHTML = `

    <h2>${currentGame.haysa_team}</h2>
  
    <h3>Current Game</h3>
  
    <p><strong>Opponent:</strong>
    ${currentGame.opponent_town}</p>
  
    <p><strong>Date:</strong>
    ${currentDate}</p>
  
    <p><strong>Time:</strong>
    ${currentTime}</p>
  
    <p><strong>Field:</strong>
    ${currentGame.friendly_field_name}</p>
  
    <p><strong>Division:</strong>
    ${currentGame.division}</p>
  
    <hr>
  
    ${
      currentRequest &&
      (
        currentRequest.new_date ||
        currentRequest.new_time ||
        currentRequest.new_field
      )
  
        ? `
  
        <h3>Proposed Change</h3>
        
        <p>
          <strong>Date:</strong>
          ${
            document.getElementById("changeDate")?.checked
              ? (
                  document.getElementById("newDate")?.value
                    ? formatGameDate(
                        document.getElementById("newDate").value
                      )
                    : "Not Entered"
                )
              : "No Change"
          }
        </p>
        
        <p>
          <strong>Time:</strong>
          ${
            document.getElementById("changeTime")?.checked
              ? (
                  document.getElementById("newTime")?.value
                    ? new Date(
                        `2000-01-01T${
                          document.getElementById("newTime").value
                        }`
                      ).toLocaleTimeString(
                        "en-US",
                        {
                          hour: "numeric",
                          minute: "2-digit"
                        }
                      )
                    : "Not Entered"
                )
              : "No Change"
          }
        </p>
        
        <p>
          <strong>Location:</strong>
          ${
            document.getElementById("changeField")?.checked
              ? (
                  document.getElementById("newField")?.value ||
                  "Not Entered"
                )
              : "No Change"
          }
        </p>
        
        <p>
        <strong>Status:</strong>
        ${currentRequest.coach_contact_status || "Pending"}
        </p>
  
        `
        : ""
  
    }
  
  `;


  document.getElementById("guidance").innerHTML =

    isHome

      ?

      `
      <div class="guidance-box">

        <h3>Home Game Guidance</h3>

        <p>
          HAYSA currently controls the field assignment.
        </p>

        <p>
          Try to keep the game as a HOME game whenever possible.
        </p>

        <p>
          Review field availability, identify options,
          and coordinate with the opposing coach before
          submitting the change.
        </p>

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
          available dates, times and fields before
          submitting the request.
        </p>

      </div>
      `;

  const homeRadio =
    document.querySelector(
      'input[name="homeAway"][value="home"]'
    );

  const awayRadio =
    document.querySelector(
      'input[name="homeAway"][value="away"]'
    );

  if (isHome) {

    if (homeRadio) {
      homeRadio.checked = true;
    }

  } else {

    if (awayRadio) {
      awayRadio.checked = true;
    }

  }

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

  const dateChanged =
    document.getElementById("changeDate")
      ?.checked || false;

  const timeChanged =
    document.getElementById("changeTime")
      ?.checked || false;

  const fieldChanged =
    document.getElementById("changeField")
      ?.checked || false;

  const originalHomeAway =
    currentGame.hola_is_home
      ? "HOME"
      : "AWAY";

  const currentDate =
    currentGame.date
      ? new Date(
          currentGame.date
        ).toLocaleDateString()
      : "";

  const currentTime =
    currentGame.start_time
      ? new Date(
          currentGame.start_time
        ).toLocaleTimeString(
            [],
            {
              hour: "numeric",
              minute: "2-digit"
            }
          )
      : "";

  const proposalDate =
    dateChanged && newDate
      ? new Date(
          newDate
        ).toLocaleDateString()
      : "No Change";

  const proposalTime =
    timeChanged && newTime
      ? new Date(
          `2000-01-01T${newTime}`
        ).toLocaleTimeString(
            [],
            {
              hour: "numeric",
              minute: "2-digit"
            }
          )
      : "No Change";

  const proposalField =
    fieldChanged && newField
      ? newField
      : "No Change";

  const changes = [];

  if (dateChanged) {
    changes.push("✅ Date Changed");
  }

  if (timeChanged) {
    changes.push("✅ Time Changed");
  }

  if (fieldChanged) {
    changes.push("✅ Location Changed");
  }

  document.getElementById(
    "preview"
  ).innerHTML = `

    <div class="comparison-grid">

      <div>

        <h3>CURRENT GAME</h3>

        <p>
          <strong>${originalHomeAway}</strong>
        </p>

        <p>
          Opponent:
          ${currentGame.opponent_town}
        </p>

        <p>
          Date:
          ${currentDate}
        </p>

        <p>
          Time:
          ${currentTime}
        </p>

        <p>
          Location:
          ${currentGame.friendly_field_name}
        </p>

      </div>

      <div>

        <h3>PROPOSED CHANGE</h3>

        <p>
          <strong>${originalHomeAway}</strong>
        </p>

        <p>
          Date:
          ${proposalDate}
        </p>

        <p>
          Time:
          ${proposalTime}
        </p>

        <p>
          Location:
          ${proposalField}
        </p>

      </div>

    </div>

    <hr>

    <h3>Changes Detected</h3>

    ${
      changes.length
        ? changes.join("<br>")
        : "No changes selected."
    }

    <hr>

    <p>

      <strong>Reason:</strong>

      ${reason || "Not specified"}

    </p>

  `;

}

async function saveDraft() {

  try {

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
      )?.value || "";

    const coachContacted =
      document.getElementById("coachContacted")
        ?.checked || false;

    const agreementReached =
      document.getElementById("agreementReached")
        ?.checked || false;

    const response = await fetch(

      `${API_URL}?mode=save_draft` +

      `&event_id=${encodeURIComponent(eventId)}` +

      `&new_date=${encodeURIComponent(newDate)}` +

      `&new_time=${encodeURIComponent(newTime)}` +

      `&new_field=${encodeURIComponent(newField)}` +

      `&reason=${encodeURIComponent(reason)}` +

      `&home_away_proposed=${encodeURIComponent(proposedHomeAway)}` +

      `&other_coach_contacted=${coachContacted}` +

      `&agreement_confirmed=${agreementReached}`

    );

    const result =
      await response.json();

    const status =
      document.getElementById("saveStatus");

    if (!status) return;

    if (result.success) {

      status.innerHTML =
        "<span style='color:green'><strong>Draft Saved</strong></span>";

    } else {

      status.innerHTML =
         `<span style='color:red'><strong>${result.message || "Save Failed"}</strong></span>
   <br><small>Try returning to the game list and reopening the request.</small>`;

    }

  } catch (err) {

    console.error(err);

    const status =
      document.getElementById("saveStatus");

    if (status) {

      status.innerHTML =
        "<span style='color:red'><strong>Error Saving Draft</strong></span>";

    }

  }

}


function updateEligibilityStatus() {

  const reason =
    document.getElementById(
      "reason"
    )?.value || "";

  const result =
    document.getElementById(
      "eligibilityResult"
    );

  if (!result) return;

  switch (reason) {

    case "Weather":

      result.innerHTML =
        "✅ Weather related requests are generally accepted.";

      break;

    case "Field Issue":

      result.innerHTML =
        "✅ Field-related requests typically qualify for review.";

      break;

    case "Mutual Agreement":

      result.innerHTML =
        "✅ Mutual agreement may qualify if both coaches approve.";

      break;

    case "Coach Availability":

      result.innerHTML =
        "⚠ Coach availability may require additional review.";

      break;

    case "Other":

      result.innerHTML =
        "⚠ Additional review may be required.";

      break;

    default:

      result.innerHTML =
        "Select a reason to continue.";

  }

}


async function advanceToCoachContact() {

  const reason =
    document.getElementById(
      "reason"
    )?.value;

  if (!reason) {

    alert(
      "Please select a reason before continuing."
    );

    return;

  }

  try {

    const response =
      await fetch(

        `${API_URL}?mode=save_draft` +

        `&event_id=${encodeURIComponent(eventId)}` +

        `&reason=${encodeURIComponent(reason)}` +

        `&workflow_step=Coach Contact`

      );

    const result =
      await response.json();

    if (!result.success) {

      alert(
        "Unable to save workflow step."
      );

      return;

    }

  } catch (err) {

    console.error(err);

    alert(
      "Unable to save progress."
    );

    return;

  }

  document
    .getElementById(
      "stepEligibility"
    )
    ?.classList.remove("current");

  document
    .getElementById(
      "stepEligibility"
    )
    ?.classList.add("complete");

  document
    .getElementById(
      "stepCoachContact"
    )
    ?.classList.add("current");

  document.getElementById(
    "workflowStatus"
  ).textContent =
    "Step 2 of 5";

  document.getElementById(
    "sectionEligibility"
  ).style.display =
    "none";

  document.getElementById(
    "sectionCoachContact"
  ).style.display =
    "block";

}


async function loadRequest() {

  try {

    const response =
      await fetch(
        `${API_URL}?mode=reschedule_find&event_id=${eventId}`
      );

    const result =
      await response.json();

    if (
      !result.exists ||
      !result.request
    ) {
      return;
    }

    const request =
      result.request;

    currentRequest =
      request;

    // Restore Eligibility

    const reasonField =
      document.getElementById(
        "reason"
      );

    if (
      reasonField &&
      request.reason
    ) {

      reasonField.value =
        request.reason;

    }

    // Restore Coach Contact

    document.getElementById(
      "opposingCoachName"
    )?.setAttribute(
      "value",
      request.opposing_coach_name || ""
    );

    const coachName =
      document.getElementById(
        "opposingCoachName"
      );

    if (coachName) {
      coachName.value =
        request.opposing_coach_name || "";
    }

    const outreach =
      document.getElementById(
        "initialOutreachDate"
      );

    if (outreach) {
      outreach.value =
        request.initial_outreach_date
          ? String(request.initial_outreach_date)
              .split("T")[0]
          : "";
    }

    const responseDate =
      document.getElementById(
        "responseReceivedDate"
      );

    if (responseDate) {
      responseDate.value =
        request.response_received_date
          ? String(request.response_received_date)
              .split("T")[0]
          : "";
    }

    const coachStatus =
      document.getElementById(
        "coachContactStatus"
      );

    if (coachStatus) {
      coachStatus.value =
        request.coach_contact_status || "";
    }

    const coachNotes =
      document.getElementById(
        "coachNotes"
      );

    if (coachNotes) {
      coachNotes.value =
        request.coach_notes || "";
    }

    // Show response date if needed

    if (

      request.coach_contact_status ===
        "Response Received"

      ||

      request.coach_contact_status ===
        "Discussions Ongoing"

      ||

      request.coach_contact_status ===
        "Agreement Reached"

    ) {

      document.getElementById(
        "responseDateContainer"
      ).style.display =
        "block";

    }


    /****************************************************
 * RESTORE SAVED PROPOSED GAME CHANGES
 ****************************************************/

const changeDate =
  document.getElementById("changeDate");

const changeTime =
  document.getElementById("changeTime");

const changeField =
  document.getElementById("changeField");

const newDate =
  document.getElementById("newDate");

const newTime =
  document.getElementById("newTime");

const newField =
  document.getElementById("newField");

const agreementReached =
  document.getElementById("agreementReached");

// Convert saved spreadsheet values to booleans.

function savedBoolean(value) {

  return value === true ||
    String(value).toLowerCase() === "true";

}

// Restore change-selection checkboxes.

if (changeDate) {
  changeDate.checked =
    savedBoolean(request.change_date);
}

if (changeTime) {
  changeTime.checked =
    savedBoolean(request.change_time);
}

if (changeField) {
  changeField.checked =
    savedBoolean(request.change_location);
}

// Enable the appropriate proposal fields.

updateProposalFields();

// Restore the proposed date.

if (newDate && request.new_date) {

  newDate.value =
    String(request.new_date).split("T")[0];

}

// Restore the proposed time.

// Restore proposed game time in Eastern Time.

if (newTime && request.new_time) {

  const rawTime =
    String(request.new_time).trim();

  let formattedTime = "";

  // Handle a normal HH:mm value.

  if (/^\d{1,2}:\d{2}$/.test(rawTime)) {

    const parts = rawTime.split(":");

    formattedTime =
      parts[0].padStart(2, "0") +
      ":" +
      parts[1];

  }

  // Handle an ISO timestamp returned by Google Sheets.

  else if (
    /^\d{4}-\d{2}-\d{2}T/.test(rawTime)
  ) {

    const date =
      new Date(rawTime);

    if (!isNaN(date.getTime())) {

      formattedTime =
        new Intl.DateTimeFormat(
          "en-US",
          {
            timeZone: "America/New_York",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
          }
        ).format(date);

    }

  }

  newTime.value =
    formattedTime;

  console.log(
    "Restored proposed time:",
    formattedTime
  );

}

// Restore the proposed field.

if (newField && request.new_field) {

  newField.value =
    request.new_field;

}

// Restore agreement confirmation.

if (agreementReached) {

  agreementReached.checked =
    savedBoolean(request.agreement_confirmed);

}

    // Restore workflow stage

    const savedStage =
      String(
        request.workflow_step || ""
      ).trim();
    
    const stageLookup = {
    
      "Eligibility": "eligibility",
    
      "Coach Contact": "coach_contact",
    
      "Agreement": "agreement",
    
      "Form": "form",
    
      "Submit": "submit"
    
    };
    
    // Convert the saved name into our internal stage name.
    
    const restoredStage =
      stageLookup[savedStage] ||
      "eligibility";
    
    // Display the correct workflow section.
    
    showWorkflowStage(restoredStage);
    
    console.log(
      "Restored workflow stage:",
      restoredStage
    );

    renderGame();
    renderWorkflow();
    renderWorkflowSummary();
    setupCoachContact();

  }

  catch (err) {

    console.error(
      "loadRequest failed",
      err
    );

  }

}

function setupCoachContact() {

  const status =
    document.getElementById(
      "coachContactStatus"
    );

  if (!status) return;

  status.addEventListener(
    "change",
    () => {

      const container =
        document.getElementById(
          "responseDateContainer"
        );

      if (!container) return;

      if (

        status.value ===
          "Response Received"

        ||

        status.value ===
          "Discussions Ongoing"

        ||

        status.value ===
          "Agreement Reached"

      ) {

        container.style.display =
          "block";

      }
      else {

        container.style.display =
          "none";

      }

    }
  );

}

async function saveCoachContact() {

  const coachName =
    document.getElementById(
      "opposingCoachName"
    )?.value || "";

  const outreachDate =
    document.getElementById(
      "initialOutreachDate"
    )?.value || "";

  const responseDate =
    document.getElementById(
      "responseReceivedDate"
    )?.value || "";

  const status =
    document.getElementById(
      "coachContactStatus"
    )?.value || "";

  const notes =
    document.getElementById(
      "coachNotes"
    )?.value || "";

  const response =
    await fetch(

      `${API_URL}?mode=save_draft`

      + `&event_id=${encodeURIComponent(eventId)}`

      + `&opposing_coach_name=${encodeURIComponent(coachName)}`

      + `&initial_outreach_date=${encodeURIComponent(outreachDate)}`

      + `&response_received_date=${encodeURIComponent(responseDate)}`

      + `&coach_contact_status=${encodeURIComponent(status)}`

      + `&coach_notes=${encodeURIComponent(notes)}`

      + `&workflow_step=Coach Contact`

    );

  const result =
    await response.json();

  if (result.success) {

    alert(
      "Coach Coordination saved."
    );

  }

}


async function advanceToAgreement() {

  await saveCoachContact();

  try {

    const response =
      await fetch(

        `${API_URL}?mode=save_draft`

        + `&event_id=${encodeURIComponent(eventId)}`

        + `&workflow_step=Agreement`

      );

    const result =
      await response.json();

    if (!result.success) {

      alert(
        "Unable to advance workflow."
      );

      return;

    }

  } catch (err) {

    console.error(err);

    alert(
      "Error advancing workflow."
    );

    return;

  }

  currentStage =
    "agreement";

  renderWorkflow();

  document.getElementById(
    "sectionCoachContact"
  ).style.display =
    "none";

  document.getElementById(
    "sectionAgreement"
  ).style.display =
    "block";

}


function updateProposalFields() {

  if (!currentGame) return;

  const changeDate =
    document.getElementById(
      "changeDate"
    )?.checked;

  const changeTime =
    document.getElementById(
      "changeTime"
    )?.checked;

  const changeField =
    document.getElementById(
      "changeField"
    )?.checked;

  const dateField =
    document.getElementById(
      "newDate"
    );

  const timeField =
    document.getElementById(
      "newTime"
    );

  const fieldField =
    document.getElementById(
      "newField"
    );

  if (dateField) {

    dateField.disabled =
      !changeDate;

    if (!changeDate) {

      dateField.value =
        currentGame.date
          ? new Date(
              currentGame.date
            )
              .toISOString()
              .split("T")[0]
          : "";

    }

  }

  if (timeField) {

    timeField.disabled =
      !changeTime;

    if (!changeTime) {

      const d =
        currentGame.start_time
          ? new Date(
              currentGame.start_time
            )
          : null;

      if (d) {

        timeField.value =
          String(
            d.getHours()
          ).padStart(2, "0")
          + ":"
          + String(
              d.getMinutes()
            ).padStart(2, "0");

      }

    }

  }

  if (fieldField) {

    fieldField.disabled =
      !changeField;

    if (!changeField) {

      fieldField.value =
        currentGame.friendly_field_name ||
        "";

    }

  }

}

/****************************************************
 * RETURN TO COACH CONTACT
 ****************************************************/

function backToCoachContact() {

  showWorkflowStage("coach_contact");

}




/****************************************************
 * SAVE PROPOSED GAME CHANGES
 ****************************************************/

/****************************************************
 * SAVE PROPOSED GAME CHANGES
 *
 * Saves proposed values and change selections.
 ****************************************************/

async function saveAgreement() {

  const changeDate =
    document.getElementById("changeDate")?.checked || false;

  const changeTime =
    document.getElementById("changeTime")?.checked || false;

  const changeLocation =
    document.getElementById("changeField")?.checked || false;

  const newDate =
    document.getElementById("newDate")?.value || "";

  const newTime =
    document.getElementById("newTime")?.value || "";

  const newField =
    document.getElementById("newField")?.value || "";

  const agreement =
    document.getElementById("agreementReached")?.checked || false;

  // At least one change must be selected.

  if (!changeDate && !changeTime && !changeLocation) {

    alert(
      "Please select at least one game detail to change."
    );

    return false;

  }

  // Validate selected fields.

  if (changeDate && !newDate) {

    alert("Please enter the proposed game date.");
    return false;

  }

  if (changeTime && !newTime) {

    alert("Please enter the proposed game time.");
    return false;

  }

  if (changeLocation && !newField.trim()) {

    alert("Please enter the proposed game field.");
    return false;

  }

  try {

    const url =
      `${API_URL}?mode=save_draft` +

      `&event_id=${encodeURIComponent(eventId)}` +

      `&new_date=${encodeURIComponent(newDate)}` +

      `&new_time=${encodeURIComponent(newTime)}` +

      `&new_field=${encodeURIComponent(newField)}` +

      `&agreement_confirmed=${agreement}` +

      `&change_date=${changeDate}` +

      `&change_time=${changeTime}` +

      `&change_location=${changeLocation}`;

    const response = await fetch(url);

    if (!response.ok) {

      throw new Error(
        `HTTP ${response.status}`
      );

    }

    const result = await response.json();

    if (!result.success) {

      console.error("Save failed:", result);

      alert("Unable to save proposed changes.");

      return false;

    }

    console.log("Proposed changes saved successfully.");

    return true;

  } catch (error) {

    console.error("Agreement save error:", error);

    alert("Unable to save. Please try again.");

    return false;

  }

}




/****************************************************
 * ADVANCE TO SSSL FORM
 *
 * Saves the proposal before moving to Step 4.
 ****************************************************/

async function advanceToForm() {

  // Save the proposed game changes first.

  const agreementSaved =
    await saveAgreement();

  if (!agreementSaved) {

    alert(
      "Your proposed changes could not be saved. " +
      "Please try again."
    );

    return;

  }

  // Save Step 4 as the current workflow position.

  const stageSaved =
    await saveWorkflowStage("form");

  if (!stageSaved) {

    alert(
      "Unable to save your workflow progress. " +
      "Please try again."
    );

    return;

  }

  // Display Step 4.

  showWorkflowStage("form");

}




function buildSSSLForm() {

  return {

    division:
      currentGame.division,

    homeTeam:
      currentGame.haysa_team,

    opponent:
      currentGame.opponent_town,

    originalDate:
      currentGame.date,

    originalTime:
      currentGame.start_time,

    originalField:
      currentGame.friendly_field_name,

    proposedDate:
      document.getElementById("newDate").value,

    proposedTime:
      document.getElementById("newTime").value,

    proposedField:
      document.getElementById("newField").value,

    reason:
      document.getElementById("reason").value,

    coachStatus:
      document.getElementById("coachContactStatus").value

  };

}


/****************************************************
 * GENERATE OFFICIAL-STYLE SSSL FORM
 ****************************************************/

function generateSSSLForm() {

  const getValue = id =>
    document.getElementById(id)?.value.trim() || "";

  const initiatingCoach =
    getValue("initiatingCoachName");

  const initiatingPhone =
    getValue("initiatingCoachPhone");

  const opposingCoach =
    getValue("finalOpposingCoachName") ||
    getValue("opposingCoachName");

  const opposingPhone =
    getValue("opposingCoachPhone");

  const typedSignature =
    getValue("typedSignature");

  const certification =
    document.getElementById(
      "certificationConfirmed"
    )?.checked || false;

  const agreement =
    document.getElementById(
      "agreementReached"
    )?.checked || false;

  const validation =
    document.getElementById(
      "formValidationMessage"
    );

  const missing = [];

  if (!initiatingCoach)
    missing.push("Initiating coach name");

  if (!initiatingPhone)
    missing.push("Initiating coach telephone");

  if (!opposingCoach)
    missing.push("Opposing coach name");

  if (!opposingPhone)
    missing.push("Opposing coach telephone");

  if (!agreement)
    missing.push("Opposing coach agreement");

  if (!certification)
    missing.push("Coach certification");

  if (!typedSignature)
    missing.push("Typed signature");

  if (missing.length) {

    validation.innerHTML = `
      <strong>Please complete:</strong>
      <ul>
        ${missing.map(item => `<li>${item}</li>`).join("")}
      </ul>
    `;

    return;

  }

  validation.innerHTML = "";

  if (!currentGame) {
    validation.textContent =
      "Game information is unavailable.";
    return;
  }

  const isHome =
    currentGame.hola_is_home === true ||
    String(currentGame.hola_is_home).toUpperCase() === "TRUE";

  const homeTeam =
    isHome
      ? currentGame.haysa_team
      : currentGame.opponent_town;

  const awayTeam =
    isHome
      ? currentGame.opponent_town
      : currentGame.haysa_team;

  const changeDate =
    document.getElementById("changeDate")?.checked;

  const changeTime =
    document.getElementById("changeTime")?.checked;

  const changeField =
    document.getElementById("changeField")?.checked;

  const newDate =
    document.getElementById("newDate")?.value;

  const newTime =
    document.getElementById("newTime")?.value;

  const newField =
    document.getElementById("newField")?.value;

  const originalDate =
    formatGameDate(currentGame.date);

  const originalTime =
    new Date(currentGame.start_time)
      .toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit"
      });

  function formatTime(value) {

    if (!value) return "";

    const [hours, minutes] =
      value.split(":").map(Number);

    const hour12 =
      hours % 12 || 12;

    const suffix =
      hours >= 12 ? "PM" : "AM";

    return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`;

  }

  const finalDate =
    changeDate
      ? formatGameDate(newDate)
      : originalDate;

  const finalTime =
    changeTime
      ? formatTime(newTime)
      : originalTime;

  const finalField =
    changeField
      ? newField
      : currentGame.friendly_field_name;

  const highlight = changed =>
    changed ? "sssl-changed" : "";

  const certificationDate =
    formatGameDate(new Date());

  const form = document.getElementById(
    "generatedForm"
  );

  form.innerHTML = `

    <article class="sssl-official-form">

      <h2>SSSL Reschedule of Game Form</h2>

      <div class="sssl-instructions">

        <p>
          A. It shall be the responsibility of the coach
          initiating the reschedule to fill out the form
          and pay the fees, if any.
        </p>

        <p>
          B. Form fees from section 5.2 are based on
          postmark date.
        </p>

        <p>
          C. This form must be received at least 10 days
          prior to the “Current and New Game Dates”
        </p>

        <p>
          <em>
            D. If this form is not completed in its entirety,
            (no TBDs or TBDs allowed) it will be rejected.
          </em>
        </p>

        <p class="sssl-warning">
          Do not USE this form for Make-up Games.
          (Games postponed due to unsafe natural conditions)
        </p>

      </div>

      <div class="sssl-paper-fields">

        <div class="sssl-row">
          <span>Age, Gender, and Division:</span>
          <strong>${currentGame.division}</strong>
        </div>

        <div class="sssl-row two-column">
          <div>Home Team: <strong>${homeTeam}</strong></div>
          <div>Away Team: <strong>${awayTeam}</strong></div>
        </div>

        <div class="sssl-row two-column">
          <div>Current Game Date: <strong>${originalDate}</strong></div>
          <div>Current Game Time: <strong>${originalTime}</strong></div>
        </div>

        <div class="sssl-row two-column">
          <div>
            Current Game Location:
            <strong>${currentGame.friendly_field_name}</strong>
          </div>

          <div>
            Game Number:
            <strong>${eventId}</strong>
          </div>
        </div>

        <div class="sssl-row two-column">
          <div>
            New Game Date:
            <strong class="${highlight(changeDate)}">
              ${finalDate}
            </strong>
          </div>

          <div>
            New Game Time:
            <strong class="${highlight(changeTime)}">
              ${finalTime}
            </strong>
          </div>
        </div>

        <div class="sssl-row">
          New Game Location:
          <strong class="${highlight(changeField)}">
            ${finalField}
          </strong>
        </div>

        <div class="sssl-row">
          Name of Coach Initiating the Reschedule:
          <strong>${initiatingCoach}</strong>
        </div>

        <div class="sssl-row">
          Telephone:
          <strong>${initiatingPhone}</strong>
        </div>

        <div class="sssl-row two-column">
          <div>
            Name of Opposing Coach:
            <strong>${opposingCoach}</strong>
          </div>

          <div>
            Telephone:
            <strong>${opposingPhone}</strong>
          </div>
        </div>

        <p class="sssl-certification">
          I certify that the Opposing Coach has agreed
          to the above reschedule, subject to forfeit.
        </p>

        <div class="sssl-row">
          Signed:
          <strong>${typedSignature}</strong>
        </div>

        <div class="sssl-row">
          Date:
          <strong>${certificationDate}</strong>
        </div>

      </div>

      <div class="sssl-footer">

        <p>
          Mail completed form and fee to:
        </p>

        <p>
          South Shore Soccer League<br>
          P.O. BOX 486<br>
          West Bridgewater, MA 02379
        </p>

        <p>
          Email:
          game.scheduler@southshoresoccer.com
          &
          referee.assignor@southshoresoccer.com
        </p>

      </div>

    </article>

  `;

  document.getElementById(
    "printFormActions"
  ).style.display = "flex";

}
