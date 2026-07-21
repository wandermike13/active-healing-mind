// Life Dog — Geofence Check
// Evaluates whether current GPS position falls within a rule's geofence
// Uses simple bounding-box check; can be extended to polygon/radius

export default async function handler(req: Request) {
  const { lat, lng, geofence } = await req.json();

  if (!geofence || (!geofence.radius_km && !geofence.bounds)) {
    return Response.json({ insideGeofence: true, reason: "No geofence configured — rule applies everywhere." });
  }

  // Radius-based check
  if (geofence.center && geofence.radius_km) {
    const { center, radius_km } = geofence;
    const R = 6371; // Earth radius in km
    const dLat = ((lat - center.lat) * Math.PI) / 180;
    const dLng = ((lng - center.lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((center.lat * Math.PI) / 180) *
        Math.cos((lat * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    const distance = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const inside = distance <= radius_km;
    return Response.json({ insideGeofence: inside, distanceKm: Math.round(distance * 100) / 100 });
  }

  // Bounding box check
  if (geofence.bounds) {
    const { north, south, east, west } = geofence.bounds;
    const inside = lat <= north && lat >= south && lng <= east && lng >= west;
    return Response.json({ insideGeofence: inside });
  }

  return Response.json({ insideGeofence: false, reason: "Unrecognized geofence format." });
}
