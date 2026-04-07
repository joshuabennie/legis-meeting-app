const BASE_MEETINGS_KEY = "legislativeMeetingTrackerData";
const BASE_NOTES_KEY = "legislativeMeetingTrackerNotes";
const BASE_CHAMBER_KEY = "legislativeMeetingTrackerChambers";
const THEME_KEY = "legislativeMeetingTrackerTheme";

const AUTO_REFRESH_MS = 30000;

let meetingsData = { house: [], senate: [] };
let chamberState = { houseUploaded: false, senateUploaded: false };
let autoRefreshTimer = null;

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
const resetDayBtn = document.getElementById("resetDayBtn");
const themeToggle = document.getElementById("themeToggle");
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

function defaultHouseMeetingFields(meeting) {
  return {
    ...meeting,
    siteStatus: meeting.siteStatus ?? "scheduled",
    workflowStarted: meeting.workflowStarted ?? false,
    status: meeting.status ?? "pending",
    done: meeting.done ?? false,
    agenda: meeting.agenda ?? false,
    video1: meeting.video1 ?? false,
    video2: meeting.video2 ?? false,
    rollcall: meeting.rollcall ?? false
  };
}

function defaultSenateMeetingFields(meeting) {
  return {
    ...meeting,
    siteStatus: meeting.siteStatus ?? "scheduled",
    workflowStarted: meeting.workflowStarted ?? false,
    status: meeting.status ?? "pending",
    done: meeting.done ?? false,
    video1: meeting.video1 ?? false,
    video2: meeting.video2 ?? false
  };
}

