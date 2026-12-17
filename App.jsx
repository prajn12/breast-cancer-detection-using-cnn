import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleImageChange = (event) => {
    const file = event.target.files[0];

    setResult(null);
    setError("");

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Please select an image smaller than 10 MB.");
      return;
    }

    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const handlePredict = async () => {
    if (!image) {
      setError("Please upload an ultrasound image first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();

      formData.append("image", image);

      const response = await fetch(
        "http://127.0.0.1:5000/api/predict",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Prediction failed.");
      }

      setResult(data);
    } catch (err) {
      setError(err.message || "Unable to connect to Flask backend.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Breast Cancer Detection System</h1>
        <p>CNN-Based Breast Ultrasound Image Classification</p>
      </header>

      <main className="dashboard">
        <div className="card">
          <h2>Upload Ultrasound Image</h2>

          <p>Select a breast ultrasound image.</p>

          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
          />

          {preview && (
            <div className="preview">
              <h3>Uploaded Image</h3>
              <img src={preview} alt="Ultrasound preview" />
            </div>
          )}

          <button onClick={handlePredict} disabled={loading}>
            {loading ? "Analyzing..." : "Predict Image"}
          </button>

          {error && (
            <p style={{ color: "red" }}>{error}</p>
          )}

          {result && (
            <div className="result">
              <h2>Prediction Result</h2>

              <h3>{result.prediction}</h3>

              <h4>Model Scores</h4>

              {Object.entries(result.scores).map(
                ([category, score]) => (
                  <p key={category}>
                    {category}: {score}%
                  </p>
                )
              )}

              <p className="warning">
                {result.disclaimer ||
                  "Experimental educational classification only. Not for medical diagnosis."}
              </p>
            </div>
          )}
        </div>

        <div className="card information">
          <h2>About This Project</h2>

          <p>
            This project uses a CNN model called MobileNetV2
            to classify breast ultrasound images.
          </p>

          <h3>Classification Categories</h3>

          <div className="categories">
            <span>Benign</span>
            <span>Malignant</span>
            <span>Normal</span>
          </div>

          <p className="warning">
            This is an educational demonstration, not a medical
            diagnostic tool. Model predictions may be incorrect.
            Do not use them for medical decisions.
          </p>
        </div>
      </main>

      <footer>
        Breast Cancer Detection Using CNN | Educational Project
      </footer>
    </div>
  );
}

export default App;