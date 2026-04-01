const BASE_MEETINGS_KEY = "legislativeMeetingTrackerData";
const BASE_NOTES_KEY = "legislativeMeetingTrackerNotes";
const BASE_CHAMBER_KEY = "legislativeMeetingTrackerChambers";

let meetingsData = { house: [], senate: [] };
let chamberState = { houseUploaded: false, senateUploaded: false };

const houseTableBody = document.getElementById("houseTableBody");
const senateTableBody = document.getElementById("senateTableBody");
const chamberFilter = document.getElementById("chamberFilter");
const statusFilter = document.getElementById("statusFilter");
const housePanel = document.getElementById("housePanel");
const senatePanel = document.getElementById("senatePanel");
const notesBox = document.getElementById("notesBox");
const meetingDate = document.getElementById("meetingDate");
const loadBtn = document.getElementById("loadBtn");
const saveResultsBtn = document.getElementById("saveResultsBtn");
const chambersSection = document.getElementById("chambersSection");

function getSelectedDateKey() {
  return meetingDate.value || new Date().toISOString().split("T")[0];
}

function getMeetingsStorageKey() {
  return `${BASE_MEETINGS_KEY}_${getSelectedDateKey()}`;
}

function getNotesStorageKey() {
  return `${BASE_NOTES_KEY}_${getSelectedDateKey()}`;
}

function getChamberStorageKey() {
  return `${BASE_CHAMBER_KEY}_${getSelectedDateKey()}`;
}

function defaultMeetingFields(meeting) {
  return {
    ...meeting,
    status: meeting.status ?? "pending",
    done: meeting.done ?? false,
    agenda: meeting.agenda ?? false,
    video1: meeting.video1 ?? false,
    video2: meeting.video2 ?? false,
    rollcall: meeting.rollcall ?? false
  };
}

function loadMeetings() {
  const saved = localStorage.getItem(getMeetingsStorageKey());
  if (saved) {
    const parsed = JSON.parse(saved);
    parsed.house = (parsed.house || []).map(defaultMeetingFields);
    parsed.senate = (parsed.senate || []).map(defaultMeetingFields);

    parsed.house.forEach(syncMeetingState);
    parsed.senate.forEach(syncMeetingState);

    meetingsData = parsed;
    return;
  }

  meetingsData = {
    house: (defaultMeetings.house || []).map(defaultMeetingFields),
    senate: (defaultMeetings.senate || []).map(defaultMeetingFields)
  };

  meetingsData.house.forEach(syncMeetingState);
  meetingsData.senate.forEach(syncMeetingState);
}

function saveMeetings() {
  localStorage.setItem(getMeetingsStorageKey(), JSON.stringify(meetingsData));
}

function loadChambers() {
  const saved = localStorage.getItem(getChamberStorageKey());
  if (saved) {
    chamberState = JSON.parse(saved);
    return;
  }

  chamberState = {
    houseUploaded: false,
    senateUploaded: false
  };
}

function saveChambers() {
  localStorage.setItem(getChamberStorageKey(), JSON.stringify(chamberState));
}

function loadNotes() {
  const savedNotes = localStorage.getItem(getNotesStorageKey());
  notesBox.value = savedNotes || "";
}

