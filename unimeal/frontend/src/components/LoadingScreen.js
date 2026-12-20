import React from "react";

function LoadingScreen({ message }) {
  return (
    <div className="um-loading-screen">
      <div className="um-loading-inner">
        <div className="um-loading-spinner">
          <div className="um-loading-fork">&#x2F;</div>
          <div className="um-loading-spoon">&#x29B9;</div>
        </div>
        <div className="um-loading-logo">
          <span className="um-brand-serif">Uni</span>
          <span className="um-brand-script">Meal</span>
        </div>
        <div className="um-loading-bar-wrap">
          <div className="um-loading-bar" />
        </div>
        <p className="um-loading-tag">{message || "Good things take time..."}</p>
      </div>
    </div>
  );
}

export default LoadingScreen;
