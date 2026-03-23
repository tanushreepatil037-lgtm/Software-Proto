const locationLabel = document.getElementById("userLocation");
let watchId = null;
let lastPlaceFetchTime = 0;

function setLocationText(message) {
  if (locationLabel) {
    locationLabel.textContent = `Your location: ${message}`;
  }
}

async function getPlaceName(latitude, longitude) {
  const now = Date.now();
  if (now - lastPlaceFetchTime < 15000) {
    return "";
  }
  lastPlaceFetchTime = now;

  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;
    const response = await fetch(url);
    if (!response.ok) {
      return "";
    }
    const data = await response.json();
    return data.city || data.locality || data.principalSubdivision || "";
  } catch (_error) {
    return "";
  }
}

async function showPosition(position) {
  const { latitude, longitude, accuracy } = position.coords;
  const roundedLat = latitude.toFixed(5);
  const roundedLng = longitude.toFixed(5);
  const roundedAccuracy = Math.round(accuracy);
  const place = await getPlaceName(latitude, longitude);
  const placeText = place ? ` - ${place}` : "";
  setLocationText(`${roundedLat}, ${roundedLng} (+/-${roundedAccuracy} m)${placeText}`);
}

function showLocationError(error) {
  const errorMap = {
    1: "Permission denied",
    2: "Position unavailable",
    3: "Request timed out",
  };
  setLocationText(errorMap[error.code] || "Unable to detect location");
}

function requestLocation() {
  if (!locationLabel) {
    return;
  }

  if (!("geolocation" in navigator)) {
    setLocationText("Geolocation is not supported in this browser");
    return;
  }

  // Geolocation requires HTTPS or localhost in most browsers.
  if (!window.isSecureContext) {
    setLocationText("Use HTTPS/localhost to access real GPS");
    return;
  }

  watchId = navigator.geolocation.watchPosition(showPosition, showLocationError, {
    enableHighAccuracy: true,
    timeout: 12000,
    maximumAge: 0,
  });
}

requestLocation();

window.addEventListener("beforeunload", () => {
  if (watchId !== null) {
    navigator.geolocation.clearWatch(watchId);
  }
});
