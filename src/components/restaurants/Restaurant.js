import React, { useState, useEffect } from "react";

const Restaurant = ({
  restaurant,
  onDeleteRestaurant,
  onStarRestaurant,
  onUpdateRestaurant,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(restaurant.name || "");

  useEffect(() => {
    if (!isEditing) setName(restaurant.name || "");
  }, [isEditing, restaurant.name]);

  const onSaveNameChange = () => {
    const trimmed = (name || "").trim();
    if (!trimmed) return setIsEditing(false);
    onUpdateRestaurant(trimmed);
    setIsEditing(false);
  };

  return (
    <div className="restaurant-list" style={{ textAlign: "left" }}>
      <div style={{ marginBottom: 8 }}>
        {isEditing ? (
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        ) : (
          <>
            <div className="restaurant-title">{restaurant.name}</div>
            {restaurant.address && (
              <div className="small" style={{ opacity: 0.85, marginTop: 2 }}>
                {restaurant.address}
              </div>
            )}
          </>
        )}
      </div>

      <div className="restaurant-buttons">
        {isEditing && (
          <button className="btn-primary" onClick={onSaveNameChange}>
            Save
          </button>
        )}
        <button className="btn-ghost" onClick={onStarRestaurant}>
          Star
        </button>
        <button
          className="btn-ghost"
          onClick={() => setIsEditing((prev) => !prev)}
        >
          {isEditing ? "Cancel" : "Edit"}
        </button>
        <button className="btn-danger" onClick={onDeleteRestaurant}>
          Delete
        </button>
        
      </div>
    </div>
  );
};

export default Restaurant;
