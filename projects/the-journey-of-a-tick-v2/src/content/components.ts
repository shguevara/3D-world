export type RegionId = 'energy' | 'transmission' | 'regulation' | 'display' | 'structure';

export const REGIONS: Record<RegionId, { name: string; verb: string; color: string; blurb: string }> = {
  energy: { name: 'Energy storage', verb: 'Store energy', color: '#d7ac66', blurb: 'Winding tightens a spring inside the barrel.' },
  transmission: { name: 'Transmission', verb: 'Transmit motion', color: '#d7ac66', blurb: 'A train of wheels carries the spring’s push towards the escapement.' },
  regulation: { name: 'Regulation', verb: 'Control release', color: '#77b9d8', blurb: 'The balance sets the rhythm; the escapement lets one step through per beat.' },
  display: { name: 'Time indication', verb: 'Show time', color: '#f0ece1', blurb: 'The regulated train carries the hands.' },
  structure: { name: 'Structure', verb: 'Support', color: '#b8c0c8', blurb: 'Plate and bridges hold every pivot in place.' },
};

export type ComponentId =
  | 'crown' | 'windingPinion' | 'crownWheel' | 'ratchet' | 'click' | 'barrel' | 'barrelCover' | 'arbor' | 'mainspring'
  | 'centreWheel' | 'thirdWheel' | 'fourthWheel' | 'escapeWheel'
  | 'palletFork' | 'palletJewels' | 'bankingPins' | 'roller' | 'balance' | 'hairspring'
  | 'cannonPinion' | 'minuteWheel' | 'hourWheel' | 'hourHand' | 'minuteHand' | 'secondHand' | 'dial'
  | 'mainPlate' | 'barrelBridge' | 'trainBridge' | 'palletBridge' | 'balanceBridge' | 'case' | 'crystal' | 'strap';

export interface ComponentInfo {
  id: ComponentId;
  name: string;
  region: RegionId;
  /** Position number in the manufacturer parts list, where the Evidence Pack records one. */
  part?: string;
  summary: string;
  detail: string;
  /** What in this drawing is model-only. */
  model?: string;
}

const c = (
  id: ComponentId,
  name: string,
  region: RegionId,
  part: string | undefined,
  summary: string,
  detail: string,
  model?: string,
): ComponentInfo => ({ id, name, region, ...(part ? { part } : {}), summary, detail, ...(model ? { model } : {}) });

const TEETH_NOTE = 'Tooth count is a model parameter, not a verified ETA value.';

