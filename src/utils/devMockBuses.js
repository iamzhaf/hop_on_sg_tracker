// Dev-only fictitious bus arrival data for testing after 1 AM when LTA buses stop operating.
// Only used when import.meta.env.DEV is true (stripped from production builds).

export function getDevMockBuses(busStopName = 'Orchard Stn', lat = 1.3048, long = 103.8318) {
  const baseLat = Number.isFinite(parseFloat(lat)) ? parseFloat(lat) : 1.3048;
  const baseLng = Number.isFinite(parseFloat(long)) ? parseFloat(long) : 103.8318;

  const makeRoute = (origin, destination) => [
    { name: origin, code: '09011', status: 'passed', time: null },
    { name: 'Midpoint Plaza', code: '09022', status: 'passed', time: null },
    { name: busStopName || 'Current Stop', code: '09038', status: 'current', time: 0 },
    { name: 'Newton Circus', code: '40041', status: 'upcoming', time: 4 },
    { name: 'Novena Stn', code: '50038', status: 'upcoming', time: 9 },
    { name: destination, code: '44009', status: 'upcoming', time: 18 },
  ];

  return [
    {
      number: '190',
      operator: 'SMRT',
      destination: 'Choa Chu Kang Int',
      route_direction: 1,
      arrivals: [0, 6, 14],
      load: ['low', 'medium', 'low'],
      type: ['Double Deck', 'Double Deck', 'Single Deck'],
      feature: ['WAB', 'WAB', 'WAB'],
      location: [
        [baseLat - 0.0012, baseLng - 0.0015],
        [baseLat - 0.0045, baseLng - 0.0052],
        [baseLat - 0.0091, baseLng - 0.0088],
      ],
      route: makeRoute('New Bridge Rd Ter', 'Choa Chu Kang Int'),
    },
    {
      number: '65',
      operator: 'SBST',
      destination: 'Tampines Int',
      route_direction: 1,
      arrivals: [2, 9, 17],
      load: ['medium', 'high', 'low'],
      type: ['Single Deck', 'Double Deck', 'Double Deck'],
      feature: ['WAB', 'WAB', 'WAB'],
      location: [
        [baseLat + 0.0018, baseLng - 0.0021],
        [baseLat + 0.0052, baseLng - 0.0061],
        [baseLat + 0.0095, baseLng - 0.0104],
      ],
      route: makeRoute('HarbourFront Int', 'Tampines Int'),
    },
    {
      number: '143',
      operator: 'TTS',
      destination: 'Jurong East Int',
      route_direction: 2,
      arrivals: [4, 11, null],
      load: ['high', 'low', null],
      type: ['Bendy', 'Single Deck', null],
      feature: ['WAB', 'WAB', null],
      location: [
        [baseLat - 0.0025, baseLng + 0.0022],
        [baseLat - 0.0072, baseLng + 0.0058],
        [0, 0],
      ],
      route: makeRoute('Toa Payoh Int', 'Jurong East Int'),
    },
    {
      number: '36',
      operator: 'GAS',
      destination: 'Changi Airport',
      route_direction: 1,
      arrivals: [7, 15, 23],
      load: ['low', 'low', 'medium'],
      type: ['Double Deck', 'Single Deck', 'Double Deck'],
      feature: ['WAB', '', 'WAB'],
      location: [
        [baseLat + 0.0031, baseLng + 0.0027],
        [baseLat + 0.0079, baseLng + 0.0064],
        [baseLat + 0.0121, baseLng + 0.0112],
      ],
      route: makeRoute('Tomlinson Rd', 'Changi Airport'),
    },
    {
      number: '190e',
      operator: 'SMRT',
      destination: 'Orchard',
      route_direction: 2,
      arrivals: [10, 22, null],
      load: ['low', 'medium', null],
      type: ['Single Deck', 'Single Deck', null],
      feature: ['WAB', 'WAB', null],
      location: [
        [baseLat - 0.0044, baseLng - 0.0031],
        [baseLat - 0.0102, baseLng - 0.0085],
        [0, 0],
      ],
      route: makeRoute('Choa Chu Kang Int', 'Orchard'),
    },
  ];
}
