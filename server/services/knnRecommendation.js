const FEATURES = [
  { key: "price", weight: 0.45 },
  { key: "area_sqft", weight: 0.25 },
  { key: "lat", weight: 0.15 },
  { key: "lng", weight: 0.15 }
];

function toFiniteNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalize(value, min, max) {
  const range = max - min;
  if (range === 0) return 0;
  return (value - min) / range;
}

function boundedScoreByDifference(target, actual) {
  if (target === null || actual === null) return null;
  const baseline = Math.max(Math.abs(target), 1);
  const ratio = Math.abs(target - actual) / baseline;
  return Math.max(0, 1 - Math.min(ratio, 1));
}

function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

function recommendPlots(plots, query, k = 5, options = {}) {
  if (!Array.isArray(plots) || plots.length === 0) {
    return [];
  }

  const activeFeatures = FEATURES.filter((feature) => {
    return toFiniteNumber(query?.[feature.key]) !== null;
  });

  if (activeFeatures.length === 0) {
    return plots.slice(0, k);
  }

  const totalWeight = activeFeatures.reduce((sum, feature) => sum + feature.weight, 0);
  const normalizedWeights = Object.fromEntries(
    activeFeatures.map((feature) => [feature.key, feature.weight / totalWeight])
  );

  const bounds = {};
  const normalizedQuery = {};

  for (const feature of activeFeatures) {
    const queryValue = toFiniteNumber(query[feature.key]);
    const plotValues = plots
      .map((plot) => toFiniteNumber(plot[feature.key]))
      .filter((value) => value !== null);

    if (plotValues.length === 0) {
      bounds[feature.key] = { min: queryValue, max: queryValue };
    } else {
      const min = Math.min(queryValue, ...plotValues);
      const max = Math.max(queryValue, ...plotValues);
      bounds[feature.key] = { min, max };
    }

    normalizedQuery[feature.key] = normalize(
      queryValue,
      bounds[feature.key].min,
      bounds[feature.key].max
    );
  }

  const queryLat = toFiniteNumber(query?.lat);
  const queryLng = toFiniteNumber(query?.lng);
  const radiusKm = toFiniteNumber(options?.radiusKm);
  const geoRangeKm = radiusKm && radiusKm > 0 ? radiusKm : 50;

  const ranked = plots.map((plot) => {
    let squaredDistance = 0;

    for (const feature of activeFeatures) {
      const rawValue = toFiniteNumber(plot[feature.key]);
      const featureValue = rawValue === null ? bounds[feature.key].min : rawValue;
      const normalizedValue = normalize(
        featureValue,
        bounds[feature.key].min,
        bounds[feature.key].max
      );

      const diff = normalizedQuery[feature.key] - normalizedValue;
      squaredDistance += normalizedWeights[feature.key] * diff * diff;
    }

    const distance = Math.sqrt(squaredDistance);
    const similarityScore = 1 / (1 + distance);
    const priceFit = boundedScoreByDifference(toFiniteNumber(query?.price), toFiniteNumber(plot?.price));
    const areaFit = boundedScoreByDifference(toFiniteNumber(query?.area_sqft), toFiniteNumber(plot?.area_sqft));

    let geoFit = null;
    let geoDistanceKm = null;
    if (queryLat !== null && queryLng !== null) {
      const plotLat = toFiniteNumber(plot?.lat);
      const plotLng = toFiniteNumber(plot?.lng);
      if (plotLat !== null && plotLng !== null) {
        geoDistanceKm = haversineDistanceKm(queryLat, queryLng, plotLat, plotLng);
        geoFit = Math.max(0, 1 - Math.min(geoDistanceKm / geoRangeKm, 1));
      }
    }

    const scoreParts = [
      { value: similarityScore, weight: 0.6 },
      { value: priceFit, weight: 0.25 },
      { value: areaFit, weight: 0.1 },
      { value: geoFit, weight: 0.05 }
    ].filter((part) => part.value !== null);

    const totalWeight = scoreParts.reduce((sum, part) => sum + part.weight, 0) || 1;
    const smartScore = scoreParts.reduce((sum, part) => {
      return sum + (part.value * part.weight) / totalWeight;
    }, 0);

    const reasons = [];
    if (priceFit !== null && priceFit >= 0.85) reasons.push("Strong budget fit");
    else if (priceFit !== null && priceFit >= 0.65) reasons.push("Budget aligned");

    if (areaFit !== null && areaFit >= 0.85) reasons.push("Area closely matched");
    else if (areaFit !== null && areaFit >= 0.65) reasons.push("Area aligned");

    if (geoFit !== null && geoFit >= 0.8) reasons.push("Very close to target area");
    else if (geoFit !== null && geoFit >= 0.55) reasons.push("Good location fit");

    if (smartScore >= 0.9) reasons.push("High confidence match");
    else if (smartScore >= 0.75) reasons.push("Balanced match");

    return {
      ...plot,
      distance: Number(distance.toFixed(6)),
      similarity_score: Number(similarityScore.toFixed(6)),
      match_score: Number(smartScore.toFixed(6)),
      geo_distance_km: geoDistanceKm === null ? null : Number(geoDistanceKm.toFixed(3)),
      reason_tags: reasons.slice(0, 3),
      score_breakdown: {
        similarity: Number((similarityScore * 100).toFixed(1)),
        price_fit: priceFit === null ? null : Number((priceFit * 100).toFixed(1)),
        area_fit: areaFit === null ? null : Number((areaFit * 100).toFixed(1)),
        geo_fit: geoFit === null ? null : Number((geoFit * 100).toFixed(1))
      }
    };
  });

  ranked.sort((a, b) => {
    if (b.match_score !== a.match_score) {
      return b.match_score - a.match_score;
    }
    return a.distance - b.distance;
  });

  return ranked.slice(0, k);
}

module.exports = recommendPlots;
