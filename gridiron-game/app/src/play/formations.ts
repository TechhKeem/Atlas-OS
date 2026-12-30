/** The formations a person can choose, in the order the call sheet shows them. `name` matches OffPlay.formation or DefPlay.formation. */
export interface FormationInfo {
  name: string;
  family: string;   // offence: 'Under center' | 'Three backs' | 'Pistol' | 'Shotgun' | 'Heavy'; defence: 'Base' | 'Extra backs' | 'Heavy'
  people: string;   // who is on the field, in plain words: "1 back, 1 tight end, 3 receivers"
  note: string;     // what it is good for, in a few plain words
}
export const OFF_FORMATION_LIST: FormationInfo[] = [
  { name: 'I-Form', family: 'Under center', people: '2 backs, 1 tight end, 2 receivers', note: 'Power runs behind a lead blocker' },
  { name: 'I-Form Twins', family: 'Under center', people: '2 backs, 1 tight end, 2 receivers', note: 'Two receivers together, away from the tight end' },
  { name: 'Strong I', family: 'Under center', people: '2 backs, 1 tight end, 2 receivers', note: 'Extra push to the tight end side' },
  { name: 'Weak I', family: 'Under center', people: '2 backs, 1 tight end, 2 receivers', note: 'Hits away from the tight end' },
  { name: 'Split Backs', family: 'Under center', people: '2 backs, 1 tight end, 2 receivers', note: 'Either back can run or catch' },
  { name: 'Singleback Ace', family: 'Under center', people: '1 back, 2 tight ends, 2 receivers', note: 'Balanced to both sides' },
  { name: 'Singleback Trips', family: 'Under center', people: '1 back, 1 tight end, 3 receivers', note: 'Runs one way, throws the other' },
  { name: 'Singleback Bunch', family: 'Under center', people: '1 back, 1 tight end, 3 receivers', note: 'Three men packed tight to cross up coverage' },
  { name: 'Singleback Wing', family: 'Under center', people: '1 back, 2 tight ends, 2 receivers', note: 'Two blockers stacked on one edge' },
  { name: 'Singleback Spread', family: 'Under center', people: '1 back, 4 receivers', note: 'Thins the box and still runs' },
  { name: 'Power I', family: 'Three backs', people: '3 backs, 1 tight end, 1 receiver', note: 'Short yardage with two lead blockers' },
  { name: 'Full House T', family: 'Three backs', people: '3 backs, 1 tight end, 1 receiver', note: 'Hides which back gets it' },
  { name: 'Wishbone', family: 'Three backs', people: '3 backs, 1 tight end, 1 receiver', note: 'Dive, read or pitch' },
  { name: 'Flexbone', family: 'Three backs', people: '3 backs, 2 receivers', note: 'Slot backs sweep across the formation' },
  { name: 'Wing-T', family: 'Three backs', people: '3 backs, 1 tight end, 1 receiver', note: 'Sweeps and misdirection' },
  { name: 'Pistol', family: 'Pistol', people: '1 back, 1 tight end, 3 receivers', note: 'Runs either way from a short shotgun' },
  { name: 'Pistol Trips', family: 'Pistol', people: '1 back, 4 receivers', note: 'Three receivers one side, run behind them or throw' },
  { name: 'Pistol Twin Backs', family: 'Pistol', people: '2 backs, 1 tight end, 2 receivers', note: 'Extra back to block or catch' },
  { name: 'Pistol Diamond', family: 'Pistol', people: '3 backs, 2 receivers', note: 'Heavy backfield that can still throw deep' },
  { name: 'Shotgun Spread 2x2', family: 'Shotgun', people: '1 back, 4 receivers', note: 'Spreads the defense out' },
  { name: 'Shotgun Trips', family: 'Shotgun', people: '1 back, 4 receivers', note: 'Floods one side' },
  { name: 'Shotgun Bunch', family: 'Shotgun', people: '1 back, 4 receivers', note: 'Beats man coverage with traffic' },
  { name: 'Shotgun Tight', family: 'Shotgun', people: '1 back, 1 tight end, 3 receivers', note: 'Extra blocker, still four targets' },
  { name: 'Shotgun Split Backs', family: 'Shotgun', people: '2 backs, 3 receivers', note: 'Protection on both sides of the passer' },
  { name: 'Shotgun Stack', family: 'Shotgun', people: '1 back, 4 receivers', note: 'Stacked pairs are hard to press' },
  { name: 'Shotgun Wing', family: 'Shotgun', people: '1 back, 2 tight ends, 2 receivers', note: 'Power runs from the shotgun' },
  { name: 'Shotgun Quads', family: 'Shotgun', people: '4 receivers, 1 tight end', note: 'Overloads one side' },
  { name: 'Shotgun Empty', family: 'Shotgun', people: '5 receivers', note: 'Quick throws, nobody left to block' },
  { name: 'Empty Bunch', family: 'Shotgun', people: '4 receivers, 1 tight end', note: 'No back, a cluster to one side' },
  { name: 'Wildcat', family: 'Shotgun', people: 'Running back takes the snap, quarterback split wide', note: 'Direct runs with an extra blocker' },
  { name: 'Three Tight Ends', family: 'Heavy', people: '1 back, 3 tight ends, 1 receiver', note: 'Muscle that can still throw' },
  { name: 'Goal Line', family: 'Heavy', people: '2 backs, 3 tight ends', note: 'One yard to go' },
];
export const DEF_FORMATION_LIST: FormationInfo[] = [
  { name: '4-3', family: 'Base', people: '4 linemen, 3 linebackers, 4 backs', note: 'Sound against everything' },
  { name: '4-3 Under', family: 'Base', people: '4 linemen, 3 linebackers, 4 backs', note: 'Line shifted to the weak side' },
  { name: '3-4', family: 'Base', people: '3 linemen, 4 linebackers, 4 backs', note: 'Hides who is coming' },
  { name: '4-4', family: 'Base', people: '4 linemen, 4 linebackers, 3 backs', note: 'Stops the run, one safety deep' },
  { name: '5-2', family: 'Base', people: '5 linemen, 2 linebackers, 4 backs', note: 'Clogs the middle' },
  { name: '46', family: 'Base', people: '4 linemen, 3 linebackers, 4 backs', note: 'Crowds the line and attacks one side' },
  { name: 'Nickel', family: 'Extra backs', people: '4 linemen, 2 linebackers, 5 backs', note: 'Matches three receivers' },
  { name: 'Nickel 3-3-5', family: 'Extra backs', people: '3 linemen, 3 linebackers, 5 backs', note: 'Linebackers stacked, pressure from anywhere' },
  { name: 'Dime', family: 'Extra backs', people: '4 linemen, 1 linebacker, 6 backs', note: 'Long yardage' },
  { name: 'Dime 3-2-6', family: 'Extra backs', people: '3 linemen, 2 linebackers, 6 backs', note: 'Speed against spread sets' },
  { name: 'Quarter 3-1-7', family: 'Extra backs', people: '3 linemen, 1 linebacker, 7 backs', note: 'Very long yardage' },
  { name: 'Prevent', family: 'Extra backs', people: '3 linemen, 2 linebackers, 6 backs', note: 'Gives up short throws, stops long ones' },
  { name: '5-3 Short Yardage', family: 'Heavy', people: '5 linemen, 3 linebackers, 3 backs', note: 'A yard or two to go' },
  { name: 'Goal Line D', family: 'Heavy', people: '6 linemen, 3 linebackers, 2 backs', note: 'One yard to go' },
];