function saveNotes() {
  localStorage.setItem(getNotesStorageKey(), notesBox.value);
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

function hasAnyUpdatesStarted(meeting) {
  return meeting.agenda || meeting.video1 || meeting.video2 || meeting.rollcall;
}

function isMeetingComplete(meeting) {
  const hasVideo = meeting.video1 || meeting.video2;
  return meeting.agenda && meeting.rollcall && hasVideo;
}

function syncMeetingState(meeting) {
  if (isMeetingComplete(meeting)) {
    meeting.done = true;
    meeting.status = "verified";
    return;
  }

  meeting.done = false;

  if (meeting.status === "verified") {
    meeting.status = "pending";
  }
}

function createUpdateCheckbox(checked, onChange) {
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = checked;
  checkbox.addEventListener("change", onChange);
  return checkbox;
}

function createRow(meeting, chamber) {
  syncMeetingState(meeting);

  const tr = document.createElement("tr");
  tr.classList.remove(
    "pending-row",
    "verified-row",
    "cancelled-row",
    "progress-row",
    "complete-row"
  );

  if (isMeetingComplete(meeting)) {
    tr.classList.add("complete-row");
  } else if (hasAnyUpdatesStarted(meeting)) {
    tr.classList.add("progress-row");
  } else {
    tr.classList.add(`${meeting.status}-row`);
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

    if (meeting.status === "cancelled") {
      meeting.done = false;
    }

    if (meeting.status === "verified") {
      meeting.done = true;
    }

    if (meeting.status !== "verified" && !isMeetingComplete(meeting)) {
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
      syncMeetingState(meeting);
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
      syncMeetingState(meeting);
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
      syncMeetingState(meeting);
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
      syncMeetingState(meeting);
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
  doneCheckbox.disabled = true;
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
    visibleMeetings = [
      ...getFilteredMeetings(meetingsData.house),
      ...getFilteredMeetings(meetingsData.senate)
    ];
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
  return list.map((meeting) => {
    const normalized = {
      ...meeting,
      status: "pending",
      done: false,
      agenda: false,
      video1: false,
      video2: false,
      rollcall: false
    };

    syncMeetingState(normalized);
    return normalized;
  });
}

function formatBoolean(value) {
  return value ? "Yes" : "No";
}

function buildMeetingSection(title, meetings, chamberName) {
  const lines = [];
  lines.push(title);
  lines.push("-".repeat(title.length));

  if (!meetings.length) {
    lines.push("No meetings found.");
    lines.push("");
    return lines.join("\n");
  }

  meetings.forEach((meeting, index) => {
    lines.push(`${index + 1}. ${meeting.committee}`);
    lines.push(`   Index: ${getIndexCode(chamberName, meeting.committee)}`);
    lines.push(`   Time: ${meeting.time || "N/A"}`);
    lines.push(`   Room: ${meeting.room || "N/A"}`);
    lines.push(`   Status: ${meeting.status}`);
    lines.push(`   Agenda Uploaded: ${formatBoolean(meeting.agenda)}`);
    lines.push(`   Video Part 1 Uploaded: ${formatBoolean(meeting.video1)}`);
    lines.push(`   Video Part 2 Uploaded: ${formatBoolean(meeting.video2)}`);
    lines.push(`   Roll Call Uploaded: ${formatBoolean(meeting.rollcall)}`);
    lines.push(`   Done: ${formatBoolean(meeting.done)}`);
    lines.push("");
  });

  return lines.join("\n");
}

function saveResultsToFile() {
  const selectedDate = getSelectedDateKey();
  const houseStatus = meetingsData.house.length > 0 ? "Meeting Today" : "No Meeting";
  const senateStatus = meetingsData.senate.length > 0 ? "Meeting Today" : "No Meeting";

  const reportLines = [
    "LEGISLATIVE MEETING TRACKER REPORT",
    "==================================",
    "",
    `Date: ${selectedDate}`,
    "",
    "CHAMBERS",
    "--------",
    `House Chamber: ${houseStatus}`,
    `House Chamber Attachments Uploaded: ${formatBoolean(chamberState.houseUploaded)}`,
    `Senate Chamber: ${senateStatus}`,
    `Senate Chamber Attachments Uploaded: ${formatBoolean(chamberState.senateUploaded)}`,
    "",
    buildMeetingSection("HOUSE MEETINGS", meetingsData.house, "house"),
    buildMeetingSection("SENATE MEETINGS", meetingsData.senate, "senate"),
    "NOTES / UPDATES",
    "---------------",
    notesBox.value.trim() || "No notes entered."
  ];

  const fileContent = reportLines.join("\n");
  const blob = new Blob([fileContent], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `legislative_meeting_report_${selectedDate}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function setTodayDate() {
  const today = new Date().toISOString().split("T")[0];
  meetingDate.value = today;
}

function loadDateData() {
  loadMeetings();
  loadChambers();
  loadNotes();
  renderTables();
  renderChambers();
}

chamberFilter.addEventListener("change", renderTables);
statusFilter.addEventListener("change", renderTables);
notesBox.addEventListener("input", saveNotes);

meetingDate.addEventListener("change", () => {
  loadDateData();
});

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

saveResultsBtn.addEventListener("click", () => {
  saveResultsToFile();
});

setTodayDate();
loadDateData();