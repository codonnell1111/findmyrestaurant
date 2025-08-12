import { API_ENDPOINT } from ".";

export const getRestaurants = async () => {
  const response = await fetch(`${API_ENDPOINT}/restaurants`);
  const restaurants = await response.json();
  return restaurants;
};

// Accepts string name OR { name, formatted_address/address, lat, lng, place_id }
export const addNewRestaurant = async (payload) => {
  let body = {};
  if (typeof payload === "string") {
    body = { name: payload };
  } else if (payload && typeof payload === "object") {
    const { name, formatted_address, address, lat, lng, place_id } = payload;
    body = {
      name,
      address: formatted_address || address,
      lat,
      lng,
      place_id,
    };
  } else {
    throw new Error("Invalid payload to addNewRestaurant");
  }

  const response = await fetch(`${API_ENDPOINT}/restaurants`, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });

  if (!response.ok) {
    // Some backends might not accept extra fields — fallback: send just name
    if (typeof payload !== "string" && body.name) {
      const fallback = await fetch(`${API_ENDPOINT}/restaurants`, {
        method: "POST",
        body: JSON.stringify({ name: body.name }),
        headers: { "Content-Type": "application/json" },
      });
      if (!fallback.ok) throw new Error("Add failed");
      return fallback.json();
    }
    throw new Error("Add failed");
  }

  return response.json();
};

export const deleteRestaurant = async (id) => {
  const response = await fetch(`${API_ENDPOINT}/restaurants/${id}`, {
    method: "DELETE",
  });
  return response.status;
};

export const updateRestaurantName = async (id, newName) => {
  const response = await fetch(`${API_ENDPOINT}/restaurants/${id}`, {
    method: "PUT",
    body: JSON.stringify({ newName }),
    headers: { "Content-Type": "application/json" },
  });
  return response.status;
};

export const starRestaurant = async (id) => {
  const response = await fetch(`${API_ENDPOINT}/restaurants/starred`, {
    method: "POST",
    body: JSON.stringify({ id }),
    headers: { "Content-Type": "application/json" },
  });
  const newStarredRestaurant = await response.json();
  return { status: response.status, data: newStarredRestaurant };
};
