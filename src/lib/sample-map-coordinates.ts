// Approximate town or attraction pins from the GeoNames Sri Lanka gazetteer (CC BY).
// https://www.geonames.org/export/
export const sampleMapCoordinates: Readonly<Partial<Record<string, [longitude: number, latitude: number]>>> = {
  sigiriya: [80.7603, 7.95659],
  ella: [81.0463, 6.8756],
  kandy: [80.6336, 7.2906],
  galle: [80.2103, 6.0461],
  mirissa: [80.45831, 5.94655],
  yala: [81.55, 6.58333],
  "nuwara-eliya": [80.78286, 6.97078],
  bentota: [79.99575, 6.42598],
  trincomalee: [81.2289, 8.5778],
  anuradhapura: [80.41306, 8.31223],
};
