import React, { useState } from "react";

const StarredRestaurant = ({
  restaurant,
  onUnstarRestaurant,
  onUpdateComment,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [comment, setComment] = useState(restaurant.comment || "");

  const onSaveComment = () => {
    onUpdateComment(comment);
    setIsEditing(false);
  };

  // Works even if we only saved the name
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    restaurant.name || ""
  )}`;

  return (
    <div className="starred-card" style={{ textAlign: "left" }}>
      <div className="restaurant-title" style={{ marginBottom: 6 }}>
        {restaurant.name}
      </div>

      {isEditing ? (
        <input
          type="text"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      ) : (
        <p className="small" style={{ margin: 0 }}>
          {comment || "No comment yet."}
        </p>
      )}

      <div className="restaurant-buttons">
        {isEditing && (
          <button className="btn-primary" onClick={onSaveComment}>
            Save
          </button>
        )}
        <button
          className="btn-ghost"
          onClick={() => setIsEditing((prev) => !prev)}
        >
          {isEditing ? "Cancel" : "Edit"}
        </button>

        {/* styled like a button */}
        <a
          className="btn-ghost"
          href={mapsUrl}
          target="_blank"
          rel="noreferrer"
          title="Open in Google Maps"
        >
          Open in Maps
        </a>

        <button className="btn-danger" onClick={onUnstarRestaurant}>
          Unstar
        </button>
      </div>
    </div>
  );
};

export default StarredRestaurant;
