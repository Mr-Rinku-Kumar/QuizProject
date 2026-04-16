import React, { useEffect, useState } from "react";
import "../styles/WinnerBox.css";
import crown from "../assets/crown.svg";

const WinnerBox = () => {
  const [winner, setWinner] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("https://dailyapi.indiastatquiz.com/api/ApiServices/QuizApi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        Data: [
          {
            type: "getLastWeekWinner",
            examid: "2027",
          },
        ],
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.Status === "success" && data.Data.length > 0) {
          setWinner(data.Data[0]);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="winner-container">Loading...</div>;
  if (!winner) return <div className="winner-container">No winner found</div>;

  return (
    <div className="winner-container">

      <div className="winner-label">Last Week Winner</div>

      <div className="winner-avatar-wrapper">
        <img src={crown} className="winner-crown" alt="crown" />

        <img
          className="winner-avatar"
          src={
            winner.Photo
              ? `data:image/jpeg;base64,${winner.Photo}`
              : "/default-avatar.png"
          }
          alt={winner.Name}
        />
      </div>

      <div className="winner-name">{winner.Name}</div>

      <div className="winner-location">
        {/* Ghaziabad, Uttar Pradesh */}
        Naraina Vihar Delhi
      </div>

      <div className="winner-points">
        🏅 {winner.TotalMarks} Points
      </div>

    </div>
  );
};

export default WinnerBox;