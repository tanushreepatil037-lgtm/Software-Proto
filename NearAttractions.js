const FOURSQUARE_API_KEY = "PASTE_YOUR_FOURSQUARE_API_KEY_HERE";
const API_RADIUS_METERS = 15000;
const DB_RADIUS_KM = 75;

const categorySelect = document.getElementById("categorySelect");
const refreshButton = document.getElementById("refreshAttractions");
const locationStatus = document.getElementById("locationStatus");
const fetchStatus = document.getElementById("fetchStatus");
const attractionsList = document.getElementById("attractionsList");

const attractionsDatabase = [
  { name: "City Heritage Museum", lat: 9.9312, lng: 76.2673, category: "historical", rating: 4.5 },
  { name: "Marine Drive Promenade", lat: 9.9723, lng: 76.2818, category: "nature", rating: 4.4 },
  { name: "Hill View Fort", lat: 10.8505, lng: 76.2711, category: "historical", rating: 4.2 },
  { name: "Sacred Temple Complex", lat: 10.5276, lng: 76.2144, category: "spiritual", rating: 4.6 },
  { name: "Lakeside Eco Park", lat: 10.0889, lng: 76.3913, category: "nature", rating: 4.3 },
  { name: "River Kayak Point", lat: 9.4981, lng: 76.3388, category: "adventure", rating: 4.1 },
  { name: "Traditional Arts Center", lat: 11.2588, lng: 75.7804, category: "cultural", rating: 4.4 },
  { name: "Sunset Beach Walk", lat: 11.8745, lng: 75.3704, category: "nature", rating: 4.3 },
];

function toRadians(value) {
  return (value * Math.PI) / 180;
}

function distanceKm(lat1, lng1, lat2, lng2) {
  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

function formatDistance(km) {
  return `${km.toFixed(1)} km`;
}

function renderAttractions(list) {
  attractionsList.innerHTML = "";
  if (!list.length) {
    attractionsList.innerHTML = "<p class='empty-state'>No nearby attractions found for this category.</p>";
    return;
  }

  const cards = list
    .map((item) => {
      const ratingText = typeof item.rating === "number" ? item.rating.toFixed(1) : "N/A";
      return `
        <article class="attraction-item">
          <h3>${item.name}</h3>
          <p><strong>Distance:</strong> ${formatDistance(item.distanceKm)}</p>
          <p><strong>Rating:</strong> ${ratingText}</p>
          <p><strong>Category:</strong> ${item.categoryLabel}</p>
          <p><strong>Source:</strong> ${item.source}</p>
        </article>
      `;
    })
    .join("");

  attractionsList.innerHTML = cards;
}

function normalizeCategory(value) {
  return value === "all" ? "" : value;
}

function matchesCategory(placeCategory, selectedCategory) {
  return !selectedCategory || placeCategory === selectedCategory;
}

function buildDatabaseResults(latitude, longitude, selectedCategory) {
  return attractionsDatabase
    .filter((place) => matchesCategory(place.category, selectedCategory))
    .map((place) => {
      const km = distanceKm(latitude, longitude, place.lat, place.lng);
      return {
        name: place.name,
        category: place.category,
        categoryLabel: place.category,
        rating: place.rating,
        distanceKm: km,
        source: "Database",
      };
    })
    .filter((place) => place.distanceKm <= DB_RADIUS_KM)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

function mapFoursquareCategory(categories) {
  const names = (categories || []).map((item) => (item.name || "").toLowerCase()).join(" ");

  if (names.includes("museum") || names.includes("monument") || names.includes("historic")) {
    return "historical";
  }
  if (names.includes("temple") || names.includes("church") || names.includes("mosque") || names.includes("shrine")) {
    return "spiritual";
  }
  if (names.includes("park") || names.includes("beach") || names.includes("garden") || names.includes("lake")) {
    return "nature";
  }
  if (names.includes("art") || names.includes("cultural") || names.includes("theater")) {
    return "cultural";
  }
  if (names.includes("trail") || names.includes("camp") || names.includes("adventure")) {
    return "adventure";
  }
  return "cultural";
}

async function fetchFromFoursquare(latitude, longitude, selectedCategory) {
  if (!FOURSQUARE_API_KEY) {
    return [];
  }

  const endpoint = new URL("https://api.foursquare.com/v3/places/search");
  endpoint.searchParams.set("ll", `${latitude},${longitude}`);
  endpoint.searchParams.set("radius", String(API_RADIUS_METERS));
  endpoint.searchParams.set("limit", "25");
  endpoint.searchParams.set("sort", "DISTANCE");
  endpoint.searchParams.set("fields", "name,distance,categories,rating");

  const response = await fetch(endpoint, {
    headers: {
      Accept: "application/json",
      Authorization: FOURSQUARE_API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error("Places API request failed");
  }

  const payload = await response.json();
  const places = payload.results || [];

  return places
    .map((place) => {
      const mappedCategory = mapFoursquareCategory(place.categories);
      return {
        name: place.name || "Unknown place",
        category: mappedCategory,
        categoryLabel: mappedCategory,
        rating: typeof place.rating === "number" ? place.rating : null,
        distanceKm: (place.distance || 0) / 1000,
        source: "Foursquare API",
      };
    })
    .filter((place) => matchesCategory(place.category, selectedCategory))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

function updateLocationStatus(latitude, longitude) {
  locationStatus.textContent = `Your location: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Geolocation not supported"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position.coords),
      (error) => reject(error),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  });
}

async function loadAttractions() {
  fetchStatus.textContent = "Fetching nearby attractions...";

  try {
    const coords = await getCurrentLocation();
    const latitude = coords.latitude;
    const longitude = coords.longitude;
    const selectedCategory = normalizeCategory(categorySelect.value);
    updateLocationStatus(latitude, longitude);

    let list = [];
    try {
      list = await fetchFromFoursquare(latitude, longitude, selectedCategory);
    } catch (_error) {
      list = [];
    }

    if (!list.length) {
      list = buildDatabaseResults(latitude, longitude, selectedCategory);
      fetchStatus.textContent = FOURSQUARE_API_KEY
        ? "Showing nearest places from local database (API returned no results)."
        : "Showing nearest places from local database. Add your Foursquare API key in NearAttractions.js for live places API data.";
    } else {
      fetchStatus.textContent = "Showing nearest places from live API.";
    }

    renderAttractions(list);
  } catch (error) {
    fetchStatus.textContent = "Unable to fetch attractions without location access.";
    locationStatus.textContent = "Your location: Permission denied or unavailable.";
    attractionsList.innerHTML = "<p class='empty-state'>Allow location permission and try again.</p>";
    console.error(error);
  }
}

refreshButton.addEventListener("click", loadAttractions);
categorySelect.addEventListener("change", loadAttractions);

loadAttractions();
