export interface IndiaStateFeature {
  id: string;
  name: string;
  code: string;
  region: string;
  coords: [number, number][]; // [longitude, latitude]
}

// Simplified authentic geographic boundary coordinates [lon, lat] for Indian states & UTs
// Projected onto SVG space [68°E..97.5°E, 7.5°N..37.2°N]
export const INDIA_STATES_GEO: IndiaStateFeature[] = [
  {
    id: 'Jammu and Kashmir',
    name: 'Jammu and Kashmir',
    code: 'JK',
    region: 'North',
    coords: [[73.8, 34.5], [75.0, 35.1], [76.2, 34.2], [75.9, 32.7], [74.6, 32.4], [73.6, 33.4]],
  },
  {
    id: 'Ladakh',
    name: 'Ladakh',
    code: 'LA',
    region: 'North',
    coords: [[75.0, 35.1], [77.5, 35.6], [79.5, 34.6], [79.0, 32.7], [76.2, 34.2]],
  },
  {
    id: 'Himachal Pradesh',
    name: 'Himachal Pradesh',
    code: 'HP',
    region: 'North',
    coords: [[75.9, 32.7], [77.8, 33.1], [78.9, 31.8], [77.6, 30.6], [76.1, 31.3]],
  },
  {
    id: 'Punjab',
    name: 'Punjab',
    code: 'PB',
    region: 'North',
    coords: [[74.6, 32.4], [75.9, 32.7], [76.1, 31.3], [76.8, 30.4], [74.6, 29.8], [73.9, 30.8]],
  },
  {
    id: 'Uttarakhand',
    name: 'Uttarakhand',
    code: 'UK',
    region: 'North',
    coords: [[77.6, 30.6], [78.9, 31.4], [80.9, 30.2], [80.1, 28.9], [78.2, 29.5]],
  },
  {
    id: 'Haryana',
    name: 'Haryana',
    code: 'HR',
    region: 'North',
    coords: [[74.6, 29.8], [76.8, 30.4], [77.5, 29.8], [77.4, 28.0], [76.1, 27.8], [74.8, 29.0]],
  },
  {
    id: 'Rajasthan',
    name: 'Rajasthan',
    code: 'RJ',
    region: 'West',
    coords: [[73.9, 30.8], [74.8, 29.0], [76.1, 27.8], [77.8, 26.8], [76.6, 24.4], [74.2, 23.2], [71.1, 24.7], [69.6, 26.9], [70.6, 28.5], [72.6, 29.6]],
  },
  {
    id: 'Uttar Pradesh',
    name: 'Uttar Pradesh',
    code: 'UP',
    region: 'North',
    coords: [[77.5, 29.8], [78.2, 29.5], [80.1, 28.9], [82.8, 27.5], [84.3, 26.7], [84.1, 24.5], [82.5, 24.2], [79.8, 25.2], [78.1, 24.7], [77.8, 26.8], [77.4, 28.0]],
  },
  {
    id: 'Bihar',
    name: 'Bihar',
    code: 'BR',
    region: 'East',
    coords: [[84.3, 27.3], [86.8, 26.6], [88.2, 26.2], [87.8, 24.8], [85.3, 24.4], [83.7, 25.0]],
  },
  {
    id: 'Sikkim',
    name: 'Sikkim',
    code: 'SK',
    region: 'Northeast',
    coords: [[88.1, 28.0], [88.9, 27.9], [88.8, 27.1], [88.1, 27.2]],
  },
  {
    id: 'Arunachal Pradesh',
    name: 'Arunachal Pradesh',
    code: 'AR',
    region: 'Northeast',
    coords: [[91.6, 27.8], [94.5, 29.0], [97.3, 28.2], [96.2, 27.1], [93.6, 27.0], [91.8, 26.9]],
  },
  {
    id: 'Assam',
    name: 'Assam',
    code: 'AS',
    region: 'Northeast',
    coords: [[89.8, 26.8], [93.6, 27.0], [95.9, 27.5], [95.0, 26.5], [93.1, 25.8], [92.3, 24.6], [90.1, 25.9]],
  },
  {
    id: 'Meghalaya',
    name: 'Meghalaya',
    code: 'ML',
    region: 'Northeast',
    coords: [[90.0, 25.8], [92.3, 25.6], [92.3, 25.1], [90.1, 25.2]],
  },
  {
    id: 'Nagaland',
    name: 'Nagaland',
    code: 'NL',
    region: 'Northeast',
    coords: [[93.5, 26.6], [95.1, 26.9], [95.0, 25.5], [93.6, 25.6]],
  },
  {
    id: 'Manipur',
    name: 'Manipur',
    code: 'MN',
    region: 'Northeast',
    coords: [[93.4, 25.5], [94.7, 25.4], [94.5, 23.9], [93.2, 24.1]],
  },
  {
    id: 'Mizoram',
    name: 'Mizoram',
    code: 'MZ',
    region: 'Northeast',
    coords: [[92.4, 24.3], [93.3, 24.1], [93.2, 22.0], [92.3, 22.3]],
  },
  {
    id: 'Tripura',
    name: 'Tripura',
    code: 'TR',
    region: 'Northeast',
    coords: [[91.2, 24.4], [92.3, 24.3], [92.1, 23.0], [91.2, 23.3]],
  },
  {
    id: 'West Bengal',
    name: 'West Bengal',
    code: 'WB',
    region: 'East',
    coords: [[88.1, 27.1], [89.6, 26.8], [89.0, 25.3], [88.9, 22.0], [87.4, 21.6], [86.0, 22.8], [87.8, 24.8], [88.2, 26.2]],
  },
  {
    id: 'Jharkhand',
    name: 'Jharkhand',
    code: 'JH',
    region: 'East',
    coords: [[83.7, 24.6], [85.3, 24.4], [87.8, 24.8], [86.5, 22.4], [84.3, 22.1], [83.4, 23.4]],
  },
  {
    id: 'Odisha',
    name: 'Odisha',
    code: 'OD',
    region: 'East',
    coords: [[83.4, 22.2], [86.5, 22.4], [87.4, 21.6], [85.4, 19.4], [82.6, 18.0], [81.5, 19.6]],
  },
  {
    id: 'Chhattisgarh',
    name: 'Chhattisgarh',
    code: 'CG',
    region: 'Central',
    coords: [[82.5, 24.1], [83.7, 23.5], [84.2, 22.1], [82.6, 20.1], [81.2, 18.1], [80.2, 20.5], [81.0, 22.6]],
  },
  {
    id: 'Madhya Pradesh',
    name: 'Madhya Pradesh',
    code: 'MP',
    region: 'Central',
    coords: [[77.8, 26.8], [78.4, 25.0], [82.5, 24.2], [81.0, 22.6], [79.5, 21.5], [75.8, 21.4], [74.2, 23.2], [76.6, 24.4]],
  },
  {
    id: 'Gujarat',
    name: 'Gujarat',
    code: 'GJ',
    region: 'West',
    coords: [[71.1, 24.7], [74.2, 23.2], [73.6, 20.3], [72.6, 21.5], [70.6, 20.8], [68.9, 22.3], [68.2, 23.8], [70.2, 24.3]],
  },
  {
    id: 'Maharashtra',
    name: 'Maharashtra',
    code: 'MH',
    region: 'West',
    coords: [[73.6, 20.3], [75.8, 21.4], [80.2, 21.3], [80.3, 19.2], [77.6, 18.7], [75.8, 17.3], [73.7, 15.8], [72.7, 18.9]],
  },
  {
    id: 'Telangana',
    name: 'Telangana',
    code: 'TS',
    region: 'South',
    coords: [[77.6, 19.5], [80.3, 19.2], [81.2, 17.8], [79.7, 16.5], [77.4, 16.0], [77.2, 17.8]],
  },
  {
    id: 'Andhra Pradesh',
    name: 'Andhra Pradesh',
    code: 'AP',
    region: 'South',
    coords: [[81.2, 17.8], [84.7, 19.0], [81.5, 16.4], [80.2, 13.5], [78.2, 13.0], [76.9, 14.8], [77.4, 16.0], [79.7, 16.5]],
  },
  {
    id: 'Goa',
    name: 'Goa',
    code: 'GA',
    region: 'West',
    coords: [[73.7, 15.8], [74.3, 15.7], [74.2, 14.9], [73.8, 15.0]],
  },
  {
    id: 'Karnataka',
    name: 'Karnataka',
    code: 'KA',
    region: 'South',
    coords: [[74.3, 15.8], [75.8, 17.3], [77.4, 16.0], [76.9, 14.8], [78.2, 13.0], [76.6, 11.7], [74.9, 12.8], [74.1, 14.9]],
  },
  {
    id: 'Kerala',
    name: 'Kerala',
    code: 'KL',
    region: 'South',
    coords: [[74.9, 12.8], [76.6, 11.7], [77.3, 9.6], [77.1, 8.2], [76.2, 9.5], [75.4, 11.5]],
  },
  {
    id: 'Tamil Nadu',
    name: 'Tamil Nadu',
    code: 'TN',
    region: 'South',
    coords: [[78.2, 13.0], [80.2, 13.5], [79.9, 10.3], [78.8, 9.2], [77.5, 8.1], [77.1, 8.2], [77.3, 9.6], [76.6, 11.7]],
  },
];

const LON_MIN = 67.5;
const LON_MAX = 98.0;
const LAT_MIN = 7.5;
const LAT_MAX = 36.8;
const SVG_W = 540;
const SVG_H = 580;

export function projectPoint(lon: number, lat: number): [number, number] {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * (SVG_W - 32) + 16;
  const y = SVG_H - 16 - ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * (SVG_H - 32);
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

export function coordsToSvgPath(coords: [number, number][]): string {
  if (!coords.length) return '';
  return (
    coords
      .map(([lon, lat], idx) => {
        const [x, y] = projectPoint(lon, lat);
        return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
      })
      .join(' ') + ' Z'
  );
}

export function getCentroid(coords: [number, number][]): [number, number] {
  if (!coords.length) return [0, 0];
  let sumX = 0;
  let sumY = 0;
  for (const [lon, lat] of coords) {
    const [x, y] = projectPoint(lon, lat);
    sumX += x;
    sumY += y;
  }
  return [sumX / coords.length, sumY / coords.length];
}
