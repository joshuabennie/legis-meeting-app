const STORAGE_KEY = "legislativeMeetingTrackerData";
const NOTES_KEY = "legislativeMeetingTrackerNotes";
const CHAMBER_KEY = "legislativeMeetingTrackerChambers";

let meetingsData = loadMeetings();
let chamberState = loadChambers();

const houseTableBody = document.getElementById("houseTableBody");
const senateTableBody = document.getElementById("senateTableBody");
const chamberFilter = document.getElementById("chamberFilter");
const statusFilter = document.getElementById("statusFilter");
const housePanel = document.getElementById("housePanel");
const senatePanel = document.getElementById("senatePanel");
const notesBox = document.getElementById("notesBox");
const meetingDate = document.getElementById("meetingDate");
const loadBtn = document.getElementById("loadBtn");
const chambersSection = document.getElementById("chambersSection");

function defaultMeetingFields(meeting) {
  return {
    ...meeting,
    agenda: meeting.agenda ?? false,
    video1: meeting.video1 ?? false,
    video2: meeting.video2 ?? false,
    rollcall: meeting.rollcall ?? false
  };
}

function loadMeetings() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    const parsed = JSON.parse(saved);
    parsed.house = (parsed.house || []).map(defaultMeetingFields);
    parsed.senate = (parsed.senate || []).map(defaultMeetingFields);
    return parsed;
  }
  return {
    house: (defaultMeetings.house || []).map(defaultMeetingFields),
    senate: (defaultMeetings.senate || []).map(defaultMeetingFields)
  };
}

function saveMeetings() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(meetingsData));
}

function loadChambers() {
  const saved = localStorage.getItem(CHAMBER_KEY);
  if (saved) {
    return JSON.parse(saved);
  }
  return {
    houseUploaded: false,
    senateUploaded: false
  };
}

function saveChambers() {
  localStorage.setItem(CHAMBER_KEY, JSON.stringify(chamberState));
}

function loadNotes() {
  const savedNotes = localStorage.getItem(NOTES_KEY);
  if (savedNotes) {
    notesBox.value = savedNotes;
  }
}

function saveNotes() {
  localStorage.setItem(NOTES_KEY, notesBox.value);
}

function getIndexCode(chamber, committeeName) {
  return committeeIndexes[chamber][committeeName] || "";
}

function getFilteredMeetings(chamberMeetings) {
  const selectedStatus = statusFilter.value;

  return chamberMeetings.filter((meeting) => {
    if (selectedStatus !== "all" && meeting.status !== selectedStatus) {
      return false;
    }
    return true;
  });
}

function isMeetingComplete(meeting) {
  return meeting.agenda && meeting.video1 && meeting.rollcall;
}

function createUpdateCheckbox(checked, onChange) {
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = checked;
  checkbox.addEventListener("change", onChange);
  return checkbox;
}

function createRow(meeting, chamber) {
  const tr = document.createElement("tr");
  tr.classList.remove("pending-row", "verified-row", "cancelled-row", "complete-row");
  tr.classList.add(`${meeting.status}-row`);

  if (isMeetingComplete(meeting)) {
    tr.classList.add("complete-row");
  }

  const committeeTd = document.createElement("td");
  committeeTd.textContent = meeting.committee;

  const indexTd = document.createElement("td");
  indexTd.textContent = getIndexCode(chamber, meeting.committee);

  const timeTd = document.createElement("td");
  timeTd.textContent = meeting.time;

  const roomTd = document.createElement("td");
  roomTd.textContent = meeting.room;

  const statusTd = document.createElement("td");
  const statusSelect = document.createElement("select");
  statusSelect.className = "status-select";

  ["pending", "verified", "cancelled"].forEach((status) => {
    const option = document.createElement("option");
    option.value = status;
    option.textContent = status;
    if (meeting.status === status) option.selected = true;
    statusSelect.appendChild(option);
  });

  statusSelect.addEventListener("change", () => {
    meeting.status = statusSelect.value;

    if (meeting.status === "verified") {
      meeting.done = true;
    }

    if (meeting.status !== "verified" && meeting.done) {
      meeting.done = false;
    }

    saveMeetings();
    renderTables();
    renderChambers();
  });

  statusTd.appendChild(statusSelect);

  const agendaTd = document.createElement("td");
  agendaTd.className = "checkbox-cell";
  agendaTd.appendChild(
    createUpdateCheckbox(meeting.agenda, () => {
      meeting.agenda = !meeting.agenda;
      saveMeetings();
      renderTables();
      renderChambers();
    })
  );

  const video1Td = document.createElement("td");
  video1Td.className = "checkbox-cell";
  video1Td.appendChild(
    createUpdateCheckbox(meeting.video1, () => {
      meeting.video1 = !meeting.video1;
      saveMeetings();
      renderTables();
      renderChambers();
    })
  );

  const video2Td = document.createElement("td");
  video2Td.className = "checkbox-cell";
  video2Td.appendChild(
    createUpdateCheckbox(meeting.video2, () => {
      meeting.video2 = !meeting.video2;
      saveMeetings();
      renderTables();
      renderChambers();
    })
  );

  const rollcallTd = document.createElement("td");
  rollcallTd.className = "checkbox-cell";
  rollcallTd.appendChild(
    createUpdateCheckbox(meeting.rollcall, () => {
      meeting.rollcall = !meeting.rollcall;
      saveMeetings();
      renderTables();
      renderChambers();
    })
  );

  const doneTd = document.createElement("td");
  doneTd.className = "checkbox-cell";
  const doneCheckbox = document.createElement("input");
  doneCheckbox.type = "checkbox";
  doneCheckbox.checked = meeting.done;

  doneCheckbox.addEventListener("change", () => {
    meeting.done = doneCheckbox.checked;

    if (doneCheckbox.checked) {
      meeting.status = "verified";
    } else if (meeting.status === "verified") {
      meeting.status = "pending";
    }

    saveMeetings();
    renderTables();
    renderChambers();
  });

  doneTd.appendChild(doneCheckbox);

  tr.append(
    committeeTd,
    indexTd,
    timeTd,
    roomTd,
    statusTd,
    agendaTd,
    video1Td,
    video2Td,
    rollcallTd,
    doneTd
  );

  return tr;
}

