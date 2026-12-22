// Only query a code already found in this character's public recentReports.
// playerDetails is unversioned JSON. Missing fields disable the snapshot.
export const gearQuery = `query AtlasReportGear($code:String!){
  reportData { report(code:$code) {
    code startTime visibility
    rankedCharacters {name hidden server {slug name normalizedName region {slug}}}
    playerDetails(includeCombatantInfo:true)
  }}
}`;

const fold = s => typeof s === 'string' ? s.normalize('NFC').trim().toLowerCase() : '';
const realmKey = s => fold(s).replace(/[ ’'-]/g, '');
const positive = n => Number.isSafeInteger(n) && n > 0;
const visible = row => (row.hidden == null || row.hidden === false) &&
  (row.anonymous == null || row.anonymous === false);

function players(details) {
  const rows = details?.playerDetails ?? details;
  if (Array.isArray(rows)) return rows;
  if (!rows || typeof rows !== 'object') return [];
  const groups = [rows.tanks, rows.healers, rows.dps].filter(v => v != null);
  return groups.every(Array.isArray) ? groups.flat() : [];
}

export function reportGear(body, person, report) {
  const data = body?.data?.reportData?.report;
  if (!data || (body.errors != null && (!Array.isArray(body.errors) || body.errors.length))) return null;
  const {code, startTime, visibility, rankedCharacters, playerDetails} = data;
  if (typeof code !== 'string' || !/^[A-Za-z0-9]{8,32}$/.test(code) || code !== report?.code ||
      !positive(startTime) || startTime < 1e12 || startTime > 1e13 || startTime !== report.startTime ||
      visibility !== 'public' || !visible(data) ||
      (report.visibility != null && report.visibility !== 'public') || !visible(report)) return null;
  const name = fold(person?.name), realm = fold(person?.realm), region = fold(person?.region);
  if (!name || !realmKey(realm) || !['eu','us','tw','kr'].includes(region) ||
      !visible(person) || !Array.isArray(rankedCharacters)) return null;

  // Only a visible, ranked character can prove the localized realm name and
  // region here. A wipe-only log or a hidden ranking gives no safe match.
  const ranked = rankedCharacters.filter(c => fold(c?.name) === name &&
    fold(c.server?.slug) === realm && fold(c.server?.region?.slug) === region);
  if (ranked.length !== 1 || ranked[0].hidden !== false || !visible(ranked[0])) return null;
  const server = ranked[0].server;
  const aliases = new Set([realm, server.name, server.normalizedName].map(realmKey).filter(Boolean));
  const rows = players(playerDetails).filter(p => fold(p?.name) === name);
  if (rows.some(p => !realmKey(p.server))) return null;
  const matches = rows.filter(p => aliases.has(realmKey(p.server)));
  if (matches.length !== 1 || !visible(matches[0])) return null;
  const actor = matches[0];
  if (actor.region != null && fold(actor.region) !== region) return null;
  const gear = actor.combatantInfo?.gear;
  if (!Array.isArray(gear) || gear.length > 32) return null;
  const items = [];
  for (const piece of gear) {
    if (!positive(piece?.id) || !positive(piece.itemLevel)) continue;
    const gems = Array.isArray(piece.gems)
      ? piece.gems.slice(0,8).map(g => g?.id).filter(positive) : [];
    const enchants = positive(piece.permanentEnchant) ? [piece.permanentEnchant] : [];
    items.push({item_id:piece.id, item_level:piece.itemLevel, gems, enchants});
  }
  return items.length ? {code,startTime,items} : null;
}
