const FOURSQUARE_API_KEY = "PASTE_YOUR_FOURSQUARE_API_KEY_HERE";
const HOTEL_SEARCH_RADIUS_METERS = 18000;
const LOCAL_DB_RADIUS_KM = 100;

const minRatingSelect = document.getElementById("minRating");
const maxPriceSelect = document.getElementById("maxPrice");
const refreshHotelsButton = document.getElementById("refreshHotels");
const hotelLocationStatus = document.getElementById("hotelLocationStatus");
const hotelFetchStatus = document.getElementById("hotelFetchStatus");
const hotelList = document.getElementById("hotelList");

const localHotels = [
  { name: "Sunrise Residency", lat: 9.9721, lng: 76.2812, address: "Marine Drive, Kochi", phone: "+91 484 2400001", rating: 4.2, price: 2 },
  { name: "Fort Heritage Stay", lat: 9.9658, lng: 76.2425, address: "Fort Kochi, Kochi", phone: "+91 484 2400002", rating: 4.5, price: 3 },
  { name: "Backwater Grand Hotel", lat: 9.4981, lng: 76.3388, address: "Punnamada, Alappuzha", phone: "+91 477 2230001", rating: 4.4, price: 4 },
  { name: "Temple Town Inn", lat: 10.5276, lng: 76.2144, address: "East Nada, Thrissur", phone: "+91 487 2440001", rating: 4.0, price: 2 },
  { name: "Hilltop Comfort Hotel", lat: 11.0168, lng: 76.9558, address: "Race Course, Coimbatore", phone: "+91 422 2300001", rating: 3.9, price: 2 },
  { name: "Budget Traveler Lodge", lat: 10.8505, lng: 76.2711, address: "Central Junction, Palakkad", phone: "+91 491 2500001", rating: 3.6, price: 1 },
];

function toRad(value) {
  return (value * Math.PI) / 180;
}

function distanceKm(lat1, lng1, lat2, lng2) {
  const earthKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthKm * c;
}

function renderHotels(hotels) {
  if (!hotels.length) {
    hotelList.innerHTML = "<p class='empty-state'>No nearby hotels match your filters.</p>";
    return;
  }

  hotelList.innerHTML = hotels
    .map((hotel) => {
      const rating = hotel.rating ? hotel.rating.toFixed(1) : "N/A";
      const price = hotel.price ? "$".repeat(hotel.price) : "N/A";
      return `
        <article class="attraction-item">
          <h3>${hotel.name}</h3>
          <p><strong>Address:</strong> ${hotel.address || "N/A"}</p>
          <p><strong>Phone:</strong> ${hotel.phone || "N/A"}</p>
          <p><strong>Distance:</strong> ${hotel.distanceKm.toFixed(1)} km</p>
          <p><strong>Rating:</strong> ${rating}</p>
          <p><strong>Price:</strong> ${price}</p>
          <p><strong>Source:</strong> ${hotel.source}</p>
        </article>
      `;
    })
    .join("");
}

function applyFilters(hotels) {
  const minRating = Number(minRatingSelect.value);
  const maxPrice = Number(maxPriceSelect.value);

  return hotels
    .filter((hotel) => (hotel.rating || 0) >= minRating)
    .filter((hotel) => (hotel.price || 4) <= maxPrice)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

function localHotelResults(latitude, longitude) {
  return localHotels
    .map((hotel) => ({
      ...hotel,
      distanceKm: distanceKm(latitude, longitude, hotel.lat, hotel.lng),
      source: "Database",
    }))
    .filter((hotel) => hotel.distanceKm <= LOCAL_DB_RADIUS_KM);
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

function normalizePhone(tel) {
  if (!tel) {
    return "N/A";
  }
  return Array.isArray(tel) ? tel.join(", ") : String(tel);
}

async function fetchHotelsFromApi(latitude, longitude) {
  if (!FOURSQUARE_API_KEY || FOURSQUARE_API_KEY.includes("PASTE_YOUR")) {
    return [];
  }

  const endpoint = new URL("https://api.foursquare.com/v3/places/search");
  endpoint.searchParams.set("ll", `${latitude},${longitude}`);
  endpoint.searchParams.set("query", "hotel");
  endpoint.searchParams.set("radius", String(HOTEL_SEARCH_RADIUS_METERS));
  endpoint.searchParams.set("limit", "30");
  endpoint.searchParams.set("sort", "DISTANCE");
  endpoint.searchParams.set("fields", "name,distance,location,tel,rating,price");

  const response = await fetch(endpoint.toString(), {
    headers: {
      Accept: "application/json",
      Authorization: FOURSQUARE_API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error("Hotels API request failed");
  }

  const data = await response.json();
  return (data.results || []).map((item) => ({
    name: item.name || "Unknown Hotel",
    address: item.location?.formatted_address || "N/A",
    phone: normalizePhone(item.tel),
    rating: typeof item.rating === "number" ? item.rating : null,
    price: typeof item.price === "number" ? item.price : null,
    distanceKm: (item.distance || 0) / 1000,
    source: "Foursquare API",
  }));
}

async function loadHotels() {
  hotelFetchStatus.textContent = "Fetching nearby hotels...";
  try {
    const coords = await getCurrentLocation();
    const latitude = coords.latitude;
    const longitude = coords.longitude;

    hotelLocationStatus.textContent = `Your location: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

    let hotels = [];
    try {
      hotels = await fetchHotelsFromApi(latitude, longitude);
    } catch (_error) {
      hotels = [];
    }

    if (!hotels.length) {
      hotels = localHotelResults(latitude, longitude);
      hotelFetchStatus.textContent = "Showing nearest hotels from local database.";
    } else {
      hotelFetchStatus.textContent = "Showing nearest hotels from live API.";
    }

    renderHotels(applyFilters(hotels));
  } catch (_error) {
    hotelLocationStatus.textContent = "Your location: Permission denied or unavailable.";
    hotelFetchStatus.textContent = "Unable to fetch hotels without location access.";
    hotelList.innerHTML = "<p class='empty-state'>Allow location permission and try again.</p>";
  }
}

refreshHotelsButton.addEventListener("click", loadHotels);
minRatingSelect.addEventListener("change", loadHotels);
maxPriceSelect.addEventListener("change", loadHotels);

loadHotels();