function renderTables() {
  houseTableBody.innerHTML = "";
  senateTableBody.innerHTML = "";

  const filteredHouse = getFilteredMeetings(meetingsData.house);
  const filteredSenate = getFilteredMeetings(meetingsData.senate);

  filteredHouse.forEach((meeting) => {
    houseTableBody.appendChild(createRow(meeting, "house"));
  });

  filteredSenate.forEach((meeting) => {
    senateTableBody.appendChild(createRow(meeting, "senate"));
  });

  updateVisibleSections();
  updateSummary();
}

function updateVisibleSections() {
  const selectedChamber = chamberFilter.value;

  housePanel.classList.toggle("hidden", selectedChamber === "senate");
  senatePanel.classList.toggle("hidden", selectedChamber === "house");
}

function updateSummary() {
  const selectedChamber = chamberFilter.value;

  let visibleMeetings = [];

  if (selectedChamber === "all") {
    visibleMeetings = [...getFilteredMeetings(meetingsData.house), ...getFilteredMeetings(meetingsData.senate)];
  } else if (selectedChamber === "house") {
    visibleMeetings = getFilteredMeetings(meetingsData.house);
  } else if (selectedChamber === "senate") {
    visibleMeetings = getFilteredMeetings(meetingsData.senate);
  }

  document.getElementById("totalCount").textContent = visibleMeetings.length;
  document.getElementById("verifiedCount").textContent =
    visibleMeetings.filter((m) => m.status === "verified").length;
  document.getElementById("pendingCount").textContent =
    visibleMeetings.filter((m) => m.status === "pending").length;
  document.getElementById("cancelledCount").textContent =
    visibleMeetings.filter((m) => m.status === "cancelled").length;
  document.getElementById("completeCount").textContent =
    visibleMeetings.filter((m) => isMeetingComplete(m)).length;
}

function renderChambers() {
  const houseStatus = meetingsData.house.length > 0 ? "Meeting Today" : "No Meeting";
  const senateStatus = meetingsData.senate.length > 0 ? "Meeting Today" : "No Meeting";

  const houseClass = chamberState.houseUploaded ? "chamber-card complete" : "chamber-card";
  const senateClass = chamberState.senateUploaded ? "chamber-card complete" : "chamber-card";

  chambersSection.innerHTML = `
    <div class="${houseClass}">
      <strong>House Chamber:</strong><br>${houseStatus}
      <div class="chamber-checkbox-row">
        <input type="checkbox" id="houseUploaded" ${chamberState.houseUploaded ? "checked" : ""}>
        <label for="houseUploaded">Chamber meeting attachments uploaded</label>
      </div>
    </div>

    <div class="${senateClass}">
      <strong>Senate Chamber:</strong><br>${senateStatus}
      <div class="chamber-checkbox-row">
        <input type="checkbox" id="senateUploaded" ${chamberState.senateUploaded ? "checked" : ""}>
        <label for="senateUploaded">Chamber meeting attachments uploaded</label>
      </div>
    </div>
  `;

  document.getElementById("houseUploaded").addEventListener("change", (e) => {
    chamberState.houseUploaded = e.target.checked;
    saveChambers();
    renderChambers();
  });

  document.getElementById("senateUploaded").addEventListener("change", (e) => {
    chamberState.senateUploaded = e.target.checked;
    saveChambers();
    renderChambers();
  });
}

function normalizeLoadedMeetings(list) {
  return list.map((meeting) => ({
    ...meeting,
    status: meeting.status === "issue" ? "cancelled" : meeting.status,
    agenda: false,
    video1: false,
    video2: false,
    rollcall: false
  }));
}

function setTodayDate() {
  const today = new Date().toISOString().split("T")[0];
  meetingDate.value = today;
}

chamberFilter.addEventListener("change", renderTables);
statusFilter.addEventListener("change", renderTables);
notesBox.addEventListener("input", saveNotes);

loadBtn.addEventListener("click", async () => {
  try {
    const res = await fetch("http://localhost:3000/api/meetings");
    const data = await res.json();

    meetingsData.house = normalizeLoadedMeetings(data.house);
    meetingsData.senate = normalizeLoadedMeetings(data.senate);

    saveMeetings();
    renderTables();
    renderChambers();
  } catch (err) {
    console.error(err);
    alert("Failed to load meetings from scraper.");
  }
});

setTodayDate();
loadNotes();
renderTables();
renderChambers();