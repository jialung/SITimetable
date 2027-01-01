/**
 * SIT room codes. A Punggol campus room reads "E1-02-03-SR100":
 * building E2, level 06, room 03, then an optional room name.
 */

const ROOM_PATTERN = /^([A-Z]+\d*)-(\d{2})-(\d{2,3})(?:-(.+))?$/;

/**
 * @param {string} location As given by in4SIT.
 * @returns {{ code: string, detail: string }}
 *   code:   the short code to show large ("E1-02-03"), or the whole text if it is not a room code
 *   detail: a plain reading of it ("Building E1, level 2, room 03, SR100"), or ""
 */
export function parseRoom(location) {
  const match = ROOM_PATTERN.exec(location || "");
  if (!match) return { code: location || "Room not set", detail: "" };
  const [, building, level, room, name] = match;
  let detail = `Building ${building}, level ${Number(level)}, room ${room}`;
  if (name) detail += `, ${name}`;
  return { code: `${building}-${level}-${room}`, detail };
}

/** @param {string} location @returns {boolean} */
export function isOnline(location) {
  return /^online$/i.test((location || "").trim());
}
