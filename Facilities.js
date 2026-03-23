const facilityData = {
  hospitals: [],
  atms: [
    { name: "SBI ATM - MG Road", details: "Cash Withdrawal / Deposit", phone: "N/A", distance: "0.7 km" },
    { name: "HDFC ATM - Marine Drive", details: "24 Hours", phone: "N/A", distance: "1.4 km" },
    { name: "ICICI ATM - Fort Area", details: "Cardless Withdrawal", phone: "N/A", distance: "2.3 km" },
  ],
  pharmacies: [
    { name: "HealthPlus Pharmacy", details: "Prescription & OTC Medicines", phone: "+91 484 3311001", distance: "0.9 km" },
    { name: "Care Medico", details: "Open till 11 PM", phone: "+91 484 3311002", distance: "1.6 km" },
    { name: "Lifeline Drug Store", details: "24/7 Pharmacy", phone: "+91 484 3311003", distance: "2.5 km" },
  ],
  police: [
    { name: "Central Police Station", details: "Tourist Help Desk", phone: "100 / +91 484 4411001", distance: "2.0 km" },
    { name: "Coastal Police Unit", details: "Beach Safety Support", phone: "+91 484 4411002", distance: "3.8 km" },
    { name: "Women Safety Cell", details: "Emergency Assistance", phone: "+91 484 4411003", distance: "4.1 km" },
  ],
};

const categoryLabels = {
  hospitals: "Hospitals & Emergency services",
  atms: "ATMs",
  pharmacies: "Pharmacies",
  police: "Police stations",
};

const tabs = document.querySelectorAll(".facility-tab");
const facilityList = document.getElementById("facilityList");
const facilityHint = document.getElementById("facilityHint");
const API_BASE_URL = "http://localhost:8080";
let userCoords = null;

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

async function loadNearbyHospitals() {
  try {
    if (!userCoords) {
      userCoords = await getCurrentLocation();
    }

    const endpoint = new URL("/api/facilities/hospitals/nearby", API_BASE_URL);
    endpoint.searchParams.set("lat", String(userCoords.latitude));
    endpoint.searchParams.set("lng", String(userCoords.longitude));
    const response = await fetch(endpoint.toString());
    if (!response.ok) {
      throw new Error("Hospital API request failed");
    }

    const payload = await response.json();
    facilityData.hospitals = payload.map((item) => ({
      name: item.name,
      details: item.type,
      phone: item.phone || "N/A",
      distance: `${Number(item.distanceKm).toFixed(1)} km`,
      address: item.address || "N/A",
    }));
  } catch (_error) {
    facilityData.hospitals = [
      { name: "City General Hospital", details: "24/7 Emergency", phone: "+91 484 2211001", distance: "1.8 km", address: "MG Road, Kochi" },
      { name: "Tourist Medical Center", details: "Trauma Care & Ambulance", phone: "+91 484 2211002", distance: "3.1 km", address: "Marine Drive, Kochi" },
      { name: "Red Cross Emergency Unit", details: "Emergency Response Desk", phone: "+91 484 2211003", distance: "4.6 km", address: "Fort Kochi" },
    ];
  }
}

function renderCategory(category) {
  const services = facilityData[category] || [];
  facilityHint.textContent = `Showing ${categoryLabels[category] || "services"}.`;

  facilityList.innerHTML = services
    .map((service) => `
      <article class="attraction-item">
        <h3>${service.name}</h3>
        <p><strong>Service:</strong> ${service.details}</p>
        <p><strong>Address:</strong> ${service.address || "N/A"}</p>
        <p><strong>Phone:</strong> ${service.phone}</p>
        <p><strong>Distance:</strong> ${service.distance}</p>
      </article>
    `)
    .join("");
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((item) => {
      item.classList.remove("active");
      item.setAttribute("aria-selected", "false");
    });

    tab.classList.add("active");
    tab.setAttribute("aria-selected", "true");
    if (tab.dataset.category === "hospitals") {
      loadNearbyHospitals().then(() => renderCategory("hospitals"));
      return;
    }
    renderCategory(tab.dataset.category);
  });
});

loadNearbyHospitals().then(() => renderCategory("hospitals"));