function loadMeetings() {
  const saved = localStorage.getItem(getMeetingsStorageKey());
  if (saved) {
    const parsed = JSON.parse(saved);
    parsed.house = (parsed.house || []).map(defaultHouseMeetingFields);
    parsed.senate = (parsed.senate || []).map(defaultSenateMeetingFields);

    parsed.house.forEach((meeting) => syncMeetingState(meeting, "house"));
    parsed.senate.forEach((meeting) => syncMeetingState(meeting, "senate"));

    meetingsData = parsed;
    return;
  }

  meetingsData = {
    house: (defaultMeetings.house || []).map(defaultHouseMeetingFields),
    senate: (defaultMeetings.senate || []).map(defaultSenateMeetingFields)
  };

  meetingsData.house.forEach((meeting) => syncMeetingState(meeting, "house"));
  meetingsData.senate.forEach((meeting) => syncMeetingState(meeting, "senate"));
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

function updateWorkflowStarted(meeting) {
  if (
    meeting.siteStatus === "in-progress" ||
    meeting.siteStatus === "adjourned"
  ) {
    meeting.workflowStarted = true;
  }
}

function hasAnyUpdatesStarted(meeting, chamber) {
  if (chamber === "house") {
    return meeting.workflowStarted || meeting.agenda || meeting.video1 || meeting.video2 || meeting.rollcall;
  }
  return meeting.workflowStarted || meeting.video1 || meeting.video2;
}

function isMeetingComplete(meeting, chamber) {
  if (chamber === "house") {
    const hasVideo = meeting.video1 || meeting.video2;
    return meeting.agenda && meeting.rollcall && hasVideo;
  }

  return meeting.video1 || meeting.video2;
}

function syncMeetingState(meeting, chamber) {
  updateWorkflowStarted(meeting);

  if (isMeetingComplete(meeting, chamber)) {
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

function createLiveStatusBadge(siteStatus) {
  const span = document.createElement("span");
  span.classList.add("live-status-badge");

  if (siteStatus === "in-progress") {
    span.classList.add("live-status-in-progress");
    span.textContent = "In Progress";
  } else if (siteStatus === "adjourned") {
    span.classList.add("live-status-adjourned");
    span.textContent = "Adjourned";
  } else if (siteStatus === "cancelled") {
    span.classList.add("live-status-cancelled");
    span.textContent = "Cancelled";
  } else {
    span.classList.add("live-status-scheduled");
    span.textContent = "Scheduled";
  }

  return span;
}

function applyRowClass(tr, meeting, chamber) {
  tr.classList.remove(
    "pending-row",
    "verified-row",
    "cancelled-row",
    "progress-row",
    "complete-row"
  );

  if (isMeetingComplete(meeting, chamber)) {
    tr.classList.add("complete-row");
  } else if (meeting.siteStatus === "cancelled" || meeting.status === "cancelled") {
    tr.classList.add("cancelled-row");
  } else if (hasAnyUpdatesStarted(meeting, chamber)) {
    tr.classList.add("progress-row");
  } else {
    tr.classList.add(`${meeting.status}-row`);
  }
}

function createHouseRow(meeting) {
  syncMeetingState(meeting, "house");

  const tr = document.createElement("tr");
  applyRowClass(tr, meeting, "house");

  const committeeTd = document.createElement("td");
  committeeTd.textContent = meeting.committee;

  if (meeting.siteStatus === "adjourned" && !isMeetingComplete(meeting, "house")) {
    const alert = document.createElement("div");
    alert.style.color = "#b91c1c";
    alert.style.fontSize = "12px";
    alert.textContent = "Needs attachments";
    committeeTd.appendChild(alert);
  }

  const indexTd = document.createElement("td");
  indexTd.textContent = getIndexCode("house", meeting.committee);

  const timeTd = document.createElement("td");
  timeTd.textContent = meeting.time;

  const roomTd = document.createElement("td");
  roomTd.textContent = meeting.room;

  const liveStatusTd = document.createElement("td");
  liveStatusTd.className = "checkbox-cell";
  liveStatusTd.appendChild(createLiveStatusBadge(meeting.siteStatus));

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

    if (meeting.status !== "verified" && !isMeetingComplete(meeting, "house")) {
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
      syncMeetingState(meeting, "house");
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
      syncMeetingState(meeting, "house");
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
      syncMeetingState(meeting, "house");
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
      syncMeetingState(meeting, "house");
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
    liveStatusTd,
    statusTd,
    agendaTd,
    video1Td,
    video2Td,
    rollcallTd,
    doneTd
  );

  return tr;
}

function createSenateRow(meeting) {
  syncMeetingState(meeting, "senate");

  const tr = document.createElement("tr");
  applyRowClass(tr, meeting, "senate");

  const committeeTd = document.createElement("td");
  committeeTd.textContent = meeting.committee;

  if (meeting.siteStatus === "adjourned" && !isMeetingComplete(meeting, "senate")) {
    const alert = document.createElement("div");
    alert.style.color = "#b91c1c";
    alert.style.fontSize = "12px";
    alert.textContent = "Needs attachments";
    committeeTd.appendChild(alert);
  }

  const indexTd = document.createElement("td");
  indexTd.textContent = getIndexCode("senate", meeting.committee);

  const timeTd = document.createElement("td");
  timeTd.textContent = meeting.time;

  const roomTd = document.createElement("td");
  roomTd.textContent = meeting.room;

  const liveStatusTd = document.createElement("td");
  liveStatusTd.className = "checkbox-cell";
  liveStatusTd.appendChild(createLiveStatusBadge(meeting.siteStatus));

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

    if (meeting.status !== "verified" && !isMeetingComplete(meeting, "senate")) {
      meeting.done = false;
    }

    saveMeetings();
    renderTables();
    renderChambers();
  });

  statusTd.appendChild(statusSelect);

  const video1Td = document.createElement("td");
  video1Td.className = "checkbox-cell";
  video1Td.appendChild(
    createUpdateCheckbox(meeting.video1, () => {
      meeting.video1 = !meeting.video1;
      syncMeetingState(meeting, "senate");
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
      syncMeetingState(meeting, "senate");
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
    liveStatusTd,
    statusTd,
    video1Td,
    video2Td,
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
    houseTableBody.appendChild(createHouseRow(meeting));
  });

  filteredSenate.forEach((meeting) => {
    senateTableBody.appendChild(createSenateRow(meeting));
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
  let completeCount = 0;

  if (selectedChamber === "all") {
    visibleMeetings = [
      ...getFilteredMeetings(meetingsData.house),
      ...getFilteredMeetings(meetingsData.senate)
    ];
    completeCount =
      meetingsData.house.filter((m) => isMeetingComplete(m, "house")).length +
      meetingsData.senate.filter((m) => isMeetingComplete(m, "senate")).length;
  } else if (selectedChamber === "house") {
    visibleMeetings = getFilteredMeetings(meetingsData.house);
    completeCount = meetingsData.house.filter((m) => isMeetingComplete(m, "house")).length;
  } else if (selectedChamber === "senate") {
    visibleMeetings = getFilteredMeetings(meetingsData.senate);
    completeCount = meetingsData.senate.filter((m) => isMeetingComplete(m, "senate")).length;
  }

  document.getElementById("totalCount").textContent = visibleMeetings.length;
  document.getElementById("verifiedCount").textContent =
    visibleMeetings.filter((m) => m.status === "verified").length;
  document.getElementById("pendingCount").textContent =
    visibleMeetings.filter((m) => m.status === "pending").length;
  document.getElementById("cancelledCount").textContent =
    visibleMeetings.filter((m) => m.status === "cancelled").length;
  document.getElementById("completeCount").textContent = completeCount;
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

function normalizeLoadedHouseMeetings(list) {
  return list.map((meeting) => {
    const normalized = {
      ...meeting,
      siteStatus: meeting.siteStatus || "scheduled",
      workflowStarted:
        meeting.siteStatus === "in-progress" || meeting.siteStatus === "adjourned",
      status: "pending",
      done: false,
      agenda: false,
      video1: false,
      video2: false,
      rollcall: false
    };

    syncMeetingState(normalized, "house");
    return normalized;
  });
}

function normalizeLoadedSenateMeetings(list) {
  return list.map((meeting) => {
    const normalized = {
      ...meeting,
      siteStatus: meeting.siteStatus || "scheduled",
      workflowStarted:
        meeting.siteStatus === "in-progress" || meeting.siteStatus === "adjourned",
      status: "pending",
      done: false,
      video1: false,
      video2: false
    };

    syncMeetingState(normalized, "senate");
    return normalized;
  });
}

function formatBoolean(value) {
  return value ? "Yes" : "No";
}

function buildHouseMeetingSection(title, meetings) {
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
    lines.push(`   Index: ${getIndexCode("house", meeting.committee)}`);
    lines.push(`   Time: ${meeting.time || "N/A"}`);
    lines.push(`   Room: ${meeting.room || "N/A"}`);
    lines.push(`   Live Status: ${meeting.siteStatus}`);
    lines.push(`   Workflow Status: ${meeting.status}`);
    lines.push(`   Agenda Uploaded: ${formatBoolean(meeting.agenda)}`);
    lines.push(`   Video Part 1 Uploaded: ${formatBoolean(meeting.video1)}`);
    lines.push(`   Video Part 2 Uploaded: ${formatBoolean(meeting.video2)}`);
    lines.push(`   Roll Call Uploaded: ${formatBoolean(meeting.rollcall)}`);
    lines.push(`   Done: ${formatBoolean(meeting.done)}`);
    lines.push("");
  });

  return lines.join("\n");
}

function buildSenateMeetingSection(title, meetings) {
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
    lines.push(`   Index: ${getIndexCode("senate", meeting.committee)}`);
    lines.push(`   Time: ${meeting.time || "N/A"}`);
    lines.push(`   Room: ${meeting.room || "N/A"}`);
    lines.push(`   Live Status: ${meeting.siteStatus}`);
    lines.push(`   Workflow Status: ${meeting.status}`);
    lines.push(`   Video Part 1 Uploaded: ${formatBoolean(meeting.video1)}`);
    lines.push(`   Video Part 2 Uploaded: ${formatBoolean(meeting.video2)}`);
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
    buildHouseMeetingSection("HOUSE MEETINGS", meetingsData.house),
    buildSenateMeetingSection("SENATE MEETINGS", meetingsData.senate),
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

function applyTheme(theme) {
  document.body.setAttribute("data-theme", theme);
  themeToggle.checked = theme === "dark";
  localStorage.setItem(THEME_KEY, theme);
}

function loadTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY) || "light";
  applyTheme(savedTheme);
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

function resetCurrentDay() {
  const confirmed = window.confirm(`Reset all saved data for ${getSelectedDateKey()}?`);
  if (!confirmed) return;

  localStorage.removeItem(getMeetingsStorageKey());
  localStorage.removeItem(getNotesStorageKey());
  localStorage.removeItem(getChamberStorageKey());

  loadDateData();
}

async function refreshMeetingsFromScraper(preserveChecks = true) {
  try {
    const res = await fetch("http://localhost:3000/api/meetings");
    const data = await res.json();

    if (!preserveChecks) {
      meetingsData.house = normalizeLoadedHouseMeetings(data.house);
      meetingsData.senate = normalizeLoadedSenateMeetings(data.senate);
    } else {
      meetingsData.house = mergeHouseMeetings(meetingsData.house, data.house);
      meetingsData.senate = mergeSenateMeetings(meetingsData.senate, data.senate);
    }

    saveMeetings();
    renderTables();
    renderChambers();
  } catch (err) {
    console.error("Auto-refresh failed:", err);
  }
}

function mergeHouseMeetings(existingMeetings, scrapedMeetings) {
  return scrapedMeetings.map((scrapedMeeting) => {
    const match = existingMeetings.find(
      (existing) => existing.committee === scrapedMeeting.committee
    );

    const merged = {
      committee: scrapedMeeting.committee,
      time: scrapedMeeting.time,
      room: scrapedMeeting.room,
      siteStatus: scrapedMeeting.siteStatus || "scheduled",
      workflowStarted:
        match?.workflowStarted ||
        scrapedMeeting.siteStatus === "in-progress" ||
        scrapedMeeting.siteStatus === "adjourned",
      status: match?.status || "pending",
      done: match?.done || false,
      agenda: match?.agenda || false,
      video1: match?.video1 || false,
      video2: match?.video2 || false,
      rollcall: match?.rollcall || false
    };

    syncMeetingState(merged, "house");
    return merged;
  });
}

function mergeSenateMeetings(existingMeetings, scrapedMeetings) {
  return scrapedMeetings.map((scrapedMeeting) => {
    const match = existingMeetings.find(
      (existing) => existing.committee === scrapedMeeting.committee
    );

    const merged = {
      committee: scrapedMeeting.committee,
      time: scrapedMeeting.time,
      room: scrapedMeeting.room,
      siteStatus: scrapedMeeting.siteStatus || "scheduled",
      workflowStarted:
        match?.workflowStarted ||
        scrapedMeeting.siteStatus === "in-progress" ||
        scrapedMeeting.siteStatus === "adjourned",
      status: match?.status || "pending",
      done: match?.done || false,
      video1: match?.video1 || false,
      video2: match?.video2 || false
    };

    syncMeetingState(merged, "senate");
    return merged;
  });
}

function startAutoRefresh() {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer);
  }

  autoRefreshTimer = setInterval(() => {
    refreshMeetingsFromScraper(true);
  }, AUTO_REFRESH_MS);
}

chamberFilter.addEventListener("change", renderTables);
statusFilter.addEventListener("change", renderTables);
notesBox.addEventListener("input", saveNotes);

meetingDate.addEventListener("change", () => {
  loadDateData();
});

loadBtn.addEventListener("click", async () => {
  try {
    await refreshMeetingsFromScraper(false);
  } catch (err) {
    console.error(err);
    alert("Failed to load meetings from scraper.");
  }
});

saveResultsBtn.addEventListener("click", () => {
  saveResultsToFile();
});

resetDayBtn.addEventListener("click", () => {
  resetCurrentDay();
});

themeToggle.addEventListener("change", () => {
  applyTheme(themeToggle.checked ? "dark" : "light");
});

setTodayDate();
loadTheme();
loadDateData();
startAutoRefresh();