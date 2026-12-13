/** Evidence shown in the app. Source IDs are those of the Evidence Pack; EVIDENCE_REPORT.md maps them to claims. */

export type ClaimKind = 'reported' | 'derived' | 'mechanism' | 'model' | 'illustrative';

export const KIND_LABEL: Record<ClaimKind, string> = {
  reported: 'Reported',
  derived: 'Derived',
  mechanism: 'General mechanism',
  model: 'Model parameter',
  illustrative: 'Illustrative',
};

export interface SpecRow {
  label: string;
  value: string;
  kind: ClaimKind;
  ref: string;
}

/** Documented specifications for the reference calibre. */
export const SPECS: readonly SpecRow[] = [
  { label: 'Winding', value: 'Manual', kind: 'reported', ref: 'S01 p. 1' },
  { label: 'Display', value: 'Small seconds', kind: 'reported', ref: 'S01 p. 1' },
  { label: 'Movement diameter', value: '36.6 mm', kind: 'reported', ref: 'S01 p. 1' },
  { label: 'Movement height', value: '4.5 mm', kind: 'reported', ref: 'S01 p. 1' },
  { label: 'Jewels', value: '17', kind: 'reported', ref: 'S01 p. 1' },
  { label: 'Frequency', value: '2.5 Hz (18,000 beats per hour)', kind: 'reported', ref: 'S01 p. 1' },
  { label: 'Power reserve', value: '46 h minimum, 52 h typical', kind: 'reported', ref: 'S01 p. 1' },
  { label: 'Lift angle', value: '44° typical (not the swing of the balance)', kind: 'reported', ref: 'S01 p. 1' },
];

export interface SourceRow {
  id: string;
  title: string;
  url: string | null;
  use: string;
}

export const SOURCES: readonly SourceRow[] = [
  {
    id: 'S01',
    title: 'ETA technical communication CT 6497-1 FDE 482160 13, 15 April 2025',
    url: 'https://portal.eta.ch/fr/technicaldocuments/index/pdf/id/1631/',
    use: 'Specifications and parts list for the reference calibre.',
  },
  { id: 'S02', title: 'ETA 6497-1 product listing', url: 'https://portal.eta.ch/fr/mecaline/6497-1-6497-1-3.html', use: 'Same manufacturer; supports S01.' },
  {
    id: 'S03',
    title: 'Fondation Haute Horlogerie: How does a mechanical watch work?',
    url: 'https://www.hautehorlogerie.org/en/watches-and-culture/library/how-does-a-mechanical-watch-work',
    use: 'Storage, transmission, distribution, regulation and display.',
  },
  {
    id: 'S04',
    title: 'Horopedia: Distribution mechanism (Swiss lever escapement)',
    url: 'https://horopedia.org/distribution-mechanism-swiss-lever-escapement/',
    use: 'General order of unlock, impulse, drop and lock.',
  },
  {
    id: 'E03',
    title: 'Independent web reconstruction listed in the Model Contract',
    url: null,
    use: 'Origin of the tooth schedule only. Not verified against ETA, and nothing else was reused.',
  },
];

export interface ModelRow {
  what: string;
  value: string;
  ref: string;
}

export const MODEL_PARAMETERS: readonly ModelRow[] = [
  { what: 'Wheel teeth', value: 'Barrel 80, centre 80, third 75, fourth 80, escape 15', ref: 'Model Contract §4' },
  { what: 'Pinion leaves', value: 'Centre 10, third 10, fourth 10, escape 8', ref: 'Model Contract §4' },
  { what: 'Motion works', value: '12 : 36 and 10 : 40', ref: 'Model Contract §4' },
  { what: 'Escape wheel step', value: '12° per release, equal on both sides', ref: 'Model Contract §4' },
  { what: 'Phase schedule', value: 'Unlock 4%, impulse 8%, drop 3%, lock 3%, free swing 82% of a beat', ref: 'Model Contract §5' },
  { what: 'Reserve counter', value: '936,000 releases at most (52 h × 18,000)', ref: 'Model Contract §6' },
  { what: 'One winding gesture', value: '10% of the counter', ref: 'Model Contract §6' },
  { what: 'Balance swing as drawn', value: '±104°', ref: 'This build' },
  { what: 'Shaft positions, tooth form, pallet faces', value: 'Constructed so that the parts above mesh without overlapping', ref: 'This build' },
];

export const NOT_CLAIMED: readonly string[] = [
  'ETA’s real tooth counts, shaft positions or tooth shapes.',
  'Real pallet contact geometry or how long each phase lasts.',
  'Torque, balance amplitude or the accuracy of any actual watch.',
  'That a real watch restarts exactly as this one does.',
  'Any approval or endorsement by ETA.',
];

export const GLOSSARY: readonly { term: string; text: string }[] = [
  { term: 'Arbor', text: 'The axle a wheel turns on.' },
  { term: 'Balance', text: 'The weighted wheel that swings back and forth and sets the pace.' },
  { term: 'Banking', text: 'The stop that limits how far the pallet fork can swing.' },
  { term: 'Barrel', text: 'The toothed drum that holds the mainspring.' },
  { term: 'Beat', text: 'One pass of the balance through its centre. This watch makes five a second.' },
  { term: 'Bridge', text: 'A plate that holds the upper pivots of the wheels.' },
  { term: 'Click', text: 'The small catch that stops the ratchet wheel from turning back.' },
  { term: 'Crown', text: 'The knob on the side of the case, used for winding.' },
  { term: 'Drop', text: 'The brief free turn of the escape wheel between leaving one pallet and meeting the other.' },
  { term: 'Escapement', text: 'The escape wheel and pallet fork: the gate that lets energy through one step at a time.' },
  { term: 'Hairspring', text: 'The fine coil that returns the balance to its centre.' },
  { term: 'Impulse', text: 'The push the escape wheel gives the balance on every beat.' },
  { term: 'Impulse jewel', text: 'The stone on the roller that engages the fork.' },
  { term: 'Mainspring', text: 'The coiled strip that stores the energy.' },
  { term: 'Motion works', text: 'The small gears under the dial that drive the hour hand from the minute hand.' },
  { term: 'Pallet', text: 'One of two jewels on the fork that catch the escape wheel’s teeth.' },
  { term: 'Pinion', text: 'A small gear with few teeth, called leaves.' },
  { term: 'Release', text: 'One step of the escape wheel. The counter in this experience counts these.' },
  { term: 'Small seconds', text: 'A seconds hand on its own small dial.' },
  { term: 'Train', text: 'The series of wheels between the barrel and the escapement.' },
];
