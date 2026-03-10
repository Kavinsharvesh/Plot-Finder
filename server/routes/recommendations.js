const express = require("express");
const router = express.Router();
const TNPlot = require("../models/TNPlot");
const recommendPlots = require("../services/knnRecommendation");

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

function parseOptionalNumber(value, fieldName) {
  if (value === undefined || value === null || value === "") {
    return { value: null, provided: false };
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return { error: `${fieldName} must be a valid number` };
  }

  return { value: parsed, provided: true };
}

router.get("/", async (req, res) => {

  try {
    const rawCity = typeof req.query.city === "string" ? req.query.city.trim().toLowerCase() : "";
    if (!rawCity) {
      return res.status(400).json({ error: "city is required" });
    }

    const parsedPrice = parseOptionalNumber(req.query.price, "price");
    const parsedSqft = parseOptionalNumber(req.query.sqft, "sqft");
    const parsedLat = parseOptionalNumber(req.query.lat, "lat");
    const parsedLng = parseOptionalNumber(req.query.lng, "lng");
    const parsedMinPrice = parseOptionalNumber(req.query.minPrice, "minPrice");
    const parsedMaxPrice = parseOptionalNumber(req.query.maxPrice, "maxPrice");
    const parsedMinSqft = parseOptionalNumber(req.query.minSqft, "minSqft");
    const parsedMaxSqft = parseOptionalNumber(req.query.maxSqft, "maxSqft");
    const parsedRadiusKm = parseOptionalNumber(req.query.radiusKm, "radiusKm");

    const parseError = [
      parsedPrice,
      parsedSqft,
      parsedLat,
      parsedLng,
      parsedMinPrice,
      parsedMaxPrice,
      parsedMinSqft,
      parsedMaxSqft,
      parsedRadiusKm
    ].find((item) => item.error);
    if (parseError) {
      return res.status(400).json({ error: parseError.error });
    }

    if (parsedLat.value !== null && (parsedLat.value < -90 || parsedLat.value > 90)) {
      return res.status(400).json({ error: "lat must be between -90 and 90" });
    }
    if (parsedLng.value !== null && (parsedLng.value < -180 || parsedLng.value > 180)) {
      return res.status(400).json({ error: "lng must be between -180 and 180" });
    }
    if (parsedMinPrice.value !== null && parsedMaxPrice.value !== null && parsedMinPrice.value > parsedMaxPrice.value) {
      return res.status(400).json({ error: "minPrice cannot be greater than maxPrice" });
    }
    if (parsedMinSqft.value !== null && parsedMaxSqft.value !== null && parsedMinSqft.value > parsedMaxSqft.value) {
      return res.status(400).json({ error: "minSqft cannot be greater than maxSqft" });
    }
    if (parsedRadiusKm.value !== null && parsedRadiusKm.value <= 0) {
      return res.status(400).json({ error: "radiusKm must be greater than 0" });
    }

    const queryVector = {
      price: parsedPrice.value,
      area_sqft: parsedSqft.value,
      lat: parsedLat.value,
      lng: parsedLng.value
    };

    const hasSignal = [parsedPrice, parsedSqft, parsedLat, parsedLng].some((item) => item.provided);
    if (!hasSignal) {
      return res.status(400).json({
        error: "At least one of price, sqft, lat, lng is required"
      });
    }

    const rawSource = typeof req.query.source === "string" ? req.query.source.trim().toLowerCase() : "";

    const rawK = req.query.k;
    let k = 5;
    if (rawK !== undefined && rawK !== null && rawK !== "") {
      const requestedK = Number.parseInt(rawK, 10);
      if (!Number.isInteger(requestedK) || requestedK <= 0) {
        return res.status(400).json({ error: "k must be a positive integer" });
      }
      k = Math.min(requestedK, 20);
    }

    const mongoFilter = { city: rawCity };
    if (rawSource) {
      mongoFilter.source = rawSource;
    }

    if (parsedMinPrice.value !== null || parsedMaxPrice.value !== null) {
      mongoFilter.price = {};
      if (parsedMinPrice.value !== null) mongoFilter.price.$gte = parsedMinPrice.value;
      if (parsedMaxPrice.value !== null) mongoFilter.price.$lte = parsedMaxPrice.value;
    }

    if (parsedMinSqft.value !== null || parsedMaxSqft.value !== null) {
      mongoFilter.area_sqft = {};
      if (parsedMinSqft.value !== null) mongoFilter.area_sqft.$gte = parsedMinSqft.value;
      if (parsedMaxSqft.value !== null) mongoFilter.area_sqft.$lte = parsedMaxSqft.value;
    }

    let plots = await TNPlot.find(mongoFilter).lean();

    if (parsedRadiusKm.value !== null && parsedLat.value !== null && parsedLng.value !== null) {
      plots = plots.filter((plot) => {
        const plotLat = Number(plot.lat);
        const plotLng = Number(plot.lng);
        if (!Number.isFinite(plotLat) || !Number.isFinite(plotLng)) return false;
        return haversineDistanceKm(parsedLat.value, parsedLng.value, plotLat, plotLng) <= parsedRadiusKm.value;
      });
    }

    if (plots.length === 0) {
      return res.json([]);
    }

    const results = recommendPlots(
      plots,
      queryVector,
      k,
      { radiusKm: parsedRadiusKm.value }
    );

    res.json(results);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }

});

module.exports = router;