export const COMPONENTS: readonly ComponentInfo[] = [
  c('crown', 'Crown and stem', 'energy', '5', 'Where your fingers wind the watch.', 'Turning the crown turns the stem, which drives the winding wheels. Setting the hands is a separate operation and is not modelled here.'),
  c('windingPinion', 'Winding and sliding pinions', 'energy', '3, 4', 'Carry the crown’s turn round a corner.', 'The winding pinion sits on the stem and drives the crown wheel at a right angle.', 'Tooth counts and winding ratio are illustrative.'),
  c('crownWheel', 'Crown wheel', 'energy', '20', 'Links the stem to the ratchet wheel.', 'It turns the horizontal axis of the stem into rotation in the plane of the movement.', 'Tooth count is illustrative.'),
  c('ratchet', 'Ratchet wheel', 'energy', '23', 'Turns the barrel arbor when you wind.', 'It is fixed to the square of the arbor, so it winds the spring from the inside. It stands still while the watch runs.', 'Tooth count is illustrative.'),
  c('click', 'Click and click spring', 'energy', '21, 22', 'Stops the spring from unwinding backwards.', 'The click rides over the ratchet teeth as you wind, then catches one so the arbor cannot turn back.'),
  c('arbor', 'Barrel arbor', 'energy', undefined, 'The axle at the heart of the spring.', 'The inner end of the mainspring hooks onto it. Winding turns the arbor; running turns the drum around it.'),
  c('mainspring', 'Mainspring', 'energy', undefined, 'A long coiled strip: the watch’s energy store.', 'Wound, the coils wrap tightly round the arbor. As it relaxes, the coils move out to the wall and push the drum round.', 'Coil count and shape are qualitative. No torque or energy is calculated.'),
  c('barrel', 'Barrel', 'energy', '17', 'The drum that holds the spring and drives the train.', 'Its toothed edge pushes the centre pinion. In the model it makes one turn in 8 hours.', TEETH_NOTE),
  c('barrelCover', 'Barrel cover', 'energy', undefined, 'Closes the drum over the spring.', 'Lifted away in the cutaway so that the coils are visible.'),

  c('centreWheel', 'Centre wheel', 'transmission', '15', 'One turn per hour.', 'The barrel drives its pinion. Its arbor also carries the cannon pinion and the minute hand.', TEETH_NOTE),
  c('thirdWheel', 'Third wheel', 'transmission', '13', 'An intermediate step up in speed.', 'It takes a slow, strong turn from the centre wheel and passes a faster, lighter one to the fourth.', TEETH_NOTE),
  c('fourthWheel', 'Fourth wheel', 'transmission', '14', 'One turn per minute.', 'Its long arbor reaches through the dial and carries the small seconds hand.', TEETH_NOTE),
  c('escapeWheel', 'Escape wheel', 'transmission', '12', 'The last wheel of the train, and the one that stops and starts.', 'Its teeth are caught and released by the pallets. In the model it moves half a tooth space per beat.', '15 teeth and equal 12° steps are model parameters.'),

  c('palletFork', 'Pallet fork', 'regulation', '25', 'A lever that locks and releases the escape wheel.', 'One end holds the two pallet jewels; the other is a fork that the balance knocks from side to side.', 'Outline and angles are schematic and enlarged for readability.'),
  c('palletJewels', 'Entry and exit pallet jewels', 'regulation', undefined, 'Two hard stones that catch the teeth in turn.', 'A tooth rests on one jewel, slips along its end to give the impulse, then the other jewel catches the next tooth.', 'Contact faces are constructed for this model, not measured.'),
  c('bankingPins', 'Banking stops', 'regulation', undefined, 'Limit how far the fork can swing.', 'They hold the lever still while the balance completes its free swing.', 'Drawn as two pins for clarity; the real calibre may differ.'),
  c('roller', 'Roller and impulse jewel', 'regulation', undefined, 'The balance’s only contact with the fork.', 'The jewel enters the fork slot, unlocks the wheel, then receives a push before swinging free.'),
  c('balance', 'Balance wheel', 'regulation', '27', 'The oscillator’s weight: it sets the pace.', 'It swings back and forth 2.5 times a second. Each pass through the centre is one beat.', 'Displayed swing is an illustrative ±104°, not a measured amplitude.'),
  c('hairspring', 'Hairspring', 'regulation', undefined, 'Pulls the balance back to centre, every time.', 'Its outer end is fixed and its inner end turns with the balance, so its coils open and close with each swing.', 'Deformation is qualitative.'),

  c('cannonPinion', 'Cannon pinion', 'display', '24', 'Carries the minute hand.', 'It rides on the centre arbor and turns once an hour.', TEETH_NOTE),
  c('minuteWheel', 'Minute wheel and pinion', 'display', '10', 'The reduction step between minutes and hours.', 'It turns the opposite way and carries no hand.', TEETH_NOTE),
  c('hourWheel', 'Hour wheel', 'display', '29', 'Carries the hour hand, at one twelfth of the minute hand’s speed.', 'It turns freely around the cannon pinion.', TEETH_NOTE),
  c('hourHand', 'Hour hand', 'display', undefined, 'One turn in 12 hours.', 'Mounted on the hour wheel.'),
  c('minuteHand', 'Minute hand', 'display', undefined, 'One turn an hour.', 'Mounted on the cannon pinion.'),
  c('secondHand', 'Small seconds hand', 'display', undefined, 'One turn a minute, in 300 small steps.', 'Mounted directly on the fourth wheel’s arbor.'),
  c('dial', 'Dial', 'display', undefined, 'The scale the hands are read against.', 'An original design with small seconds at 9 o’clock.'),

  c('mainPlate', 'Main plate', 'structure', '1', 'The foundation of the movement.', 'It supports the arbors on the dial side; the bridges support them from above.'),
  c('barrelBridge', 'Barrel bridge', 'structure', '18', 'Supports the barrel and the winding wheels.', 'Hiding it is an explanatory view. A movement without its bridges would not run.', 'Outline is original.'),
  c('trainBridge', 'Train bridge', 'structure', '16', 'Supports the third, fourth and escape wheels.', 'Each red jewel marks the end of one arbor.', 'Outline is original.'),
  c('palletBridge', 'Pallet bridge', 'structure', '26', 'Supports the pallet fork.', 'A small bar between the fork and the balance.', 'Outline is original.'),
  c('balanceBridge', 'Balance bridge', 'structure', '28', 'Supports the balance.', 'It also anchors the outer end of the hairspring.', 'Outline is original.'),
  c('case', 'Case', 'structure', undefined, 'Protects the movement.', 'An original case, 42 mm across in the model.'),
  c('crystal', 'Crystal and bezel', 'structure', undefined, 'The window over the dial.', 'Part of the original case design.'),
  c('strap', 'Strap', 'structure', undefined, 'Holds the watch on the wrist.', 'Original design.'),
];

export const COMPONENT = new Map(COMPONENTS.map((x) => [x.id, x]));
