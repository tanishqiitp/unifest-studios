// What each wedding function usually looks like: when it happens, its look, who comes, the ritual checklist
// and a starting run of show. Planners edit all of it per wedding; these are only the starting points.
import type { FnKind } from './wedding'

export const FUNCTION_ORDER: FnKind[] = ['haldi', 'mehendi', 'sangeet', 'cocktail', 'baraat', 'pheras', 'reception', 'other']

export const FUNCTION_INFO: Record<FnKind, { name: string; day: number; start: string; end: string; outdoor: boolean; theme: string; share: number; blurb: string; colour: string }> = {
  haldi: { name: 'Haldi', day: -1, start: '10:00', end: '13:00', outdoor: true, theme: 'haldi', share: 0.45, blurb: 'Turmeric ceremony: low baithak seating, marigold, yellow.', colour: '#f5b400' },
  mehendi: { name: 'Mehendi', day: -2, start: '15:00', end: '20:00', outdoor: true, theme: 'mehendi', share: 0.55, blurb: 'Henna: artist stations, swings, music and chaat.', colour: '#3f9d4a' },
  sangeet: { name: 'Sangeet', day: -1, start: '19:30', end: '23:30', outdoor: false, theme: 'retro', share: 0.85, blurb: 'Family performances: stage, LED, dance floor and DJ.', colour: '#c1121f' },
  cocktail: { name: 'Cocktail', day: -1, start: '20:00', end: '00:00', outdoor: false, theme: 'cyber', share: 0.6, blurb: 'Bar, lounge seating and a DJ.', colour: '#7c3aed' },
  baraat: { name: 'Baraat', day: 0, start: '18:00', end: '19:30', outdoor: true, theme: 'royal', share: 0.5, blurb: "Groom's procession: route, ghodi, dhol and the milni at the gate.", colour: '#d4a017' },
  pheras: { name: 'Pheras', day: 0, start: '20:30', end: '23:30', outdoor: true, theme: 'royal', share: 0.7, blurb: 'Wedding rites: mandap, havan, family seating facing the couple.', colour: '#b5121b' },
  reception: { name: 'Reception', day: 1, start: '19:30', end: '23:30', outdoor: false, theme: 'white', share: 1, blurb: 'Couple stage with sofa, buffet and live counters.', colour: '#d8b46a' },
  other: { name: 'Function', day: 0, start: '18:00', end: '21:00', outdoor: false, theme: 'white', share: 0.5, blurb: 'Any other function: puja, welcome lunch, bidaai…', colour: '#888888' },
}

const CHECKLISTS: Record<FnKind, string[]> = {
  haldi: ['Haldi paste (turmeric, besan, sandalwood, rose water)', 'Brass or steel bowls for the paste', 'Marigold petals and genda garlands', 'Low patla / chowki for the bride or groom', 'Old clothes or yellow outfits for family', 'Towels, water and a bathing area nearby', 'Kalash with mango leaves', 'Dhol or playlist', 'Rangoli at the entrance'],
  mehendi: ['Mehendi artists booked (1 per 15–20 guests)', "Bride's mehendi design finalised", 'Cones: natural henna, extra for guests', 'Lemon-sugar mix and cotton for drying', 'Low seating and cushions for artists', 'Swing (jhoola) or photo corner', 'Chaat and drinks counters', 'Music: dholki songs, DJ or band', 'Green and pink decor, umbrellas, florals'],
  sangeet: ['Performance list and running order', 'Rehearsal slots booked for each family', 'Tracks edited and handed to the DJ (with backups)', 'Stage, dance floor and LED content checked', 'Anchor / emcee and script', 'Costume changes room near the stage', 'Cordless mics charged, spare batteries', 'Photo and video positions marked'],
  cocktail: ['Bar licence / permit (if serving alcohol)', 'Bar menu and mixers', 'Lounge seating and high tables', 'DJ and sound check', 'Non-alcoholic mocktails', 'Transport arranged for guests after'],
  baraat: ['Ghodi (mare) or vintage car / elephant booked', 'Sehra and groom’s safa ready', 'Dhol, band and DJ cart on the route', 'Route walked and timed; police / society permission', 'Safas for the baraatis', 'Fireworks or cold pyro at the gate (licensed operator)', 'Milni garlands and envelopes for the families', 'Aarti thaal for the welcome at the gate'],
  pheras: ['Pandit-ji confirmed, muhurat time noted', 'Havan samagri: ghee, wood, rice, til, jau', 'Kalash, coconut, mango leaves, diya', 'Varmala garlands (two, plus spares)', 'Mangalsutra and sindoor', 'Gathbandhan cloth (dupatta / shawl)', 'Kanyadaan thaal and seating for the parents', 'Saat vachan cards for the pandit', 'Fire extinguisher and sand bucket beside the havan', 'Seating for the couple, both families and the pandit', 'Shoes stand for the mandap (joota chupai!)', 'Bidaai: car decorated, rice and coins'],
  reception: ['Couple’s stage, sofa and backdrop', 'Photo queue managed on both sides of the stage', 'Welcome drink and starters on arrival', 'Buffet and live counters set by guest count', 'Gift table and register / envelope box', 'Cake or ceremony moment (optional)', 'Thank-you speech / anchor', 'Return gifts at the exit'],
  other: ['Venue and timing confirmed', 'Seating and catering by guest count', 'Decor and lighting', 'Music', 'Photographer'],
}

