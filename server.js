const express = require("express");
const axios = require("axios");
const cheerio = require("cheerio");
const cors = require("cors");

const app = express();
app.use(cors());

app.get("/api/meetings", async (req, res) => {
  try {
    const response = await axios.get("https://legis.la.gov/legis/home.aspx");
    const html = response.data;
    const $ = cheerio.load(html);

    const houseMeetings = [];
    const senateMeetings = [];
    const seen = new Set();

    let mode = "";
    let stopParsing = false;

    $("tr").each((i, row) => {
      if (stopParsing) return;

      const rowText = $(row).text().replace(/\s+/g, " ").trim();
      if (!rowText) return;

      if (rowText.includes("House Committee Meetings")) {
        mode = "house";
        return;
      }

      if (rowText.includes("Senate Committee Meetings")) {
        mode = "senate";
        return;
      }

      if (
        rowText.includes("View Upcoming Meetings") ||
        rowText.includes("2026 SESSION INFORMATION") ||
        rowText.includes("The 2026 Regular Legislative Session")
      ) {
        stopParsing = true;
        mode = "";
        return;
      }

      if (!mode) return;

      const link = $(row).find("a").first();
      if (!link.length) return;

      const committee = link.text().replace(/\s+/g, " ").trim();
      if (!committee) return;

      if (!rowText.match(/\d{1,2}:\d{2}/)) return;
      if (/^In Progress\.?$/i.test(committee)) return;

      if (
        committee.includes("La. Const.") ||
        committee.includes("ORDER OF THE DAY") ||
        committee.includes("DAILY DIGEST")
      ) {
        return;
      }

      const uniqueKey = `${mode}-${committee}-${rowText}`;
      if (seen.has(uniqueKey)) return;
      seen.add(uniqueKey);

      let time = "";
      let room = "";
      let siteStatus = "scheduled";

      const timeMatch = rowText.match(/\d{1,2}:\d{2}\s*(a\.m\.|p\.m\.|AM|PM|am|pm)/i);
      if (timeMatch) {
        time = timeMatch[0];
      }

      if (mode === "house") {
        const roomMatch = rowText.match(/Room\s+\d+/i);
        if (roomMatch) {
          room = roomMatch[0].replace(/\s+/g, " ").trim();
        }
      }

      if (mode === "senate") {
        const roomMatch = rowText.match(
          /(John J\. Hainkel,\s*Jr\.\s*Room|Room\s+[A-Z](?:-[A-Z])?)/i
        );
        if (roomMatch) {
          room = roomMatch[0].replace(/\s+/g, " ").trim();
        }
      }

      if (/In Progress/i.test(rowText)) siteStatus = "in-progress";
      if (/Adjourned/i.test(rowText)) siteStatus = "adjourned";
      if (/Cancelled/i.test(rowText)) siteStatus = "cancelled";
      if (/Scheduled/i.test(rowText)) siteStatus = "scheduled";

      const meeting = {
        committee,
        time,
        room,
        siteStatus,
        done: false
      };

      if (mode === "house") {
        houseMeetings.push(meeting);
      } else {
        senateMeetings.push(meeting);
      }
    });

    res.json({
      house: houseMeetings,
      senate: senateMeetings
    });
  } catch (error) {
    console.error("Scrape failed:", error.message);
    res.status(500).json({ error: "Failed to scrape meetings." });
  }
});

app.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});