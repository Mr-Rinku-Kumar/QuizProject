import React, { useState } from "react";
import "../styles/ForgotPasswordPopup.css";

const ForgotPasswordPopup = ({ onClose, onBackToLogin }) => {
  const [step, setStep] = useState(1); // 1: email, 4: success
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // ✅ Email Validation
  const validateEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  // ✅ API CALL
  const handleEmailSubmit = async (e) => {
    e.preventDefault();

    if (!validateEmail(email)) {
      setErrors({ email: "Please enter a valid email address" });
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const response = await fetch(
        "https://dailyapi.indiastatquiz.com/api/ApiServices/ApiAll",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            Data: [
              {
                apiname: "forgetPassword",
                Email: email,
              },
            ],
          }),
        }
      );

      const result = await response.json();

      if (result.Status === "Success") {
        // console.log("User Data:", result.Data[0]);

        // Optional: Store user data
        localStorage.setItem(
          "forgotUser",
          JSON.stringify(result.Data[0])
        );

        setStep(4); // Go to Success Screen
      } else {
        setErrors({
          email: result.Message || "Email not found",
        });
      }
    } catch (error) {
      console.error("API Error:", error);
      setErrors({
        email: "Server error. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="overlay active" onClick={onClose}></div>

      <div className="popup forgot-password-popup">
        <button className="close-btn" onClick={onClose}>
          ×
        </button>

        {/* Header */}
        <div className="popup-header">
          {/* <div className="header-icon">
            <i
              className={`fa fa-${
                step === 1 ? "lock" : "check-circle"
              }`}
            ></i>
          </div> */}

          <h2>
            {step === 1 && "Forgot Password?"}
            {step === 4 && "Email Sent!"}
          </h2>

          {/* <p>
            {step === 1 &&
              "Enter your email to receive your account information"}
            {step === 4 &&
              `User information has been sent to ${email}`}
          </p> */}
        </div>

        <div className="forgot-password-content">
          {/* ================= STEP 1 ================= */}
          {step === 1 && (
            <form
              onSubmit={handleEmailSubmit}
              className="forgot-form"
            >
              <div className="form-group">
                <label>
                  <i className="fa fa-envelope"></i>
                  Email Address
                </label>

                <input
                  type="email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  placeholder="Enter your registered email"
                  className={
                    errors.email ? "error" : ""
                  }
                />

                {errors.email && (
                  <span className="error-message">
                    {errors.email}
                  </span>
                )}
              </div>

              <div className="form-actions">
                {/* <button
                  type="button"
                  className="btn-back"
                  onClick={onBackToLogin}
                >
                  <i className="fa fa-arrow-left"></i>
                  Back to Login
                </button> */}

                <button
                  type="submit"
                  className="btn-continue"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <i className="fa fa-spinner fa-spin"></i>
                      Sending...
                    </>
                  ) : (
                    <>
                      Send Details
                      <i className="fa fa-paper-plane"></i>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* ================= SUCCESS ================= */}
          {step === 4 && (
            <div className="success-content">
              <div className="success-animation">
                <i className="fa fa-check-circle"></i>
              </div>

              <h3>Email Sent Successfully!</h3>
              <p>
                Please check your email inbox for your
                account information.
              </p>

              <div className="success-details">
                <div className="detail-item">
                  <i className="fa fa-clock-o"></i>
                  <span>
                    Time:{" "}
                    {new Date().toLocaleTimeString()}
                  </span>
                </div>
                <div className="detail-item">
                  <i className="fa fa-envelope"></i>
                  <span>Email: {email}</span>
                </div>
              </div>

              <div className="success-actions">

                <button
                  className="btn-home"
                  onClick={onClose}
                >
                  <i className="fa fa-home"></i>
                  Go to Home
                </button>
              </div>

            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ForgotPasswordPopup;