/** The ritual and prep checklist for a function. */
export const ritualChecklist = (k: FnKind) => [...CHECKLISTS[k]]

// Run of show as minutes from the start.
const SHOWS: Record<FnKind, [number, string][]> = {
  haldi: [[-60, 'Decor and seating ready, music on'], [0, 'Guests arrive, welcome drinks'], [30, 'Haldi ceremony: elders first, then family'], [90, 'Dhol, dancing and photos'], [120, 'Lunch'], [180, 'Wind up; bride/groom bath']],
  mehendi: [[-90, 'Artists set up stations'], [0, 'Guests arrive, mehendi starts for guests'], [30, "Bride's mehendi begins (2–4 hours)"], [60, 'Chaat and drinks counters open'], [120, 'Dholki and dance'], [240, 'Dinner'], [300, 'Close']],
  sangeet: [[-120, 'Sound check and LED content check'], [-30, 'Doors open, welcome drinks'], [0, 'Anchor welcome, couple entry'], [20, 'Family performances (running order)'], [110, 'Couple performance'], [130, 'Open dance floor, DJ'], [150, 'Dinner opens'], [240, 'Close']],
  cocktail: [[-60, 'Bar and sound ready'], [0, 'Guests arrive'], [60, 'Couple entry, toast'], [90, 'DJ set'], [240, 'Last call, close']],
  baraat: [[-60, "Groom's safa, sehra, ghodi ready"], [0, 'Baraat starts from the assembly point'], [45, 'Arrive at the venue gate'], [50, 'Welcome: aarti and milni of the families'], [70, 'Varmala on the stage'], [90, 'Groom escorted to the mandap']],
  pheras: [[-60, 'Mandap ready, havan set, seating for families'], [0, 'Ganesh puja'], [20, 'Kanyadaan'], [40, 'Gathbandhan'], [50, 'Pheras around the fire (muhurat)'], [90, 'Saat vachan, sindoor and mangalsutra'], [110, 'Blessings from elders'], [150, 'Dinner'], [210, 'Bidaai']],
  reception: [[-120, 'Stage, lights and buffet ready'], [0, 'Guests arrive, welcome drinks and starters'], [30, 'Couple entry'], [45, 'Stage photos with guests (ongoing)'], [60, 'Buffet opens'], [150, 'Thank-you speech'], [240, 'Close, return gifts']],
  other: [[0, 'Guests arrive'], [30, 'Main programme'], [120, 'Meal'], [180, 'Close']],
}

const at = (start: string, mins: number) => {
  const [h, m] = start.split(':').map(Number)
  const t = (((h * 60 + m + mins) % 1440) + 1440) % 1440
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

/** A starting run of show for a function beginning at `start`, as [time, what happens]. */
export const runOfShow = (k: FnKind, start: string): [string, string][] => SHOWS[k].map(([m, text]) => [at(start, m), text])

/** Mandap looks offered in the planner (the 3D mandap's `style`). */
export const MANDAP_STYLES = [
  { id: 'traditional', name: 'Traditional', blurb: 'Carved pillars and a domed canopy' },
  { id: 'floral', name: 'Floral', blurb: 'Pillars and canopy covered in flowers' },
  { id: 'glass', name: 'Glass', blurb: 'Clear acrylic with fairy lights, modern' },
  { id: 'south', name: 'South Indian', blurb: 'Wooden pillars, tiled roof, banana stems' },
] as const
