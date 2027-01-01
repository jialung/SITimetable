/*
  SITimetable bookmarklet.

  Runs on an in4SIT page, in the student's own browser, with their own login.
  It reads the class schedule or the exam timetable, then opens the SITimetable
  site with the data after "#". That part of a link is never sent to a server.

  The bookmark itself is a short loader (js/bookmarklet-link.js). It adds this
  file to the in4SIT page as a <script>, so it runs there with the student's login.

  Rules for this file:
  - No imports, no modules. It is one classic script.
  - The payload format is described in js/transfer.js. Change both together.
  - A change here reaches every student on their next tap. Test it first.
*/
(() => {
  /* This site's address: this script's own URL, minus "bookmarklet/bookmarklet.js?...". */
  const SITE = document.currentScript.src.replace(/bookmarklet\/bookmarklet\.js(\?.*)?$/, "");
  const PAYLOAD_VERSION = 1;
  const HOST = "in4sit.singaporetech.edu.sg";
  const CLASS_URL = "https://in4sit.singaporetech.edu.sg/psc/CSSISSTD_4/EMPLOYEE/SA/c/SA_LEARNER_SERVICES.SSR_SSENRL_LIST.GBL?Page=SSR_SSENRL_LIST&Action=A";
  const EXAM_URL = "https://in4sit.singaporetech.edu.sg/psc/CSSISSTD/EMPLOYEE/SA/c/N_MANAGE_EXAMS.N_ES_SS_STDNT_TT.GBL";
  const MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

  /* ---------- Time: in4SIT shows Singapore time (UTC+8) ---------- */

  const singaporeToISO = (year, month0, day, hour, minute) =>
    new Date(Date.UTC(year, month0, day, hour - 8, minute)).toISOString();

  const to24Hour = (hour, ampm) => {
    const pm = ampm.toUpperCase() === "PM";
    if (hour === 12) return pm ? 12 : 0;
    return pm ? hour + 12 : hour;
  };

  /* Class page: date "07/01/2027", time "11:00AM". */
  const parseClassTime = (date, time) => {
    const [day, month, year] = date.split("/").map(Number);
    const match = /^(\d{1,2}):(\d{2})([AaPp][Mm])$/.exec(time);
    if (!year || !match) return null;
    return singaporeToISO(year, month - 1, day, to24Hour(Number(match[1]), match[3]), Number(match[2]));
  };

  /* Exam page: date "Monday, Apr 14, 2027", time "9.00 AM" or "9:00AM". */
  const parseExamTime = (date, time) => {
    const parts = date.replace(",", " ").trim().split(/\s+/);
    const month = MONTHS[parts[1]];
    const day = parseInt(parts[2], 10);
    const year = parseInt(parts[3], 10);
    const match = /^(\d{1,2}):(\d{2})\s*([AaPp][Mm])$/.exec(time.trim().replace(".", ":"));
    if (month === undefined || Number.isNaN(day) || Number.isNaN(year) || !match) return null;
    return singaporeToISO(year, month, day, to24Hour(Number(match[1]), match[3]), Number(match[2]));
  };

  const text = (element) => (element ? element.textContent.trim() : "");

  /*
    ---------- Class schedule (SSR_SSENRL_LIST) ----------
    table#ACE_STDNT_ENRL_SSV2$0 > tbody > one row per course
      td.PAGROUPDIVIDER                      course name
      table.PSLEVEL3GRIDWBO table.PSLEVEL3GRID > tbody   [1] is the meetings table
        row 0 is the header; then cells:
        [1] section  [2] type  [3] "Mon 10:00AM - 12:00PM"  [4] room  [5] instructors  [6] "01/03/2027 - 01/03/2027"
        Empty section or type cells mean "same as the row above".
  */
  const scrapeClasses = (doc) => {
    const table = doc.getElementById("ACE_STDNT_ENRL_SSV2$0");
    const body = table && table.querySelector("tbody");
    if (!body) return null;

    const items = [];
    for (const courseRow of body.children) {
      const course = text(courseRow.querySelector("td.PAGROUPDIVIDER"));
      const meetings = courseRow.querySelectorAll("table.PSLEVEL3GRIDWBO table.PSLEVEL3GRID > tbody")[1];
      if (!course || !meetings) continue;

      let section = "ALL";
      let type = "Lecture";
      [...meetings.children].slice(1).forEach((row) => {
        const cells = row.children;
        section = text(cells[1]) || section;
        type = text(cells[2]) || type;
        const when = `${text(cells[3])} ${text(cells[6]).split("-")[0].trim()}`.trim();
        if (when.includes("TBA")) return;
        const [, start, , end, date] = when.split(/\s+/);
        const startISO = start && date && parseClassTime(date, start);
        const endISO = end && date && parseClassTime(date, end);
        if (!startISO || !endISO) return;
        /* One instructor per line, each may end with a comma. A name itself can hold a comma. */
        const instructors = text(cells[5]).replace(/\./g, "").split("\n")
          .map((name) => name.trim().replace(/,+$/, "").trim())
          .filter(Boolean)
          .join("; ");
        items.push({ c: course, s: section, t: type, a: startISO, b: endISO, l: text(cells[4]), p: instructors });
      });
    }
    return items;
  };

  /*
    ---------- Exam timetable (N_ES_SS_STDNT_TT) ----------
    .ps_pspagecontainer > first child > .ps_box-scrollarea, one per exam. Its first child's text lines:
      [0] date  [1] "9:00 AM to 11:00 AM"  [2] "ABC 1001 Example Module"  [3] "Venue: ..."  [4] "Seat: ..."
  */
  const scrapeExams = (doc) => {
    const container = doc.querySelector(".ps_pspagecontainer");
    if (!container || !container.children[0]) return null;

    const afterColon = (line) => (line.includes(":") ? line.split(":").slice(1).join(":").trim() : line.trim());
    const items = [];
    for (const box of container.children[0].getElementsByClassName("ps_box-scrollarea")) {
      if (!box.children[0]) continue;
      const lines = box.children[0].textContent.trim().split("\n").map((line) => line.trim()).filter(Boolean);
      if (lines.length < 5) continue;
      const [from, to] = lines[1].split(" to ");
      const startISO = from && parseExamTime(lines[0], from);
      const endISO = to && parseExamTime(lines[0], to);
      if (!startISO || !endISO) continue;
      const words = lines[2].trim().split(" ");
      items.push({
        c: `${words.slice(0, 2).join(" ")} - ${words.slice(2).join(" ")}`,
        a: startISO,
        b: endISO,
        l: afterColon(lines[3]),
        n: afterColon(lines[4]),
      });
    }
    return items;
  };

  /* ---------- Send: <site>#z<base64url(deflate-raw(JSON))> ---------- */

  const toBase64Url = (bytes) => {
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };

  const send = async (kind, items) => {
    const raw = new TextEncoder().encode(JSON.stringify({ v: PAYLOAD_VERSION, k: kind, at: new Date().toISOString(), items }));
    try {
      const stream = new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate-raw"));
      const packed = new Uint8Array(await new Response(stream).arrayBuffer());
      location.href = `${SITE}#z${toBase64Url(packed)}`;
    } catch (error) {
      location.href = `${SITE}#j${toBase64Url(raw)}`;
    }
  };

  /* ---------- Run ---------- */

  if (location.hostname !== HOST) {
    if (confirm("SITimetable: open the in4SIT class schedule?\n\nLog in there, then tap this bookmark again.")) {
      location.href = CLASS_URL;
    }
    return;
  }

  /* The page may sit inside a same-site frame (the /psp/ wrapper), so check those too. */
  const documents = [document];
  for (const frame of document.querySelectorAll("iframe, frame")) {
    try {
      if (frame.contentDocument) documents.push(frame.contentDocument);
    } catch (error) {
      /* A frame from another site: skip it. */
    }
  }

  let askedForTerm = false;
  for (const doc of documents) {
    const href = doc.location ? doc.location.href : "";

    if (href.includes("SSR_SSENRL_LIST") || doc.getElementById("ACE_STDNT_ENRL_SSV2$0")) {
      const classes = scrapeClasses(doc);
      if (classes && classes.length) {
        send("classes", classes);
        return;
      }
      if (classes) {
        alert("SITimetable: no classes with dates found on this page.");
        return;
      }
      if (doc.getElementById("DERIVED_SSS_SCT_SSS_TERM_LINK") || doc.querySelector("input[type=radio]")) askedForTerm = true;
    }

    if (href.includes("N_ES_SS_STDNT_TT")) {
      const exams = scrapeExams(doc);
      if (exams) {
        send("exams", exams);
        return;
      }
    }
  }

  if (askedForTerm) {
    alert("SITimetable: pick a term and tap Continue.\n\nWhen your classes show, tap this bookmark again.");
  } else if (confirm("SITimetable: this page has no timetable.\n\nOK = go to Class Schedule\nCancel = more choices")) {
    location.href = CLASS_URL;
  } else if (confirm("Go to Exam Timetable instead?")) {
    location.href = EXAM_URL;
  }
})();
